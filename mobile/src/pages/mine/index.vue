<template>
  <view class="mine">
    <view class="head">
      <text class="head-title serif">我的</text>
      <text class="head-sub">收藏 · 留言 · 关于</text>
    </view>

    <view class="block">
      <view class="block-head">
        <text class="block-title serif">收藏</text>
        <text class="block-more">{{ favorites.length }} 件</text>
      </view>
      <view v-if="favorites.length === 0" class="empty">
        <text class="muted">还没有收藏。在展品详情页点右上角的「收藏」试试。</text>
      </view>
      <view v-else class="fav-list">
        <view v-for="f in favorites" :key="f.id" class="fav" @tap="openFav(f)">
          <image class="fav-img" :src="img(f.url)" mode="aspectFill" />
          <view class="fav-body">
            <text class="fav-cap">{{ f.caption }}</text>
            <text class="muted">点击回看</text>
          </view>
          <text class="fav-del" @tap.stop="removeFav(f)">×</text>
        </view>
      </view>
    </view>

    <view class="block">
      <view class="block-head">
        <text class="block-title serif">留言板</text>
        <text class="block-more">审核后展示</text>
      </view>

      <view class="form">
        <input v-model="form.nickname" class="input" placeholder="昵称（必填）" maxlength="30" />
        <textarea v-model="form.content" class="textarea" placeholder="想说的话（2–500 字）" maxlength="500" />
        <view class="form-foot">
          <text class="counter mono">{{ form.content.length }}/500</text>
          <button class="submit" :loading="submitting" @tap="submit">提交留言</button>
        </view>
      </view>

      <view class="msg-list">
        <view v-for="m in messages" :key="m.id" class="msg">
          <view class="msg-top">
            <text class="msg-name">{{ m.nickname }}</text>
            <text class="msg-time mono">{{ (m.createdAt || '').slice(0, 10) }}</text>
          </view>
          <text class="msg-text">{{ m.content }}</text>
        </view>
        <view v-if="messages.length === 0" class="empty">
          <text class="muted">还没有公开留言，来做第一个。</text>
        </view>
      </view>
    </view>

    <view class="block">
      <view class="block-head">
        <text class="block-title serif">关于</text>
      </view>

      <view class="kv">
        <text class="k">项目</text>
        <text class="v">粤绣（广绣）· 国家级非遗</text>
      </view>
      <view class="kv">
        <text class="k">编号</text>
        <text class="v mono">Ⅶ-20 · 序号 319 · 2006 第一批</text>
      </view>
      <view class="kv">
        <text class="k">地区</text>
        <text class="v">广东省广州市</text>
      </view>
      <view class="kv">
        <text class="k">保护单位</text>
        <text class="v">广州市文化馆（广州市非物质文化遗产保护中心）</text>
      </view>

      <view class="declare">
        <text class="declare-title">素材与 AI 声明</text>
        <text class="declare-text">
          展品图像当前为程序化生成的占位图形，非实物摄影；凡 AIGC 生成素材，均在图注与列表中标注「AI 生成 · 示意」，并在后台登记来源与授权类型。
        </text>
        <text class="declare-title">开源组件</text>
        <text class="declare-text">
          Vue 3（MIT）、uni-app（Apache-2.0）、Express（MIT）、Element Plus（MIT）、MySQL（GPL v2，社区版）。
        </text>
        <text class="declare-title">内容口径</text>
        <text class="declare-text">
          史料依据中国非物质文化遗产网公开资料整理，不作为学术引用来源。
        </text>
      </view>
    </view>
  </view>
</template>

<script>
import { api, resolveUrl } from '../../api/request';

const FAV_KEY = 'feiyi_favorites';

