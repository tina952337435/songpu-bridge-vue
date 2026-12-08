<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAppStore } from '@/stores/app'
import { realtimeMonitors } from '@/api/mock'
import { fetchWaterLevel, fetchFlow, fetchRain } from '@/api/realtime'
import { sig } from '@/utils/number'
import AnimatedNumber from '@/components/common/AnimatedNumber.vue'
import PanoramaViewer from '@/components/panorama/PanoramaViewer.vue'

const app = useAppStore()
const isPanoFull = computed(() => app.panoramaFullscreen)

// 全屏卡片要停在头部下方（否则 Pannellum 的缩放按钮和全屏按钮会跑到头部后面被盖住）。
// 头部高度按实际 DOM 量一次，窗口尺寸变化时重算。
const headerH = ref(0)
function measureHeader() {
    const h = document.querySelector('header')
    headerH.value = h ? h.offsetHeight : 0
}

function togglePanoFull() {
    if (!app.panoramaFullscreen) measureHeader()
    app.setPanoramaFullscreen(!app.panoramaFullscreen)
}

function onResize() {
    if (app.panoramaFullscreen) measureHeader()
}

onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

// 立方体全景六面图，顺序固定：前、右、后、左、上、下
// 走 BASE_URL：APK / 子路径部署时也能正确解析，不会因为写死绝对路径 404
const BASE = import.meta.env.BASE_URL
const faces = [
    `${BASE}images/pano/front.jpg`,
    `${BASE}images/pano/right.jpg`,
    `${BASE}images/pano/back.jpg`,
    `${BASE}images/pano/left.jpg`,
    `${BASE}images/pano/up.jpg`,
    `${BASE}images/pano/down.jpg`
]

// 监测数据：水位、流量、雨量走实时接口；
// 水质、蒸发客户侧暂无接口（2026-11-18 确认）：
//   水质 —— 按建设方案 4.4 固定文案「优Ⅲ类」；
//   蒸发 —— 显示「—/接口待接入」，接口给了补一行 applyTo('蒸发', res) 即可。
const FIXED = {
    水质: { value: 'Ⅲ类', unit: '', time: '常年优Ⅲ类' }
}
const NO_API = ['蒸发']

const monitors = ref(realtimeMonitors.map(m => ({
    ...m,
    value: FIXED[m.type] ? FIXED[m.type].value : '—',
    num: null,          // 原始数值（给数字滚动组件用；水质/蒸发为 null）
    time: FIXED[m.type] ? FIXED[m.type].time : null,
    fixed: !!FIXED[m.type],
    pending: NO_API.includes(m.type)
})))

const refreshing = ref(false)
const dataError = ref('')
// 每块面板数据更新时整块闪一下
const flashing = ref({})
// 下次刷新倒计时（秒），让大屏一直有"在走"的数字
const REFRESH_SEC = 300
const countdown = ref(REFRESH_SEC)

function mmss(sec) {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return m + ':' + String(s).padStart(2, '0')
}

function fmtTime(t) {
    if (!t) return '—'
    return String(t).replace('T', ' ').slice(0, 16)
}

// 数值精度要求：水位 2 位小数、流量 3 位有效数字、雨量 1 位小数
const DECIMALS = { 水位: 2, 雨量: 1 }

function applyTo(type, res) {
    const m = monitors.value.find(x => x.type === type)
    if (!m) return
    if (res && res.ok && res.value != null) {
        m.num = Number(res.value)
        if (type === '流量') {
            m.value = sig(res.value, 3)
        } else {
            const n = DECIMALS[type]
            m.value = n !== undefined ? Number(res.value).toFixed(n) : String(res.value)
        }
        m.time = res.time
        flashing.value[type] = true
        setTimeout(() => { flashing.value[type] = false }, 1600)
    }
}

async function refresh() {
    if (refreshing.value) return
    refreshing.value = true
    dataError.value = ''
    try {
        const results = await Promise.all([
            fetchWaterLevel().catch(e => e),
            fetchFlow().catch(e => e),
            fetchRain().catch(e => e)
        ])
        const types = ['水位', '流量', '雨量']
        results.forEach((res, i) => {
            if (!(res instanceof Error)) applyTo(types[i], res)
        })
        const errs = results.filter(e => e instanceof Error)
        if (errs.length) dataError.value = errs[0].message
    } catch (e) {
        dataError.value = e.message || '数据获取失败'
    } finally {
        refreshing.value = false
    }
}

