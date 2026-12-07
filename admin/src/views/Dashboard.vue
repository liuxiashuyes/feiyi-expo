<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">概览</h1>
        <p class="page-desc">馆藏内容、素材合规与留言待办的当日快照。</p>
      </div>
      <el-button :icon="Refresh" :loading="loading" @click="loadAll">刷新</el-button>
    </div>

    <div class="stats">
      <div v-for="c in cards" :key="c.label" class="stat">
        <div class="stat-label">{{ c.label }}</div>
        <div class="stat-value mono">{{ c.value }}</div>
        <div class="stat-foot">{{ c.foot }}</div>
      </div>
    </div>

    <div class="grid">
      <section class="panel trend">
        <header class="panel-head">
          <h2 class="panel-title">近 7 天动态</h2>
          <div class="legend">
            <span><i class="swatch crimson" />留言</span>
            <span><i class="swatch peacock" />新增内容</span>
          </div>
        </header>
        <div v-if="hasTrend" class="chart">
          <div v-for="d in trend" :key="d.date" class="bar-group">
            <div class="bars">
              <div class="bar crimson" :style="{ height: barHeight(d.messages, maxTrend) }" :title="`留言 ${d.messages}`" />
              <div class="bar peacock" :style="{ height: barHeight(d.articles, maxTrend) }" :title="`内容 ${d.articles}`" />
            </div>
            <div class="bar-label mono">{{ d.date.slice(5) }}</div>
          </div>
        </div>
        <div v-else class="chart-empty">
          <div class="empty-mark" />
          <p>近 7 天没有新增留言或内容。</p>
          <span class="muted">发布一篇文章或通过一条留言后，这里会出现趋势。</span>
        </div>
      </section>

      <section class="panel todo">
        <header class="panel-head">
          <h2 class="panel-title">待办</h2>
        </header>
        <ul class="todo-list">
          <li class="todo-item" :class="{ alert: pendingMessages > 0 }" @click="go('/messages')">
            <span class="todo-key">待审留言</span>
            <span class="todo-val mono">{{ pendingMessages }}</span>
            <el-icon><ArrowRight /></el-icon>
          </li>
          <li class="todo-item" :class="{ alert: unlicensedAssets > 0 }" @click="go('/media')">
            <span class="todo-key">未登记授权素材</span>
            <span class="todo-val mono">{{ unlicensedAssets }}</span>
            <el-icon><ArrowRight /></el-icon>
          </li>
          <li class="todo-item" @click="go('/media')">
            <span class="todo-key">AI 生成素材（需可见标识）</span>
            <span class="todo-val mono">{{ aiAssets }}</span>
            <el-icon><ArrowRight /></el-icon>
          </li>
        </ul>

        <div class="quick">
          <div class="quick-title">快捷入口</div>
          <div class="quick-grid">
            <el-button plain @click="go('/items')">编辑项目</el-button>
            <el-button plain @click="go('/media')">上传图集</el-button>
            <el-button plain @click="go('/timeline')">补时间节点</el-button>
            <el-button plain @click="go('/articles')">写讲解稿</el-button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Refresh, ArrowRight } from '@element-plus/icons-vue';
import { statsApi } from '../api/modules';

const router = useRouter();
const loading = ref(false);
const overview = ref({});
const trend = ref([]);

const cards = computed(() => [
  { label: '非遗项目', value: overview.value.items ?? '—', foot: `已发布 ${overview.value.publishedItems ?? 0}` },
  { label: '图集素材', value: overview.value.media ?? '—', foot: `AI 生成 ${overview.value.aiAssets ?? 0}` },
  { label: '文章 / 讲解', value: overview.value.articles ?? '—', foot: `传承人 ${overview.value.inheritors ?? 0} 位` },
  { label: '留言总数', value: overview.value.messages ?? '—', foot: `待审 ${overview.value.pendingMessages ?? 0}` },
]);

