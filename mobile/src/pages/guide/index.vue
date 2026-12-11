<template>
  <view class="guide">
    <!-- 视频舞台 -->
    <view class="stage">
      <video
        id="dhVideo"
        class="player"
        :src="videoSrc"
        :poster="poster"
        :controls="true"
        :show-center-play-btn="true"
        :enable-progress-gesture="false"
        object-fit="cover"
        @play="onPlay"
        @pause="onPause"
        @ended="onEnded"
        @timeupdate="onTimeUpdate"
      />
    </view>

    <!-- 播放状态 -->
    <view class="meta">
      <view class="meta-left">
        <text class="meta-title serif">{{ article.title || '一根丝线里的岭南' }}</text>
        <text class="meta-sub">{{ statusText }}</text>
      </view>
      <text class="meta-time mono">{{ mmss(currentTime) }} / {{ mmss(totalDuration) }}</text>
    </view>

    <view class="progress" @tap="onSeekBar">
      <view class="progress-inner" :style="{ width: percent + '%' }" />
    </view>

    <!-- 逐句字幕 -->
    <view class="sub-head">
      <text class="sub-head-label">讲解文稿</text>
      <text class="sub-head-hint">点击任意句可跳转播放</text>
    </view>

    <scroll-view scroll-y class="subs" :scroll-into-view="scrollTarget" :scroll-with-animation="true">
      <view
        v-for="(s, i) in subtitles"
        :id="'sub-' + i"
        :key="i"
        class="sub"
        :class="{ active: i === activeIndex }"
        @tap="seekTo(s.start)"
      >
        <text class="sub-time mono">{{ mmss(s.start) }}</text>
        <view class="sub-body">
          <text class="sub-text">{{ s.text }}</text>
          <view v-if="i === activeIndex" class="sub-bar">
            <view class="sub-bar-inner" :style="{ width: linePercent + '%' }" />
          </view>
        </view>
      </view>
      <view v-if="subtitles.length === 0" class="sub-empty">
        <text class="muted">这篇讲解还没有字幕数据</text>
      </view>
    </scroll-view>

    <view class="note">
      <text class="note-title">关于呈现方式</text>
      <text class="note-text">
        播报视频由 AIGC 生成：讲解员形象与展馆场景为 AI 绘制，镜头运动由图生视频模型生成，旁白由语音合成引擎配音，
        字幕与旁白逐句对齐。虚拟讲解员不对应任何真实人物，仅作课程演示使用。
      </text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

const FALLBACK_VIDEO = '/static/video/guide.mp4';
const FALLBACK_POSTER = '/static/video/guide-poster.jpg';

// 后端不可用时的内置文稿，与视频旁白逐句对齐
const FALLBACK_SUBTITLES = [
  { start: 0.45, end: 4.24, text: '欢迎来到拾遗广绣数字馆，我是阿绣。' },
  { start: 5.62, end: 8.8, text: '我身后的绣片，是广绣的样子。' },
  { start: 10.78, end: 14.46, text: '孔雀尾羽的光泽，靠丝线的反光角度。' },
  { start: 15.95, end: 20.71, text: '钉、垫、拼、缀、铺，一种针法一道光。' },
  { start: 21.12, end: 24.74, text: '慢慢看，一根丝线也能留住岭南的光。' },
];

