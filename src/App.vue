<script setup>
import { computed, watch, ref, onMounted } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import BottomNav from '@/components/layout/BottomNav.vue'
import SingleStationPopup from '@/components/SingleStationPopup.vue'

// ⚠️ 临时诊断条：只在 APK 里显示，用来确认电视上真实的视口宽度 / DPR / WebGL。
// 布局和大屏适配确认没问题后，删掉这段和模板里的 .app-debug 即可。
const debugInfo = ref('')
function probe() {
    if (!Capacitor.isNativePlatform()) return
    let gl = 'NO-WEBGL'
    try {
        const c = document.createElement('canvas')
        gl = (c.getContext('webgl') || c.getContext('experimental-webgl')) ? 'webgl-ok' : 'NO-WEBGL'
    } catch { /* ignore */ }
    const rem = getComputedStyle(document.documentElement).fontSize
    debugInfo.value = `视口 ${window.innerWidth}×${window.innerHeight} · DPR ${window.devicePixelRatio} · rem ${rem} · ${gl}`
}
onMounted(() => {
    setTimeout(probe, 800)
    window.addEventListener('resize', probe)
})

const route = useRoute()
const app = useAppStore()

const isHome = computed(() => route.name === 'home')
// 独立页（如 /tpz 720 全景）：不套站点外壳，页面自己铺满整个视口
const isBare = computed(() => route.meta.bare === true)
// 全景页内全屏时，只把底部导航菜单和背景气泡藏起来；头部（系统名称）始终保留
const isPanoFull = computed(() => app.panoramaFullscreen)

app.initTheme()

// 离开实时监测（页内全屏属于它）时退出全屏，否则切到别的页面菜单仍会被藏着
watch(() => route.name, name => {
    if (name !== 'realtime-monitoring' && app.panoramaFullscreen) {
        app.setPanoramaFullscreen(false)
    }
})

// 背景气泡：展览大屏需要持续的漂浮感，数量多一点、错开节奏
const bubbles = [
    { width: '240px', height: '240px', top: '6%', left: '2%', delay: '0s' },
    { width: '150px', height: '150px', top: '52%', left: '90%', delay: '2s' },
    { width: '110px', height: '110px', top: '80%', left: '12%', delay: '4s' },
    { width: '190px', height: '190px', top: '28%', left: '72%', delay: '6s' },
    { width: '130px', height: '130px', top: '86%', left: '62%', delay: '3s' },
    { width: '90px', height: '90px', top: '14%', left: '34%', delay: '5s' },
    { width: '70px', height: '70px', top: '66%', left: '46%', delay: '7s' },
    { width: '120px', height: '120px', top: '38%', left: '18%', delay: '8s' }
]
</script>

<template>
    <!-- 独立页：整页只有路由内容，没有头部 / 底部导航 / 背景气泡 -->
    <div v-if="isBare" class="text-gray-900">
        <router-view />
    </div>

    <!-- 不要在此加 bg-* 背景：会盖住 main.css 里 body 的渐变背景（原 demo 的渐变在 body 上） -->
    <div v-else class="text-gray-900 transition-colors duration-300">
        <!-- 背景气泡 -->
        <div
            v-for="(b, i) in bubbles"
            :key="i"
            class="bubble"
            v-show="!isPanoFull"
            :style="{ width: b.width, height: b.height, top: b.top, left: b.left, animationDelay: b.delay || '0s' }"
        ></div>

        <!-- 头部（系统名称）始终保留，全屏只把下面的内容区撑满 -->
        <AppHeader />

        <main class="container mx-auto px-6 pt-32 pb-28">
            <router-view v-slot="{ Component }">
                <transition name="page" mode="out-in">
                    <keep-alive>
                        <component :is="Component" />
                    </keep-alive>
                </transition>
            </router-view>
        </main>

        <AppFooter v-show="isHome && !isPanoFull" />

        <BottomNav v-show="!isHome && !isPanoFull" />

        <SingleStationPopup />
    </div>

    <!-- 临时诊断条（仅 APK），确认后删除 -->
    <div v-if="debugInfo" class="app-debug">{{ debugInfo }}</div>
</template>

<style>
.app-debug {
    position: fixed;
    left: 4px;
    bottom: 4px;
    z-index: 9999;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgb(0 0 0 / 0.55);
    color: #7dd3fc;
    font-size: 11px;
    line-height: 1.4;
    font-family: monospace;
    pointer-events: none;
}
</style>
