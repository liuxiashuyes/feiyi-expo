import { createApp } from 'vue';
import { createPinia } from 'pinia';
import {
  ArrowDown,
  ArrowRight,
  ChatDotRound,
  Clock,
  Collection,
  DataBoard,
  Document,
  Lock,
  Monitor,
  Picture,
  Scissor,
  Setting,
  User,
} from '@element-plus/icons-vue';

import 'element-plus/dist/index.css';
import './styles/main.css';

import App from './App.vue';
import router from './router';

const app = createApp(App);

// Element Plus 组件由 unplugin-vue-components 按需注册（见 vite.config.js）。
// 图标不再全量注册 200+ 个，只注册模板与侧栏菜单实际引用的 13 个。
const usedIcons = [
  ArrowDown,
  ArrowRight,
  ChatDotRound,
  Clock,
  Collection,
  DataBoard,
  Document,
  Lock,
  Monitor,
  Picture,
  Scissor,
  Setting,
  User,
];
usedIcons.forEach((icon) => app.component(icon.name, icon));

app.use(createPinia());
app.use(router);
app.mount('#app');
