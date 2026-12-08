<script setup>
import { ref, onMounted, onBeforeUnmount, onActivated } from 'vue'
import echarts, { createChartManager } from '@/utils/echarts'
import { crossSectionChart } from '@/api/station'
import { fetchWaterLevel } from '@/api/realtime'

const emit = defineEmits(['level'])
const el = ref(null)
const manager = createChartManager()
// 水位优先用实时接口；接口不可用时退回施测时水位
const level = ref(crossSectionChart.UPZ)
let chart = null

function buildOption() {
    const { distances, elevations } = crossSectionChart
    const UPZ = level.value
    // 平移基准：把最低点抬到 0，便于面积填充；轴标签再用 -yMin 还原成真实高程
    const yMin = Math.abs(Math.min.apply(null, elevations))

    const elev = elevations.map(e => +((e + yMin).toFixed(2)))
    const upz = +(UPZ + yMin).toFixed(2)
    // 水位是水平线：每个距离一个 [x, 高程]
    const levelLine = lv => distances.map(d => [d, lv])

    const chartName = ['水位', '断面高程']
    const ShowSelected = { '水位': true, '断面高程': true }

    return {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'cross', label: { backgroundColor: '#6a7985' } }
        },
        xAxis: {
            name: '距离(m)',
            nameTextStyle: { padding: [20, 100, 0, 0] },
            nameLocation: 'center',
            type: 'value',
            min: 'dataMin',
            max: 'dataMax',
            splitLine: { show: false }
        },
        legend: { top: 'top', data: chartName, selected: ShowSelected },
        grid: { left: '1%', right: '2%', bottom: 40, top: 40, containLabel: true },
        color: ['#E4D9F3', '#FFA5A4'],
        series: [
            {
                name: '水位',
                data: levelLine(upz),
                type: 'line',
                smooth: false,
                symbolSize: 0,
                itemStyle: { color: '#00B0F0', opacity: 0.5, borderWidth: 0.5 },
                markPoint: {
                    data: [{
                        coord: [(distances[0] + distances[distances.length - 1]) / 2, upz],
                        name: '水位',
                        label: { formatter: () => UPZ.toFixed(2) }
                    }]
                },
                // 蓝色水体：从水位线一直填到河底，被上层棕色断面盖住后
                // 只剩河道里（河底低于水位处）露出来的部分，就是水
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#3ECAEB' },
                        { offset: 1, color: '#3D99FF' }
                    ]),
                    opacity: 0.8
                },
                z: 0
            },
            {
                name: '断面高程',
                data: distances.map((d, i) => [d, elev[i]]),
                type: 'line',
                smooth: false,
                symbolSize: 0,
                itemStyle: { color: '#C05857' },
                // 棕色河床：从断面线填到底部，压在蓝色水体上面
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#A2781E' },
                        { offset: 1, color: '#A2781E' }
                    ]),
                    opacity: 1
                },
                z: 1
            }
        ],
        yAxis: {
            name: '高程(m)',
            scale: true,
            type: 'value',
            min: 0,
            max: Math.max.apply(null, elev) + 0.5,
            interval: 2,
            splitLine: { show: false },
            axisLabel: {
                show: true,
                formatter: item => parseFloat(item - yMin).toFixed(2)
            }
        }
    }
}

// 拉一次实时水位；拿到就重画（水位线 + 图上标注的数值一起更新）
async function refreshLevel() {
    try {
        const res = await fetchWaterLevel()
        if (res && res.ok && res.value != null) {
            level.value = Number(res.value)
            // 水位保留 2 位小数（图表内部用数值，副标题用格式化后的字符串）
            emit('level', Number(res.value).toFixed(2))
            if (chart) chart.setOption(buildOption(), true)
        }
    } catch {
        // 接口不通就沿用施测时水位，不打断页面
    }
}

let timer = null
onMounted(() => {
    chart = manager.mount(el.value, buildOption())
    refreshLevel()
    // 和大屏其它地方一致，5 分钟跟一次潮位
    timer = setInterval(refreshLevel, 5 * 60 * 1000)
})
// keep-alive 回来时重算尺寸，并顺便刷新一次水位
onActivated(() => {
    manager.resize()
    refreshLevel()
})
onBeforeUnmount(() => {
    clearInterval(timer)
    manager.dispose()
})
</script>

<template>
    <div ref="el" style="width: 100%; height: calc(100vh - 25rem);"></div>
</template>
