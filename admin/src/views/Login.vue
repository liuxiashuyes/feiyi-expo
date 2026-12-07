<template>
  <div class="login">
    <section class="visual">
      <div class="visual-inner">
        <svg class="motif" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="86" fill="none" stroke="#e6c88c" stroke-width="0.8" opacity="0.5" />
          <circle cx="100" cy="100" r="64" fill="none" stroke="#e6c88c" stroke-width="0.5" opacity="0.35" />
          <g opacity="0.55">
            <circle v-for="(p, i) in petals" :key="i" :cx="p.x" :cy="p.y" :r="p.r" fill="#b93b28" />
          </g>
          <circle cx="100" cy="100" r="14" fill="none" stroke="#e6c88c" stroke-width="1" opacity="0.7" />
        </svg>

        <h1 class="serif">一针一线<br />绣出岭南</h1>
        <p class="lede">粤绣（广绣）数字馆 · 内容管理系统</p>
        <div class="meta mono">国家级非遗 · Ⅶ-20 · 2006</div>
      </div>
      <div class="visual-foot">拾遗 · 广绣数字馆</div>
    </section>

    <section class="panel">
      <div class="form-wrap">
        <h2 class="serif">内容管理登录</h2>
        <p class="hint">请使用馆员账号登录，编辑与管理员权限不同。</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="onSubmit">
          <el-form-item label="账号" prop="username">
            <el-input v-model="form.username" size="large" placeholder="请输入账号" autocomplete="username" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              size="large"
              show-password
              placeholder="请输入密码"
              autocomplete="current-password"
              @keyup.enter="onSubmit"
            />
          </el-form-item>
          <el-button type="primary" size="large" class="submit" :loading="loading" @click="onSubmit">
            登录
          </el-button>
        </el-form>

        <div class="demo">
          <span class="muted demo-label">演示账号</span>
          <div class="demo-list">
            <span class="mono">admin / Admin@2026 · 管理员</span>
            <span class="mono">editor / Editor@2026 · 编辑</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const formRef = ref(null);
const loading = ref(false);
const form = reactive({ username: 'admin', password: 'Admin@2026' });

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少 6 位', trigger: 'blur' }],
};

const petals = computed(() =>
  Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 12;
    return { x: 100 + Math.cos(a) * 44, y: 100 + Math.sin(a) * 44, r: 9 };
  })
);

async function onSubmit() {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  loading.value = true;
  try {
    const user = await auth.login({ ...form });
    ElMessage.success(`欢迎，${user.displayName}`);
    router.replace(route.query.redirect || '/dashboard');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  height: 100vh;
  background: var(--paper-50);
}

.visual {
  position: relative;
  background: var(--peacock-600);
  color: var(--paper-100);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.visual::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.03) 0 1px,
    transparent 1px 8px
  );
  pointer-events: none;
}

.visual-inner {
  position: relative;
  text-align: center;
  padding: 0 40px;
}

.motif {
  width: 132px;
  height: 132px;
  margin-bottom: 26px;
}

.visual h1 {
  font-size: 36px;
  line-height: 1.45;
  margin: 0 0 14px;
  color: #fdfbf5;
  letter-spacing: 0.06em;
}

.lede {
  margin: 0;
  font-size: 13px;
  color: var(--peacock-200);
  letter-spacing: 0.06em;
}

.meta {
  margin-top: 20px;
  font-size: 11px;
  color: var(--gold-200);
  letter-spacing: 0.16em;
}

.visual-foot {
  position: absolute;
  left: 40px;
  bottom: 28px;
  font-size: 11px;
  color: var(--peacock-300);
  letter-spacing: 0.2em;
}

.panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.form-wrap {
  width: 100%;
  max-width: 340px;
}

.form-wrap h2 {
  margin: 0 0 6px;
  font-size: 24px;
}

.hint {
  margin: 0 0 28px;
  font-size: 13px;
  color: var(--ink-500);
}

.submit {
  width: 100%;
  margin-top: 8px;
  letter-spacing: 0.3em;
}

.demo {
  margin-top: 26px;
  padding-top: 16px;
  border-top: 1px solid var(--ink-100);
  display: flex;
  gap: 16px;
  align-items: flex-start;
  font-size: 12px;
  color: var(--ink-500);
}

.demo-label {
  white-space: nowrap;
  padding-top: 1px;
}

.demo-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.demo-list .mono {
  color: var(--ink-700);
}

@media (max-width: 900px) {
  .login {
    grid-template-columns: 1fr;
  }
  .visual {
    display: none;
  }
}
</style>
