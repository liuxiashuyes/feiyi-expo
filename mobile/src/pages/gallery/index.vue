<template>
  <view class="gallery">
    <view class="head">
      <text class="head-title serif">展馆</text>
      <text class="head-sub">{{ media.length }} 件 · 图集</text>
    </view>

    <view class="hint">
      <text class="hint-text">点开可看大图。图集为 AIGC 生成的艺术示意，非实物藏品照片；每张均标注「AI」并附授权说明。</text>
    </view>

    <view class="grid">
      <view v-for="(m, i) in media" :key="m.id" class="cell" @tap="preview(i)">
        <image class="cell-img" :src="img(m.url)" mode="aspectFill" />
        <view class="cell-foot">
          <text class="cell-cap">{{ m.caption || '未命名' }}</text>
          <text v-if="m.aiGenerated" class="ai">AI</text>
        </view>
      </view>
    </view>

    <view v-if="!loading && media.length === 0" class="empty">
      <text class="muted">暂无素材</text>
    </view>

    <view class="foot">
      <text class="muted">粤绣（广绣）· Ⅶ-20 · 广州市</text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

export default {
  data() {
    return { media: [], loading: true };
  },
  onLoad() {
    this.load();
  },
  methods: {
    img: resolveUrl,
    async load() {
      try {
        const data = await api.item('guangxiu');
        this.media = data.media || [];
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      } finally {
        this.loading = false;
      }
    },
    preview(index) {
      uni.previewImage({
        current: index,
        urls: this.media.map((m) => resolveUrl(m.url)),
      });
    },
  },
};
</script>

<style scoped>
.gallery {
  padding: 96rpx 40rpx 60rpx;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12rpx 0 8rpx;
}

.head-title {
  font-size: 46rpx;
}

.head-sub {
  font-size: 22rpx;
  color: #7c756a;
  letter-spacing: 0.08em;
}

.hint {
  margin: 18rpx 0 26rpx;
  padding: 18rpx 22rpx;
  background: #fbf3e2;
  border-left: 3rpx solid #d8ae60;
}

.hint-text {
  font-size: 22rpx;
  color: #7c756a;
  line-height: 1.7;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.cell {
  width: 48.5%;
  margin-bottom: 16rpx;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  overflow: hidden;
}

.cell-img {
  width: 100%;
  height: 240rpx;
  background: #f8f2e4;
}

.cell-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 16rpx;
}

.cell-cap {
  font-size: 24rpx;
  color: #4a443b;
  max-width: 240rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai {
  font-size: 18rpx;
  color: #fff;
  background: #9c2e1f;
  padding: 2rpx 8rpx;
  border-radius: 2rpx;
  letter-spacing: 0.06em;
}

.empty {
  padding: 120rpx 0;
  text-align: center;
}

.foot {
  margin-top: 40rpx;
  text-align: center;
}
</style>
