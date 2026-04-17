<template>
  <view class="chart-page">
    <view class="header-area">
      <view class="title-row">
        <text class="title">统计图表</text>
        <view class="month-switch">
          <text class="month-arrow" @click="changeMonth(-1)">‹</text>
          <picker mode="date" fields="month" :value="currentDate" @change="onDateChange">
            <view class="month-value">{{ currentYear }}年{{ currentMonth }}月</view>
          </picker>
          <text class="month-arrow" @click="changeMonth(1)">›</text>
        </view>
      </view>

      <view class="type-tabs">
        <view class="type-item" :class="{ active: currentType === 1 }" @click="switchType(1)">支出</view>
        <view class="type-item" :class="{ active: currentType === 2 }" @click="switchType(2)">收入</view>
      </view>

      <view class="kpi-grid">
        <view class="kpi-item">
          <text class="kpi-label">本月{{ currentType === 1 ? '支出' : '收入' }}</text>
          <text class="kpi-value">¥ {{ totalAmountText }}</text>
        </view>
        <view class="kpi-item">
          <text class="kpi-label">记录天数</text>
          <text class="kpi-value">{{ activeDays }} 天</text>
        </view>
        <view class="kpi-item">
          <text class="kpi-label">最高分类</text>
          <text class="kpi-value">{{ topCategoryName }}</text>
        </view>
      </view>
    </view>

    <view class="mode-tabs">
      <view class="mode-item" :class="{ active: chartMode === 'category' }" @click="switchMode('category')">分类占比</view>
      <view class="mode-item" :class="{ active: chartMode === 'trend' }" @click="switchMode('trend')">收支趋势</view>
    </view>

    <scroll-view scroll-y class="content-scroll">
      <view v-if="isLoading" class="state-card">
        <text class="state-title">加载中...</text>
      </view>

      <view v-else-if="!hasLedger" class="state-card">
        <text class="state-title">请先在首页选择账本</text>
        <view class="state-btn" @click="goIndex">
          <text>去首页</text>
        </view>
      </view>

      <template v-else>
        <template v-if="chartMode === 'category'">
          <view v-if="hasCategoryData" class="chart-card">
            <view class="chart-title-row">
              <text class="chart-title">分类占比</text>
              <text class="chart-note" v-if="isCategoryAggregated">图中仅展示前{{ MAX_RING_SEGMENTS - 1 }}项，其余归入“其他”</text>
            </view>
            <canvas
              canvas-id="categoryCanvas"
              id="categoryCanvas"
              class="chart-canvas category-canvas"
              @touchstart="touchCategory"
              @touchend="touchEndCategory"
            ></canvas>
          </view>

          <view v-if="hasCategoryData" class="rank-card">
            <view class="rank-row" v-for="(item, index) in categoryRankList" :key="`${item.name}-${index}`">
              <view class="rank-left">
                <text class="rank-index">{{ index + 1 }}</text>
                <text class="rank-name">{{ item.name }}</text>
              </view>
              <text class="rank-value">¥ {{ item.value.toFixed(2) }}</text>
            </view>
          </view>

          <view v-if="!hasCategoryData" class="state-card">
            <text class="state-title">当前月份暂无{{ currentType === 1 ? '支出' : '收入' }}分类数据</text>
          </view>
        </template>

        <template v-else>
          <view v-if="hasTrendChartData" class="chart-card">
            <text class="chart-title">收支趋势</text>
            <canvas
              canvas-id="trendCanvas"
              id="trendCanvas"
              class="chart-canvas trend-canvas"
              @touchstart="touchTrend"
            ></canvas>
          </view>

          <view v-if="hasTrendChartData" class="trend-summary">
            <view class="trend-item">
              <text class="trend-label">本月收入</text>
              <text class="trend-value income">¥ {{ monthIncomeTotal }}</text>
            </view>
            <view class="trend-item">
              <text class="trend-label">本月支出</text>
              <text class="trend-value expense">¥ {{ monthExpenseTotal }}</text>
            </view>
            <view class="trend-item">
              <text class="trend-label">本月结余</text>
              <text class="trend-value" :class="{ negative: Number(monthNetTotal) < 0 }">¥ {{ monthNetTotal }}</text>
            </view>
          </view>

          <view v-if="!hasTrendChartData" class="state-card">
            <text class="state-title">当前月份暂无趋势数据</text>
          </view>
        </template>
      </template>

      <view class="bottom-space"></view>
    </scroll-view>

    <main-tab-bar :selected="1" />
  </view>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import uCharts from '@qiun/ucharts'
