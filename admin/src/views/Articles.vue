<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">文章与讲解</h1>
        <p class="page-desc">
          讲解稿（guide）对应移动端「听讲解」，字幕为 JSON 数组，单位秒；文章（article）为图文阅读。
        </p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建文稿</el-button>
    </div>

    <div class="panel">
      <div class="toolbar">
        <el-input
          v-model="state.query.keyword"
          placeholder="搜索标题"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <el-select v-model="state.query.type" placeholder="全部类型" clearable style="width: 130px" @change="search">
          <el-option label="文章" value="article" />
          <el-option label="讲解稿" value="guide" />
        </el-select>
        <el-select v-model="state.query.status" placeholder="全部状态" clearable style="width: 130px" @change="search">
          <el-option label="草稿" value="draft" />
          <el-option label="已发布" value="published" />
        </el-select>
        <el-button @click="search">查询</el-button>
        <span class="spacer" />
        <span class="muted">共 {{ state.total }} 条</span>
      </div>

      <div class="table-wrap">
        <el-table v-loading="state.loading" :data="state.list" row-key="id">
          <el-table-column prop="title" label="标题" min-width="240">
            <template #default="{ row }">
              <div class="title-cell">
                <span>{{ row.title }}</span>
                <span class="muted mono">{{ row.slug }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="100">
            <template #default="{ row }">
              <el-tag size="small" effect="plain" :type="row.type === 'guide' ? 'danger' : 'info'">
                {{ row.type === 'guide' ? '讲解稿' : '文章' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="字幕" width="96" align="center">
            <template #default="{ row }">
              <span class="mono muted">{{ row.subtitleJson ? '有' : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'published' ? 'success' : 'info'" effect="plain">
                {{ row.status === 'published' ? '已发布' : '草稿' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" width="170">
            <template #default="{ row }">
              <span class="mono muted">{{ row.updatedAt }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="onRemove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty description="还没有文稿" :image-size="80" />
          </template>
        </el-table>

        <div class="pager">
          <el-pagination
            background
            layout="total, prev, pager, next"
            :total="state.total"
            :current-page="state.page"
            :page-size="state.pageSize"
            @current-change="onPageChange"
          />
        </div>
      </div>
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.id ? '编辑文稿' : '新建文稿'" width="760px" destroy-on-close top="6vh">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" maxlength="150" show-word-limit />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="访问标识" prop="slug">
            <el-input v-model="form.slug" placeholder="guide-yizhen-yixian" />
          </el-form-item>
          <el-form-item label="类型">
            <el-select v-model="form.type" style="width: 100%">
              <el-option label="文章" value="article" />
              <el-option label="讲解稿" value="guide" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" maxlength="300" show-word-limit />
        </el-form-item>
        <el-form-item label="正文">
          <el-input v-model="form.content" type="textarea" :rows="8" maxlength="20000" show-word-limit />
        </el-form-item>
        <el-form-item label="音频地址">
          <el-input v-model="form.audioUrl" placeholder="/uploads/audio/guide.mp3（暂缺可留空）" />
        </el-form-item>
        <el-form-item label="字幕 JSON">
          <el-input
            v-model="form.subtitleText"
            type="textarea"
            :rows="5"
            placeholder='[{"start":0,"end":6.2,"text":"广绣与潮绣合称粤绣…"}]'
          />
          <div class="field-hint">留空表示无字幕；格式必须为数组，元素含 start / end / text。</div>
        </el-form-item>
        <div class="form-row">
          <el-form-item label="状态">
            <el-select v-model="form.status" style="width: 100%">
              <el-option label="草稿" value="draft" />
              <el-option label="已发布" value="published" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属项目">
            <el-select v-model="form.itemId" style="width: 100%" clearable>
              <el-option v-for="it in items" :key="it.id" :label="it.name" :value="it.id" />
            </el-select>
          </el-form-item>
        </div>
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
import { articleApi } from '../api/modules';
import { useList } from '../composables/useList';
import { useCurrentItem } from '../composables/useCurrentItem';

const { items, itemId, loadItems } = useCurrentItem();
const { state, load, search, onPageChange } = useList(articleApi.list, {
  query: { keyword: '', type: '', status: '' },
});

const formRef = ref(null);
const dialog = reactive({ visible: false, id: null, saving: false });

const emptyForm = () => ({
  title: '',
  slug: '',
  type: 'article',
  summary: '',
  content: '',
  audioUrl: '',
  subtitleText: '',
  status: 'draft',
  itemId: null,
});
const form = reactive(emptyForm());

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  slug: [{ required: true, message: '请输入访问标识', trigger: 'blur' }],
};

function openCreate() {
  dialog.id = null;
  Object.assign(form, emptyForm(), { itemId: itemId.value });
  dialog.visible = true;
}

function openEdit(row) {
  dialog.id = row.id;
  Object.assign(form, {
    title: row.title,
    slug: row.slug,
    type: row.type,
    summary: row.summary || '',
    content: row.content || '',
    audioUrl: row.audioUrl || '',
    subtitleText: row.subtitleJson || '',
    status: row.status,
    itemId: row.itemId ?? null,
  });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  if (form.subtitleText.trim()) {
    try {
      const parsed = JSON.parse(form.subtitleText);
      if (!Array.isArray(parsed)) throw new Error('not array');
    } catch (e) {
      ElMessage.error('字幕不是合法的 JSON 数组');
      return;
    }
  }

  dialog.saving = true;
  try {
    const payload = {
      title: form.title,
      slug: form.slug,
      type: form.type,
      summary: form.summary,
      content: form.content,
      audioUrl: form.audioUrl,
      subtitleJson: form.subtitleText.trim() || null,
      status: form.status,
      itemId: form.itemId,
    };
    if (dialog.id) {
      await articleApi.update(dialog.id, payload);
      ElMessage.success('已更新');
    } else {
      await articleApi.create(payload);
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
    await ElMessageBox.confirm(`确认删除「${row.title}」？`, '删除文稿', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await articleApi.remove(row.id);
  ElMessage.success('已删除');
  await load();
}

onMounted(async () => {
  await loadItems();
  await load();
});
</script>

<style scoped>
.title-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.field-hint {
  font-size: 11px;
  color: var(--ink-500);
  line-height: 1.6;
}
</style>
