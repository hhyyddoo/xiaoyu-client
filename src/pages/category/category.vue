<template>
  <view class="category-page">
    <view class="header-wrap">
      <view class="nav-row">
        <view class="nav-btn" @click="goBack">
          <text>‹</text>
        </view>
        <text class="nav-title">分类管理</text>
        <view class="nav-btn add-mini" @click="handleAdd">
          <text>新增</text>
        </view>
      </view>

      <view class="type-tabs">
        <view class="type-item" :class="{ active: currentType === 1 }" @click="switchType(1)">支出分类</view>
        <view class="type-item" :class="{ active: currentType === 2 }" @click="switchType(2)">收入分类</view>
      </view>

      <view class="meta-row">
        <text class="meta-text">共 {{ categoryList.length }} 项</text>
        <text class="meta-text">可编辑名称，删除前会校验是否有流水</text>
      </view>
    </view>

    <scroll-view scroll-y class="category-scroll">
      <view v-if="isLoading" class="state-card">
        <text class="state-title">加载中...</text>
      </view>

      <view v-else-if="categoryList.length === 0" class="state-card">
        <text class="state-title">暂无分类，点击下方按钮新增</text>
      </view>

      <view v-else class="category-list">
        <view class="category-card" v-for="(item, index) in categoryList" :key="item.id">
          <view class="left-block">
            <view class="icon-badge" :class="`theme-${index % 6}`">
              <text>{{ getCategoryEmoji(item, index) }}</text>
            </view>
            <view class="info-block">
              <text class="name">{{ item.name }}</text>
              <view class="chip-row">
                <text class="info-chip">排序 {{ item.sort || 0 }}</text>
                <text class="info-chip muted">ID {{ item.id }}</text>
              </view>
            </view>
          </view>

          <view class="right-block">
            <text class="op-btn edit" @click="handleEdit(item)">编辑</text>
            <text class="op-btn delete" @click="handleDelete(item)">删除</text>
          </view>
        </view>
      </view>

      <view class="bottom-space"></view>
    </scroll-view>

    <view class="footer">
      <button class="add-btn" @click="handleAdd">+ 新增分类</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { deleteCategory, getCategoryList, saveCategory } from '@/api/category.js'

const currentType = ref(1)
const categoryList = ref([])
const isLoading = ref(false)

const emojiMap = [
  { keys: ['餐', '饭', '外卖'], emoji: '🍜' },
  { keys: ['交通', '地铁', '公交', '打车'], emoji: '🚇' },
  { keys: ['购物', '服饰', '日用'], emoji: '🛍️' },
  { keys: ['娱乐', '电影', '游戏'], emoji: '🎮' },
  { keys: ['居家', '住房', '房租', '水电'], emoji: '🏠' },
  { keys: ['医疗', '药', '医院'], emoji: '💊' },
  { keys: ['工资', '奖金', '收入'], emoji: '💰' },
  { keys: ['红包', '理财', '投资'], emoji: '🧧' }
]

onShow(() => {
  fetchCategoryList()
})

const goBack = () => {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      uni.reLaunch({ url: '/pages/mine/mine' })
    }
  })
}

const switchType = (type) => {
  if (currentType.value === type) {
    return
  }
  currentType.value = type
  fetchCategoryList()
}

const getCategoryEmoji = (item, index) => {
  const categoryName = String(item?.name || '')
  const hit = emojiMap.find(it => it.keys.some(key => categoryName.includes(key)))
  if (hit) {
    return hit.emoji
  }
  if (categoryName) {
    return categoryName.substring(0, 1)
  }
  const backup = ['📁', '🧩', '🧾', '📌', '🪙', '📚']
  return backup[index % backup.length]
}

const fetchCategoryList = async () => {
  isLoading.value = true
  uni.showNavigationBarLoading()
  try {
    const res = await getCategoryList(currentType.value)
    categoryList.value = res.data || []
  } catch (e) {
    console.error(e)
    uni.showToast({ title: e?.msg || '获取分类失败', icon: 'none' })
    categoryList.value = []
  } finally {
    isLoading.value = false
    uni.hideNavigationBarLoading()
  }
}

const handleAdd = () => {
  uni.showModal({
    title: '新增分类',
    editable: true,
    placeholderText: '请输入分类名称',
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      const name = (res.content || '').trim()
      if (!name) {
        uni.showToast({ title: '分类名称不能为空', icon: 'none' })
        return
      }
      if (name.length > 20) {
        uni.showToast({ title: '分类名称最多20字', icon: 'none' })
        return
      }
      await submitSave({
        type: currentType.value,
        name
      })
    }
  })
}

const handleEdit = (item) => {
  uni.showModal({
    title: '编辑分类',
    editable: true,
    content: item.name,
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      const name = (res.content || '').trim()
      if (!name) {
        uni.showToast({ title: '分类名称不能为空', icon: 'none' })
        return
      }
      if (name.length > 20) {
        uni.showToast({ title: '分类名称最多20字', icon: 'none' })
        return
      }
      await submitSave({
        id: item.id,
        type: currentType.value,
        name,
        icon: item.icon || 'default',
        sort: item.sort
      })
    }
  })
}