import { useLedgerStore } from '@/store/ledger.js'
import { getMonthStatistics } from '@/api/record.js'
import MainTabBar from '@/components/main-tab-bar/main-tab-bar.vue'

const MAX_RING_SEGMENTS = 8

const ledgerStore = useLedgerStore()
const chartInstances = {}
let fetchRequestId = 0

const chartMode = ref('category')
const currentType = ref(1)
const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)
const currentDate = ref(`${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}`)
const isLoading = ref(false)

const categorySeries = ref([])
const categoryRankList = ref([])
const categoryTotalAmount = ref(0)
const trendCategories = ref([])
const trendExpense = ref([])
const trendIncome = ref([])

const hasLedger = computed(() => Boolean(ledgerStore.currentLedgerId))

const totalAmountText = computed(() => categoryTotalAmount.value.toFixed(2))

const selectedTrendSeries = computed(() => (currentType.value === 1 ? trendExpense.value : trendIncome.value))

const hasCategoryData = computed(() => categorySeries.value.length > 0 && categoryTotalAmount.value > 0)

const hasTrendChartData = computed(() => {
  return trendExpense.value.some(item => Number(item) > 0) || trendIncome.value.some(item => Number(item) > 0)
})

const activeDays = computed(() => selectedTrendSeries.value.filter(item => Number(item) > 0).length)

const topCategoryName = computed(() => categoryRankList.value[0]?.name || '--')

const monthIncomeTotal = computed(() => {
  const total = trendIncome.value.reduce((sum, item) => sum + Number(item || 0), 0)
  return total.toFixed(2)
})

const monthExpenseTotal = computed(() => {
  const total = trendExpense.value.reduce((sum, item) => sum + Number(item || 0), 0)
  return total.toFixed(2)
})

const monthNetTotal = computed(() => (Number(monthIncomeTotal.value) - Number(monthExpenseTotal.value)).toFixed(2))

const isCategoryAggregated = computed(() => categoryRankList.value.length > MAX_RING_SEGMENTS - 1)

onShow(() => {
  fetchData()
})

watch(
  () => ledgerStore.currentLedgerId,
  () => {
    fetchData()
  }
)

watch(chartMode, () => {
  nextTick(() => {
    renderActiveChart()
  })
})

const onDateChange = (e) => {
  const value = e.detail.value
  const parts = value.split('-')
  currentYear.value = parseInt(parts[0], 10)
  currentMonth.value = parseInt(parts[1], 10)
  currentDate.value = value
  fetchData()
}

