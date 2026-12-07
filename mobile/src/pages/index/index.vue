<template>
  <view class="home">
    <view class="top">
      <view class="brand">
        <text class="brand-cn serif">拾遗</text>
        <text class="brand-sub">广绣数字馆</text>
      </view>
      <text class="brand-code mono">Ⅶ-20</text>
    </view>

    <view class="hero">
      <image class="hero-img" :src="cover" mode="aspectFill" />
      <view class="hero-mask" />
      <text class="hero-ai">AI 生成 · 示意</text>
      <view class="hero-text">
        <text class="hero-kicker">国家级非遗 · 2006 第一批</text>
        <text class="hero-title serif">一针一线</text>
        <text class="hero-title serif">绣出岭南</text>
      </view>
    </view>

    <view class="lede page-pad">
      <text class="lede-text">{{ item.summary || '正在加载…' }}</text>
      <view class="lede-meta">
        <text class="stamp">{{ item.code || 'Ⅶ-20' }}</text>
        <text class="muted">{{ item.region || '广东省广州市' }}</text>
      </view>
    </view>

    <view class="entries page-pad">
      <view v-for="e in entries" :key="e.name" class="entry" hover-class="entry-hover" @tap="go(e.route)">
        <text class="entry-no mono">{{ e.no }}</text>
        <text class="entry-name serif">{{ e.name }}</text>
        <text class="entry-desc">{{ e.desc }}</text>
      </view>
    </view>

    <view class="page-pad">
      <view class="section-head">
        <text class="section-title">精选展品</text>
        <text class="section-more" @tap="go('/pages/gallery/index')">全部 {{ media.length }} 件 →</text>
      </view>
    </view>

    <scroll-view scroll-x class="rail" :show-scrollbar="false">
      <view v-for="m in media" :key="m.id" class="rail-item" @tap="openDetail(m)">
        <image class="rail-img" :src="img(m.url)" mode="aspectFill" />
        <text class="rail-cap">{{ m.caption || '未命名' }}</text>
      </view>
      <view class="rail-tail" />
    </scroll-view>

    <view class="page-pad">
      <view class="section-head">
        <text class="section-title">八道工序</text>
        <text class="section-more" @tap="go('/pages/craft/index')">细看 →</text>
      </view>
      <view class="steps">
        <view v-for="s in craft.slice(0, 4)" :key="s.id" class="step">
          <text class="step-no mono">{{ pad(s.stepNo) }}</text>
          <text class="step-name">{{ s.title }}</text>
        </view>
      </view>
    </view>

    <view class="page-pad">
      <view class="listen" hover-class="listen-hover" @tap="go('/pages/guide/index')">
        <view class="listen-left">
          <text class="listen-title serif">听一段讲解</text>
          <text class="listen-sub">立绘 · 语音 · 逐句字幕</text>
        </view>
        <view class="play"><text class="play-icon">▶</text></view>
      </view>
    </view>

    <view class="foot page-pad">
      <text class="foot-line">粤绣（广绣）· 项目序号 319 · 编号 Ⅶ-20</text>
      <text class="foot-line">内容依据中国非物质文化遗产网公开资料整理</text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

export default {
  data() {
    return {
      item: {},
      media: [],
      craft: [],
      entries: [
        { no: '01', name: '图集', desc: '看绣面', route: '/pages/gallery/index' },
        { no: '02', name: '时间轴', desc: '看流变', route: '/pages/timeline/index' },
        { no: '03', name: '讲解', desc: '听门道', route: '/pages/guide/index' },
      ],
    };
  },
  computed: {
    cover() {
      return resolveUrl(this.item.coverUrl || '/uploads/seed/cover.svg');
    },
  },
  onLoad() {
    this.load();
  },
  methods: {
    img: resolveUrl,
    pad(n) {
      return String(n).padStart(2, '0');
    },
    go(url) {
      if (url === '/pages/gallery/index' || url === '/pages/timeline/index') {
        uni.switchTab({ url });
        return;
      }
      uni.navigateTo({ url });
    },
    openDetail(m) {
      uni.navigateTo({ url: `/pages/detail/index?id=${m.id}` });
    },
    async load() {
      try {
        const data = await api.item('guangxiu');
        this.item = data;
        this.media = data.media || [];
        this.craft = data.craftSteps || [];
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      }
    },
  },
};
</script>

<style scoped>
.home {
  padding-bottom: 60rpx;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 90rpx 40rpx 20rpx;
}

