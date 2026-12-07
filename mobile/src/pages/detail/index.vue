<template>
  <view class="detail">
    <view v-if="media.length" class="swiper-wrap">
      <swiper class="swiper" :current="current" circular @change="onSwipe">
        <swiper-item v-for="m in media" :key="m.id">
          <image class="slide" :src="img(m.url)" mode="aspectFill" @tap="preview" />
        </swiper-item>
      </swiper>
      <view class="counter mono">{{ current + 1 }} / {{ media.length }}</view>
    </view>

    <view v-else class="loading">
      <text class="muted">加载中…</text>
    </view>

    <view class="body">
      <view class="title-row">
        <text class="title serif">{{ active.caption || item.name }}</text>
        <text class="stamp">{{ item.code }}</text>
      </view>

      <view class="meta">
        <text class="meta-item">{{ item.level }}</text>
        <text class="meta-dot">·</text>
        <text class="meta-item">{{ item.region }}</text>
        <text class="meta-dot">·</text>
        <text class="meta-item">{{ item.batch }}</text>
      </view>

      <view class="actions">
        <text class="act" :class="{ on: isFav }" @tap="toggleFav">{{ isFav ? '★ 已收藏' : '☆ 收藏这件' }}</text>
      </view>

      <view class="license">
        <text class="license-label">素材说明</text>
        <text class="license-text">{{ active.licenseNote || '未登记授权说明' }}</text>
        <text v-if="active.aiGenerated" class="ai-flag">AI 生成 · 示意</text>
      </view>

      <view class="section-head">
        <text class="section-title">工艺要点</text>
        <text class="section-more" @tap="goCraft">全部工序 →</text>
      </view>
      <view class="points">
        <view v-for="s in craft.slice(0, 3)" :key="s.id" class="point">
          <text class="point-no mono">{{ pad(s.stepNo) }}</text>
          <view class="point-body">
            <text class="point-title">{{ s.title }}</text>
            <text class="point-text">{{ s.content }}</text>
          </view>
        </view>
      </view>

      <view class="section-head">
        <text class="section-title">相关传承人</text>
      </view>
      <scroll-view scroll-x class="people" :show-scrollbar="false">
        <view v-for="p in inheritors" :key="p.id" class="person">
          <image class="person-img" :src="img(p.avatarUrl)" mode="aspectFill" />
          <text class="person-name">{{ p.name }}</text>
          <text class="person-level">{{ p.level }}</text>
        </view>
      </scroll-view>

      <view class="listen" @tap="goGuide">
        <view class="listen-left">
          <text class="listen-title serif">听讲解</text>
          <text class="listen-sub">这条绣品的门道，用听更快</text>
        </view>
        <view class="play"><text class="play-icon">▶</text></view>
      </view>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

export default {
  computed: {
    active() {
      return this.media[this.current] || {};
    },
    isFav() {
      return this.favorites.some((f) => f.id === this.mediaId);
    },
  },
  data() {
    return { item: {}, media: [], craft: [], inheritors: [], current: 0, mediaId: null, favorites: [] };
  },
  onLoad(options) {
    this.mediaId = Number(options.id) || null;
    this.load();
  },
  onShow() {
    this.readFav();
  },
  methods: {
    img: resolveUrl,
    readFav() {
      try {
        const raw = uni.getStorageSync('feiyi_favorites');
        this.favorites = raw ? JSON.parse(raw) : [];
      } catch (e) {
        this.favorites = [];
      }
    },
    toggleFav() {
      const m = this.active;
      if (!m || !m.id) return;
      const exists = this.favorites.some((f) => f.id === m.id);
      if (exists) {
        this.favorites = this.favorites.filter((f) => f.id !== m.id);
        uni.showToast({ title: '已取消收藏', icon: 'none' });
      } else {
        this.favorites = [
          ...this.favorites,
          { id: m.id, caption: m.caption || '未命名', url: m.url },
        ];
        uni.showToast({ title: '已收藏', icon: 'none' });
      }
      uni.setStorageSync('feiyi_favorites', JSON.stringify(this.favorites));
    },
    pad(n) {
      return String(n).padStart(2, '0');
    },
    onSwipe(e) {
      this.current = e.detail.current;
    },
    preview() {
      uni.previewImage({ current: this.current, urls: this.media.map((m) => resolveUrl(m.url)) });
    },
    goCraft() {
      uni.navigateTo({ url: '/pages/craft/index' });
    },
    goGuide() {
      uni.navigateTo({ url: '/pages/guide/index' });
    },
    async load() {
      try {
        const data = await api.item('guangxiu');
        this.item = data;
        this.media = data.media || [];
        this.craft = data.craftSteps || [];
        this.inheritors = data.inheritors || [];
        const idx = this.media.findIndex((m) => m.id === this.mediaId);
        this.current = idx >= 0 ? idx : 0;
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      }
    },
  },
};
</script>