export default {
  data() {
    return {
      favorites: [],
      messages: [],
      form: { nickname: '', content: '' },
      submitting: false,
    };
  },
  onShow() {
    this.readFav();
    this.loadMessages();
  },
  methods: {
    img: resolveUrl,
    readFav() {
      try {
        const raw = uni.getStorageSync(FAV_KEY);
        this.favorites = raw ? JSON.parse(raw) : [];
      } catch (e) {
        this.favorites = [];
      }
    },
    removeFav(f) {
      this.favorites = this.favorites.filter((x) => x.id !== f.id);
      uni.setStorageSync(FAV_KEY, JSON.stringify(this.favorites));
      uni.showToast({ title: '已取消收藏', icon: 'none' });
    },
    openFav(f) {
      uni.navigateTo({ url: `/pages/detail/index?id=${f.id}` });
    },
    async loadMessages() {
      try {
        const data = await api.messages({ page: 1, pageSize: 20 });
        this.messages = data.list || [];
      } catch (e) {
        // 留言加载失败不阻断页面
      }
    },
    async submit() {
      if (!this.form.nickname.trim()) {
        uni.showToast({ title: '请填写昵称', icon: 'none' });
        return;
      }
      if (this.form.content.trim().length < 2) {
        uni.showToast({ title: '内容太短了', icon: 'none' });
        return;
      }
      if (this.submitting) return;
      this.submitting = true;
      try {
        await api.postMessage({ nickname: this.form.nickname.trim(), content: this.form.content.trim() });
        uni.showToast({ title: '已提交，待审核', icon: 'none' });
        this.form.content = '';
        await this.loadMessages();
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' });
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>

<style scoped>
.mine {
  padding: 96rpx 40rpx 60rpx;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 12rpx;
}

.head-title {
  font-size: 46rpx;
}

.head-sub {
  font-size: 22rpx;
  color: #7c756a;
  letter-spacing: 0.08em;
}

.block {
  margin-top: 40rpx;
  background: #fff;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  padding: 26rpx 24rpx;
}

.block-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.block-title {
  font-size: 32rpx;
}

.block-more {
  font-size: 22rpx;
  color: #7c756a;
}

.empty {
  padding: 20rpx 0;
}

.fav-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.fav {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 12rpx;
  background: #fdfbf5;
  border: 1px solid #efe9dc;
  border-radius: 4rpx;
}

.fav-img {
  width: 120rpx;
  height: 90rpx;
  border-radius: 2rpx;
  background: #f8f2e4;
}

.fav-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.fav-cap {
  font-size: 26rpx;
  color: #1b1814;
}

.fav-del {
  width: 48rpx;
  text-align: center;
  font-size: 32rpx;
  color: #b5aea2;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.input,
.textarea {
  width: 100%;
  background: #fdfbf5;
  border: 1px solid #e7e2d8;
  border-radius: 4rpx;
  padding: 18rpx 20rpx;
  font-size: 26rpx;
  box-sizing: border-box;
}

.textarea {
  height: 180rpx;
  line-height: 1.7;
}

.form-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.counter {
  font-size: 20rpx;
  color: #a08b6c;
}

.submit {
  background: #b93b28;
  color: #fdfbf5;
  font-size: 26rpx;
  border-radius: 4rpx;
  padding: 0 34rpx;
  height: 68rpx;
  line-height: 68rpx;
  margin: 0;
}

.msg-list {
  margin-top: 26rpx;
  border-top: 1px solid #efe9dc;
  padding-top: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.msg-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.msg-name {
  font-size: 25rpx;
  color: #b93b28;
}

.msg-time {
  font-size: 20rpx;
  color: #b5aea2;
}

.msg-text {
  display: block;
  margin-top: 6rpx;
  font-size: 25rpx;
  color: #4a443b;
  line-height: 1.8;
}

.kv {
  display: flex;
  gap: 20rpx;
  padding: 12rpx 0;
  border-bottom: 1px solid #f2ede2;
}

.k {
  width: 120rpx;
  flex-shrink: 0;
  font-size: 23rpx;
  color: #7c756a;
}

.v {
  flex: 1;
  font-size: 24rpx;
  color: #1b1814;
  line-height: 1.7;
}

.declare {
  margin-top: 24rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.declare-title {
  font-size: 21rpx;
  color: #ae7b31;
  letter-spacing: 0.08em;
  margin-top: 10rpx;
}

.declare-text {
  font-size: 22rpx;
  color: #7c756a;
  line-height: 1.85;
}
</style>
