import { createRouter, createWebHashHistory } from 'vue-router'

// 大屏无需登录，直接展示
const routes = [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue'), meta: { title: '首页' } },
    { path: '/station-info', name: 'station-info', component: () => import('@/views/StationInfoView.vue'), meta: { title: '测站信息' } },
    { path: '/realtime-monitoring', name: 'realtime-monitoring', component: () => import('@/views/RealtimeMonitoringView.vue'), meta: { title: '实时监测' } },
    { path: '/water-features', name: 'water-features', component: () => import('@/views/WaterFeaturesView.vue'), meta: { title: '水情特征' } },
    { path: '/upstream-water', name: 'upstream-water', component: () => import('@/views/UpstreamWaterView.vue'), meta: { title: '上游水情' } },
    { path: '/management', name: 'management', component: () => import('@/views/ManagementView.vue'), meta: { title: '管理制度' } },
    { path: '/culture', name: 'culture', component: () => import('@/views/CultureView.vue'), meta: { title: '文化建设' } },
    // bare: 不套站点外壳（无头部/底部导航），页面自己铺满整个视口
    { path: '/tpz', name: 'tpz', component: () => import('@/views/TpzView.vue'), meta: { title: '720全景', bare: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
    history: createWebHashHistory(),
    routes,
    scrollBehavior() {
        return { top: 0 }
    }
})

export default router
