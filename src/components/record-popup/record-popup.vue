<template>
  <view class="popup-wrapper" v-if="visible">
    <view class="mask" @click="requestClose"></view>
    <view class="popup-content" :class="{ 'show': contentVisible }">
      <!-- 顶部状态栏及分类切换区 -->
      <view class="header-box">
        <view class="actions">
          <text class="close-btn" @click="requestClose">取消</text>
        </view>
        <view class="type-segment">
          <view class="segment-item" :class="{ 'active': recordType === 1 }" @click="switchType(1)">支出</view>
          <view class="segment-item" :class="{ 'active': recordType === 2 }" @click="switchType(2)">收入</view>
        </view>
        <view class="actions"></view> <!-- 占位符居中 -->
      </view>

      <!-- 分类图标展示区 (网格) -->
      <scroll-view scroll-y class="category-scrollView">
        <view v-if="isCategoryLoading" class="category-empty">分类加载中...</view>
        <view v-else-if="categories.length === 0" class="category-empty">当前无分类，请先到“我的-分类管理”新增</view>
        <view v-else class="category-grid">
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

      <!-- 底部键盘面板 -->
      <view class="keyboard-panel">
        <view class="input-display">
          <view class="info-line">
            <text class="remark-icon">备注:</text>
            <input class="remark-input" type="text" maxlength="30" v-model="remark" placeholder="点击写备注..." />
          </view>
          <view class="amount-line">
            <text class="currency">¥</text>
            <text class="amount-text">{{ amountStr || '0.00' }}</text>
          </view>
        </view>

        <view class="quick-amount-row">
          <view class="quick-amount-btn" v-for="item in quickAmounts" :key="item" @click="selectQuickAmount(item)">
            ¥{{ item }}
          </view>
        </view>

        <view class="keyboard-grid">
          <!-- Row 1 -->
          <view class="key-btn" hover-class="key-hover" @click="inputChar('7')">7</view>
          <view class="key-btn" hover-class="key-hover" @click="inputChar('8')">8</view>
          <view class="key-btn" hover-class="key-hover" @click="inputChar('9')">9</view>
          <view class="key-btn tool-key" hover-class="key-hover" @click="delChar()">删除</view>

          <!-- Row 2 -->
          <view class="key-btn" hover-class="key-hover" @click="inputChar('4')">4</view>
          <view class="key-btn" hover-class="key-hover" @click="inputChar('5')">5</view>
          <view class="key-btn" hover-class="key-hover" @click="inputChar('6')">6</view>
          <view class="key-btn tool-key" hover-class="key-hover" @click="clearChar()">清空</view>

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
              
               <picker class="key-btn tool-key" mode="date" :value="recordDate" @change="onDateChange">
                <view class="date-wrapper">
                  <text class="date-txt" :class="{'selected-date': !isToday}">{{ isToday ? '今天' : recordDate.substring(5) }}</text>
                </view>
              </picker>
            </view>
          </view>

          <!-- Row 3 & 4 右侧合并1列：保存按钮 -->
          <view class="right-col-1">
            <view class="key-btn save-btn" :class="{ 'disabled': isSubmitting || isCategoryLoading || categories.length === 0 }" hover-class="save-hover" @click="submitRecord">
              {{ isSubmitting ? '保存中' : '完成' }}
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getCategoryList } from '@/api/category.js'
import { saveRecord } from '@/api/record.js'
import { useLedgerStore } from '@/store/ledger.js'
import { getLocalDateString } from '@/utils/date.js'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'saved'])

const ledgerStore = useLedgerStore()
const LAST_CATEGORY_KEY_PREFIX = 'lastCategoryId_'
const quickAmounts = [10, 20, 50, 100]

const visible = ref(false)
const contentVisible = ref(false)
const isSubmitting = ref(false)
const isCategoryLoading = ref(false)
let categoryRequestId = 0

const recordType = ref(1) // 1支出 2收入
const categories = ref([])
const currentCategory = ref(null)

const recordDate = ref(getLocalDateString())
const remark = ref('')
const amountStr = ref('')

const isToday = computed(() => recordDate.value === getLocalDateString())
const isFormDirty = computed(() => {
  return Boolean(
    amountStr.value ||
    remark.value.trim() ||
    recordDate.value !== getLocalDateString() ||
    recordType.value !== 1
  )
})

watch(() => props.modelValue, async (val) => {
  if (val) {
    visible.value = true
    setTimeout(() => {
      contentVisible.value = true
    }, 50)
    await resetForm()
    return
  }
  if (visible.value) {
    forceClose()
  }
})

const resetForm = async () => {
  amountStr.value = ''
  remark.value = ''
  recordType.value = 1
  recordDate.value = getLocalDateString()
  await loadCategories()
}

const loadCategories = async () => {
  const requestId = ++categoryRequestId
  isCategoryLoading.value = true
  try {
    const res = await getCategoryList(recordType.value)
    if (requestId !== categoryRequestId) {
      return
    }
    categories.value = res.data || []
    const localCategoryId = Number(uni.getStorageSync(`${LAST_CATEGORY_KEY_PREFIX}${recordType.value}`))
    const localCategory = categories.value.find(item => item.id === localCategoryId)
    currentCategory.value = localCategory || categories.value[0] || null
  } catch (e) {
    if (requestId !== categoryRequestId) {
      return
    }
    console.error(e)
    categories.value = []
    currentCategory.value = null
  } finally {
    if (requestId === categoryRequestId) {
      isCategoryLoading.value = false
    }
  }
}

