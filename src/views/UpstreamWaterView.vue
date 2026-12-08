<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import WaterProportionChart from '@/components/charts/WaterProportionChart.vue'
import { fetchUpstreamStations } from '@/api/realtime'
import { sig } from '@/utils/number'

// 分布图上的 4 个站：水位/流量取实时接口（精度：水位 2 位、流量 3 位小数）
const stations = ref({})
const loading = ref(true)

function get(key) {
    return stations.value[key] || {}
}
function lv(key) {
    const v = get(key).level
    return v == null ? '—' : Number(v).toFixed(2)
}
// 流量按「三位有效数字」，不是三位小数（968 → 968，1250 → 1250，-94.96 → -95.0）
function fl(key) {
    return sig(get(key).flow, 3)
}
// 没有流量数据的站（如米市渡，流量接口里没有）只显示「—」，不带单位
function flowText(key) {
    const v = fl(key)
    return v == null ? '流量 —' : `流量 ${v} m³/s`
}
const updatedAt = computed(() => {
    const t = Object.values(stations.value).find(s => s && s.time)
    return t ? String(t.time).slice(0, 16) : ''
})

async function refresh() {
    try {
        const res = await fetchUpstreamStations()
        if (res && res.ok) {
            const map = {}
            res.stations.forEach(s => { map[s.key] = s })
            stations.value = map
        }
    } catch {
        // 取不到就保持「—」，不打断页面
    } finally {
        loading.value = false
    }
}