const pendingMessages = computed(() => overview.value.pendingMessages ?? 0);
const unlicensedAssets = computed(() => overview.value.unlicensedAssets ?? 0);
const aiAssets = computed(() => overview.value.aiAssets ?? 0);

const maxTrend = computed(() =>
  Math.max(1, ...trend.value.map((d) => Math.max(d.messages, d.articles)))
);
const hasTrend = computed(() => trend.value.some((d) => d.messages > 0 || d.articles > 0));

function barHeight(value, max) {
  return `${Math.max(2, Math.round((value / max) * 100))}%`;
}

function go(path) {
  router.push(path);
}

async function loadAll() {
  loading.value = true;
  try {
    const [o, t] = await Promise.all([statsApi.overview(), statsApi.trend(7)]);
    overview.value = o;
    trend.value = t;
  } finally {
    loading.value = false;
  }
}

onMounted(loadAll);
</script>

<style scoped>
.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat {
  background: #fff;
  border: 1px solid var(--ink-100);
  border-radius: var(--radius-md);
  padding: 18px 20px 16px;
  box-shadow: var(--shadow-1);
}

.stat-label {
  font-size: 12px;
  color: var(--ink-500);
  letter-spacing: 0.04em;
}

.stat-value {
  font-size: 30px;
  line-height: 1.2;
  margin: 8px 0 4px;
  color: var(--ink-900);
}

.stat-foot {
  font-size: 12px;
  color: var(--ink-500);
}

.grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 16px;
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

.legend {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: var(--ink-500);
}

.legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.swatch {
  width: 8px;
  height: 8px;
  border-radius: 1px;
  display: inline-block;
}

.swatch.crimson {
  background: var(--crimson-500);
}

.swatch.peacock {
  background: var(--peacock-500);
}

.chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
  height: 200px;
  padding: 22px 20px 16px;
}

.bar-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.bars {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}

.bar {
  width: 12px;
  min-height: 2px;
  border-radius: 1px 1px 0 0;
  transition: height 0.3s ease;
}

.bar.crimson {
  background: var(--crimson-500);
}

.bar.peacock {
  background: var(--peacock-500);
}

.bar-label {
  margin-top: 8px;
  font-size: 11px;
  color: var(--ink-500);
}

.chart-empty {
  height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}

.empty-mark {
  width: 44px;
  height: 3px;
  background: var(--ink-100);
  margin-bottom: 8px;
  position: relative;
}

.empty-mark::before,
.empty-mark::after {
  content: '';
  position: absolute;
  top: 0;
  width: 3px;
  height: 14px;
  background: var(--ink-100);
  top: -6px;
}

.empty-mark::before {
  left: 0;
}

.empty-mark::after {
  right: 0;
}

.chart-empty p {
  margin: 0;
  font-size: 13px;
  color: var(--ink-700);
}

.todo-list {
  list-style: none;
  margin: 0;
  padding: 6px 0;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 20px;
  cursor: pointer;
  border-bottom: 1px solid var(--paper-100);
  font-size: 13px;
  color: var(--ink-700);
}

.todo-item:hover {
  background: var(--paper-50);
}

.todo-item.alert .todo-val {
  color: var(--crimson-600);
  font-weight: 600;
}

.todo-key {
  flex: 1;
}

.todo-val {
  font-size: 15px;
}

.quick {
  padding: 16px 20px 20px;
}

.quick-title {
  font-size: 12px;
  color: var(--ink-500);
  margin-bottom: 10px;
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.quick-grid .el-button {
  margin-left: 0;
  width: 100%;
  outline: none;
  border-color: var(--ink-100);
  color: var(--ink-700);
}

.quick-grid .el-button:hover {
  border-color: var(--crimson-500);
  color: var(--crimson-600);
  background: var(--crimson-50);
}

.quick-grid .el-button:focus-visible {
  outline: none;
  box-shadow: none;
}

@media (max-width: 1180px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
