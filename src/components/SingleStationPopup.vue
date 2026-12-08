<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import echarts from '@/utils/echarts'
import { useAppStore } from '@/stores/app'
import { fetchProcess } from '@/api/realtime'

const app = useAppStore()

// 四个过程页签
const TABS = [
    { key: 'level', label: '水位过程' },
    { key: 'rain', label: '降雨过程' },
    { key: 'flow', label: '流量过程' }
]
// 只有快捷查询，不要手动起止时间
const PRESETS = [
    { hours: 3, label: '3小时' },
    { hours: 6, label: '6小时' },
    { hours: 12, label: '12小时' },
    { hours: 24, label: '24小时' },
    { hours: 72, label: '3天' },
    { hours: 168, label: '7天' }
]

// 点哪个要素就默认打开哪个页签
const TYPE_TO_TAB = { 水位: 'level', 雨量: 'rain', 流量: 'flow', 水质: 'level', 蒸发: 'level' }

const tab = ref('level')
// 当前查询的时长（小时）
const activeHours = ref(24)

function applyPreset(hours) {
    activeHours.value = hours
    load()
}
// 标题跟着页签走：松浦大桥 · 水位过程
const title = computed(() => {
    const t = TABS.find(x => x.key === tab.value)
    return `${app.popup.title} · ${t ? t.label : ''}`
})
const loading = ref(false)
const error = ref('')
const points = ref([])
const chartEl = ref(null)
let chart = null

// 配色跟随系统（浅色蓝调）
const BLUE = '#0ea5e9'
const CYAN = '#38bdf8'
const GREEN = '#10b981'
const AXIS = '#64748b'
const GRID = '#e8eef5'

function ts(t) {
    return new Date(String(t).replace(' ', 'T')).getTime()
}
// 数据断档时插入空点，避免把两个相隔很久的点连成一条假直线
function withGaps(list, key) {
    if (list.length < 3) return list.map(p => [ts(p.t), p[key]])
    const st = list.map(p => ts(p.t))
    const ints = []
    for (let i = 1; i < st.length; i++) ints.push(st[i] - st[i - 1])
    const sorted = [...ints].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)] || 0
    const limit = Math.max(median * 6, 30 * 60 * 1000)
    const out = []
    list.forEach((p, i) => {
        if (i > 0 && st[i] - st[i - 1] > limit) out.push([st[i - 1] + limit, null])
        out.push([st[i], p[key]])
    })
    return out
}

function fmtT(t, withDate = false) {
    const s = String(t)
    return withDate ? s.slice(5, 16) : s.slice(11, 16)
}

// 摘要：最高/最低/累计
const summary = computed(() => {
    const pts = points.value
    if (!pts.length) return ''
    if (tab.value === 'level') {
        const ok = pts.filter(p => p.v != null)
        if (!ok.length) return ''
        const max = ok.reduce((a, b) => (b.v > a.v ? b : a))
        const min = ok.reduce((a, b) => (b.v < a.v ? b : a))
        return `最高水位 ${max.v.toFixed(2)} m（${fmtT(max.t)}）　最低水位 ${min.v.toFixed(2)} m（${fmtT(min.t)}）`
    }
    if (tab.value === 'rain') {
        const sum = pts.reduce((s, p) => s + (p.v || 0), 0)
        const max = pts.reduce((a, b) => ((b.v || 0) > (a.v || 0) ? b : a))
        if (sum === 0) return '该时段无降雨'
        return `累计雨量 ${sum.toFixed(1)} mm　最大时段雨量 ${(max.v || 0).toFixed(1)} mm（${fmtT(max.t)}）`
    }
    if (tab.value === 'flow') {
        const ok = pts.filter(p => p.v != null)
        if (!ok.length) return ''
        const max = ok.reduce((a, b) => (b.v > a.v ? b : a))
        const min = ok.reduce((a, b) => (b.v < a.v ? b : a))
        return `最大流量 ${max.v} m³/s（${fmtT(max.t)}）　最小流量 ${min.v} m³/s（${fmtT(min.t)}）`
    }
    const lv = pts.filter(p => p.level != null)
    const sumRain = pts.reduce((s, p) => s + (p.rain || 0), 0)
    const rainPart = sumRain > 0 ? `累计雨量 ${sumRain.toFixed(1)} mm` : '该时段无降雨'
    if (!lv.length) return rainPart
    const max = lv.reduce((a, b) => (b.level > a.level ? b : a))
    const min = lv.reduce((a, b) => (b.level < a.level ? b : a))
    return `水位 ${min.level.toFixed(2)} ~ ${max.level.toFixed(2)} m　${rainPart}`
})

