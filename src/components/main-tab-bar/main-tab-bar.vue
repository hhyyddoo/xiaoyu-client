<template>
  <view class="custom-tab-bar">
    <view class="tab-list">
      <!-- 根据重构需求：左边首页，右边我的 -->

      <!-- 首页 (明细) -->
      <view class="tab-item" :class="{ 'active': selected === 0 }" @click="switchTab(0, '/pages/index/index')">
        <image class="tab-icon" :src="selected === 0 ? homeActiveIcon : homeIcon"></image>
        <text class="tab-text">明细</text>
      </view>

      <!-- 中间凸起的大加号按钮 (记账对话框) -->
      <view class="tab-item center-btn-box" @click="handleRecordClick">
        <view class="center-btn">
          <text class="plus-icon">+</text>
        </view>
        <text class="tab-text center-text">记账</text>
      </view>

      <!-- 我的 -->
      <view class="tab-item" :class="{ 'active': selected === 2 }" @click="switchTab(2, '/pages/mine/mine')">
        <image class="tab-icon" :src="selected === 2 ? mineActiveIcon : mineIcon"></image>
        <text class="tab-text">我的</text>
      </view>
    </view>

    <!-- 记账弹窗组件 -->
    <record-popup v-model="showRecordPopup" @saved="handleRecordSaved" />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import RecordPopup from '@/components/record-popup/record-popup.vue'
import { useLedgerStore } from '@/store/ledger.js'

const homeIcon = 'https://img.icons8.com/ios/50/999999/list.png'
const homeActiveIcon = 'https://img.icons8.com/ios-filled/50/ffda44/list.png'
const mineIcon = 'https://img.icons8.com/ios/50/999999/user.png'
const mineActiveIcon = 'https://img.icons8.com/ios-filled/50/ffda44/user.png'

const props = defineProps({
  selected: {
    type: Number,
    default: 0
  }
})

const showRecordPopup = ref(false)
const ledgerStore = useLedgerStore()

const switchTab = (index, url) => {
  if (props.selected !== index) {
    // 废弃原生的 uni.switchTab，使用 reLaunch 以便跨组件渲染而不堆叠
    uni.reLaunch({ url })
  }
}

// 点击中间加号，弹起 record popup
const handleRecordClick = () => {
  if (!ledgerStore.currentLedgerId) {
    uni.showToast({ title: '请先创建账本', icon: 'none' })
    if (props.selected !== 0) {
      uni.reLaunch({ url: '/pages/index/index' })
    }
    return
  }
  showRecordPopup.value = true
}

const handleRecordSaved = () => {
  if (props.selected !== 0) {
    uni.reLaunch({ url: '/pages/index/index' })
  }
}
</script>

<style lang="scss" scoped>
.custom-tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: calc(50px + env(safe-area-inset-bottom));
  background-color: #ffffff;
  box-shadow: 0 -1px 5px rgba(0, 0, 0, 0.05);
  z-index: 999;
  padding-bottom: env(safe-area-inset-bottom);

  .tab-list {
    display: flex;
    justify-content: space-around;
    align-items: center;
    height: 50px;
    position: relative;
  }

  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: #999;

    &.active {
      color: #ffda44; /* 鲨鱼记账特征黄 */
    }

    .tab-icon {
      width: 24px;
      height: 24px;
      margin-bottom: 2px;
    }

    .tab-text {
      font-size: 10px;
    }
  }

  /* 中间凸起大加号 */
  .center-btn-box {
    position: relative;
    top: -15px; /* 向上凸起 */
    flex: 0 0 auto;
    width: 60px;

    .center-btn {
      width: 50px;
      height: 50px;
      background-color: #ffda44; /* 亮黄色背景 */
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      box-shadow: 0 4px 8px rgba(255, 218, 68, 0.4);
      margin: 0 auto;

      .plus-icon {
        font-size: 32px;
        color: #333;
        font-weight: 300;
        line-height: 1;
        margin-top: -4px;
      }
    }

    .center-text {
      margin-top: 4px;
    }
  }
}
</style>
