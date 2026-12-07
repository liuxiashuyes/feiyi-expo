<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">账号设置</h1>
        <p class="page-desc">账号权限与团队信息。角色只有两级：超级管理员可管账号，内容编辑只能维护内容。</p>
      </div>
    </div>

    <div class="grid">
      <section class="panel profile">
        <div class="avatar serif">{{ auth.displayName.slice(0, 1) }}</div>
        <div class="who">
          <div class="name">{{ auth.displayName }}</div>
          <div class="meta mono">{{ auth.user?.username }}</div>
          <el-tag size="small" effect="plain" :type="auth.isAdmin ? 'danger' : 'info'" class="role">
            {{ auth.isAdmin ? '超级管理员' : '内容编辑' }}
          </el-tag>
        </div>

        <el-divider />

        <dl class="perm">
          <dt>内容管理</dt>
          <dd>项目、图集、时间轴、工序、传承人、文章 —— 可增删改查</dd>
          <dt>留言审核</dt>
          <dd>可通过 / 拒绝；删除仅超级管理员可操作</dd>
          <dt>账号管理</dt>
          <dd>{{ auth.isAdmin ? '已开放' : '未开放（仅超级管理员）' }}</dd>
        </dl>

        <p class="hint">
          密码由管理员在创建账号时设定；如需改密，请让管理员用新密码重建账号（本版本未开放自助改密）。
        </p>
      </section>

      <section class="panel accounts">
        <header class="panel-head">
          <h2 class="panel-title">账号列表</h2>
          <el-button v-if="auth.isAdmin" size="small" type="primary" :icon="Plus" @click="openCreate">
            新建账号
          </el-button>
        </header>

        <div v-if="!auth.isAdmin" class="guard">
          <el-icon><Lock /></el-icon>
          <p>当前账号为内容编辑，无权查看账号列表。</p>
        </div>

        <div v-else class="table-wrap" style="padding-top: 12px">
          <el-table v-loading="loading" :data="users" row-key="id">
            <el-table-column prop="username" label="账号" width="140" />
            <el-table-column prop="displayName" label="显示名" min-width="150" />
            <el-table-column label="角色" width="130">
              <template #default="{ row }">
                <el-tag size="small" effect="plain" :type="row.role === 'admin' ? 'danger' : 'info'">
                  {{ row.role === 'admin' ? '超级管理员' : '内容编辑' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <span :class="['dot', row.status === 1 ? 'on' : 'off']" />
                {{ row.status === 1 ? '启用' : '停用' }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </section>
    </div>

    <el-dialog v-model="dialog.visible" title="新建账号" width="440px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" placeholder="如：editor2" />
        </el-form-item>
        <el-form-item label="显示名">
          <el-input v-model="form.displayName" placeholder="如：馆员 · 实习" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 6 位" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option label="内容编辑" value="editor" />
            <el-option label="超级管理员" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="dialog.saving" @click="onSave">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Plus, Lock } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { userApi } from '../api/modules';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const users = ref([]);
const loading = ref(false);
const formRef = ref(null);
const dialog = reactive({ visible: false, saving: false });

const form = reactive({ username: '', displayName: '', password: '', role: 'editor' });
const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少 6 位', trigger: 'blur' }],
};

async function loadUsers() {
  if (!auth.isAdmin) return;
  loading.value = true;
  try {
    const data = await userApi.list({ page: 1, pageSize: 50 });
    users.value = data.list || [];
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  Object.assign(form, { username: '', displayName: '', password: '', role: 'editor' });
  dialog.visible = true;
}

async function onSave() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  dialog.saving = true;
  try {
    await userApi.create({ ...form });
    ElMessage.success('已创建');
    dialog.visible = false;
    await loadUsers();
  } finally {
    dialog.saving = false;
  }
}

onMounted(loadUsers);
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 16px;
  align-items: start;
}

.profile {
  padding: 24px;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--crimson-50);
  color: var(--crimson-600);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-bottom: 12px;
}

.name {
  font-size: 18px;
}

.meta {
  font-size: 12px;
  color: var(--ink-500);
  margin: 2px 0 8px;
}

.perm {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.8;
}

.perm dt {
  color: var(--ink-900);
  margin-top: 10px;
}

.perm dd {
  margin: 0;
  color: var(--ink-500);
}

.hint {
  margin: 18px 0 0;
  font-size: 11.5px;
  color: var(--ink-500);
  line-height: 1.7;
  border-top: 1px dashed var(--ink-100);
  padding-top: 12px;
}

.accounts {
  min-height: 260px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--ink-100);
}

.panel-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.guard {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 60px 20px;
  color: var(--ink-500);
  font-size: 13px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 6px;
}

.dot.on {
  background: var(--el-color-success);
}

.dot.off {
  background: var(--ink-300);
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
