<template>
  <view class="craft">
    <text class="lede lede-first">广绣的功夫藏在顺序里：先定章法，再上绷张紧，然后才是针。</text>

    <view class="list">
      <view v-for="(s, i) in steps" :key="s.id" class="step">
        <view class="rail">
          <text class="no mono">{{ pad(s.stepNo) }}</text>
          <view v-if="i < steps.length - 1" class="rail-line" />
        </view>

        <view class="content">
          <text class="title serif">{{ s.title }}</text>
          <image v-if="s.imageUrl" class="img" :src="img(s.imageUrl)" mode="aspectFill" />
          <text class="text">{{ s.content }}</text>
        </view>
      </view>
    </view>

    <view class="foot">
      <text class="muted">工序描述依据公开资料整理，具体操作以传承人口述为准。</text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

export default {
  data() {
    return { steps: [] };
  },
  onLoad() {
    this.load();
  },
  methods: {
    img: resolveUrl,
    pad(n) {
      return String(n).padStart(2, '0');
    },
    async load() {
      try {
        const data = await api.item('guangxiu');
        this.steps = data.craftSteps || [];
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      }
    },
  },
};
</script>

<style scoped>
.craft {
  padding: 24rpx 40rpx 60rpx;
}

.lede {
  display: block;
}

.lede-first {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #7c756a;
  line-height: 1.85;
}

.list {
  margin-top: 34rpx;
}

.step {
  display: flex;
  gap: 20rpx;
}

.rail {
  width: 64rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.no {
  width: 56rpx;
  height: 56rpx;
  line-height: 56rpx;
  text-align: center;
  border: 1px solid rgba(185, 59, 40, 0.4);
  color: #b93b28;
  border-radius: 50%;
  font-size: 22rpx;
}

.rail-line {
  flex: 1;
  width: 1px;
  background: #e7e2d8;
  margin: 8rpx 0;
}

.content {
  flex: 1;
  padding-bottom: 40rpx;
  display: flex;
  flex-direction: column;
}

.title {
  font-size: 32rpx;
  margin-top: 8rpx;
}

.img {
  width: 100%;
  height: 300rpx;
  border-radius: 4rpx;
  margin-top: 16rpx;
  background: #f8f2e4;
}

.text {
  margin-top: 12rpx;
  font-size: 25rpx;
  line-height: 1.9;
  color: #4a443b;
}

.foot {
  margin-top: 10rpx;
  padding-top: 20rpx;
  border-top: 1px solid #e7e2d8;
  text-align: center;
}
</style>
