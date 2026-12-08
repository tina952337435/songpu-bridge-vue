<script setup>
import { ref, computed, onMounted, onBeforeUnmount, onActivated } from 'vue'
import echarts from '@/utils/echarts'
import { waterProportion } from '@/api/mock'

// 近3年上游3支来水比例：环形图 + 中心最大占比 + 下方条形图例
// 环形图会"呼吸跳动"（三块占比轻微起伏），鼠标移入暂停、移出继续
const el = ref(null)
let chart = null
let timer = null
let paused = false
let ratio = waterProportion.map(d => d.value)

// 当前环形图的三块占比（会随时间小幅波动）
const live = ref([...ratio])
const top = computed(() => {
    let idx = 0
    live.value.forEach((v, i) => { if (v > live.value[idx]) idx = i })
    return { name: waterProportion[idx].name, value: Math.round(live.value[idx]) }
})

function seriesData(vals) {
    return waterProportion.map((d, i) => ({
        value: vals[i],
        name: d.name,
        itemStyle: { color: d.color }
    }))
}

const option = () => ({
    tooltip: { show: false },
    series: [{
        type: 'pie',
        radius: ['54%', '80%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: {
            borderColor: '#ffffff',
            borderWidth: 4,
            borderRadius: 8,
            shadowBlur: 12,
            shadowColor: 'rgba(14,165,233,0.16)'
        },
        emphasis: { scale: false },
        animationDuration: 600,
        animationDurationUpdate: 700,
        animationEasingUpdate: 'cubicOut',
        data: seriesData(live.value)
    }]
})

// 让三块占比小幅起伏（总和保持 100）
function jitter() {
    if (paused) return
    const next = ratio.map(v => Math.max(8, v + (Math.random() - 0.5) * 4))
    const sum = next.reduce((a, b) => a + b, 0)
    const norm = next.map(v => +((v / sum) * 100).toFixed(1))
    // 抹平四舍五入误差
    const diff = +(100 - norm.reduce((a, b) => a + b, 0)).toFixed(1)
    norm[0] = +(norm[0] + diff).toFixed(1)
    live.value = norm
    if (chart) chart.setOption({ series: [{ data: seriesData(norm) }] })
}

function pause() { paused = true }
function resume() { paused = false }

onMounted(() => {
    chart = echarts.init(el.value)
    chart.setOption(option())
    timer = setInterval(jitter, 1800)
})
onActivated(() => { if (chart) chart.resize() })
onBeforeUnmount(() => {
    clearInterval(timer)
    if (chart) { chart.dispose(); chart = null }
})
</script>

<template>
    <div class="wpc" @mouseenter="pause" @mouseleave="resume">
        <!-- 环形图 + 中心数字 -->
        <div class="wpc-chart-wrap">
            <div ref="el" class="wpc-chart"></div>
            <div class="wpc-center">
                <b>{{ top.value }}%</b>
                <span>{{ top.name }} · 最大占比</span>
            </div>
        </div>

        <!-- 条形图例 -->
        <ul class="wpc-legend">
            <li v-for="d in waterProportion" :key="d.name">
                <i class="dot" :style="{ background: d.color }"></i>
                <span class="name">{{ d.name }}</span>
                <span class="bar"><i :style="{ width: d.value + '%', background: d.color }"></i></span>
                <b class="pct">{{ d.value }}%</b>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.wpc {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
}
.wpc-chart-wrap {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
}
.wpc-chart {
    width: 100%;
    height: 100%;
}
.wpc-center {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    pointer-events: none;
}
.wpc-center b {
    display: block;
    font-size: 2.25rem;
    font-weight: 800;
    line-height: 1.1;
    color: #0ea5e9;
    font-variant-numeric: tabular-nums;
}
.wpc-center span {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.8125rem;
    color: #64748b;
}

/* 图例：色块 + 名称 + 进度条 + 百分比 */
.wpc-legend {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    margin-top: 0.75rem;
}
.wpc-legend li {
    display: flex;
    align-items: center;
    gap: 0.625rem;
}
.dot {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 0.1875rem;
    flex: 0 0 auto;
}
.name {
    width: 4.5rem;
    flex: 0 0 auto;
    font-size: 0.875rem;
    color: #334155;
}
.bar {
    flex: 1 1 auto;
    height: 0.375rem;
    border-radius: 999px;
    background: #eaf1f8;
    overflow: hidden;
}
.bar i {
    display: block;
    height: 100%;
    border-radius: 999px;
    transition: width 0.6s ease;
}
.pct {
    width: 3rem;
    flex: 0 0 auto;
    text-align: right;
    font-size: 0.875rem;
    font-weight: 700;
    color: #0f172a;
    font-variant-numeric: tabular-nums;
}
</style>
