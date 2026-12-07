<template>
  <view class="guide">
    <view class="head">
      <text class="head-desc">语音讲解 · 逐句字幕</text>
      <text class="head-sub mono">{{ mmss(currentTime) }} / {{ mmss(totalDuration) }}</text>
    </view>

    <view class="stage">
      <image class="portrait" :class="{ moving: playing }" :src="portrait" mode="aspectFill" />
      <view class="stage-mask" />
      <view class="stage-text">
        <view class="stage-tags">
          <text class="stage-kicker">{{ modeLabel }}</text>
          <text class="stage-ai">AI 生成 · 示意</text>
        </view>
        <text class="stage-title serif">{{ article.title || '一针一线里的岭南' }}</text>
      </view>
      <view class="stage-play" @tap="toggle">
        <text class="icon">{{ playing ? '❚❚' : '▶' }}</text>
      </view>
    </view>

    <view class="progress-wrap">
      <view class="progress" @tap="onSeek">
        <view class="progress-inner" :style="{ width: percent + '%' }" />
      </view>
      <view class="progress-meta">
        <text class="muted">{{ currentSubtitle ? currentSubtitle.text : '点播放，跟着字幕听' }}</text>
      </view>
    </view>

    <scroll-view scroll-y class="subs" :scroll-into-view="scrollTarget" :scroll-with-animation="true">
      <view v-for="(s, i) in subtitles" :id="'sub-' + i" :key="i" class="sub" :class="{ active: i === activeIndex }">
        <text class="sub-time mono">{{ mmss(s.start) }}</text>
        <text class="sub-text">{{ s.text }}</text>
      </view>
      <view v-if="subtitles.length === 0" class="sub-empty">
        <text class="muted">这篇讲解还没有字幕数据</text>
      </view>
    </scroll-view>

    <view class="note">
      <text class="note-title">关于呈现方式</text>
      <text class="note-text">
        {{ noteText }}
      </text>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

const PREVIEW_STEP = 0.2;

export default {
  data() {
    return {
      article: {},
      subtitles: [],
      portrait: resolveUrl('/uploads/ai/figure.webp'),
      audioUrl: '',
      playing: false,
      currentTime: 0,
      audioDuration: 0,
      activeIndex: -1,
      timer: null,
      audio: null,
      previewMode: false,
    };
  },
  computed: {
    totalDuration() {
      if (this.audioDuration) return this.audioDuration;
      if (this.subtitles.length) return this.subtitles[this.subtitles.length - 1].end || 0;
      return 0;
    },
    percent() {
      if (!this.totalDuration) return 0;
      return Math.min(100, (this.currentTime / this.totalDuration) * 100);
    },
    currentSubtitle() {
      return this.activeIndex >= 0 ? this.subtitles[this.activeIndex] : null;
    },
    scrollTarget() {
      return this.activeIndex >= 0 ? `sub-${this.activeIndex}` : '';
    },
    modeLabel() {
      return this.previewMode ? '字幕预览模式 · 音频待生成' : '语音讲解';
    },
    noteText() {
      return this.previewMode
        ? '当前版本尚未接入语音文件，播放按钮按字幕节奏推进，用于验证「立绘 + 逐句高亮」的交互；素材阶段生成 AI 语音后自动切换为真实音轨。'
        : '讲解语音由系统 TTS 合成（Microsoft Huihui），字幕按句切分并与音频对齐；立绘为 AIGC 生成图像，已加可见标识。';
    },
  },
  onLoad() {
    this.load();
  },
  onUnload() {
    this.stop();
    if (this.audio) {
      this.audio.destroy();
      this.audio = null;
    }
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
        this.audioUrl = detail.audioUrl ? resolveUrl(detail.audioUrl) : '';
        this.previewMode = !this.audioUrl;
        if (this.audioUrl) this.setupAudio();
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      }
    },
    setupAudio() {
      const audio = uni.createInnerAudioContext();
      audio.src = this.audioUrl;
      audio.onCanplay(() => {
        this.audioDuration = audio.duration || 0;
      });
      audio.onTimeUpdate(() => {
        this.currentTime = audio.currentTime;
        this.syncSubtitle(audio.currentTime);
      });
      audio.onEnded(() => {
        this.playing = false;
        this.currentTime = 0;
        this.activeIndex = -1;
      });
      this.audio = audio;
    },
    syncSubtitle(t) {
      const idx = this.subtitles.findIndex((s) => t >= s.start && t < s.end);
      if (idx !== -1) this.activeIndex = idx;
    },
    toggle() {
      if (!this.subtitles.length) {
        uni.showToast({ title: '暂无字幕数据', icon: 'none' });
        return;
      }
      if (this.playing) {
        this.stop();
        return;
      }
      this.playing = true;
      if (this.audio) {
        this.audio.play();
        return;
      }
      // 预览模式：按字幕时间轴推进
      this.timer = setInterval(() => {
        this.currentTime += PREVIEW_STEP;
        this.syncSubtitle(this.currentTime);
        if (this.currentTime >= this.totalDuration) {
          this.stop();
          this.currentTime = 0;
          this.activeIndex = -1;
        }
      }, PREVIEW_STEP * 1000);
    },
    stop() {
      this.playing = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.audio) this.audio.pause();
    },
    onSeek(e) {
      if (!this.totalDuration) return;
      const query = uni.createSelectorQuery().in(this);
      query
        .select('.progress')
        .boundingClientRect((rect) => {
          if (!rect) return;
          const ratio = Math.min(1, Math.max(0, (e.detail.x - rect.left) / rect.width));
          const t = ratio * this.totalDuration;
          this.currentTime = t;
          this.syncSubtitle(t);
          if (this.audio) this.audio.seek(t);
        })
        .exec();
    },
  },
};
</script>

