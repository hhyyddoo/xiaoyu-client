<script>
export default {
	onLaunch: function () {
		console.log('App Launch')
    // 初始验证登录态，由于后端已引入 Sa-Token 且在拦截器屏蔽未鉴权
    // 前端也需要启动时快速过滤并返回登录页
    const token = uni.getStorageSync('satoken')
    if (!token) {
      uni.reLaunch({
        url: '/pages/login/login'
      })
    }
	},
	onShow: function () {
		console.log('App Show')
	},
	onHide: function () {
		console.log('App Hide')
	}
}
</script>

<style>
/* 每个页面公共css */
page {
  background-color: #F8F8F8;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Segoe UI, Arial, Roboto, 'PingFang SC', 'miui', 'Hiragino Sans GB', 'Microsoft Yahei', sans-serif;
}
</style>
