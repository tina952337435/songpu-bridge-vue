import * as echarts from 'echarts'

/**
 * 图表实例生命周期管理（适配 Vue：直接接收 DOM 元素，避免依赖全局 id）
 * 用法：
 *   const chart = createChartManager()
 *   onMounted(() => chart.mount(el.value, option))
 *   onBeforeUnmount(() => chart.dispose())
 */
export function createChartManager() {
    let chart = null
    const handleResize = () => { if (chart && !chart.isDisposed()) chart.resize() }

    return {
        mount(el, option) {
            if (!el) return null
            chart = echarts.init(el)
            chart.setOption(option)
            window.addEventListener('resize', handleResize)
            return chart
        },
        // keep-alive 切回来时容器重新挂载，需要按当前尺寸重算（原 demo 进入模块时手动派发 resize）
        resize() {
            if (chart && !chart.isDisposed()) chart.resize()
        },
        dispose() {
            if (chart) {
                chart.dispose()
                chart = null
            }
            window.removeEventListener('resize', handleResize)
        }
    }
}

export default echarts