const handleDelete = (item) => {
  uni.showModal({
    title: '删除分类',
    content: `确认删除分类【${item.name}】吗？`,
    success: async (res) => {
      if (!res.confirm) {
        return
      }
      try {
        uni.showLoading({ title: '删除中...' })
        await deleteCategory(item.id)
        uni.showToast({ title: '删除成功', icon: 'success' })
        await fetchCategoryList()
      } catch (e) {
        console.error(e)
        uni.showToast({ title: e?.msg || '删除失败', icon: 'none' })
      } finally {
        uni.hideLoading()
      }
    }
  })
}

const submitSave = async (payload) => {
  try {
    uni.showLoading({ title: '保存中...' })
    await saveCategory(payload)
    uni.showToast({ title: '保存成功', icon: 'success' })
    await fetchCategoryList()
  } catch (e) {
    console.error(e)
    uni.showToast({ title: e?.msg || '保存失败', icon: 'none' })
  } finally {
    uni.hideLoading()
  }
}
</script>

<style scoped lang="scss">
.category-page {
  min-height: 100vh;
  background: #f5f7fb;
  display: flex;
  flex-direction: column;
}

.header-wrap {
  padding: calc(10px + env(safe-area-inset-top)) 14px 12px;
  background: linear-gradient(180deg, #ffe061 0%, #ffeb9d 100%);
  border-radius: 0 0 20px 20px;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.08);

  .nav-row {
    display: grid;
    grid-template-columns: 40px 1fr 58px;
    align-items: center;

    .nav-title {
      text-align: center;
      font-size: 18px;
      font-weight: 700;
      color: #2f3643;
    }

    .nav-btn {
      height: 30px;
      border-radius: 10px;
      display: flex;
      justify-content: center;
      align-items: center;
      color: #2f3643;
      background: rgba(255, 255, 255, 0.45);
      font-size: 18px;
      font-weight: 600;

      &.add-mini {
        justify-self: end;
        font-size: 12px;
        font-weight: 600;
      }
    }
  }

  .type-tabs {
    margin-top: 12px;
    background: rgba(0, 0, 0, 0.09);
    border-radius: 14px;
    display: flex;
    padding: 2px;

    .type-item {
      flex: 1;
      height: 34px;
      line-height: 34px;
      text-align: center;
      color: #475063;
      border-radius: 12px;
      font-size: 13px;

      &.active {
        background: #2f3643;
        color: #ffe061;
        font-weight: 600;
      }
    }
  }

  .meta-row {
    margin-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;

    .meta-text {
      font-size: 11px;
      color: #6a7080;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.category-scroll {
  flex: 1;
  padding: 12px 14px 0;
  box-sizing: border-box;
}

.state-card {
  padding: 22px 14px;
  border-radius: 14px;
  background: #fff;
  text-align: center;
  box-shadow: 0 6px 16px rgba(17, 24, 39, 0.05);

  .state-title {
    font-size: 14px;
    color: #6f778a;
  }
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.category-card {
  background: #fff;
  border-radius: 14px;
  padding: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 6px 16px rgba(17, 24, 39, 0.06);

  .left-block {
    min-width: 0;
    flex: 1;
    display: flex;
    align-items: center;
  }

  .icon-badge {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    display: flex;
    justify-content: center;
    align-items: center;
    margin-right: 10px;
    font-size: 20px;

    &.theme-0 {
      background: #fff4c4;
    }

    &.theme-1 {
      background: #d9f2ff;
    }

    &.theme-2 {
      background: #e2f6e8;
    }

    &.theme-3 {
      background: #efe4ff;
    }

    &.theme-4 {
      background: #ffe7dd;
    }

    &.theme-5 {
      background: #e9efff;
    }
  }

  .info-block {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .name {
    font-size: 15px;
    font-weight: 600;
    color: #2f3643;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chip-row {
    margin-top: 5px;
    display: flex;
    gap: 6px;
  }

  .info-chip {
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 11px;
    color: #586177;
    background: #f2f5fb;

    &.muted {
      color: #8d94a5;
      background: #f7f8fc;
    }
  }

  .right-block {
    width: 118px;
    margin-left: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }

  .op-btn {
    width: 54px;
    height: 30px;
    line-height: 30px;
    border-radius: 10px;
    text-align: center;
    font-size: 12px;
    font-weight: 600;

    &.edit {
      background: #eef2fb;
      color: #44506a;
    }

    &.delete {
      background: #ffe5e5;
      color: #d84343;
    }
  }
}

.bottom-space {
  height: 90px;
}

.footer {
  padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1px solid #eef1f7;
  box-shadow: 0 -4px 14px rgba(17, 24, 39, 0.04);

  .add-btn {
    height: 44px;
    line-height: 44px;
    border-radius: 22px;
    background: linear-gradient(135deg, #ffd845 0%, #ffbe1f 100%);
    color: #2f3643;
    font-size: 15px;
    font-weight: 700;

    &::after {
      border: none;
    }
  }
}
</style>