export default {
  data() {
    return {
      article: {},
      subtitles: [],
      videoSrc: FALLBACK_VIDEO,
      poster: FALLBACK_POSTER,
      currentTime: 0,
      totalDuration: 0,
      activeIndex: -1,
      playing: false,
      seeking: false,
      durationChecked: false,
      ctx: null,
    };
  },
  computed: {
    percent() {
      if (!this.totalDuration) return 0;
      return Math.min(100, (this.currentTime / this.totalDuration) * 100);
    },
    linePercent() {
      const s = this.subtitles[this.activeIndex];
      if (!s) return 0;
      const span = Math.max(0.001, s.end - s.start);
      return Math.min(100, ((this.currentTime - s.start) / span) * 100);
    },
    scrollTarget() {
      return this.activeIndex >= 0 ? `sub-${this.activeIndex}` : '';
    },
    statusText() {
      if (this.playing) return '正在讲解中…';
      if (this.currentTime > 0.2) return '已暂停';
      return '点击播放，听阿绣讲广绣';
    },
  },
  onLoad() {
    this.ctx = uni.createVideoContext('dhVideo', this);
    this.load();
  },
  methods: {
    mmss(sec) {
      const s = Math.max(0, Math.floor(Number(sec) || 0));
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    },
    async load() {
      try {
        const list = await api.articles({ type: 'guide', page: 1, pageSize: 5 });
        const first = (list.list || [])[0];
        if (!first) return;
        const detail = await api.article(first.slug);
        this.article = detail;
        this.subtitles = Array.isArray(detail.subtitle) ? detail.subtitle : [];
        if (detail.videoUrl) this.videoSrc = resolveUrl(detail.videoUrl);
        if (detail.coverUrl) this.poster = resolveUrl(detail.coverUrl);
        if (!this.totalDuration && this.subtitles.length) {
          this.totalDuration = this.subtitles[this.subtitles.length - 1].end || 0;
        }
      } catch (e) {
        // 后端不可用时仍可播放本地视频，字幕使用内置文稿
        this.subtitles = FALLBACK_SUBTITLES;
        this.totalDuration = FALLBACK_SUBTITLES[FALLBACK_SUBTITLES.length - 1].end;
      }
    },
    onPlay() {
      this.playing = true;
    },
    onPause() {
      this.playing = false;
    },
    onEnded() {
      this.playing = false;
      this.currentTime = 0;
      this.activeIndex = -1;
    },
    onTimeUpdate(e) {
      const t = e.detail.currentTime || 0;
      const d = e.detail.duration || 0;
      this.currentTime = t;
      if (d && Math.abs(d - this.totalDuration) > 0.5) {
        this.totalDuration = d;
      }
      // 数据层若仍是旧文稿（与视频时长差距过大），回退到内置时间轴，避免高亮错位
      if (!this.durationChecked && d > 1) {
        this.durationChecked = true;
        const lastEnd = this.subtitles.length
          ? this.subtitles[this.subtitles.length - 1].end
          : 0;
        if (Math.abs(lastEnd - d) > 6) {
          this.subtitles = FALLBACK_SUBTITLES;
        }
      }
      const idx = this.subtitles.findIndex((s) => t >= s.start && t < s.end);
      if (idx !== -1) this.activeIndex = idx;
    },
    seekTo(sec) {
      if (!this.ctx) return;
      this.ctx.seek(Math.max(0, sec - 0.05));
      this.currentTime = sec;
      this.ctx.play();
    },
    onSeekBar(e) {
      if (!this.totalDuration) return;
      const query = uni.createSelectorQuery().in(this);
      query
        .select('.progress')
        .boundingClientRect((rect) => {
          if (!rect || !this.ctx) return;
          const ratio = Math.min(1, Math.max(0, (e.detail.x - rect.left) / rect.width));
          const t = ratio * this.totalDuration;
          this.currentTime = t;
          this.ctx.seek(t);
        })
        .exec();
    },
  },
};


</script>

<style scoped>
.guide {
  padding: 22rpx 36rpx 60rpx;
}

/* 视频舞台 */
.stage {
  position: relative;
  border-radius: 6rpx;
  overflow: hidden;
  background: #1b1814;
  box-shadow: 0 8rpx 28rpx rgba(27, 24, 20, 0.14);
}

.player {
  width: 100%;
  height: 377rpx;
  display: block;
}

/* 状态行 */
.meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: 24rpx;
  gap: 20rpx;
}

.meta-left {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.meta-title {
  font-size: 33rpx;
  color: #1b1814;
}

.meta-sub {
  font-size: 21rpx;
  color: #7c756a;
}

.meta-time {
  font-size: 21rpx;
  color: #a08b6c;
  padding-bottom: 4rpx;
}

.progress {
  margin-top: 16rpx;
  height: 4rpx;
  background: #e7e2d8;
  border-radius: 2rpx;
  overflow: hidden;
}

.progress-inner {
  height: 100%;
  background: #b93b28;
  transition: width 0.2s linear;
}

/* 文稿 */
.sub-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 32rpx;
}

.sub-head-label {
  font-size: 23rpx;
  color: #255256;
  letter-spacing: 0.1em;
}

.sub-head-hint {
  font-size: 19rpx;
  color: #a89f92;
}

.subs {
  height: 470rpx;
  margin-top: 14rpx;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  padding: 8rpx 0;
  box-sizing: border-box;
}

.sub {
  display: flex;
  gap: 16rpx;
  padding: 16rpx 22rpx;
  border-left: 4rpx solid transparent;
}

.sub.active {
  border-left-color: #b93b28;
  background: #fceeeb;
}

.sub-time {
  font-size: 20rpx;
  color: #a08b6c;
  padding-top: 6rpx;
  width: 74rpx;
  flex-shrink: 0;
}

.sub-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.sub-text {
  font-size: 26rpx;
  line-height: 1.7;
  color: #4a443b;
}

.sub.active .sub-text {
  color: #1b1814;
  font-weight: 600;
}

.sub-bar {
  height: 3rpx;
  background: #f0dcd7;
  border-radius: 2rpx;
  overflow: hidden;
}

.sub-bar-inner {
  height: 100%;
  background: #b93b28;
  transition: width 0.2s linear;
}

.sub-empty {
  padding: 70rpx 0;
  text-align: center;
}

.note {
  margin-top: 28rpx;
  padding: 22rpx 24rpx;
  background: #fbf3e2;
  border-left: 3rpx solid #d8ae60;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.note-title {
  font-size: 21rpx;
  color: #ae7b31;
  letter-spacing: 0.08em;
}

.note-text {
  font-size: 21rpx;
  color: #7c756a;
  line-height: 1.8;
}
</style>
