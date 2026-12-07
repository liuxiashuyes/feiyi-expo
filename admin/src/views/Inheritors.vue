<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">传承人</h1>
        <p class="page-desc">代表性传承人档案。编号与级别按官方公布口径填写，不确定的字段留空而非猜测。</p>
      </div>
      <div class="head-actions">
        <el-select v-model="itemId" style="width: 200px" @change="load">
          <el-option v-for="it in items" :key="it.id" :label="it.name" :value="it.id" />
        </el-select>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增传承人</el-button>
      </div>
    </div>

    <div v-loading="loading" class="cards">
      <article v-for="p in list" :key="p.id" class="person">
        <div class="portrait">
          <img v-if="p.avatarUrl" :src="p.avatarUrl" :alt="p.name" />
          <span v-else class="initial serif">{{ p.name.slice(0, 1) }}</span>
        </div>
        <div class="info">
          <div class="name-row">
            <span class="name serif">{{ p.name }}</span>
            <span v-if="p.code" class="code mono">{{ p.code }}</span>
          </div>
          <div class="level">{{ p.level || '级别待补' }}</div>
          <div class="facts">
            <span>{{ p.gender || '—' }}</span>
            <span v-if="p.birthYear">{{ p.birthYear }} 年生</span>
            <span v-else class="pending">生年待考</span>
          </div>
          <div v-if="p.works" class="works" :title="p.works">代表作 {{ p.works }}</div>
          <p class="intro">{{ p.intro || '暂无简介' }}</p>
        </div>
        <div class="ops">
          <el-button link type="primary" @click="openEdit(p)">编辑</el-button>
          <el-button link type="danger" @click="onRemove(p)">删除</el-button>
        </div>
      </article>

      <el-empty v-if="!loading && list.length === 0" description="还没有传承人档案" :image-size="90" />
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.id ? '编辑传承人' : '新增传承人'" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <div class="form-row">
          <el-form-item label="姓名" prop="name">
            <el-input v-model="form.name" />
          </el-form-item>
          <el-form-item label="性别">
            <el-select v-model="form.gender" style="width: 100%" clearable>
              <el-option label="女" value="女" />
              <el-option label="男" value="男" />
            </el-select>
          </el-form-item>
        </div>
        <div class="form-row">
          <el-form-item label="出生年">
            <el-input-number v-model="form.birthYear" :min="1800" :max="2020" controls-position="right" />
          </el-form-item>
          <el-form-item label="编号">
            <el-input v-model="form.code" placeholder="01-0081" />
          </el-form-item>
        </div>
        <el-form-item label="级别">
          <el-input v-model="form.level" placeholder="国家级代表性传承人（第五批）" />
        </el-form-item>
        <el-form-item label="代表作">
          <el-input v-model="form.works" placeholder="《红荔白鹅》《红棉八哥》" maxlength="200" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.intro" type="textarea" :rows="4" maxlength="2000" show-word-limit />
        </el-form-item>
        <el-form-item label="肖像地址">
          <el-input v-model="form.avatarUrl" placeholder="/uploads/..." />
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

const emptyForm = () => ({
  name: '',
  gender: '',
  birthYear: null,
  level: '国家级代表性传承人',
  code: '',
  works: '',
  intro: '',
  avatarUrl: '',
  sort: 0,
});
const form = reactive(emptyForm());

const rules = { name: [{ required: true, message: '请输入姓名', trigger: 'blur' }] };

async function load() {
  if (!itemId.value) return;
  loading.value = true;
  try {
    list.value = await subApi.list('inheritors', itemId.value);
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  dialog.id = null;
  Object.assign(form, emptyForm(), { sort: list.value.length + 1 });
  dialog.visible = true;
}

function openEdit(p) {
  dialog.id = p.id;
  Object.assign(form, {
    name: p.name,
    gender: p.gender || '',
    birthYear: p.birthYear,
    level: p.level || '',
    code: p.code || '',
    works: p.works || '',
    intro: p.intro || '',
    avatarUrl: p.avatarUrl || '',
    sort: p.sort ?? 0,
  });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  dialog.saving = true;
  try {
    const payload = { ...form, birthYear: form.birthYear ?? null };
    if (dialog.id) {
      await subApi.update('inheritors', dialog.id, payload);
      ElMessage.success('已更新');
    } else {
      await subApi.create('inheritors', itemId.value, payload);
      ElMessage.success('已新增');
    }
    dialog.visible = false;
    await load();
  } finally {
    dialog.saving = false;
  }
}

async function onRemove(p) {
  try {
    await ElMessageBox.confirm(`确认删除「${p.name}」的档案？`, '删除传承人', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await subApi.remove('inheritors', p.id);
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

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 16px;
  min-height: 100px;
}

.person {
  display: grid;
  grid-template-columns: 84px 1fr;
  gap: 16px;
  background: #fff;
  border: 1px solid var(--ink-100);
  border-radius: var(--radius-md);
  padding: 18px;
  box-shadow: var(--shadow-1);
  position: relative;
}

.portrait {
  width: 84px;
  height: 104px;
  background: var(--paper-100);
  border: 1px solid var(--ink-100);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.initial {
  font-size: 32px;
  color: var(--crimson-500);
}

/* 关键：1fr 的默认 min-width 是 auto，代表作一行用了 nowrap，
   不显式置 0 会把网格列撑宽，导致文字溢出卡片。 */
.info {
  min-width: 0;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.name {
  font-size: 17px;
}

.code {
  font-size: 11px;
  color: var(--gold-600);
  border: 1px solid var(--gold-300);
  padding: 1px 5px;
  border-radius: 2px;
}

.level {
  margin-top: 4px;
  font-size: 12px;
  color: var(--crimson-600);
}

.facts {
  margin-top: 8px;
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--ink-500);
}

.pending {
  color: var(--ink-300);
}

.works {
  margin-top: 6px;
  font-size: 12px;
  color: var(--gold-600);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.intro {
  margin: 10px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--ink-700);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ops {
  position: absolute;
  right: 12px;
  top: 12px;
  display: flex;
  gap: 2px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
</style>