function baseOption() {
    return {
        backgroundColor: 'transparent',
        grid: { left: 64, right: 64, top: 48, bottom: 44 },
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            borderColor: 'rgba(14, 165, 233, 0.35)',
            textStyle: { color: '#1f2937', fontSize: 12 },
            extraCssText: 'box-shadow: 0 8px 24px rgba(2,32,60,.12);',
            axisPointer: { type: 'line', lineStyle: { color: 'rgba(14,165,233,0.5)' } }
        },
        legend: { top: 6, textStyle: { color: AXIS }, itemWidth: 14, itemHeight: 8 },
        xAxis: {
            type: 'time',
            axisLine: { lineStyle: { color: '#dbe4ee' } },
            axisLabel: {
                color: AXIS,
                hideOverlap: true,
                formatter: v => {
                    const d = new Date(v)
                    const p = n => String(n).padStart(2, '0')
                    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
                }
            },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'value',
            scale: true,
            axisLine: { show: false },
            axisLabel: { color: AXIS },
            nameTextStyle: { color: AXIS, padding: [0, 0, 6, 0] },
            splitLine: { lineStyle: { color: GRID } }
        }
    }
}

function buildOption() {
    const pts = points.value
    const o = baseOption()

    if (tab.value === 'level') {
        o.yAxis.name = '水位(m)'
        o.series = [{
            name: '水位',
            type: 'line',
            smooth: true,
            showSymbol: false,
            lineStyle: { width: 2.5, color: BLUE },
            itemStyle: { color: BLUE },
            areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(14,165,233,0.32)' },
                    { offset: 1, color: 'rgba(14,165,233,0.02)' }
                ])
            },
            data: withGaps(pts, 'v'),
            connectNulls: false
        }]
    } else if (tab.value === 'rain') {
        o.yAxis.name = '雨量(mm)'
        // 顶部留 20% 余量，柱子不会顶到框
        o.yAxis.min = 0
        o.yAxis.max = v => Math.ceil((v.max || 1) * 1.2 * 10) / 10
        o.series = [{
            name: '雨量',
            type: 'bar',
            barMaxWidth: 14,
            itemStyle: {
                borderRadius: [3, 3, 0, 0],
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: CYAN },
                    { offset: 1, color: 'rgba(56,189,248,0.28)' }
                ])
            },
            data: pts.map(p => [ts(p.t), p.v])
        }]
    } else {
        // 流量：只要一条折线（不做平滑，保留原始波动）
        o.yAxis.name = '流量(m³/s)'
        o.series = [{
            name: '流量', type: 'line', smooth: false, showSymbol: false,
            lineStyle: { width: 2, color: BLUE }, itemStyle: { color: BLUE },
            data: withGaps(pts, 'v'),
            connectNulls: false
        }]
    }
    return o
}

function render() {
    if (!chart) return
    chart.setOption(buildOption(), true)
}

