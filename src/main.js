import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// Font Awesome 在 main.css 里以 base 层引入（见该文件顶部注释）。这里不要再单独引入，
// 否则未分层的 .fa 规则会盖掉 Tailwind 工具类
import './styles/main.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
