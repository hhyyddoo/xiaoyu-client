import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

export default defineConfig({
  plugins: [
    uni()
  ],
  server: {
    port: 5100,
    proxy: {
      // 本地调试时的 API 代理配置
      '/api': {
        target: 'http://127.0.0.1:9999',
        changeOrigin: true
      }
    }
  }
})
