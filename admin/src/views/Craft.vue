<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">工序</h1>
        <p class="page-desc">从图稿到验收的八道工序。移动端以步骤卡片呈现，按工序号升序。</p>
      </div>
      <div class="head-actions">
        <el-select v-model="itemId" style="width: 200px" @change="load">
          <el-option v-for="it in items" :key="it.id" :label="it.name" :value="it.id" />
        </el-select>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增工序</el-button>
      </div>
    </div>

    <div class="panel">
      <div class="table-wrap" style="padding-top: 16px">
        <el-table v-loading="loading" :data="list" row-key="id">
          <el-table-column label="工序号" width="92" align="center">
            <template #default="{ row }">
              <span class="step mono">{{ String(row.stepNo).padStart(2, '0') }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="title" label="工序名称" width="160" />
          <el-table-column prop="content" label="要点" min-width="320">
            <template #default="{ row }">
              <span class="ellipsis">{{ row.content || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="配图" width="96">
            <template #default="{ row }">
              <img v-if="row.imageUrl" :src="row.imageUrl" class="mini" alt="配图" />
              <span v-else class="muted">—</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="onRemove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="还没有工序" :image-size="80" />
          </template>
        </el-table>
      </div>
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.id ? '编辑工序' : '新增工序'" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <div class="form-row">
          <el-form-item label="工序号" prop="stepNo">
            <el-input-number v-model="form.stepNo" :min="1" :max="99" />
          </el-form-item>
          <el-form-item label="工序名称" prop="title">
            <el-input v-model="form.title" placeholder="如：上绷" />
          </el-form-item>
        </div>
        <el-form-item label="要点说明">
          <el-input v-model="form.content" type="textarea" :rows="5" maxlength="2000" show-word-limit />
        </el-form-item>
        <el-form-item label="配图地址">
          <el-input v-model="form.imageUrl" placeholder="/uploads/..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="dialog.saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { subApi } from '../api/modules';
import { useCurrentItem } from '../composables/useCurrentItem';

const { items, itemId, loadItems } = useCurrentItem();
const list = ref([]);
const loading = ref(false);
const formRef = ref(null);
const dialog = reactive({ visible: false, id: null, saving: false });

const emptyForm = () => ({ stepNo: 1, title: '', content: '', imageUrl: '' });
const form = reactive(emptyForm());

const rules = {
  stepNo: [{ required: true, message: '请输入工序号', trigger: 'blur' }],
  title: [{ required: true, message: '请输入工序名称', trigger: 'blur' }],
};

async function load() {
  if (!itemId.value) return;
  loading.value = true;
  try {
    list.value = await subApi.list('craft', itemId.value);
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  dialog.id = null;
  Object.assign(form, emptyForm(), { stepNo: list.value.length + 1 });
  dialog.visible = true;
}

function openEdit(row) {
  dialog.id = row.id;
  Object.assign(form, {
    stepNo: row.stepNo,
    title: row.title,
    content: row.content || '',
    imageUrl: row.imageUrl || '',
  });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  dialog.saving = true;
  try {
    if (dialog.id) {
      await subApi.update('craft', dialog.id, { ...form });
      ElMessage.success('已更新');
    } else {
      await subApi.create('craft', itemId.value, { ...form });
      ElMessage.success('已新增');
    }
    dialog.visible = false;
    await load();
  } finally {
    dialog.saving = false;
  }
}

async function onRemove(row) {
  try {
    await ElMessageBox.confirm(`确认删除工序「${row.title}」？`, '删除工序', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await subApi.remove('craft', row.id);
  ElMessage.success('已删除');
  await load();
}

onMounted(async () => {
  await loadItems();
  await load();
});
</script>

<style scoped>
.head-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--gold-500);
  color: var(--gold-600);
  border-radius: 50%;
  font-size: 12px;
}

.ellipsis {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--ink-700);
}

.mini {
  width: 64px;
  height: 42px;
  object-fit: cover;
  border-radius: 2px;
  border: 1px solid var(--ink-100);
}
</style>
