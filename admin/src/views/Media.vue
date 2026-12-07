<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">图集与素材</h1>
        <p class="page-desc">
          每张素材都要登记来源与授权；AI 生成图必须开启标识，移动端会显示「AI 生成 · 示意」角标。
        </p>
      </div>
      <div class="head-actions">
        <el-select v-model="itemId" placeholder="选择项目" style="width: 200px" @change="loadMedia">
          <el-option v-for="it in items" :key="it.id" :label="it.name" :value="it.id" />
        </el-select>
        <el-upload
          :show-file-list="false"
          :http-request="customUpload"
          accept="image/jpeg,image/png,image/webp,image/gif"
        >
          <el-button type="primary" :icon="Upload" :loading="uploading">上传图片</el-button>
        </el-upload>
      </div>
    </div>

    <el-alert
      v-if="unlicensedCount > 0"
      type="warning"
      :closable="false"
      show-icon
      class="notice"
      :title="`有 ${unlicensedCount} 张素材尚未登记授权类型，答辩时可能被追问来源`"
    />

    <div v-loading="loading" class="grid">
      <article v-for="m in list" :key="m.id" class="card">
        <div class="thumb">
          <img
            :src="m.thumbUrl || m.url"
            :alt="m.caption || '素材'"
            :style="thumbPosition(m)"
            loading="lazy"
          />
          <span v-if="m.aiGenerated" class="ai-badge">AI 生成 · 示意</span>
          <span class="license" :class="m.licenseType">{{ licenseText(m.licenseType) }}</span>
        </div>
        <div class="meta">
          <div class="caption">{{ m.caption || '未命名素材' }}</div>
          <div class="sub mono">{{ m.width || '?' }}×{{ m.height || '?' }} · 排序 {{ m.sort }}</div>
          <div class="sub note">{{ m.licenseNote || '未填写授权说明' }}</div>
        </div>
        <div class="ops">
          <el-button link type="primary" @click="openEdit(m)">编辑登记</el-button>
          <el-button link type="danger" @click="onRemove(m)">删除</el-button>
        </div>
      </article>

      <el-empty v-if="!loading && list.length === 0" description="该项目还没有图集素材" :image-size="90" />
    </div>

    <el-dialog v-model="dialog.visible" title="素材登记" width="560px" destroy-on-close>
      <el-form :model="form" label-width="92px">
        <el-form-item label="预览">
          <img :src="form.url" alt="预览" class="preview" />
        </el-form-item>
        <el-form-item label="说明文字">
          <el-input v-model="form.caption" maxlength="200" show-word-limit placeholder="如：孔雀牡丹会景（局部）" />
        </el-form-item>
        <el-form-item label="AI 生成">
          <el-switch v-model="form.aiGenerated" />
          <span class="switch-hint">开启后移动端显示可见标识</span>
        </el-form-item>
        <el-form-item label="授权类型">
          <el-select v-model="form.licenseType" style="width: 100%">
            <el-option label="自摄 / 自制（self）" value="self" />
            <el-option label="原始素材（original）" value="original" />
            <el-option label="CC0 公共领域" value="cc0" />
            <el-option label="已获授权（authorized）" value="authorized" />
            <el-option label="AI 生成（ai）" value="ai" />
            <el-option label="未登记（unknown）" value="unknown" />
          </el-select>
        </el-form-item>
        <el-form-item label="授权说明">
          <el-input v-model="form.licenseNote" maxlength="255" placeholder="如：自摄，2026-11-20，广州陈家祠" />
        </el-form-item>
        <el-form-item label="来源链接">
          <el-input v-model="form.sourceUrl" placeholder="https://..." />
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
import { computed, onMounted, reactive, ref } from 'vue';
import { Upload } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { itemApi, subApi, uploadApi } from '../api/modules';

const items = ref([]);
const itemId = ref(null);
const list = ref([]);
const loading = ref(false);
const uploading = ref(false);
const dialog = reactive({ visible: false, id: null, saving: false });

const form = reactive({
  url: '',
  caption: '',
  aiGenerated: false,
  licenseType: 'unknown',
  licenseNote: '',
  sourceUrl: '',
  sort: 0,
});

