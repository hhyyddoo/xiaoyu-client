let baseUrl = '/api'
// #ifndef H5
baseUrl = 'http://192.168.2.217:9999/api'
// #endif

export const BASE_URL = baseUrl
export const TOKEN_KEY = 'satoken'

const request = (options) => {
    return new Promise((resolve, reject) => {
        // 拉取本地存储的 Token
        const token = uni.getStorageSync(TOKEN_KEY) || ''

        // 设置请求头
        const header = {
            ...options.header
        }

        // 注入 Sa-Token
        if (token) {
            header[TOKEN_KEY] = token
        }

        uni.request({
            url: BASE_URL + options.url,
            method: options.method || 'GET',
            data: options.data || {},
            header: header,
            success: (res) => {
                // 请求成功
                const result = res.data
                if (result.code === 200) {
                    resolve(result)
                } else if (res.statusCode === 401 || (result.code && result.code === 401)) {
                    // Token 过期或未登录，剔除所有状态强制跳转 Login
                    uni.showToast({
                        title: '登录已过期，请重新登录',
                        icon: 'none'
                    })
                    uni.removeStorageSync(TOKEN_KEY)

                    // 延迟一秒方便看到提示
                    setTimeout(() => {
                        uni.reLaunch({
                            url: '/pages/login/login'
                        })
                    }, 1000)

                    reject(result)
                } else {
                    // 其他业务级别错误
                    uni.showToast({
                        title: result.msg || '网络繁忙，请稍后再试',
                        icon: 'none'
                    })
                    reject(result)
                }
            },
            fail: (err) => {
                uni.showToast({
                    title: '服务器连接失败',
                    icon: 'none'
                })
                reject(err)
            }
        })
    })
}

// 暴露出方便调用的 REST 方法
export default {
    get(url, data, header) {
        return request({ url, method: 'GET', data, header })
    },
    post(url, data, header) {
        return request({ url, method: 'POST', data, header })
    },
    put(url, data, header) {
        return request({ url, method: 'PUT', data, header })
    },
    delete(url, data, header) {
        return request({ url, method: 'DELETE', data, header })
    }
}
