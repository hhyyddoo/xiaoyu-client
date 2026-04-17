<template>
  <view class="login-container">
    <view class="logo-box">
      <view class="logo-circle">
        <text class="logo-text">鱼</text>
      </view>
      <text class="app-name">小鱼记账</text>
    </view>

    <view class="form-box">
      <view class="input-item">
        <text class="label">账号</text>
        <input class="input" type="text" v-model="form.username" placeholder="请输入用户名" placeholder-class="ph-style" />
      </view>
      
      <view class="input-item">
        <text class="label">密码</text>
        <input class="input" type="password" v-model="form.password" placeholder="请输入密码" placeholder-class="ph-style" />
      </view>
      
      <button class="submit-btn" @click="handleSubmit">{{ isLogin ? '登 录' : '注 册' }}</button>
      
      <view class="switch-mode" @click="toggleMode">
        <text>{{ isLogin ? '没有账号？去注册' : '已有账号？去登录' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { login, register } from '@/api/auth.js'
import { TOKEN_KEY } from '@/utils/request.js'
import { useLedgerStore } from '@/store/ledger.js'
import { getDefaultLedger, getLedgers } from '@/api/ledger.js'

const isLogin = ref(true)
const ledgerStore = useLedgerStore()

const form = reactive({
  username: '',
  password: ''
})

const toggleMode = () => {
  isLogin.value = !isLogin.value
}

const handleSubmit = async () => {
  if (!form.username || !form.password) {
    uni.showToast({ title: '请填写账号与密码', icon: 'none' })
    return
  }

  uni.showLoading({ title: '加载中...' })
  try {
    if (isLogin.value) {
      const res = await login(form)
      const token = typeof res.data === 'string' ? res.data : res.data?.tokenValue
      if (!token) {
        uni.showToast({ title: '登录失败，请稍后重试', icon: 'none' })
        return
      }
      // 保存 token
      uni.setStorageSync(TOKEN_KEY, token)
      
      // 登录成功后，尝试获取用户默认账本或列表同步初始化 Pinia
      await initUserLedger()

      uni.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        uni.reLaunch({ url: '/pages/index/index' })
      }, 500)
    } else {
      await register(form)
      uni.showToast({ title: '注册成功，请登录', icon: 'success' })
      isLogin.value = true
    }
  } catch (err) {
    // request.js 里已经抛出 toast
    console.error(err)
  } finally {
    uni.hideLoading()
  }
}

// 登录后初始化账本环境
const initUserLedger = async () => {
  try {
    const res = await getDefaultLedger()
    if (res.data) {
      ledgerStore.setLedgerId(res.data.id)
    } else {
      // 没有任何账本，获取列表兜底
      const listRes = await getLedgers()
      if (listRes.data && listRes.data.length > 0) {
        ledgerStore.setLedgerId(listRes.data[0].id)
      } else {
        // 后端可能没建默认账本，前端强制不管，先切首页
      }
    }
  } catch (e) {
    console.error("初始化账本失败", e)
  }
}
</script>

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  background-color: #ffffff;
  padding: 40px;
  display: flex;
  flex-direction: column;
}

.logo-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 60px;
  margin-bottom: 60px;

  .logo-circle {
    width: 80px;
    height: 80px;
    background-color: #ffda44;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    box-shadow: 0 4px 10px rgba(255, 218, 68, 0.4);

    .logo-text {
      font-size: 36px;
      font-weight: bold;
      color: #333;
    }
  }

  .app-name {
    margin-top: 15px;
    font-size: 20px;
    font-weight: bold;
    color: #333;
    letter-spacing: 2px;
  }
}

.form-box {
  flex: 1;

  .input-item {
    display: flex;
    align-items: center;
    border-bottom: 1px solid #f0f0f0;
    padding: 15px 0;
    margin-bottom: 10px;

    .label {
      width: 60px;
      font-size: 16px;
      color: #333;
    }

    .input {
      flex: 1;
      font-size: 16px;
      color: #333;
    }
  }
  
  .submit-btn {
    margin-top: 40px;
    background-color: #ffda44;
    color: #333;
    border-radius: 25px;
    font-size: 16px;
    font-weight: bold;
    height: 50px;
    line-height: 50px;
    
    &::after {
      border: none;
    }
    
    &:active {
      opacity: 0.8;
    }
  }

  .switch-mode {
    margin-top: 20px;
    text-align: center;
    font-size: 14px;
    color: #666;
    padding: 10px;
  }
}
</style>
