<template>
  <view class="record-container">
    <!-- 顶部状态栏及分类切换区 -->
    <view class="header-box">
      <view class="actions">
        <!-- 为了跟鲨鱼记账一样点击关闭就回到上一页 -->
        <text class="close-btn" @click="goBack">取消</text>
      </view>
      <view class="type-segment">
        <view class="segment-item" :class="{ 'active': recordType === 1 }" @click="switchType(1)">支出</view>
        <view class="segment-item" :class="{ 'active': recordType === 2 }" @click="switchType(2)">收入</view>
      </view>
      <view class="actions"></view> <!-- 占位符居中 -->
    </view>

    <!-- 分类图标展示区 (网格) -->
    <scroll-view scroll-y class="category-scrollView">
      <view class="category-grid">
        <view class="category-item" 
              v-for="c in categories" 
              :key="c.id"
              @click="selectCategory(c)"
              :class="{ 'selected': currentCategory && currentCategory.id === c.id }">
          <view class="icon-circle" :style="getIconStyle(c)">
            <text class="icon-char">{{ c.name.substring(0, 1) }}</text>
          </view>
          <text class="c-name">{{ c.name }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部键盘面板 (紧贴屏幕底部) -->
    <view class="keyboard-panel">
      <!-- 信息提示区，包含备注、金额 -->
      <view class="input-display">
        <view class="info-line">
          <text class="remark-icon">备注:</text>
          <input class="remark-input" type="text" v-model="remark" placeholder="点击写备注..." />
        </view>
        <view class="amount-line">
          <text class="currency">¥</text>
          <text class="amount-text">{{ amountStr || '0.00' }}</text>
        </view>
      </view>

      <!-- 键盘区 4x4 网格 -->
      <view class="keyboard-grid">
        <!-- Row 1 -->
        <view class="key-btn" hover-class="key-hover" @click="inputChar('7')">7</view>
        <view class="key-btn" hover-class="key-hover" @click="inputChar('8')">8</view>
        <view class="key-btn" hover-class="key-hover" @click="inputChar('9')">9</view>
        <picker class="key-btn tool-key" mode="date" :value="recordDate" @change="onDateChange">
          <view class="date-wrapper">
            <text class="date-txt">{{ isToday ? '今天' : recordDate.substring(5) }}</text>
          </view>
        </picker>

        <!-- Row 2 -->
        <view class="key-btn" hover-class="key-hover" @click="inputChar('4')">4</view>
        <view class="key-btn" hover-class="key-hover" @click="inputChar('5')">5</view>
        <view class="key-btn" hover-class="key-hover" @click="inputChar('6')">6</view>
        <view class="key-btn tool-key" hover-class="key-hover" @click="delChar()">删除</view>

        <!-- Row 3 & 4 左侧3列 -->
        <view class="left-col-3">
          <view class="key-row">
            <view class="key-btn" hover-class="key-hover" @click="inputChar('1')">1</view>
            <view class="key-btn" hover-class="key-hover" @click="inputChar('2')">2</view>
            <view class="key-btn" hover-class="key-hover" @click="inputChar('3')">3</view>
          </view>
          <view class="key-row">
            <view class="key-btn" hover-class="key-hover" @click="inputChar('.')">.</view>
            <view class="key-btn" hover-class="key-hover" @click="inputChar('0')">0</view>
            <!-- 隐藏收起键盘按钮，因为鲨鱼记账没有隐藏键盘 -->
            <view class="key-btn tool-key" hover-class="key-hover" @click="clearChar()">清空</view>
          </view>
        </view>

        <!-- Row 3 & 4 右侧合并1列：保存按钮 -->
        <view class="right-col-1">
          <view class="key-btn save-btn" hover-class="save-hover" @click="submitRecord">完成</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getCategoryList } from '@/api/category.js'
import { saveRecord } from '@/api/record.js'
import { useLedgerStore } from '@/store/ledger.js'
import { getLocalDateString } from '@/utils/date.js'

const ledgerStore = useLedgerStore()

const recordType = ref(1) // 1支出 2收入
const categories = ref([])
const currentCategory = ref(null)

// 填入数据
const recordDate = ref(getLocalDateString())
const remark = ref('')
const amountStr = ref('')

const isToday = computed(() => {
  return recordDate.value === getLocalDateString()
})

onLoad(() => {
  loadCategories()
})

const goBack = () => {
  uni.reLaunch({ url: '/pages/index/index' })
}

const switchType = (type) => {
  recordType.value = type
  currentCategory.value = null
  loadCategories()
}

const loadCategories = async () => {
  try {
    const res = await getCategoryList(recordType.value)
    categories.value = res.data || []
    if (categories.value.length > 0) {
      currentCategory.value = categories.value[0]
    }
  } catch (e) {
    console.error(e)
  }
}

const selectCategory = (c) => {
  currentCategory.value = c
}

// 模拟颜色分配
const colorList = ['#F9A825', '#00ACC1', '#43A047', '#E53935', '#8E24AA', '#F4511E', '#3949AB']
const getIconStyle = (c) => {
  const color = colorList[(c.id || 0) % colorList.length]
  const isSelected = currentCategory.value && currentCategory.value.id === c.id
  return {
    backgroundColor: isSelected ? '#ffda44' : '#F0F0F0',
    color: isSelected ? '#333' : color,
    border: isSelected ? 'none' : `1px solid ${color}`
  }
}

