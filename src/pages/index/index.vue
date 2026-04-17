<template>
  <view class="index-page">
    <scroll-view scroll-y class="main-scroll">
      <view class="hero-wrap">
        <view class="hero-top">
          <view class="hero-title-group">
            <text class="hero-title">记账主页</text>
            <text class="hero-sub">{{ currentMonthLabel }}</text>
          </view>
          <view class="hero-refresh" @click="refreshLedgerInfo">
            <text>刷新</text>
          </view>
        </view>

        <view class="summary-card">
          <view class="summary-head">
            <text class="summary-head-label">本月结余</text>
            <text class="summary-balance" :class="{ negative: Number(monthBalance) < 0 }">
              ¥ {{ monthBalance }}
            </text>
          </view>
          <view class="summary-grid">
            <view class="summary-item">
              <text class="summary-item-label">支出</text>
              <text class="summary-item-value expense">¥ {{ monthExpense }}</text>
            </view>
            <view class="summary-item">
              <text class="summary-item-label">收入</text>
              <text class="summary-item-value income">¥ {{ monthIncome }}</text>
            </view>
            <view class="summary-item">
              <text class="summary-item-label">日均支出</text>
              <text class="summary-item-value">¥ {{ monthDailyExpense }}</text>
            </view>
            <view class="summary-item">
              <text class="summary-item-label">今日收支</text>
              <text class="summary-item-value">+{{ todayIncome }} / -{{ todayExpense }}</text>
            </view>
          </view>
        </view>

        <view class="quick-actions">
          <view class="action-item" @click="goQuickRecord">
            <text class="action-icon">✍️</text>
            <text class="action-name">记一笔</text>
          </view>
          <view class="action-item" @click="goChart">
            <text class="action-icon">📊</text>
            <text class="action-name">看统计</text>
          </view>
          <view class="action-item" @click="goCategoryManage">
            <text class="action-icon">🧩</text>
            <text class="action-name">分类管理</text>
          </view>
        </view>
      </view>

      <view class="section-card ledger-section">
        <view class="section-head">
          <text class="section-title">我的账本</text>
          <text class="section-sub">{{ ledgerList.length }} 个 · 长按删除</text>
        </view>

        <view v-if="ledgerList.length === 0" class="state-box">
          <text class="state-title">还没有账本</text>
          <text class="state-desc">先创建一个账本，再开始记账</text>
          <view class="state-btn" @click="handleAddLedger">
            <text>创建账本</text>
          </view>
        </view>

        <scroll-view v-else scroll-x class="ledger-scroll" :show-scrollbar="false">
          <view class="ledger-track">
            <view
              v-for="(ledger, index) in ledgerList"
              :key="ledger.id"
              class="ledger-card"
              :class="[getLedgerThemeClass(index), { active: ledger.id === ledgerStore.currentLedgerId }]"
              @click="switchLedger(ledger)"
              @longpress="handleLedgerLongPress(ledger)"
            >
              <view class="ledger-card-top">
                <text class="ledger-emoji">{{ getLedgerEmoji(ledger.name, index) }}</text>
                <text class="ledger-tag" v-if="ledger.id === ledgerStore.currentLedgerId">当前账本</text>
                <text class="ledger-tag muted" v-else>点击切换</text>
              </view>
              <text class="ledger-name">{{ ledger.name }}</text>
              <text class="ledger-desc">
                {{ ledger.id === ledgerStore.currentLedgerId ? '正在记录这个账本' : '切换到此账本继续记账' }}
              </text>
            </view>

            <view class="ledger-card add-card" @click="handleAddLedger">
              <view class="add-icon">
                <text>+</text>
              </view>
              <text class="ledger-name">新建账本</text>
              <text class="ledger-desc">支持多个场景分账</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <view class="section-card">
        <view class="section-head">
          <text class="section-title">近期记录</text>
          <text class="section-sub">最近 {{ recentData.length }} 天</text>
        </view>

        <view v-if="isLoadingRecent" class="state-box compact">
          <text class="state-title">加载中...</text>
        </view>

        <view v-else-if="recentData.length === 0" class="state-box compact">
          <text class="state-title">暂无近期记账数据</text>
          <view class="state-btn" @click="goQuickRecord">
            <text>去记一笔</text>
          </view>
        </view>

        <view v-else class="recent-list">
          <view class="day-card" v-for="(dayItem, index) in recentData" :key="`${dayItem.date}-${index}`">
            <view class="day-head">
              <view class="day-left">
                <view class="day-icon" :class="getDayIconClass(dayItem.date)">
                  <text class="day-icon-day">{{ getDayOfMonth(dayItem.date) }}</text>
                  <text class="day-icon-week">{{ getWeekdayText(dayItem.date) }}</text>
                </view>
                <view class="day-meta">
                  <text class="day-date">{{ formatDayLabel(dayItem.date) }}</text>
                  <text class="day-date-sub">{{ getDateSubLabel(dayItem.date) }}</text>
                </view>
              </view>
              <text class="day-summary">
                收 +{{ formatAmount(dayItem.totalIncome) }} / 支 -{{ formatAmount(dayItem.totalExpense) }}
              </text>
            </view>

            <view class="record-row" v-for="record in dayItem.records" :key="record.id" @longpress="handleLongPress(record)">
              <view class="record-icon" :style="{ backgroundColor: getRecordIconBg(record) }">
                <text>{{ getRecordEmoji(record) }}</text>
              </view>
              <view class="record-main">
                <text class="record-category">{{ record.categoryName || '未分类' }}</text>
                <text class="record-remark" v-if="record.remark">{{ record.remark }}</text>
              </view>
              <text class="record-amount" :class="record.type === 2 ? 'income-amount' : 'expense-amount'">
                {{ record.type === 2 ? '+' : '-' }}¥{{ formatAmount(record.amount) }}
              </text>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-space"></view>
    </scroll-view>

    <main-tab-bar :selected="0" />
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { onLoad, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { useLedgerStore } from '@/store/ledger.js'
import { deleteRecord, getMonthRecords } from '@/api/record.js'
import { deleteLedger, getLedgers, saveLedger } from '@/api/ledger.js'
import MainTabBar from '@/components/main-tab-bar/main-tab-bar.vue'
import { getLocalDateString } from '@/utils/date.js'

const ledgerStore = useLedgerStore()

const ledgerList = ref([])
const recentData = ref([])
const monthExpense = ref('0.00')
const monthIncome = ref('0.00')
const monthBalance = ref('0.00')
const isLoadingRecent = ref(false)

const ledgerEmojis = ['📒', '🏠', '🎯', '🌈', '🧳', '🛰️']
const recordVisualMap = [
  { keys: ['餐', '饭', '外卖', '早餐', '午餐', '晚餐'], emoji: '🍜', bg: '#ffb74d' },
  { keys: ['交通', '地铁', '公交', '打车', '油'], emoji: '🚇', bg: '#64b5f6' },
  { keys: ['购物', '服饰', '日用', '淘宝', '京东'], emoji: '🛍️', bg: '#ba68c8' },
  { keys: ['娱乐', '电影', '游戏', '旅游'], emoji: '🎮', bg: '#4db6ac' },
  { keys: ['住房', '房租', '水电', '物业'], emoji: '🏠', bg: '#90a4ae' },
  { keys: ['医疗', '医院', '药'], emoji: '💊', bg: '#ef9a9a' },
  { keys: ['工资', '奖金', '收入'], emoji: '💰', bg: '#81c784' },
  { keys: ['红包', '理财', '投资'], emoji: '🧧', bg: '#66bb6a' }
]

const currentMonthLabel = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月账单`
})

const monthDailyExpense = computed(() => {
  const currentDay = Math.max(1, new Date().getDate())
  return (Number(monthExpense.value || 0) / currentDay).toFixed(2)
})

const todayIncome = computed(() => {
  const today = recentData.value.find(item => item.date === getLocalDateString())
  return formatAmount(today?.totalIncome || 0)
})

const todayExpense = computed(() => {
  const today = recentData.value.find(item => item.date === getLocalDateString())
  return formatAmount(today?.totalExpense || 0)
})

onLoad(() => {
  ledgerStore.initLedgerId()
})

onShow(() => {
  refreshLedgerInfo()
})

onPullDownRefresh(async () => {
  await refreshLedgerInfo()
  uni.stopPullDownRefresh()
})

watch(
  () => ledgerStore.updateFlag,
  () => {
    if (ledgerStore.currentLedgerId) {
      fetchRecentData()
    }
  }
)

const formatAmount = (amount) => Number(amount || 0).toFixed(2)

const parseDate = (dateStr) => {
  if (!dateStr) {
    return null
  }
  const date = new Date(`${String(dateStr).substring(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date
}

const getYesterdayString = () => {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return getLocalDateString(yesterday)
}

const formatDayLabel = (dateStr) => {
  const today = getLocalDateString()
  const yesterday = getYesterdayString()
  if (dateStr === today) {
    return '今天'
  }
  if (dateStr === yesterday) {
    return '昨天'
  }
  const date = parseDate(dateStr)
  if (!date) {
    return String(dateStr || '')
  }
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const getDateSubLabel = (dateStr) => {
  const date = parseDate(dateStr)
  if (!date) {
    return ''
  }
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

const getDayOfMonth = (dateStr) => {
  const date = parseDate(dateStr)
  if (!date) {
    return '--'
  }
  return String(date.getDate()).padStart(2, '0')
}

const getWeekdayText = (dateStr) => {
  const date = parseDate(dateStr)
  if (!date) {
    return '未知'
  }
  const weekList = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return weekList[date.getDay()]
}

const getDayIconClass = (dateStr) => {
  const today = getLocalDateString()
  const yesterday = getYesterdayString()
  if (dateStr === today) {
    return 'today'
  }
  if (dateStr === yesterday) {
    return 'yesterday'
  }
  const date = parseDate(dateStr)
  const seed = date ? date.getDay() : 0
  return `theme-${seed % 4}`
}

const getLedgerThemeClass = (index) => `theme-${index % 4}`

const getLedgerEmoji = (name, index) => {
  const firstChar = String(name || '').substring(0, 1)
  if (firstChar) {
    return firstChar
  }
  return ledgerEmojis[index % ledgerEmojis.length]
}

const resolveRecordVisual = (record) => {
  const categoryName = String(record?.categoryName || '')
  const matched = recordVisualMap.find(item => item.keys.some(key => categoryName.includes(key)))
  if (matched) {
    return matched
  }
  if (Number(record?.type) === 2) {
    return { emoji: '💵', bg: '#66bb6a' }
  }
  return { emoji: '🧾', bg: '#78909c' }
}

const getRecordEmoji = (record) => resolveRecordVisual(record).emoji
const getRecordIconBg = (record) => resolveRecordVisual(record).bg

const refreshLedgerInfo = async () => {
  try {
    const res = await getLedgers()
    const list = res.data || []
    ledgerList.value = list

    if (list.length === 0) {
      recentData.value = []
      monthExpense.value = '0.00'
      monthIncome.value = '0.00'
      monthBalance.value = '0.00'
      ledgerStore.clearLedgerState()
      return
    }

    const hasCurrentLedger = list.some(item => item.id === ledgerStore.currentLedgerId)
    if (!ledgerStore.currentLedgerId || !hasCurrentLedger) {
      ledgerStore.setLedgerId(list[0].id)
    }
    await fetchRecentData()
  } catch (e) {
    console.error(e)
  }
}

const fetchRecentData = async () => {
  if (!ledgerStore.currentLedgerId) {
    recentData.value = []
    monthExpense.value = '0.00'
    monthIncome.value = '0.00'
    monthBalance.value = '0.00'
    return
  }

  isLoadingRecent.value = true
  uni.showNavigationBarLoading()
  try {
    const today = new Date()
    const currentRes = await getMonthRecords(
      ledgerStore.currentLedgerId,
      today.getFullYear(),
      today.getMonth() + 1
    )
    const currentDailyRecords = currentRes.data?.dailyRecords || []
    let allDailyRecords = [...currentDailyRecords]

    if (today.getDate() < 7) {
      const previousMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const previousRes = await getMonthRecords(
        ledgerStore.currentLedgerId,
        previousMonth.getFullYear(),
        previousMonth.getMonth() + 1
      )
      const previousDailyRecords = previousRes.data?.dailyRecords || []
      allDailyRecords = [...allDailyRecords, ...previousDailyRecords]
    }

    monthExpense.value = formatAmount(currentRes.data?.monthExpense)
    monthIncome.value = formatAmount(currentRes.data?.monthIncome)
    monthBalance.value = formatAmount(currentRes.data?.monthBalance)

    const sorted = allDailyRecords.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    recentData.value = sorted.slice(0, 7)
  } catch (e) {
    console.error('获取明细失败:', e)
  } finally {
    isLoadingRecent.value = false
    uni.hideNavigationBarLoading()
  }
}

const switchLedger = (ledger) => {
  if (ledgerStore.currentLedgerId === ledger.id) {
    return
  }
  ledgerStore.setLedgerId(ledger.id)
}

const handleAddLedger = () => {
  uni.showModal({
    title: '新建账本',
    editable: true,
    placeholderText: '请输入账本名称（最长10个字）',
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      const ledgerName = (res.content || '').trim()
      if (!ledgerName) {
        uni.showToast({ title: '账本名称不能为空', icon: 'none' })
        return
      }
      if (ledgerName.length > 10) {
        uni.showToast({ title: '名称过长', icon: 'none' })
        return
      }
      if (ledgerList.value.some(item => item.name === ledgerName)) {
        uni.showToast({ title: '账本名称已存在', icon: 'none' })
        return
      }

      try {
        uni.showLoading({ title: '创建中...' })
        await saveLedger({ name: ledgerName })
        uni.showToast({ title: '创建成功', icon: 'success' })
        await refreshLedgerInfo()
      } catch (e) {
        console.error(e)
      } finally {
        uni.hideLoading()
      }
    }
  })
}

const handleLedgerLongPress = (ledger) => {
  uni.showModal({
    title: '删除账本',
    content: `确定要删除账本【${ledger.name}】及其所有记录吗？`,
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      try {
        uni.showLoading({ title: '删除中...' })
        await deleteLedger(ledger.id)
        uni.showToast({ title: '删除成功', icon: 'success' })
        await refreshLedgerInfo()
      } catch (e) {
        console.error(e)
      } finally {
        uni.hideLoading()
      }
    }
  })
}

const handleLongPress = (record) => {
  uni.showModal({
    title: '提示',
    content: `是否删除这条${record.categoryName || ''}记录？`,
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      try {
        await deleteRecord(record.id)
        uni.showToast({ title: '删除成功' })
        await fetchRecentData()
      } catch (e) {
        console.error(e)
      }
    }
  })
}

const goQuickRecord = () => {
  if (!ledgerStore.currentLedgerId) {
    uni.showToast({ title: '请先创建账本', icon: 'none' })
    return
  }
  uni.navigateTo({ url: '/pages/record/record' })
}

const goChart = () => {
  uni.navigateTo({ url: '/pages/chart/chart' })
}

const goCategoryManage = () => {
  uni.navigateTo({ url: '/pages/category/category' })
}
</script>

<style lang="scss" scoped>
.index-page {
  height: 100vh;
  background: radial-gradient(circle at 18% -8%, #ffe97d 0%, #ffe06a 30%, #f6f7fb 31%, #f6f7fb 100%);
}

.main-scroll {
  height: 100%;
  padding: calc(12px + env(safe-area-inset-top)) 14px 0;
  box-sizing: border-box;
}

.hero-wrap {
  margin-bottom: 12px;

  .hero-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;

    .hero-title-group {
      display: flex;
      flex-direction: column;

      .hero-title {
        font-size: 22px;
        font-weight: 700;
        color: #222;
      }

      .hero-sub {
        margin-top: 4px;
        font-size: 12px;
        color: rgba(34, 34, 34, 0.72);
      }
    }

    .hero-refresh {
      padding: 6px 13px;
      border-radius: 15px;
      background: rgba(255, 255, 255, 0.52);
      font-size: 12px;
      color: #2f3643;
      box-shadow: 0 4px 10px rgba(255, 255, 255, 0.35);
    }
  }

  .summary-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 14px;
    box-shadow: 0 10px 24px rgba(16, 31, 61, 0.08);

    .summary-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 12px;

      .summary-head-label {
        font-size: 13px;
        color: #6a6f7b;
      }

      .summary-balance {
        font-size: 28px;
        font-weight: 700;
        color: #1b5e20;

        &.negative {
          color: #c62828;
        }
      }
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;

      .summary-item {
        background: #f7f8fc;
        border-radius: 12px;
        padding: 10px;
        display: flex;
        flex-direction: column;

        .summary-item-label {
          font-size: 12px;
          color: #7a8090;
        }

        .summary-item-value {
          margin-top: 5px;
          font-size: 15px;
          font-weight: 600;
          color: #2f3643;

          &.expense {
            color: #e65100;
          }

          &.income {
            color: #1b5e20;
          }
        }
      }
    }
  }

  .quick-actions {
    margin-top: 10px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;

    .action-item {
      background: #fff;
      border-radius: 12px;
      padding: 12px 8px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 0 8px 16px rgba(17, 24, 39, 0.06);

      .action-icon {
        width: 28px;
        height: 28px;
        line-height: 28px;
        text-align: center;
        border-radius: 50%;
        background: #fff3bc;
        font-size: 17px;
      }

      .action-name {
        margin-top: 6px;
        font-size: 12px;
        color: #434a58;
      }
    }
  }
}

