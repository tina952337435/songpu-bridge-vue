import { createApp } from 'vue'
import './styles/main.css'
import TpzView from './views/TpzView.vue'

// 720 全景单独打包入口（npm run build:tpz）：
// 只挂全景这一页，不引路由、Pinia 和站点外壳，产物里没有任何其它页面
createApp(TpzView, { home: false }).mount('#app')