async function load() {
    loading.value = true
    error.value = ''
    try {
        const now = new Date()
        const p = n => String(n).padStart(2, '0')
        const fmt = d => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`
        const stime = fmt(new Date(now.getTime() - activeHours.value * 3600 * 1000))
        const etime = fmt(now)
        const res = await fetchProcess(tab.value, stime, etime)
        points.value = res.points || []
        await nextTick()
        render()
    } catch (e) {
        points.value = []
        error.value = e.message || '数据加载失败'
    } finally {
        loading.value = false
    }
}

function pickTab(k) {
    if (tab.value === k) return
    tab.value = k
    load()
}

function ensureChart() {
    if (chart || !chartEl.value) return
    chart = echarts.init(chartEl.value)
}
function disposeChart() {
    if (chart) { chart.dispose(); chart = null }
}
function onResize() {
    if (chart) chart.resize()
}

watch(() => app.popup.visible, async visible => {
    if (visible) {
        tab.value = TYPE_TO_TAB[app.popup.type] || 'level'
        activeHours.value = 24
        points.value = []
        await nextTick()
        ensureChart()
        window.addEventListener('resize', onResize)
        load()
    } else {
        window.removeEventListener('resize', onResize)
        disposeChart()
    }
})

onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize)
    disposeChart()
})
</script>

<template>
    <div v-if="app.popup.visible" class="danzhanPopup">
        <div class="popupContent" style="width: 80%; height: 50rem;">
            <div class="popupContentTitle">
                <div class="popupContentTitleText">{{ title }}</div>
                <div class="popupContentTitleClose" title="关闭窗口" @click="app.closePopup()">
                    <i class="fa fa-times"></i>
                </div>
            </div>

            <!-- 页签 + 时间范围 -->
            <div class="proc-bar">
                <div class="proc-tabs">
                    <button
                        v-for="t in TABS"
                        :key="t.key"
                        class="proc-tab"
                        :class="{ active: tab === t.key }"
                        @click="pickTab(t.key)"
                    >{{ t.label }}</button>
                </div>
                <div class="proc-query">
                    <div class="proc-presets">
                        <button
                            v-for="p in PRESETS"
                            :key="p.hours"
                            class="proc-range"
                            :class="{ active: activeHours === p.hours }"
                            @click="applyPreset(p.hours)"
                        >{{ p.label }}</button>
                    </div>
                </div>
            </div>

            <div class="proc-chart-wrap">
                <div ref="chartEl" class="proc-chart"></div>
                <div v-if="loading" class="proc-tip"><i class="fa fa-spinner fa-spin"></i> 加载中…</div>
                <div v-else-if="error" class="proc-tip">{{ error }}</div>
                <div v-else-if="!points.length" class="proc-tip">该时段暂无数据</div>
            </div>

            <div class="proc-summary">{{ summary }}</div>
        </div>
    </div>
</template>

<style scoped>
.proc-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
    margin: 0 20px 0.5rem;
}
.proc-tabs,
.proc-ranges {
    display: flex;
    gap: 0.5rem;
}
.proc-tab,
.proc-range {
    padding: 0.4rem 1rem;
    border-radius: 999px;
    font-size: 0.875rem;
    color: #475569;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    transition: all 0.2s ease;
}
.proc-tab:hover,
.proc-range:hover {
    background: #e0f2fe;
    border-color: #bae6fd;
}
.proc-tab.active {
    color: #fff;
    background: linear-gradient(135deg, #0ea5e9, #38bdf8);
    border-color: transparent;
    box-shadow: 0 6px 16px rgba(14, 165, 233, 0.35);
}
.proc-range {
    padding: 0.35rem 0.75rem;
    font-size: 0.8125rem;
}
.proc-query {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}
.proc-time {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.8125rem;
    color: #475569;
}
.proc-time input {
    padding: 0.3125rem 0.5rem;
    border: 1px solid #d6e0ea;
    border-radius: 0.5rem;
    background: #fff;
    color: #1f2937;
    font-size: 0.8125rem;
}
.proc-time input:focus {
    outline: none;
    border-color: #38bdf8;
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.18);
}
.proc-search {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 1rem;
    border-radius: 0.5rem;
    color: #fff;
    font-size: 0.8125rem;
    font-weight: 600;
    background: linear-gradient(135deg, #0ea5e9, #38bdf8);
    box-shadow: 0 4px 12px rgba(14, 165, 233, 0.3);
}
.proc-search:hover { filter: brightness(1.05); }
.proc-presets { display: flex; gap: 0.375rem; margin-left: 0.25rem; }
.proc-chart-wrap {
    position: relative;
    /* 全部用 rem：标题栏 3.5rem、内边距 2.5rem、页签/工具条等，随根字号一起缩放 */
    height: calc(100% - 3.5rem - 2.5rem - 3rem - 2.25rem - 2.75rem);
    margin: 0 1.25rem;
}
.proc-chart {
    width: 100%;
    height: 100%;
}
.proc-tip {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #94a3b8;
    font-size: 0.9375rem;
}
.proc-summary {
    margin: 0.25rem 20px 0;
    text-align: center;
    font-size: 0.9375rem;
    color: #334155;
    letter-spacing: 0.02em;
}
</style>