<style scoped>
.detail {
  padding-bottom: 60rpx;
}

.swiper-wrap {
  position: relative;
}

.swiper {
  width: 750rpx;
  height: 620rpx;
  background: #f8f2e4;
}

.slide {
  width: 750rpx;
  height: 620rpx;
}

.counter {
  position: absolute;
  right: 28rpx;
  bottom: 24rpx;
  font-size: 20rpx;
  color: #fdfbf5;
  background: rgba(27, 24, 20, 0.55);
  padding: 4rpx 14rpx;
  border-radius: 20rpx;
}

.loading {
  height: 400rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.body {
  padding: 30rpx 40rpx 0;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.title {
  font-size: 42rpx;
  line-height: 1.4;
  flex: 1;
}

.meta {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 14rpx;
}

.meta-item {
  font-size: 22rpx;
  color: #7c756a;
}

.meta-dot {
  color: #b5aea2;
  font-size: 20rpx;
}

.actions {
  margin-top: 20rpx;
}

.act {
  display: inline-block;
  font-size: 23rpx;
  color: #7c756a;
  border: 1px solid #e7e2d8;
  border-radius: 30rpx;
  padding: 6rpx 22rpx;
}

.act.on {
  color: #b93b28;
  border-color: rgba(185, 59, 40, 0.4);
  background: #fceeeb;
}

.license {
  margin-top: 24rpx;
  padding: 18rpx 20rpx;
  background: #f8f2e4;
  border-radius: 4rpx;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.license-label {
  font-size: 20rpx;
  color: #ae7b31;
  letter-spacing: 0.1em;
}

.license-text {
  font-size: 22rpx;
  color: #4a443b;
  line-height: 1.7;
}

.ai-flag {
  align-self: flex-start;
  margin-top: 4rpx;
  font-size: 18rpx;
  color: #fff;
  background: #9c2e1f;
  padding: 2rpx 10rpx;
  border-radius: 2rpx;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 44rpx 0 20rpx;
}

.section-title {
  font-family: 'Noto Serif SC', 'Songti SC', serif;
  font-size: 32rpx;
  font-weight: 600;
}

.section-more {
  font-size: 22rpx;
  color: #7c756a;
}

.point {
  display: flex;
  gap: 16rpx;
  padding: 20rpx 0;
  border-bottom: 1px solid #efe9dc;
}

.point-no {
  font-size: 20rpx;
  color: #b93b28;
  padding-top: 4rpx;
}

.point-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.point-title {
  font-size: 27rpx;
  color: #1b1814;
}

.point-text {
  font-size: 23rpx;
  color: #7c756a;
  line-height: 1.75;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.people {
  white-space: nowrap;
}

.person {
  display: inline-flex;
  flex-direction: column;
  width: 200rpx;
  margin-right: 18rpx;
}

.person-img {
  width: 200rpx;
  height: 240rpx;
  border-radius: 4rpx;
  background: #f8f2e4;
}

.person-name {
  font-size: 26rpx;
  margin-top: 10rpx;
}

.person-level {
  font-size: 20rpx;
  color: #b93b28;
}

.listen {
  margin-top: 48rpx;
  background: #255256;
  border-radius: 4rpx;
  padding: 30rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.listen-left {
  display: flex;
  flex-direction: column;
}

.listen-title {
  color: #fdfbf5;
  font-size: 32rpx;
}

.listen-sub {
  color: #cde1e3;
  font-size: 21rpx;
  margin-top: 4rpx;
}

.play {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #e6c88c;
  display: flex;
  align-items: center;
  justify-content: center;
}

.play-icon {
  color: #255256;
  font-size: 24rpx;
  margin-left: 4rpx;
}
</style>