let timer = null
onMounted(() => {
    refresh()
    timer = setInterval(refresh, 5 * 60 * 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
    <div class="upstream-grid grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 上游测站分布图 -->
        <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
            <h3 class="text-xl font-semibold mb-4">黄浦江上游测站分布图</h3>
            <div class="bg-gray-200 dark:bg-dark-border" style="position: relative; background-color: #ECF6FD;">
                <svg viewBox="20 0 760 500" class="map-svg">
                    <defs>
                        <linearGradient id="riverGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" style="stop-color:#0066cc;stop-opacity:0.8;"></stop>
                            <stop offset="100%" style="stop-color:#00ccff;stop-opacity:0.8;"></stop>
                        </linearGradient>
                        <filter id="glow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur"></feGaussianBlur>
                            <feMerge>
                                <feMergeNode in="coloredBlur"></feMergeNode>
                                <feMergeNode in="SourceGraphic"></feMergeNode>
                            </feMerge>
                        </filter>
                    </defs>
                    <!-- 河流主干 -->
                    <path d="M 100 300 Q 250 200 400 250 T 700 300" stroke="url(#riverGradient)" stroke-width="40" fill="none" opacity="0.6"></path>
                    <path d="M 100 300 Q 250 200 400 250 T 700 300" stroke="#00aaff" stroke-width="8" fill="none"></path>
                    <!-- 太浦河 -->
                    <path d="M 150 150 Q 200 200 250 250" stroke="#00ccff" stroke-width="6" fill="none"></path>
                    <!-- 杭嘉湖支流 -->
                    <path d="M 500 400 Q 450 350 400 300" stroke="#00ccff" stroke-width="6" fill="none"></path>
                    <!-- 本地支流 -->
                    <path d="M 600 100 Q 580 200 550 250" stroke="#00ccff" stroke-width="6" fill="none"></path>

                    <!-- 平望站 -->
                    <g class="station-group">
                        <circle cx="250" cy="250" r="25" fill="none" stroke="#00d4ff" stroke-width="2.5">
                            <animate attributeName="r" values="25;77" dur="2.6s" begin="0s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.95;0" dur="2.6s" begin="0s" repeatCount="indefinite"/>
                        </circle>
                        <circle cx="250" cy="250" r="25" fill="rgba(0, 212, 255, 0.3)" stroke="var(--accent-color)" stroke-width="2" filter="url(#glow)"></circle>
                        <circle cx="250" cy="250" r="12" fill="var(--accent-color)"></circle>
                        <text x="250" y="215" text-anchor="middle" fill="black" font-size="14" font-weight="bold">平望站</text>
                        <text x="250" y="195" text-anchor="middle" fill="black" font-size="12">太浦河</text>
                        <rect x="188" y="284" width="124" height="46" rx="8" fill="#ffffff" stroke="#0ea5e9" stroke-width="1.2"/>
                        <text x="250" y="303" text-anchor="middle" font-size="12" font-weight="bold" fill="#0ea5e9">水位 {{ lv('pingwang') }} m</text>
                        <text x="250" y="320" text-anchor="middle" font-size="12" fill="#0369a1">{{ flowText('pingwang') }}</text>
                    </g>
                    <!-- 三角渡站 -->
                    <g class="station-group">
                        <circle cx="400" cy="300" r="25" fill="none" stroke="#00d4ff" stroke-width="2.5">
                            <animate attributeName="r" values="25;77" dur="2.6s" begin="0.65s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.95;0" dur="2.6s" begin="0.65s" repeatCount="indefinite"/>
                        </circle>
                        <circle cx="400" cy="300" r="25" fill="rgba(0, 212, 255, 0.3)" stroke="var(--accent-color)" stroke-width="2" filter="url(#glow)"></circle>
                        <circle cx="400" cy="300" r="12" fill="var(--accent-color)"></circle>
                        <text x="400" y="265" text-anchor="middle" fill="black" font-size="14" font-weight="bold">三角渡站</text>
                        <text x="400" y="245" text-anchor="middle" fill="black" font-size="12">上游支流</text>
                        <rect x="338" y="336" width="124" height="46" rx="8" fill="#ffffff" stroke="#0ea5e9" stroke-width="1.2"/>
                        <text x="400" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#0ea5e9">水位 {{ lv('sanjiaodu') }} m</text>
                        <text x="400" y="372" text-anchor="middle" font-size="12" fill="#0369a1">{{ flowText('sanjiaodu') }}</text>
                    </g>
                    <!-- 米市渡站 -->
                    <g class="station-group">
                        <circle cx="550" cy="250" r="25" fill="none" stroke="#00d4ff" stroke-width="2.5">
                            <animate attributeName="r" values="25;77" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.95;0" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>
                        </circle>
                        <circle cx="550" cy="250" r="25" fill="rgba(0, 212, 255, 0.3)" stroke="var(--accent-color)" stroke-width="2" filter="url(#glow)"></circle>
                        <circle cx="550" cy="250" r="12" fill="var(--accent-color)"></circle>
                        <text x="550" y="215" text-anchor="middle" fill="black" font-size="14" font-weight="bold">米市渡站</text>
                        <text x="550" y="195" text-anchor="middle" fill="black" font-size="12">黄浦江上游</text>
                        <!-- 米市渡只有水位、没有流量数据，牌子做成单行 -->
                        <rect x="488" y="286" width="124" height="30" rx="8" fill="#ffffff" stroke="#0ea5e9" stroke-width="1.2"/>
                        <text x="550" y="306" text-anchor="middle" font-size="12" font-weight="bold" fill="#0ea5e9">水位 {{ lv('mishidu') }} m</text>
                    </g>
                    <!-- 松浦大桥站（当前站） -->
                    <g class="current-station">
                        <circle cx="700" cy="300" r="30" fill="none" stroke="#ffcc00" stroke-width="2.5">
                            <animate attributeName="r" values="30;82" dur="2.6s" begin="0.35s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.95;0" dur="2.6s" begin="0.35s" repeatCount="indefinite"/>
                        </circle>
                        <circle cx="700" cy="300" r="30" fill="rgba(255, 204, 0, 0.3)" stroke="#ffcc00" stroke-width="3" filter="url(#glow)"></circle>
                        <circle cx="700" cy="300" r="15" fill="#ffcc00"></circle>
                        <text x="700" y="260" text-anchor="middle" fill="#ffcc00" font-size="16" font-weight="bold"> 松浦大桥 </text>
                        <text x="700" y="280" text-anchor="middle" fill="black" font-size="12"> (当前站) </text>
                        <rect x="638" y="336" width="124" height="46" rx="8" fill="#ffffff" stroke="#0ea5e9" stroke-width="1.2"/>
                        <text x="700" y="355" text-anchor="middle" font-size="12" font-weight="bold" fill="#0ea5e9">水位 {{ lv('songpu') }} m</text>
                        <text x="700" y="372" text-anchor="middle" font-size="12" fill="#0369a1">{{ flowText('songpu') }}</text>
                    </g>
                    <!-- 比例尺 -->
                    <g transform="translate(600, 550)">
                        <line x1="0" y1="0" x2="100" y2="0" stroke="white" stroke-width="2"></line>
                        <line x1="0" y1="-5" x2="0" y2="5" stroke="white" stroke-width="2"></line>
                        <line x1="100" y1="-5" x2="100" y2="5" stroke="white" stroke-width="2"></line>
                        <text x="50" y="20" text-anchor="middle" fill="white" font-size="12">100 km</text>
                    </g>
                </svg>
                <!-- 原 demo 用内联样式把图例挪到地图框下方左侧，别删 -->
                <!-- 图例原来挂在卡片外面（bottom:-100px），会压住下面那张卡的内容；改成贴在地图左下角内 -->
                <div class="myTuli" style="bottom: 0.5rem; left: 0.5rem;">
                    <svg style="border: 0px;">
                        <g>
                            <rect x="0" y="0" width="180" height="80" fill="none" rx="8"></rect>
                            <circle cx="30" cy="25" r="8" fill="var(--accent-color)"></circle>
                            <text x="50" y="30" fill="black" font-size="12">上游测站</text>
                            <circle cx="30" cy="55" r="8" fill="#ffcc00"></circle>
                            <text x="50" y="60" fill="black" font-size="12">当前测站</text>
                        </g>
                    </svg>
                </div>
            </div>
        </div>

        <!-- 近 3 年上游来水比例 -->
        <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
            <h3 class="text-xl font-semibold mb-4">近3年上游3支来水比例</h3>
            <div class="wpc-host">
                <WaterProportionChart />
            </div>
        </div>
    </div>
</template>

<style scoped>
.wpc-host {
    flex: 1 1 auto;
    min-height: 0;
}
/* 地图 SVG 原来没有尺寸约束，浏览器按 viewBox 比例算出一个很高的高度，
   撑出卡片、压到下面「来水比例」那张卡上。这里改成按卡片宽度等比铺满：
   高度跟着宽度算，卡片自然长高，不再溢出。 */
.map-svg {
    width: 100%;
    height: auto;
    display: block;
}
.upstream-grid > .module-card {
    display: flex;
    flex-direction: column;
}
/* 撑满一屏，和头部/底部导航各留一样的空隙；卡片变纵向 flex，内容整体居中 */
.upstream-grid {
    /* 占满可用高度并整体垂直居中，上下留白相等 */
    min-height: calc(100vh - 15.875rem);
    align-content: center;
}
</style>
