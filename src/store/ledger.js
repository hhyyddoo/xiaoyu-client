import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useLedgerStore = defineStore('ledger', () => {
    // 当前选中的账本 ID (持久化或从服务端取回后设置)
    const currentLedgerId = ref(null)

    // 切换后可通过此标识更新首页等依赖它的页面视图
    const updateFlag = ref(0)

    const setLedgerId = (id) => {
        currentLedgerId.value = id
        uni.setStorageSync('ledgerId', id)
        updateFlag.value++ // 触发依赖页面的数据刷新
    }

    // 初始化时尝试从本地提取
    const initLedgerId = () => {
        const localId = uni.getStorageSync('ledgerId')
        if (localId) {
            currentLedgerId.value = localId
        }
    }

    const clearLedgerState = () => {
        currentLedgerId.value = null
        updateFlag.value = 0
        uni.removeStorageSync('ledgerId')
    }

    return { currentLedgerId, updateFlag, setLedgerId, initLedgerId, clearLedgerState }
})