// 键盘逻辑
const inputChar = (char) => {
  if (char === '.' && !amountStr.value) {
    amountStr.value = '0.'
    return
  }
  if (amountStr.value === '0' && char !== '.') {
    amountStr.value = char
    return
  }
  if (char === '.' && amountStr.value.includes('.')) {
    return // 防止多个小数点
  }
  // 限制小数点后两位
  if (amountStr.value.includes('.')) {
    const parts = amountStr.value.split('.')
    if (parts[1].length >= 2) return
  }
  
  // 限制最大长度
  if (amountStr.value.length >= 9) return

  amountStr.value += char
}

const delChar = () => {
  if (amountStr.value.length > 0) {
    amountStr.value = amountStr.value.slice(0, -1)
  }
}

const clearChar = () => {
  amountStr.value = ''
}

const onDateChange = (e) => {
  recordDate.value = e.detail.value
}

const submitRecord = async () => {
  if (!amountStr.value || parseFloat(amountStr.value) <= 0) {
    uni.showToast({ title: '请输入正确的金额', icon: 'none' })
    return
  }
  if (!currentCategory.value) {
    uni.showToast({ title: '请选择分类', icon: 'none' })
    return
  }
  if (!ledgerStore.currentLedgerId) {
    uni.showToast({ title: '缺失账本环境，请重新登录', icon: 'none' })
    return
  }

  const payload = {
    ledgerId: ledgerStore.currentLedgerId,
    categoryId: currentCategory.value.id,
    type: recordType.value,
    amount: Number(parseFloat(amountStr.value).toFixed(2)),
    recordDate: recordDate.value,
    remark: remark.value.trim()
  }

  try {
    uni.showLoading({ title: '保存中' })
    await saveRecord(payload)
    uni.hideLoading()
    // 增加全局更新标识
    ledgerStore.updateFlag++
    uni.reLaunch({ url: '/pages/index/index' })
  } catch (e) {
    uni.hideLoading()
  }
}
</script>

<style lang="scss" scoped>
.record-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #F8F8F8;
}

.header-box {
  background-color: #ffda44;
  height: 50px;
  padding-top: env(safe-area-inset-top);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-left: 15px;
  padding-right: 15px;

  .actions {
    width: 50px;
    font-size: 16px;
    color: #333;

    .close-btn {
      padding: 5px 0;
    }
  }

  .type-segment {
    display: flex;
    background: rgba(0,0,0,0.1);
    border-radius: 15px;
    padding: 2px;
    
    .segment-item {
      padding: 4px 20px;
      font-size: 14px;
      color: #333;
      border-radius: 13px;
      transition: all 0.2s;

      &.active {
        background: #333;
        color: #ffda44;
      }
    }
  }
}

.category-scrollView {
  flex: 1;
  background-color: #fff;

  .category-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 15px 0;

    .category-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: 20px;

      .icon-circle {
        width: 45px;
        height: 45px;
        border-radius: 50%;
        display: flex;
        justify-content: center;
        align-items: center;
        background-color: #F0F0F0;
        transition: all 0.2s;

        .icon-char {
          font-size: 20px;
          font-weight: bold;
        }
      }

      .c-name {
        margin-top: 8px;
        font-size: 13px;
        color: #666;
      }

      &.selected {
        .c-name {
          color: #333;
          font-weight: bold;
        }
      }
    }
  }
}

/* 底部键盘区域 */
.keyboard-panel {
  background-color: #f7f7f7;
  padding-bottom: env(safe-area-inset-bottom);
  border-top: 1px solid #eee;

  .input-display {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    background-color: #fff;
    border-bottom: 1px solid #f0f0f0;

    .info-line {
      display: flex;
      align-items: center;
      flex: 1;

      .remark-icon {
        font-size: 14px;
        color: #666;
        margin-right: 5px;
      }

      .remark-input {
        font-size: 14px;
        flex: 1;
      }
    }

    .amount-line {
      display: flex;
      align-items: baseline;
      padding-left: 10px;

      .currency {
        font-size: 18px;
        font-weight: bold;
        color: #333;
      }

      .amount-text {
        font-size: 32px;
        font-weight: bold;
        color: #333;
        margin-left: 5px;
        font-family: inherit;
      }
    }
  }

  .keyboard-grid {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    padding: 5px;
    
    .key-btn {
      width: calc(25% - 4px);
      height: 50px;
      margin: 2px;
      background-color: #fff;
      display: flex;
      justify-content: center;
      align-items: center;
      font-size: 20px;
      color: #333;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.05);
      
      &.tool-key {
        font-size: 16px;
      }
    }

    .key-hover {
      background-color: #e5e5e5;
    }

    .date-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;

      .date-txt {
        font-size: 16px;
      }
    }

    /* 底层两行的特殊排列 */
    .left-col-3 {
      width: calc(75% - 2px);
      display: flex;
      flex-direction: column;

      .key-row {
        display: flex;
        width: 100%;
        
        .key-btn {
          width: calc(33.33% - 4px);
        }
      }
    }

    .right-col-1 {
      width: calc(25% - 2px);
      display: flex;

      .save-btn {
        width: calc(100% - 4px);
        height: 104px; /* 两个按钮的高度加间距 */
        background-color: #ffda44;
        font-weight: bold;

        &.save-hover {
          background-color: #e6c53c;
        }
      }
    }
  }
}
</style>
