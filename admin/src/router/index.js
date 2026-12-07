import { createRouter, createWebHashHistory } from 'vue-router';
import { TOKEN_KEY } from '../api/http';
import AdminLayout from '../layouts/AdminLayout.vue';

const routes = [
  { path: '/login', name: 'login', component: () => import('../views/Login.vue'), meta: { public: true } },
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '概览' } },
      { path: 'items', name: 'items', component: () => import('../views/Items.vue'), meta: { title: '项目管理' } },
      { path: 'media', name: 'media', component: () => import('../views/Media.vue'), meta: { title: '图集与素材' } },
      { path: 'timeline', name: 'timeline', component: () => import('../views/Timeline.vue'), meta: { title: '时间轴' } },
      { path: 'craft', name: 'craft', component: () => import('../views/Craft.vue'), meta: { title: '工序' } },
      { path: 'inheritors', name: 'inheritors', component: () => import('../views/Inheritors.vue'), meta: { title: '传承人' } },
      { path: 'articles', name: 'articles', component: () => import('../views/Articles.vue'), meta: { title: '文章与讲解' } },
      { path: 'messages', name: 'messages', component: () => import('../views/Messages.vue'), meta: { title: '留言审核' } },
      { path: 'settings', name: 'settings', component: () => import('../views/Settings.vue'), meta: { title: '账号设置' } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

router.beforeEach((to) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!to.meta.public && !token) return { name: 'login', query: { redirect: to.fullPath } };
  if (to.name === 'login' && token) return { name: 'dashboard' };
  return true;
});

router.afterEach((to) => {
  const title = to.meta?.title ? `${to.meta.title} · 拾遗` : '拾遗 · 广绣数字馆';
  document.title = title;
});

export default router;
