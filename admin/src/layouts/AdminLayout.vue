<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-title serif">拾遗</div>
        <div class="brand-sub">广绣数字馆 · 内容管理</div>
        <div class="brand-stamp mono">Ⅶ-20</div>
      </div>

      <el-menu
        :default-active="activePath"
        router
        class="menu"
        background-color="transparent"
        text-color="#cde1e3"
        active-text-color="#e6c88c"
      >
        <el-menu-item v-for="m in menus" :key="m.path" :index="m.path">
          <el-icon><component :is="m.icon" /></el-icon>
          <span>{{ m.label }}</span>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-foot">
        <span class="dot" />
        粤绣（广绣）· 国家级非遗
      </div>
    </aside>

    <div class="main">
      <header class="topbar">
        <div class="crumb">
          <span class="muted">内容管理</span>
          <span class="sep">/</span>
          <span class="current">{{ currentTitle }}</span>
        </div>

        <div class="actions">
          <el-tooltip content="查看移动端（H5）" placement="bottom">
            <el-link href="http://localhost:8080" target="_blank" :underline="false" class="front-link">
              <el-icon><Monitor /></el-icon>
              前台预览
            </el-link>
          </el-tooltip>

          <el-dropdown trigger="click" @command="onCommand">
            <span class="user">
              <span class="avatar">{{ avatarText }}</span>
              <span class="user-meta">
                <span class="user-name">{{ auth.displayName }}</span>
                <span class="user-role">{{ roleText }}</span>
              </span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="settings">账号设置</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useAuthStore } from '../stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const menus = [
  { path: '/dashboard', label: '概览', icon: 'DataBoard' },
  { path: '/items', label: '项目管理', icon: 'Collection' },
  { path: '/media', label: '图集与素材', icon: 'Picture' },
  { path: '/timeline', label: '时间轴', icon: 'Clock' },
  { path: '/craft', label: '工序', icon: 'Scissor' },
  { path: '/inheritors', label: '传承人', icon: 'User' },
  { path: '/articles', label: '文章与讲解', icon: 'Document' },
  { path: '/messages', label: '留言审核', icon: 'ChatDotRound' },
  { path: '/settings', label: '账号设置', icon: 'Setting' },
];

const activePath = computed(() => route.path);
const currentTitle = computed(() => route.meta?.title || '概览');
const avatarText = computed(() => (auth.displayName || '管').slice(0, 1));
const roleText = computed(() => (auth.isAdmin ? '超级管理员' : '内容编辑'));

async function onCommand(cmd) {
  if (cmd === 'settings') {
    router.push('/settings');
    return;
  }
  if (cmd === 'logout') {
    try {
      await ElMessageBox.confirm('退出后需要重新登录，确认退出？', '退出登录', {
        confirmButtonText: '退出',
        cancelButtonText: '取消',
        type: 'warning',
      });
    } catch (e) {
      return;
    }
    await auth.logout();
    ElMessage.success('已退出');
    router.replace('/login');
  }
}
</script>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 216px;
  flex: 0 0 216px;
  background: var(--peacock-600);
  display: flex;
  flex-direction: column;
  color: var(--peacock-100);
}

.brand {
  padding: 24px 20px 18px;
  border-bottom: 1px solid rgba(205, 225, 227, 0.12);
  position: relative;
}

.brand-title {
  font-size: 26px;
  color: #f8f2e4;
  letter-spacing: 0.12em;
}

.brand-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--peacock-200);
  letter-spacing: 0.04em;
}

.brand-stamp {
  position: absolute;
  right: 18px;
  top: 26px;
  font-size: 11px;
  color: var(--gold-200);
  border: 1px solid rgba(230, 200, 140, 0.55);
  padding: 2px 5px;
  border-radius: 2px;
}

.menu {
  border-right: none;
  padding: 10px 8px;
  flex: 1;
  overflow-y: auto;
}

.menu :deep(.el-menu-item) {
  height: 42px;
  line-height: 42px;
  border-radius: 3px;
  margin-bottom: 2px;
  font-size: 14px;
}

.menu :deep(.el-menu-item:hover) {
  background: var(--peacock-700) !important;
}

.menu :deep(.el-menu-item.is-active) {
  background: var(--peacock-800) !important;
  border-left: 2px solid var(--gold-300);
}

.sidebar-foot {
  padding: 14px 20px;
  font-size: 11px;
  color: var(--peacock-300);
  border-top: 1px solid rgba(205, 225, 227, 0.12);
  display: flex;
  align-items: center;
  gap: 8px;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--gold-300);
  display: inline-block;
}

.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--paper-50);
}

.topbar {
  height: 56px;
  flex: 0 0 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
  background: #fff;
  border-bottom: 1px solid var(--ink-100);
}

.crumb {
  font-size: 13px;
  color: var(--ink-500);
  display: flex;
  align-items: center;
  gap: 8px;
}

.crumb .sep {
  color: var(--ink-300);
}

.crumb .current {
  color: var(--ink-900);
}

.actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.front-link {
  font-size: 13px;
  color: var(--peacock-500);
  display: flex;
  align-items: center;
  gap: 4px;
}

.user {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  outline: none;
}

.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--crimson-50);
  color: var(--crimson-600);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-size: 14px;
}

.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.user-name {
  font-size: 13px;
  color: var(--ink-900);
}

.user-role {
  font-size: 11px;
  color: var(--ink-500);
}

.content {
  flex: 1;
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