let refreshTimer = null
let tickTimer = null
onMounted(() => {
    refresh()
    // 5 分钟刷新一次（潮位 5 分钟一个测次）
    refreshTimer = setInterval(refresh, REFRESH_SEC * 1000)
    tickTimer = setInterval(() => {
        countdown.value = countdown.value > 0 ? countdown.value - 1 : REFRESH_SEC
    }, 1000)
})
onBeforeUnmount(() => {
    clearInterval(refreshTimer)
    clearInterval(tickTimer)
})

const hotspots = computed(() =>
    monitors.value.map(m => ({
        yaw: m.yaw,
        pitch: m.pitch,
        icon: m.icon,
        label: m.type,
        value: m.value,
        unit: m.unit,
        color: m.color,
        dir: m.dir,
        payload: m
    }))
)

function open(m) {
    // 弹窗标题由组件按当前页签拼（松浦大桥 · 水位过程）
    app.openPopup(m.type, '松浦大桥')
}
</script>

<template>
    <!-- 页内全屏时撑满头部以下区域（top 用头部实际高度，头部系统名称保留；
         底部导航和数据面板隐藏）。非全屏时保持和 3D 漫游一样的高度 -->
    <div
        class="overflow-hidden module-card"
        :class="isPanoFull
            ? 'fixed left-0 right-0 bottom-0 z-30 rounded-none bg-black'
            : 'relative bg-white dark:bg-dark-card rounded-xl shadow-lg'"
        :style="isPanoFull ? { top: headerH + 'px', transform: 'none' } : {}"
    >
        <div
            class="relative bg-gray-200 dark:bg-dark-border"
            :class="isPanoFull ? 'w-full h-full' : 'h-[calc(100vh_-_17.5rem)] min-h-[32.5rem]'"
        >
            <!-- 720° 全景 + 标注点（标注点由注视方向固定在全景场景里，拖动会跟着走） -->
            <div class="absolute inset-0">
                <PanoramaViewer
                    :faces="faces"
                    :hotspots="hotspots"
                    :yaw="99.6"
                    :pitch="-68.4"
                    :hfov="50"
                    @hotspot-click="open"
                />
            </div>

            <!-- 数据面板（全屏时隐藏） -->
            <div
                v-show="!isPanoFull"
                class="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"
            >
                <div class="mb-2 text-right text-xs text-white/70">
                    <i class="fa fa-refresh mr-1"></i>数据每 5 分钟自动更新 · 下次刷新 {{ mmss(countdown) }}
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div
                        v-for="m in monitors"
                        :key="m.name"
                        class="bg-white/10 backdrop-blur-sm rounded-lg p-3 transition-colors"
                        :class="{ 'panel-flash': flashing[m.type] }"
                    >
                        <h4 class="text-white font-medium mb-1">{{ m.name }}</h4>
                        <p class="text-2xl font-bold" style="color: #38bdf8;">
                            <AnimatedNumber
                                v-if="m.num !== null"
                                :value="m.num"
                                :decimals="m.type === '雨量' ? 1 : 2"
                                :sig-digits="m.type === '流量' ? 3 : null"
                            />
                            <template v-else style="color:#7dd3fc;">{{ m.value }}</template>
                            <span v-if="m.unit" class="ml-1 text-xs font-medium" style="color: rgb(255 255 255 / 0.65);">{{ m.unit }}</span>
                        </p>
                        <p class="text-white text-sm">
                            <template v-if="m.pending">接口待接入</template>
                            <template v-else-if="m.fixed">{{ m.time }}</template>
                            <template v-else>更新时间：{{ fmtTime(m.time) }}</template>
                        </p>
                    </div>
                </div>
            </div>

            <!-- 全屏 / 非全屏切换按钮（只用图标，和之前 Pannellum 自带的全屏图标一致） -->
            <button
                class="absolute top-4 right-4 z-10 flex items-center justify-center rounded-full text-white shadow-lg transition-colors"
                :class="isPanoFull ? 'bg-black/45 hover:bg-black/65' : 'bg-black/35 hover:bg-black/55'"
                style="width: 40px; height: 40px; backdrop-filter: blur(6px); border: 1px solid rgb(255 255 255 / 0.25);"
                :title="isPanoFull ? '非全屏' : '全屏'"
                @click="togglePanoFull"
            >
                <i :class="'fa ' + (isPanoFull ? 'fa-times' : 'fa-expand')" style="font-size: 18px;"></i>
            </button>
        </div>
    </div>
</template>
