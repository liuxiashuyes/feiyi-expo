<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">时间轴</h1>
        <p class="page-desc">按年代排列的技艺节点。移动端以横向轴展示，节点按年份升序。</p>
      </div>
      <div class="head-actions">
        <el-select v-model="itemId" style="width: 200px" @change="load">
          <el-option v-for="it in items" :key="it.id" :label="it.name" :value="it.id" />
        </el-select>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增节点</el-button>
      </div>
    </div>

    <div class="panel">
      <div class="table-wrap" style="padding-top: 16px">
        <el-table v-loading="loading" :data="list" row-key="id">
          <el-table-column label="年代" width="140">
            <template #default="{ row }">
              <span class="mono year">{{ row.yearLabel }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" width="200" />
          <el-table-column prop="content" label="说明" min-width="280">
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
          <el-table-column prop="sort" label="排序" width="76" align="center" />
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="onRemove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="还没有时间节点" :image-size="80" />
          </template>
        </el-table>
      </div>
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.id ? '编辑节点' : '新增节点'" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <div class="form-row">
          <el-form-item label="年代文本" prop="yearLabel">
            <el-input v-model="form.yearLabel" placeholder="唐 805 前后" />
          </el-form-item>
          <el-form-item label="排序年份">
            <el-input-number v-model="form.yearNum" :min="0" :max="2100" controls-position="right" />
          </el-form-item>
        </div>
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="尺绢绣经" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.content" type="textarea" :rows="4" maxlength="2000" show-word-limit />
        </el-form-item>
        <el-form-item label="配图地址">
          <el-input v-model="form.imageUrl" placeholder="/uploads/..." />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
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

const emptyForm = () => ({ yearLabel: '', yearNum: null, title: '', content: '', imageUrl: '', sort: 0 });
const form = reactive(emptyForm());

const rules = {
  yearLabel: [{ required: true, message: '请输入年代文本', trigger: 'blur' }],
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
};

async function load() {
  if (!itemId.value) return;
  loading.value = true;
  try {
    list.value = await subApi.list('timeline', itemId.value);
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  dialog.id = null;
  Object.assign(form, emptyForm(), { sort: list.value.length + 1 });
  dialog.visible = true;
}

function openEdit(row) {
  dialog.id = row.id;
  Object.assign(form, {
    yearLabel: row.yearLabel,
    yearNum: row.yearNum,
    title: row.title,
    content: row.content || '',
    imageUrl: row.imageUrl || '',
    sort: row.sort ?? 0,
  });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  dialog.saving = true;
  try {
    const payload = { ...form, yearNum: form.yearNum ?? null };
    if (dialog.id) {
      await subApi.update('timeline', dialog.id, payload);
      ElMessage.success('已更新');
    } else {
      await subApi.create('timeline', itemId.value, payload);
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
    await ElMessageBox.confirm(`确认删除「${row.title}」？`, '删除节点', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await subApi.remove('timeline', row.id);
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

.year {
  color: var(--crimson-600);
  font-size: 13px;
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
