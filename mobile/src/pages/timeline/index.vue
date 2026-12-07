<template>
  <view class="timeline">
    <view class="head">
      <text class="head-title serif">时间轴</text>
      <text class="head-sub">唐 · 宋 · 明 · 清 · 今</text>
    </view>

    <text class="lede">沿着年代横向滑动，点一个节点看它发生了什么。</text>

    <scroll-view scroll-x class="track" :show-scrollbar="false">
      <view class="track-inner">
        <view class="line" />
        <view
          v-for="(t, i) in timeline"
          :key="t.id"
          class="node"
          :class="{ active: i === active }"
          @tap="active = i"
        >
          <text class="node-year mono">{{ t.yearLabel }}</text>
          <view class="dot" />
          <text class="node-title">{{ t.title }}</text>
        </view>
      </view>
    </scroll-view>

    <view v-if="current" class="detail">
      <image v-if="current.imageUrl" class="detail-img" :src="img(current.imageUrl)" mode="aspectFill" />
      <view class="detail-body">
        <view class="detail-top">
          <text class="detail-year mono">{{ current.yearLabel }}</text>
          <text class="detail-title serif">{{ current.title }}</text>
        </view>
        <text class="detail-content">{{ current.content }}</text>
        <view class="detail-nav">
          <text class="nav-btn" :class="{ disabled: active === 0 }" @tap="step(-1)">← 上一节点</text>
          <text class="nav-idx mono">{{ active + 1 }} / {{ timeline.length }}</text>
          <text class="nav-btn" :class="{ disabled: active >= timeline.length - 1 }" @tap="step(1)">下一节点 →</text>
        </view>
      </view>
    </view>

    <view class="foot">
      <text class="muted">史料依据：中国非物质文化遗产网 · 项目 Ⅶ-20</text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

export default {
  data() {
    return { timeline: [], active: 0 };
  },
  computed: {
    current() {
      return this.timeline[this.active] || null;
    },
  },
  onLoad() {
    this.load();
  },
  methods: {
    img: resolveUrl,
    step(n) {
      const next = this.active + n;
      if (next < 0 || next >= this.timeline.length) return;
      this.active = next;
    },
    async load() {
      try {
        const data = await api.item('guangxiu');
        this.timeline = data.timeline || [];
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      }
    },
  },
};
</script>

<style scoped>
.timeline {
  padding: 96rpx 0 60rpx;
}

.head,
.lede {
  padding: 0 40rpx;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.head-title {
  font-size: 46rpx;
}

.head-sub {
  font-size: 22rpx;
  color: #7c756a;
  letter-spacing: 0.12em;
}

.lede {
  display: block;
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #7c756a;
  line-height: 1.8;
}

.track {
  margin-top: 40rpx;
  padding: 0 40rpx;
}

.track-inner {
  position: relative;
  display: flex;
  padding: 40rpx 0 10rpx;
}

.line {
  position: absolute;
  left: 0;
  right: 0;
  top: 92rpx;
  height: 1px;
  background: #dfd1b6;
}

.node {
  position: relative;
  width: 200rpx;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.node-year {
  font-size: 22rpx;
  color: #7c756a;
  margin-bottom: 22rpx;
  white-space: nowrap;
}

.dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #dfd1b6;
  border: 2rpx solid #fdfbf5;
  box-sizing: content-box;
}

.node.active .dot {
  background: #b93b28;
  transform: scale(1.35);
}

.node.active .node-year {
  color: #b93b28;
}

.node-title {
  font-size: 22rpx;
  color: #4a443b;
  margin-top: 18rpx;
  text-align: center;
  width: 170rpx;
  line-height: 1.5;
}

.node.active .node-title {
  color: #1b1814;
  font-weight: 600;
}

.detail {
  margin: 30rpx 40rpx 0;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  overflow: hidden;
}

.detail-img {
  width: 100%;
  height: 320rpx;
  background: #f8f2e4;
}

.detail-body {
  padding: 26rpx 24rpx 20rpx;
}

.detail-top {
  display: flex;
  align-items: baseline;
  gap: 16rpx;
}

.detail-year {
  font-size: 22rpx;
  color: #b93b28;
}

.detail-title {
  font-size: 32rpx;
}

.detail-content {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  line-height: 1.9;
  color: #4a443b;
}

.detail-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 26rpx;
  padding-top: 18rpx;
  border-top: 1px solid #e7e2d8;
}

.nav-btn {
  font-size: 24rpx;
  color: #b93b28;
}

.nav-btn.disabled {
  color: #b5aea2;
}

.nav-idx {
  font-size: 22rpx;
  color: #7c756a;
}

.foot {
  margin-top: 40rpx;
  text-align: center;
}
</style>
