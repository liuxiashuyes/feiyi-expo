<script>
export default {
  onLaunch() {
    // 预热：读取收藏，避免首屏闪烁
    try {
      const raw = uni.getStorageSync('feiyi_favorites');
      this.globalData = { favorites: raw ? JSON.parse(raw) : [] };
    } catch (e) {
      this.globalData = { favorites: [] };
    }
  },
};
</script>

<style>
page {
  --paper-50: #fdfbf5;
  --paper-100: #f8f2e4;
  --paper-200: #efe5d1;
  --paper-300: #dfd1b6;

  --crimson-500: #b93b28;
  --crimson-600: #9c2e1f;
  --crimson-50: #fceeeb;

  --peacock-500: #2f666d;
  --peacock-600: #255256;
  --peacock-100: #cde1e3;

  --gold-500: #ae7b31;
  --gold-300: #d8ae60;
  --gold-200: #e6c88c;

  --ink-900: #1b1814;
  --ink-700: #4a443b;
  --ink-500: #7c756a;
  --ink-300: #b5aea2;

  background: #fdfbf5;
  color: #1b1814;
  font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 28rpx;
  line-height: 1.75;
}

.serif {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', STSong, serif;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
}

.page-pad {
  padding: 0 40rpx;
}

.hairline {
  height: 1px;
  background: #e7e2d8;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 56rpx 0 24rpx;
}

.section-title {
  font-family: 'Noto Serif SC', 'Songti SC', serif;
  font-size: 34rpx;
  font-weight: 600;
  color: #1b1814;
  letter-spacing: 0.04em;
}

.section-more {
  font-size: 24rpx;
  color: #7c756a;
}

.stamp {
  display: inline-block;
  padding: 2rpx 12rpx;
  border: 1px solid #b93b28;
  color: #b93b28;
  font-size: 22rpx;
  font-family: 'JetBrains Mono', Consolas, monospace;
  border-radius: 2rpx;
  letter-spacing: 0.06em;
}

.muted {
  color: #7c756a;
  font-size: 24rpx;
}
</style>
