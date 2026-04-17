<template>
  <view class="mine-container">
    <view class="user-header">
      <view class="avatar-box">
        <text class="avatar-text">鱼</text>
      </view>
      <view class="user-info">
        <text class="nickname">{{ username }}</text>
        <text class="slogan">记账，让生活更清晰</text>
      </view>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="handleCategoryManage">
        <image class="menu-icon" src="https://img.icons8.com/ios/50/999999/category.png"></image>
        <text class="menu-text">分类管理</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="handleModifyPassword">
        <image class="menu-icon" src="https://img.icons8.com/ios/50/999999/password.png"></image>
        <text class="menu-text">修改密码</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="handleLogout">
        <image class="menu-icon" src="https://img.icons8.com/ios/50/999999/exit.png"></image>
        <text class="menu-text">退出登录</text>
        <text class="arrow">></text>
      </view>
    </view>

    <!-- 底部导航 -->
    <main-tab-bar :selected="2" />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import MainTabBar from '@/components/main-tab-bar/main-tab-bar.vue'
import { logout } from '@/api/auth.js'
import { useLedgerStore } from '@/store/ledger.js'

const username = ref('小鱼用户')
const ledgerStore = useLedgerStore()

onLoad(() => {
  // 可以从本地存储或状态库获取实际用户名
})

const handleModifyPassword = () => {
  uni.showToast({ title: '密码修改功能开发中', icon: 'none' })
}

const handleCategoryManage = () => {
  uni.navigateTo({ url: '/pages/category/category' })
}

const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          uni.showLoading({ title: '退出中...' })
          await logout()
        } catch (e) {
          console.error(e)
        } finally {
          uni.hideLoading()
          uni.removeStorageSync('satoken')
          ledgerStore.clearLedgerState()
          uni.reLaunch({ url: '/pages/login/login' })
        }
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.mine-container {
  min-height: 100vh;
  background-color: #F8F8F8;
  display: flex;
  flex-direction: column;
}

.user-header {
  background-color: #ffda44;
  padding: 40px 20px 30px;
  padding-top: calc(40px + env(safe-area-inset-top));
  display: flex;
  align-items: center;
  
  .avatar-box {
    width: 60px;
    height: 60px;
    background-color: #fff;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    margin-right: 15px;
    
    .avatar-text {
      font-size: 24px;
      font-weight: bold;
      color: #333;
    }
  }

  .user-info {
    display: flex;
    flex-direction: column;
    
    .nickname {
      font-size: 18px;
      font-weight: bold;
      color: #333;
    }
    .slogan {
      font-size: 12px;
      color: #333;
      margin-top: 5px;
      opacity: 0.8;
    }
  }
}

.menu-list {
  background-color: #fff;
  margin-top: 15px;

  .menu-item {
    display: flex;
    align-items: center;
    padding: 15px 20px;
    border-bottom: 1px solid #f9f9f9;

    &:active {
      background-color: #f0f0f0;
    }

    .menu-icon {
      width: 20px;
      height: 20px;
      margin-right: 15px;
    }
    
    .menu-text {
      flex: 1;
      font-size: 15px;
      color: #333;
    }

    .arrow {
      font-size: 16px;
      color: #ccc;
    }
  }
}
</style>