const changeMonth = (offset) => {
  const nextDate = new Date(currentYear.value, currentMonth.value - 1 + offset, 1)
  currentYear.value = nextDate.getFullYear()
  currentMonth.value = nextDate.getMonth() + 1
  currentDate.value = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}`
  fetchData()
}

const switchType = (type) => {
  if (currentType.value === type) {
    return
  }
  currentType.value = type
  fetchData()
}

const switchMode = (mode) => {
  if (chartMode.value === mode) {
    return
  }
  chartMode.value = mode
}

const mergeCategoryForRing = (sortedList) => {
  if (sortedList.length <= MAX_RING_SEGMENTS) {
    return sortedList
  }

  const mainList = sortedList.slice(0, MAX_RING_SEGMENTS - 1)
  const restTotal = sortedList
    .slice(MAX_RING_SEGMENTS - 1)
    .reduce((sum, item) => sum + Number(item.value || 0), 0)

  return [
    ...mainList,
    {
      name: '其他',
      value: Number(restTotal.toFixed(2))
    }
  ]
}

const fetchData = async () => {
  const requestId = ++fetchRequestId

  if (!ledgerStore.currentLedgerId) {
    clearAllData()
    return
  }

  isLoading.value = true
  uni.showNavigationBarLoading()
  try {
    const res = await getMonthStatistics(
      ledgerStore.currentLedgerId,
      currentYear.value,
      currentMonth.value,
      currentType.value
    )
    if (requestId !== fetchRequestId) {
      return
    }
    processStatistics(res.data)
    await nextTick()
    renderActiveChart()
  } catch (e) {
    if (requestId !== fetchRequestId) {
      return
    }
    console.error(e)
    clearAllData()
  } finally {
    if (requestId === fetchRequestId) {
      isLoading.value = false
      uni.hideNavigationBarLoading()
    }
  }
}

const processStatistics = (data) => {
  const sortedCategoryList = (data?.categoryCharts || [])
    .map(item => ({
      name: item.name || '未知',
      value: Number(item.value || 0)
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)

  categoryTotalAmount.value = sortedCategoryList.reduce((sum, item) => sum + Number(item.value || 0), 0)
  categorySeries.value = mergeCategoryForRing(sortedCategoryList)
  categoryRankList.value = sortedCategoryList.slice(0, 12)

  const trend = data?.trendChart || {}
  trendCategories.value = (trend.categories || []).map(item => String(item))
  trendExpense.value = (trend.expenseSeries || []).map(item => Number(item || 0))
  trendIncome.value = (trend.incomeSeries || []).map(item => Number(item || 0))
}

const renderActiveChart = () => {
  if (chartMode.value === 'category') {
    drawCategoryChart()
    return
  }
  drawTrendChart()
}

const drawCategoryChart = () => {
  if (!hasCategoryData.value) {
    clearCanvas('categoryCanvas', 'category', uni.upx2px(700), uni.upx2px(360))
    return
  }

  const ctx = uni.createCanvasContext('categoryCanvas')
  chartInstances.category = new uCharts({
    type: 'ring',
    context: ctx,
    width: uni.upx2px(700),
    height: uni.upx2px(360),
    pixelRatio: 1,
    animation: false,
    background: '#FFFFFF',
    color: ['#ffb020', '#00a8c4', '#31b36b', '#ef5350', '#8e5ad7', '#ff7f50', '#3f51b5', '#9aa5b1'],
    padding: [8, 8, 8, 8],
    enableScroll: false,
    dataLabel: false,
    series: [
      {
        data: categorySeries.value.map(item => ({
          name: item.name,
          value: item.value
        }))
      }
    ],
    legend: {
      show: false
    },
    title: {
      name: currentType.value === 1 ? '支出总额' : '收入总额',
      fontSize: 12,
      color: '#7c8498'
    },
    subtitle: {
      name: `¥${totalAmountText.value}`,
      fontSize: 18,
      color: '#2f3643'
    },
    extra: {
      ring: {
        ringWidth: 22,
        activeOpacity: 0.18,
        activeRadius: 4,
        border: false
      }
    }
  })
}

const drawTrendChart = () => {
  if (!hasTrendChartData.value || trendCategories.value.length === 0) {
    clearCanvas('trendCanvas', 'trend', uni.upx2px(700), uni.upx2px(390))
    return
  }

  const ctx = uni.createCanvasContext('trendCanvas')
  chartInstances.trend = new uCharts({
    type: 'line',
    context: ctx,
    width: uni.upx2px(700),
    height: uni.upx2px(390),
    pixelRatio: 1,
    animation: false,
    background: '#FFFFFF',
    color: ['#f97316', '#16a34a'],
    padding: [12, 8, 2, 8],
    enableScroll: false,
    categories: trendCategories.value,
    series: [
      {
        name: '支出',
        data: trendExpense.value
      },
      {
        name: '收入',
        data: trendIncome.value
      }
    ],
    legend: {
      show: true,
      position: 'top'
    },
    xAxis: {
      disableGrid: true,
      itemCount: 5
    },
    yAxis: {
      gridType: 'dash',
      dashLength: 3,
      splitNumber: 4
    },
    extra: {
      line: {
        type: 'straight',
        width: 2,
        activeType: 'hollow'
      }
    }
  })
}

const touchCategory = (e) => {
  const ringChart = chartInstances.category
  if (!ringChart) {
    return
  }
  ringChart.showToolTip(e)
}

const touchEndCategory = (e) => {
  const ringChart = chartInstances.category
  if (!ringChart) {
    return
  }
  ringChart.touchEnd(e)
}

const touchTrend = (e) => {
  const lineChart = chartInstances.trend
  if (!lineChart) {
    return
  }
  lineChart.showToolTip(e)
}

const clearCanvas = (canvasId, instanceKey, width, height) => {
  const ctx = uni.createCanvasContext(canvasId)
  ctx.clearRect(0, 0, width, height)
  ctx.draw()
  delete chartInstances[instanceKey]
}

const clearAllData = () => {
  categorySeries.value = []
  categoryRankList.value = []
  categoryTotalAmount.value = 0
  trendCategories.value = []
  trendExpense.value = []
  trendIncome.value = []
  clearCanvas('categoryCanvas', 'category', uni.upx2px(700), uni.upx2px(360))
  clearCanvas('trendCanvas', 'trend', uni.upx2px(700), uni.upx2px(390))
}

const goIndex = () => {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style lang="scss" scoped>
.chart-page {
  height: 100vh;
  background: #f5f7fb;
  display: flex;
  flex-direction: column;
}

.header-area {
  padding: calc(12px + env(safe-area-inset-top)) 14px 12px;
  background: linear-gradient(180deg, #ffe061 0%, #ffe98e 100%);
  border-radius: 0 0 18px 18px;

  .title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .title {
      font-size: 20px;
      font-weight: 700;
      color: #232323;
    }

    .month-switch {
      display: flex;
      align-items: center;
      gap: 8px;

      .month-arrow {
        width: 22px;
        height: 22px;
        line-height: 22px;
        text-align: center;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.45);
        color: #333;
        font-size: 17px;
      }

      .month-value {
        min-width: 108px;
        text-align: center;
        font-size: 13px;
        color: #2f3643;
      }
    }
  }

  .type-tabs {
    margin-top: 12px;
    display: flex;
    background: rgba(0, 0, 0, 0.1);
    border-radius: 14px;
    padding: 2px;

    .type-item {
      flex: 1;
      height: 30px;
      line-height: 30px;
      text-align: center;
      border-radius: 12px;
      font-size: 13px;
      color: #2f3643;

      &.active {
        background: #2f3643;
        color: #ffe061;
      }
    }
  }

  .kpi-grid {
    margin-top: 10px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;

    .kpi-item {
      background: rgba(255, 255, 255, 0.62);
      border-radius: 10px;
      padding: 8px;
      display: flex;
      flex-direction: column;

      .kpi-label {
        font-size: 11px;
        color: #707887;
      }

      .kpi-value {
        margin-top: 4px;
        font-size: 13px;
        font-weight: 700;
        color: #2f3643;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
  }
}

.mode-tabs {
  margin: 12px 14px 10px;
  background: #fff;
  border-radius: 12px;
  padding: 4px;
  display: flex;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);

  .mode-item {
    flex: 1;
    height: 32px;
    line-height: 32px;
    text-align: center;
    border-radius: 9px;
    font-size: 13px;
    color: #5f6678;

    &.active {
      background: #ffe061;
      color: #2f3643;
      font-weight: 600;
    }
  }
}

.content-scroll {
  flex: 1;
  padding: 0 14px;
  box-sizing: border-box;
}

.chart-card,
.rank-card,
.trend-summary,
.state-card {
  background: #fff;
  border-radius: 14px;
  margin-bottom: 10px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.04);
}

.chart-card {
  padding: 12px;

  .chart-title-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }

  .chart-title {
    font-size: 15px;
    font-weight: 700;
    color: #303848;
  }

  .chart-note {
    font-size: 11px;
    color: #8b93a6;
    text-align: right;
  }

  .chart-canvas {
    width: 100%;
    margin-top: 8px;
  }

  .category-canvas {
    height: 188px;
  }

  .trend-canvas {
    height: 205px;
  }
}

.rank-card {
  padding: 4px 12px;

  .rank-row {
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #edf0f7;

    &:last-child {
      border-bottom: none;
    }

    .rank-left {
      display: flex;
      align-items: center;
      min-width: 0;

      .rank-index {
        width: 20px;
        text-align: center;
        font-size: 12px;
        color: #8d94a5;
      }

      .rank-name {
        margin-left: 8px;
        font-size: 14px;
        color: #313849;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .rank-value {
      font-size: 14px;
      font-weight: 600;
      color: #394152;
    }
  }
}

.trend-summary {
  padding: 8px 12px;

  .trend-item {
    height: 34px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #edf0f7;

    &:last-child {
      border-bottom: none;
    }

    .trend-label {
      font-size: 13px;
      color: #687082;
    }

    .trend-value {
      font-size: 14px;
      font-weight: 700;
      color: #2f3643;

      &.income {
        color: #1b5e20;
      }

      &.expense {
        color: #d84315;
      }

      &.negative {
        color: #c62828;
      }
    }
  }
}

.state-card {
  padding: 16px 12px;
  text-align: center;

  .state-title {
    font-size: 14px;
    color: #6e7587;
  }

  .state-btn {
    margin: 10px auto 0;
    width: 94px;
    height: 32px;
    line-height: 32px;
    border-radius: 16px;
    font-size: 13px;
    color: #2f3643;
    background: #ffe061;
  }
}

.bottom-space {
  height: calc(86px + env(safe-area-inset-bottom));
}
</style>
