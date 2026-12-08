import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    plugins: [
        vue(),
        tailwindcss()
    ],
    base: './',
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        port: 5173,
        open: true,
        proxy: {
            // 实时数据代理服务（server/index.js）：开发时把 /api 转发过去，
            // 生产部署由 nginx 把 /api 反代到同一个服务
            '/api': {
                target: 'http://127.0.0.1:3001',
                changeOrigin: true
            }
        }
    },
    build: {
        outDir: 'dist',
        sourcemap: false,
        chunkSizeWarningLimit: 10000
    }
})