.brand {
  display: flex;
  align-items: baseline;
  gap: 14rpx;
}

.brand-cn {
  font-size: 44rpx;
  color: #1b1814;
  letter-spacing: 0.18em;
}

.brand-sub {
  font-size: 22rpx;
  color: #7c756a;
  letter-spacing: 0.1em;
}

.brand-code {
  font-size: 22rpx;
  color: #ae7b31;
  border: 1px solid rgba(174, 123, 49, 0.5);
  padding: 4rpx 10rpx;
  border-radius: 2rpx;
}

.hero {
  position: relative;
  margin: 10rpx 40rpx 0;
  height: 520rpx;
  overflow: hidden;
  border-radius: 4rpx;
}

.hero-img {
  width: 100%;
  height: 100%;
}

.hero-mask {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 60%;
  background: linear-gradient(to top, rgba(27, 24, 20, 0.72), rgba(27, 24, 20, 0));
}

.hero-ai {
  position: absolute;
  right: 20rpx;
  top: 20rpx;
  font-size: 18rpx;
  color: #fdfbf5;
  background: rgba(156, 46, 31, 0.88);
  padding: 2rpx 10rpx;
  border-radius: 2rpx;
  letter-spacing: 0.04em;
}

.hero-text {
  position: absolute;
  left: 32rpx;
  bottom: 30rpx;
  display: flex;
  flex-direction: column;
}

.hero-kicker {
  font-size: 22rpx;
  color: rgba(253, 251, 245, 0.82);
  letter-spacing: 0.16em;
  margin-bottom: 10rpx;
}

.hero-title {
  font-size: 58rpx;
  color: #fdfbf5;
  line-height: 1.28;
  letter-spacing: 0.08em;
}

.lede {
  padding-top: 32rpx;
}

.lede-text {
  font-size: 27rpx;
  line-height: 1.9;
  color: #4a443b;
}

.lede-meta {
  display: flex;
  align-items: center;
  gap: 18rpx;
  margin-top: 18rpx;
}

.entries {
  display: flex;
  gap: 16rpx;
  margin-top: 40rpx;
}

.entry {
  flex: 1;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  padding: 24rpx 20rpx;
  display: flex;
  flex-direction: column;
}

.entry-hover {
  background: #f8f2e4;
}

.entry-no {
  font-size: 20rpx;
  color: #d8ae60;
  letter-spacing: 0.12em;
}

.entry-name {
  font-size: 32rpx;
  margin: 8rpx 0 2rpx;
}

.entry-desc {
  font-size: 22rpx;
  color: #7c756a;
}

.rail {
  white-space: nowrap;
  padding-left: 40rpx;
}

.rail-item {
  display: inline-block;
  width: 300rpx;
  margin-right: 20rpx;
  vertical-align: top;
}

.rail-img {
  width: 300rpx;
  height: 200rpx;
  border-radius: 4rpx;
  background: #f8f2e4;
}

.rail-cap {
  display: block;
  font-size: 24rpx;
  color: #4a443b;
  margin-top: 10rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail-tail {
  display: inline-block;
  width: 20rpx;
}

.steps {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.step {
  width: 48.5%;
  margin-bottom: 16rpx;
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 22rpx 20rpx;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
}

.step-no {
  font-size: 22rpx;
  color: #b93b28;
  border: 1px solid rgba(185, 59, 40, 0.35);
  border-radius: 50%;
  width: 44rpx;
  height: 44rpx;
  text-align: center;
  line-height: 44rpx;
}

.step-name {
  font-size: 27rpx;
}

.listen {
  margin-top: 56rpx;
  background: #255256;
  border-radius: 4rpx;
  padding: 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.listen-hover {
  opacity: 0.92;
}

.listen-left {
  display: flex;
  flex-direction: column;
}

.listen-title {
  color: #fdfbf5;
  font-size: 34rpx;
}

.listen-sub {
  color: #cde1e3;
  font-size: 22rpx;
  margin-top: 6rpx;
  letter-spacing: 0.06em;
}

.play {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #e6c88c;
  display: flex;
  align-items: center;
  justify-content: center;
}

.play-icon {
  color: #255256;
  font-size: 26rpx;
  margin-left: 4rpx;
}

.foot {
  margin-top: 56rpx;
  padding-top: 24rpx;
  border-top: 1px solid #e7e2d8;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.foot-line {
  font-size: 20rpx;
  color: #a08b6c;
  letter-spacing: 0.04em;
}
</style>
