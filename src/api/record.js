import request from '@/utils/request'
import { BASE_URL, TOKEN_KEY } from '@/utils/request'

export const saveRecord = (data) => {
    return request.post('/record/save', data)
}

export const deleteRecord = (id) => {
    return request.delete(`/record/${id}`)
}

export const getMonthRecords = (ledgerId, year, month) => {
    return request.get(`/record/month/list?ledgerId=${ledgerId}&year=${year}&month=${month}`)
}

export const getMonthStatistics = (ledgerId, year, month, type) => {
    return request.get(`/record/month/statistics?ledgerId=${ledgerId}&year=${year}&month=${month}&type=${type}`)
}

// 获取导出的绝对 url 提供前端直接打开或者下载
export const getExportExcelUrl = (ledgerId) => {
    const token = uni.getStorageSync(TOKEN_KEY)
    // 如果不支持在 Header 设置 Token 的下载，这里拼接到 Query 或者提供别的拦截思路
    // 简易处理：因为使用 window.open 直接下载难以带 Header，暂时我们使用 uni.downloadFile
    return `${BASE_URL}/record/excel/export?ledgerId=${ledgerId}&${TOKEN_KEY}=${token}`
}