<style scoped>
.guide {
  padding: 24rpx 40rpx 60rpx;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 12rpx;
}

.head-desc {
  font-size: 22rpx;
  color: #7c756a;
  letter-spacing: 0.08em;
}

.head-sub {
  font-size: 22rpx;
  color: #7c756a;
}

.stage {
  position: relative;
  margin-top: 26rpx;
  height: 440rpx;
  border-radius: 4rpx;
  overflow: hidden;
  background: #255256;
}

.portrait {
  width: 100%;
  height: 100%;
  opacity: 0.9;
}

.portrait.moving {
  animation: slowzoom 12s ease-in-out infinite alternate;
}

@keyframes slowzoom {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.06);
  }
}

.stage-mask {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 62%;
  background: linear-gradient(to top, rgba(27, 24, 20, 0.78), rgba(27, 24, 20, 0));
}

.stage-text {
  position: absolute;
  left: 28rpx;
  bottom: 28rpx;
  right: 140rpx;
  display: flex;
  flex-direction: column;
}

.stage-tags {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.stage-ai {
  font-size: 18rpx;
  color: #fdfbf5;
  background: rgba(156, 46, 31, 0.9);
  padding: 2rpx 10rpx;
  border-radius: 2rpx;
  letter-spacing: 0.04em;
}

.stage-kicker {
  font-size: 20rpx;
  color: #e6c88c;
  letter-spacing: 0.1em;
  margin-bottom: 8rpx;
}

.stage-title {
  font-size: 40rpx;
  color: #fdfbf5;
  line-height: 1.35;
}

.stage-play {
  position: absolute;
  right: 28rpx;
  bottom: 30rpx;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: #e6c88c;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon {
  color: #255256;
  font-size: 26rpx;
}

.progress-wrap {
  margin-top: 28rpx;
}

.progress {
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

.progress-meta {
  margin-top: 14rpx;
  min-height: 40rpx;
}

.subs {
  height: 520rpx;
  margin-top: 22rpx;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  padding: 10rpx 0;
  box-sizing: border-box;
}

.sub {
  display: flex;
  gap: 16rpx;
  padding: 18rpx 22rpx;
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
  width: 76rpx;
  flex-shrink: 0;
}

.sub-text {
  font-size: 27rpx;
  line-height: 1.75;
  color: #4a443b;
}

.sub.active .sub-text {
  color: #1b1814;
  font-weight: 600;
}

.sub-empty {
  padding: 80rpx 0;
  text-align: center;
}

.note {
  margin-top: 30rpx;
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
  font-size: 22rpx;
  color: #7c756a;
  line-height: 1.8;
}
</style>