const forceClose = () => {
  contentVisible.value = false
  setTimeout(() => {
    visible.value = false
    emit('update:modelValue', false)
  }, 300)
}

const requestClose = () => {
  if (isSubmitting.value) {
    return
  }
  if (!isFormDirty.value) {
    forceClose()
    return
  }
  uni.showModal({
    title: '放弃本次记录',
    content: '当前内容尚未保存，确认关闭吗？',
    success: (res) => {
      if (res.confirm) {
        forceClose()
      }
    }
  })
}

const switchType = async (type) => {
  if (recordType.value === type) {
    return
  }
  recordType.value = type
  currentCategory.value = null
  await loadCategories()
}

const selectCategory = (c) => {
  currentCategory.value = c
  uni.setStorageSync(`${LAST_CATEGORY_KEY_PREFIX}${recordType.value}`, c.id)
}

const selectQuickAmount = (amount) => {
  if (isSubmitting.value) {
    return
  }
  amountStr.value = Number(amount).toFixed(2)
}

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
    return
  }
  if (amountStr.value.includes('.')) {
    const parts = amountStr.value.split('.')
    if (parts[1].length >= 2) return
  }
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
  if (isSubmitting.value) {
    return
  }
  if (isCategoryLoading.value) {
    uni.showToast({ title: '分类加载中，请稍后', icon: 'none' })
    return
  }
  if (!amountStr.value || parseFloat(amountStr.value) <= 0) {
    uni.showToast({ title: '请输入正确的金额', icon: 'none' })
    return
  }
  if (!currentCategory.value) {
    uni.showToast({ title: '请先配置分类', icon: 'none' })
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
    isSubmitting.value = true
    uni.setStorageSync(`${LAST_CATEGORY_KEY_PREFIX}${recordType.value}`, currentCategory.value.id)
    uni.showLoading({ title: '保存中' })
    await saveRecord(payload)
    uni.showToast({ title: '记账成功', icon: 'success' })
    ledgerStore.updateFlag++
    emit('saved')
    forceClose()
  } catch (e) {
    console.error(e)
  } finally {
    isSubmitting.value = false
    uni.hideLoading()
  }
}
</script>

<style lang="scss" scoped>
.popup-wrapper {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 9999;
  
  .mask {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background-color: rgba(0, 0, 0, 0.4);
  }
  
  .popup-content {
    position: absolute;
    bottom: 0; left: 0; right: 0;
    height: 85vh; /* 占屏 85% */
    background-color: #F8F8F8;
    border-radius: 16px 16px 0 0;
    display: flex;
    flex-direction: column;
    transform: translateY(100%);
    transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    overflow: hidden;

    &.show {
      transform: translateY(0);
    }
  }
}

.header-box {
  background-color: #ffda44;
  height: 50px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 15px;

  .actions {
    width: 50px;
    font-size: 16px;
    color: #333;
    .close-btn { padding: 5px 0; }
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

  .category-empty {
    margin: 40px 20px;
    padding: 16px 12px;
    text-align: center;
    color: #999;
    font-size: 13px;
    background: #f7f7f7;
    border-radius: 10px;
  }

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
        .c-name { color: #333; font-weight: bold; }
      }
    }
  }
}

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
      .remark-icon { font-size: 14px; color: #666; margin-right: 5px; }
      .remark-input { font-size: 14px; flex: 1; }
    }

    .amount-line {
      display: flex;
      align-items: baseline;
      padding-left: 10px;
      .currency { font-size: 18px; font-weight: bold; color: #333; }
      .amount-text {
        font-size: 32px; font-weight: bold; color: #333;
        margin-left: 5px; font-family: inherit;
      }
    }
  }

  .quick-amount-row {
    display: flex;
    gap: 8px;
    padding: 10px 12px 6px;
    background-color: #fff;

    .quick-amount-btn {
      flex: 1;
      text-align: center;
      padding: 6px 0;
      border-radius: 14px;
      background: #f5f5f5;
      color: #555;
      font-size: 13px;
    }
  }

  .keyboard-grid {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    padding: 5px;
    
    .key-btn {
      width: calc(25% - 4px); height: 50px; margin: 2px;
      background-color: #fff; display: flex; justify-content: center;
      align-items: center; font-size: 20px; color: #333;
      border-radius: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);
      &.tool-key { font-size: 16px; font-weight: bold;}
    }
    .key-hover { background-color: #e5e5e5; }
    .date-wrapper { width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; .date-txt { font-size: 16px; font-weight:bold; color: #333;} .selected-date{ color: #ffda44; font-size:14px; } }
    .left-col-3 { width: calc(75% - 2px); display: flex; flex-direction: column; .key-row { display: flex; width: 100%; .key-btn { width: calc(33.33% - 4px); } } }
    .right-col-1 {
      width: calc(25% - 2px);
      display: flex;
      .save-btn {
        width: calc(100% - 4px);
        height: 104px;
        background-color: #ffda44;
        font-weight: bold;
        &.save-hover { background-color: #e6c53c; }
        &.disabled {
          background-color: #f1d977;
          color: rgba(51, 51, 51, 0.6);
          pointer-events: none;
        }
      }
    }
  }
}
</style>
