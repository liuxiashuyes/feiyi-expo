<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">项目管理</h1>
        <p class="page-desc">非遗项目档案：名称、级别、编号、批次与摘要。发布后移动端可见。</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建项目</el-button>
    </div>

    <div class="panel">
      <div class="toolbar">
        <el-input
          v-model="state.query.keyword"
          placeholder="搜索名称或摘要"
          clearable
          style="width: 240px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <el-select v-model="state.query.status" placeholder="全部状态" clearable style="width: 140px" @change="search">
          <el-option label="草稿" value="draft" />
          <el-option label="已发布" value="published" />
          <el-option label="已归档" value="archived" />
        </el-select>
        <el-button @click="search">查询</el-button>
        <span class="spacer" />
        <span class="muted">共 {{ state.total }} 条</span>
      </div>

      <div class="table-wrap">
        <el-table v-loading="state.loading" :data="state.list" row-key="id">
          <el-table-column label="编号" width="92">
            <template #default="{ row }">
              <span class="stamp">{{ row.code || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="项目名称" min-width="180">
            <template #default="{ row }">
              <div class="name-cell">
                <span class="name">{{ row.name }}</span>
                <span class="muted mono">{{ row.slug }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="level" label="级别" width="100">
            <template #default="{ row }">{{ dash(row.level) }}</template>
          </el-table-column>
          <el-table-column prop="batch" label="批次" width="130">
            <template #default="{ row }">{{ dash(row.batch) }}</template>
          </el-table-column>
          <el-table-column prop="region" label="申报地区" width="140">
            <template #default="{ row }">{{ dash(row.region) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="statusType(row.status)" size="small" effect="plain">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="sort" label="排序" width="76" align="center" />
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="onRemove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="还没有项目，先新建一个" :image-size="80" />
          </template>
        </el-table>

        <div class="pager">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next"
            :total="state.total"
            :current-page="state.page"
            :page-size="state.pageSize"
            :page-sizes="[10, 20, 50]"
            @current-change="onPageChange"
            @size-change="onSizeChange"
          />
        </div>
      </div>
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.id ? '编辑项目' : '新建项目'" width="680px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
        <el-form-item label="项目名称" prop="name">
          <el-input v-model="form.name" placeholder="如：粤绣（广绣）" />
        </el-form-item>
        <el-form-item label="访问标识" prop="slug">
          <el-input v-model="form.slug" placeholder="小写字母、数字与连字符，如 guangxiu" />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="级别">
            <el-input v-model="form.level" placeholder="国家级 / 省级" />
          </el-form-item>
          <el-form-item label="项目编号">
            <el-input v-model="form.code" placeholder="Ⅶ-20" />
          </el-form-item>
        </div>
        <div class="form-row">
          <el-form-item label="批次">
            <el-input v-model="form.batch" placeholder="第一批（2006）" />
          </el-form-item>
          <el-form-item label="申报地区">
            <el-input v-model="form.region" placeholder="广东省广州市" />
          </el-form-item>
        </div>
        <el-form-item label="别称">
          <el-input v-model="form.alias" placeholder="广绣 / Cantonese Embroidery" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" type="textarea" :rows="3" maxlength="500" show-word-limit />
        </el-form-item>
        <el-form-item label="详情">
          <el-input v-model="form.intro" type="textarea" :rows="5" maxlength="5000" show-word-limit />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="封面地址">
            <el-input v-model="form.coverUrl" placeholder="/uploads/..." />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="form.status" style="width: 100%">
              <el-option label="草稿" value="draft" />
              <el-option label="已发布" value="published" />
              <el-option label="已归档" value="archived" />
            </el-select>
          </el-form-item>
        </div>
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
import { Plus, Search } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { itemApi } from '../api/modules';
import { useList, dash } from '../composables/useList';

const { state, load, search, onPageChange, onSizeChange } = useList(itemApi.list, {
  query: { keyword: '', status: '' },
});

const formRef = ref(null);
const dialog = reactive({ visible: false, id: null, saving: false });
const emptyForm = () => ({
  name: '',
  slug: '',
  alias: '',
  level: '国家级',
  code: '',
  batch: '',
  region: '',
  summary: '',
  intro: '',
  coverUrl: '',
  status: 'draft',
  sort: 0,
});
const form = reactive(emptyForm());

const rules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入访问标识', trigger: 'blur' },
    { pattern: /^[a-z0-9-]+$/, message: '仅允许小写字母、数字与连字符', trigger: 'blur' },
  ],
};

const statusText = (s) => ({ draft: '草稿', published: '已发布', archived: '已归档' }[s] || s);
const statusType = (s) => ({ draft: 'info', published: 'success', archived: 'warning' }[s] || 'info');

function reset(payload) {
  Object.assign(form, emptyForm(), payload || {});
}

function openCreate() {
  dialog.id = null;
  reset();
  dialog.visible = true;
}

function openEdit(row) {
  dialog.id = row.id;
  reset({
    name: row.name,
    slug: row.slug,
    alias: row.alias || '',
    level: row.level || '',
    code: row.code || '',
    batch: row.batch || '',
    region: row.region || '',
    summary: row.summary || '',
    intro: row.intro || '',
    coverUrl: row.coverUrl || '',
    status: row.status,
    sort: row.sort ?? 0,
  });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  dialog.saving = true;
  try {
    const payload = { ...form };
    if (dialog.id) {
      await itemApi.update(dialog.id, payload);
      ElMessage.success('已更新');
    } else {
      await itemApi.create(payload);
      ElMessage.success('已创建');
    }
    dialog.visible = false;
    await load();
  } finally {
    dialog.saving = false;
  }
}

async function onRemove(row) {
  try {
    await ElMessageBox.confirm(`确认删除「${row.name}」？删除后移动端将不再展示。`, '删除项目', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await itemApi.remove(row.id);
  ElMessage.success('已删除');
  await load();
}

onMounted(load);
</script>

<style scoped>
.name-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.name {
  font-size: 14px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
</style>