const unlicensedCount = computed(() => list.value.filter((m) => m.licenseType === 'unknown').length);

// 竖幅素材（如人物绣 1024×1536）在 3:2 缩略图里居中裁切会切掉头部，改为偏上取景
function thumbPosition(m) {
  return m.width && m.height && m.height > m.width ? { objectPosition: 'center 6%' } : null;
}

const licenseText = (t) =>
  ({
    self: '自摄/自制',
    original: '原始素材',
    cc0: 'CC0',
    authorized: '已授权',
    ai: 'AI 生成',
    unknown: '未登记',
  }[t] || '未登记');

async function loadItems() {
  const data = await itemApi.list({ page: 1, pageSize: 50 });
  items.value = data.list || [];
  if (items.value.length && !itemId.value) {
    itemId.value = items.value[0].id;
  }
}

async function loadMedia() {
  if (!itemId.value) return;
  loading.value = true;
  try {
    list.value = await subApi.list('media', itemId.value);
  } finally {
    loading.value = false;
  }
}

async function customUpload({ file }) {
  if (!itemId.value) {
    ElMessage.warning('请先选择项目');
    return;
  }
  uploading.value = true;
  try {
    const uploaded = await uploadApi.upload(file);
    await subApi.create('media', itemId.value, {
      url: uploaded.url,
      thumbUrl: uploaded.url,
      type: 'image',
      caption: uploaded.originalName,
      aiGenerated: false,
      licenseType: 'unknown',
      sort: list.value.length + 1,
    });
    ElMessage.success('已上传，请补充授权信息');
    await loadMedia();
  } finally {
    uploading.value = false;
  }
}

function openEdit(m) {
  dialog.id = m.id;
  Object.assign(form, {
    url: m.url,
    caption: m.caption || '',
    aiGenerated: Boolean(m.aiGenerated),
    licenseType: m.licenseType || 'unknown',
    licenseNote: m.licenseNote || '',
    sourceUrl: m.sourceUrl || '',
    sort: m.sort ?? 0,
  });
  dialog.visible = true;
}

async function onSave() {
  dialog.saving = true;
  try {
    await subApi.update('media', dialog.id, { ...form });
    ElMessage.success('已保存');
    dialog.visible = false;
    await loadMedia();
  } finally {
    dialog.saving = false;
  }
}

async function onRemove(m) {
  try {
    await ElMessageBox.confirm('删除后不可恢复，确认删除该素材？', '删除素材', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await subApi.remove('media', m.id);
  ElMessage.success('已删除');
  await loadMedia();
}

onMounted(async () => {
  await loadItems();
  await loadMedia();
});
</script>

<style scoped>
.head-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.notice {
  margin-bottom: 16px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 16px;
  min-height: 120px;
}

.card {
  background: #fff;
  border: 1px solid var(--ink-100);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-1);
}

.thumb {
  position: relative;
  aspect-ratio: 3 / 2;
  background: var(--paper-100);
  overflow: hidden;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ai-badge {
  position: absolute;
  right: 8px;
  bottom: 8px;
  font-size: 11px;
  color: #fff;
  background: rgba(156, 46, 31, 0.88);
  padding: 2px 6px;
  border-radius: 2px;
  letter-spacing: 0.04em;
}

.license {
  position: absolute;
  left: 8px;
  top: 8px;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 2px;
  background: rgba(253, 251, 245, 0.92);
  color: var(--ink-700);
}

.license.unknown {
  background: rgba(185, 138, 46, 0.92);
  color: #fff;
}

.meta {
  padding: 12px 14px 8px;
  flex: 1;
}

.caption {
  font-size: 13px;
  color: var(--ink-900);
  margin-bottom: 4px;
}

.sub {
  font-size: 11px;
  color: var(--ink-500);
  line-height: 1.5;
}

.sub.note {
  margin-top: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ops {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  padding: 4px 12px 10px;
}

.preview {
  width: 160px;
  border: 1px solid var(--ink-100);
  border-radius: 2px;
}

.switch-hint {
  margin-left: 10px;
  font-size: 12px;
  color: var(--ink-500);
}
</style>