.section-card {
  background: #fff;
  border-radius: 14px;
  padding: 12px;
  margin-bottom: 12px;
  box-shadow: 0 8px 18px rgba(16, 31, 61, 0.06);

  .section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;

    .section-title {
      font-size: 16px;
      font-weight: 700;
      color: #2b3040;
    }

    .section-sub {
      font-size: 12px;
      color: #9097a8;
    }
  }
}

.state-box {
  background: #f6f7fb;
  border-radius: 12px;
  padding: 18px 12px;
  text-align: center;

  &.compact {
    padding: 14px 10px;
  }

  .state-title {
    font-size: 14px;
    color: #6a7080;
  }

  .state-desc {
    margin-top: 4px;
    font-size: 12px;
    color: #9aa1b1;
  }

  .state-btn {
    margin: 10px auto 0;
    width: 110px;
    height: 32px;
    line-height: 32px;
    border-radius: 16px;
    font-size: 13px;
    color: #2f2f2f;
    background: #ffd84b;
  }
}

.ledger-section {
  overflow: hidden;
}

.ledger-scroll {
  width: 100%;
  white-space: nowrap;
}

.ledger-track {
  display: inline-flex;
  padding-bottom: 3px;
}

.ledger-card {
  width: 168px;
  min-height: 104px;
  border-radius: 16px;
  margin-right: 10px;
  padding: 11px 12px;
  box-sizing: border-box;
  border: 1px solid transparent;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 8px 16px rgba(16, 31, 61, 0.06);

  &.theme-0 {
    background: linear-gradient(145deg, #fff8da 0%, #ffe79a 100%);
  }

  &.theme-1 {
    background: linear-gradient(145deg, #e8f7ff 0%, #b5e8ff 100%);
  }

  &.theme-2 {
    background: linear-gradient(145deg, #ecffef 0%, #c9f4d2 100%);
  }

  &.theme-3 {
    background: linear-gradient(145deg, #f7eeff 0%, #e2ccff 100%);
  }

  &.active {
    border-color: rgba(47, 54, 67, 0.38);
    transform: translateY(-2px);
    box-shadow: 0 14px 24px rgba(16, 31, 61, 0.14);
  }

  .ledger-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .ledger-emoji {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    font-weight: 700;
    color: #323a48;
  }

  .ledger-tag {
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 10px;
    color: #4f3e00;
    background: rgba(255, 255, 255, 0.75);

    &.muted {
      color: #586277;
    }
  }

  .ledger-name {
    margin-top: 8px;
    font-size: 15px;
    font-weight: 700;
    color: #2c3344;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ledger-desc {
    margin-top: 4px;
    font-size: 11px;
    color: rgba(44, 51, 68, 0.72);
  }

  &.add-card {
    background: repeating-linear-gradient(
      -45deg,
      #fafbff,
      #fafbff 8px,
      #f3f5fc 8px,
      #f3f5fc 16px
    );
    border: 1px dashed #bec6d7;
    justify-content: center;
    align-items: center;

    .add-icon {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      background: #fff;
      color: #748099;
      font-size: 20px;
      font-weight: 600;
    }

    .ledger-name,
    .ledger-desc {
      text-align: center;
    }
  }
}

.recent-list {
  .day-card {
    background: #f8f9fd;
    border-radius: 14px;
    padding: 10px;
    margin-bottom: 10px;

    .day-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      gap: 8px;

      .day-left {
        display: flex;
        align-items: center;
        min-width: 0;
      }

      .day-icon {
        width: 46px;
        height: 46px;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #fff;
        box-shadow: 0 7px 14px rgba(23, 29, 49, 0.16);

        &.today {
          background: linear-gradient(145deg, #ffad66 0%, #ff7e5f 100%);
        }

        &.yesterday {
          background: linear-gradient(145deg, #6ab8ff 0%, #4f7bff 100%);
        }

        &.theme-0 {
          background: linear-gradient(145deg, #9c89ff 0%, #7f6bff 100%);
        }

        &.theme-1 {
          background: linear-gradient(145deg, #00b0cc 0%, #007f99 100%);
        }

        &.theme-2 {
          background: linear-gradient(145deg, #50c878 0%, #2f9d58 100%);
        }

        &.theme-3 {
          background: linear-gradient(145deg, #f7b267 0%, #f4845f 100%);
        }

        .day-icon-day {
          font-size: 15px;
          line-height: 1;
          font-weight: 700;
        }

        .day-icon-week {
          margin-top: 2px;
          font-size: 10px;
          line-height: 1;
          opacity: 0.92;
        }
      }

      .day-meta {
        margin-left: 10px;
        display: flex;
        flex-direction: column;
        min-width: 0;

        .day-date {
          font-size: 14px;
          font-weight: 700;
          color: #2f3643;
        }

        .day-date-sub {
          margin-top: 2px;
          font-size: 11px;
          color: #7e8596;
        }
      }

      .day-summary {
        font-size: 11px;
        color: #6f778a;
        text-align: right;
      }
    }
  }

  .record-row {
    display: flex;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid #eceff5;

    &:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .record-icon {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      display: flex;
      justify-content: center;
      align-items: center;
      margin-right: 10px;

      text {
        font-size: 18px;
      }
    }

    .record-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;

      .record-category {
        font-size: 14px;
        color: #32384a;
      }

      .record-remark {
        margin-top: 2px;
        font-size: 11px;
        color: #9299ab;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .record-amount {
      font-size: 14px;
      font-weight: 700;

      &.income-amount {
        color: #1b5e20;
      }

      &.expense-amount {
        color: #d84315;
      }
    }
  }
}

.bottom-space {
  height: calc(86px + env(safe-area-inset-bottom));
}
</style>
