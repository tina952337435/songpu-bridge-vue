<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
// pannellum 是普通脚本（不是 ESM/CJS），执行后挂到 window.pannellum 上，只能按副作用引入
import 'pannellum/build/pannellum.js'
import 'pannellum/build/pannellum.css'

const props = defineProps({
    // 立方体六面图，顺序固定：front, right, back, left, up, down（Pannellum 规定）
    faces: { type: Array, required: true },
    // 标注点：[{ yaw, pitch, icon, label, value, unit, color, payload, dir }]
    // dir 控制文字牌挂在旗杆哪一侧：'right'（默认）或 'left'（相邻点太挤时用来避让）
    // value / unit / label 变化时只刷新标签里的文字，不重建全景
    hotspots: { type: Array, default: () => [] },
    yaw: { type: Number, default: 0 },
    pitch: { type: Number, default: 0 },
    hfov: { type: Number, default: 100 },
    // 自转速度（度/秒），0 = 不自转
    autoRotate: { type: Number, default: 0 }
})
const emit = defineEmits(['hotspot-click'])

const el = ref(null)
let viewer = null
let resizeObserver = null
// 全景起不来时把原因直接显示在屏幕上（电视上没法看控制台）
const failMsg = ref('')
const envMsg = ref('')

function envInfo() {
    return `视口 ${window.innerWidth}×${window.innerHeight} · DPR ${window.devicePixelRatio}`
}

function hasWebGL() {
    try {
        const c = document.createElement('canvas')
        return !!(c.getContext('webgl') || c.getContext('experimental-webgl'))
    } catch {
        return false
    }
}

// 先自己把那六面图过一遍，能明确指出是哪一张失败（跨域/路径/文件缺失）
function preloadFaces(list) {
    return Promise.all(list.map(src => new Promise(resolve => {
        const img = new Image()
        img.onload = () => resolve({ src, ok: img.naturalWidth > 0 })
        img.onerror = () => resolve({ src, ok: false })
        img.src = src
    })))
}
// 下标 -> Pannellum 插进 DOM 的标签元素。Pannellum 创建时会按 pitch 重排
// hotSpots，所以只能在各自的 createTooltipFunc 闭包里按下标登记，不能按调用顺序 push
const divs = []

function paint(div, h) {
    div.style.setProperty('--sp-color', h.color)
    div.classList.toggle('sp-flag-left', h.dir === 'left')
    div.classList.toggle('sp-flag-down', h.dir === 'down')
    const unit = h.unit ? `<small>${h.unit}</small>` : ''
    // 结构：外层是 0×0 的定位点（Pannellum 会把它居中到场景坐标上），
    // 旗杆和落点由 .sp-flag 的伪元素画，旗面是绝对定位的一小块
    div.innerHTML =
        `<i class="fa ${h.icon}"></i>` +
        `<div class="sp-flag-head"><span>${h.label}</span><b>${h.value ?? ''}${unit}</b></div>`
}

onMounted(async () => {
    envMsg.value = envInfo()

    if (!hasWebGL()) {
        failMsg.value = '这台设备的浏览器没有启用 WebGL，720° 全景无法渲染'
        return
    }
    const loaded = await preloadFaces(props.faces)
    const bad = loaded.filter(r => !r.ok).map(r => r.src)
    if (bad.length) {
        failMsg.value = '全景贴图加载失败：' + bad.join('、')
        return
    }
    if (!window.pannellum) {
        failMsg.value = '全景组件库未加载（window.pannellum 缺失）'
        return
    }

    try {
        viewer = window.pannellum.viewer(el.value, {
        type: 'cubemap',
        cubeMap: props.faces,
        autoLoad: true,
        yaw: props.yaw,
        pitch: props.pitch,
        hfov: props.hfov,
        minHfov: 45,
        maxHfov: 120,
        showZoomCtrl: true,
        // 不用 Pannellum 自带的浏览器全屏（会弹出独立全屏），改为页内铺满，按钮在父组件里
        showFullscreenCtrl: false,
        autoRotate: props.autoRotate,
        autoRotateInactivityDelay: 4000,
        hotSpots: props.hotspots.map((h, i) => ({
            pitch: h.pitch,
            yaw: h.yaw,
            cssClass: 'sp-flag',
            // 用自定义 DOM 代替 Pannellum 默认的白色圆点
            createTooltipFunc: div => {
                divs[i] = div
                // 全景图加载完才建标记，此时实时数据可能已经回来了，
                // 所以取「当前」的 hotspot 来画，而不是创建 viewer 时捕获的旧值
                paint(div, props.hotspots[i] || h)
            },
            clickHandlerFunc: () => emit('hotspot-click', h.payload)
        }))
        })
    } catch (e) {
        failMsg.value = '全景初始化失败：' + (e && e.message ? e.message : e)
        return
    }

    // 容器尺寸变化（比如切到页内全屏）时，让 Pannellum 重新计算投影。
    // isLoaded() 之后 resize 才安全；首次 observe 的回调可能早于全景加载完成。
    resizeObserver = new ResizeObserver(() => {
        try { if (viewer && viewer.isLoaded && viewer.isLoaded()) viewer.resize() } catch (e) {}
    })
    resizeObserver.observe(el.value)
})

// 数据变了只改文字。Pannellum 每帧都会按 div.offsetWidth 重新居中，所以
// 文字变长/变短也不会跑偏
watch(
    () => props.hotspots,
    list => {
        list.forEach((h, i) => {
            if (divs[i]) paint(divs[i], h)
        })
    },
    { deep: true }
)

onBeforeUnmount(() => {
    if (resizeObserver) resizeObserver.disconnect()
    if (viewer) viewer.destroy()
})
</script>

<template>
    <div class="pano-wrap">
        <div ref="el" class="h-full w-full"></div>
        <!-- 全景起不来时，把原因直接摆在屏幕上，免得上电视后只能看着白屏猜 -->
        <div v-if="failMsg" class="pano-fail">
            <i class="fa fa-exclamation-triangle"></i>
            <p>{{ failMsg }}</p>
            <small>{{ envMsg }}</small>
        </div>
    </div>
</template>

<style>
.pano-wrap {
    position: relative;
    width: 100%;
    height: 100%;
}
.pano-fail {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 2rem;
    text-align: center;
    background: #0f172a;
    color: #e2e8f0;
    z-index: 20;
}
.pano-fail i {
    font-size: 2rem;
    color: #fbbf24;
}
.pano-fail p {
    margin: 0;
    font-size: 1rem;
    line-height: 1.6;
}
.pano-fail small {
    color: #94a3b8;
    font-size: 0.75rem;
}

/* 标注点由 Pannellum 动态插入，不能用 scoped；选择器加上 .pnlm-container
   是为了压过它自带的 .pnlm-hotspot / .pnlm-container * 规则。
   外层做成 0×0：Pannellum 每帧按 offsetWidth/Height 把元素居中到场景点，
   尺寸为 0 时原点正好落在被标注的位置，旗杆就能从这里竖起来 */
.pnlm-container .sp-flag {
    width: 0;
    height: 0;
    cursor: pointer;
}

/* 竖杆：测项颜色的一根杆，从落点一直立到顶端的菱形徽标 */
.pnlm-container .sp-flag::before {
    content: '';
    position: absolute;
    left: -1.5px;
    bottom: 0;
    width: 3px;
    height: 46px;
    border-radius: 2px;
    background: var(--sp-color, #0ea5e9);
    box-shadow: 0 0 0 1px rgb(0 0 0 / 0.12), 0 0 6px rgb(0 0 0 / 0.35);
}

/* 落点：实心小圆点 + 一圈淡淡的白色光晕，精确压在设备位置上 */
.pnlm-container .sp-flag::after {
    content: '';
    position: absolute;
    left: -5px;
    bottom: -5px;
    width: 10px;
    height: 10px;
    box-sizing: border-box;
    border-radius: 50%;
    background: var(--sp-color, #0ea5e9);
    border: 2px solid #fff;
    box-shadow: 0 0 0 8px rgb(255 255 255 / 0.22), 0 1px 6px rgb(0 0 0 / 0.35);
}

/* 文字牌：挂在菱形徽标的右边，和徽标同高 */
.pnlm-container .sp-flag-head {
    position: absolute;
    left: 16px;
    bottom: 32px;
    display: flex;
    align-items: center;
    gap: 6px;
    box-sizing: border-box;
    height: 28px;
    padding: 0 10px;
    border-radius: 6px;
    /* 不能用 backdrop-filter：Hotspot 是 Pannellum 每帧 transform 的图层，
       Chrome/Edge 里毛玻璃会把牌子上的文字连带糊掉、还透出一块亮斑，
       改成略加深的半透明底色，文字始终清楚 */
    background: rgb(8 20 34 / 0.55);
    border: 1px solid rgb(255 255 255 / 0.18);
    box-shadow: 0 2px 10px rgb(0 0 0 / 0.24);
    white-space: nowrap;
    font-family: inherit;
    transition: transform 0.15s, background 0.15s;
}

/* 挂在左侧：同一片区域里两个点挨得近时，改到左边就不会盖住相邻的旗杆 */
.pnlm-container .sp-flag-left .sp-flag-head {
    left: auto;
    right: 16px;
}

/* 挂在落点下方：上下挨得近时用，牌子垂到水里/地面，不会遮住上方那个点的圆点 */
.pnlm-container .sp-flag-down .sp-flag-head {
    bottom: auto;
    top: 14px;
}

.pnlm-container .sp-flag:hover .sp-flag-head {
    transform: translateY(-2px);
    background: rgb(8 20 34 / 0.72);
}

/* 顶端菱形徽标：小方块转 45°，图标再转回来 */
.pnlm-container .sp-flag i {
    position: absolute;
    left: -11px;
    bottom: 35px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 4px;
    background: var(--sp-color, #0ea5e9);
    color: #fff;
    font-size: 10px;
    transform: rotate(45deg);
    box-shadow: 0 0 0 2px rgb(255 255 255 / 0.2), 0 1px 5px rgb(0 0 0 / 0.35);
}

.pnlm-container .sp-flag i::before {
    display: block;
    transform: rotate(-45deg);
}

.pnlm-container .sp-flag span {
    color: rgb(255 255 255 / 0.9);
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
}

.pnlm-container .sp-flag b {
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.pnlm-container .sp-flag small {
    font-size: 10px;
    font-weight: 600;
    margin-left: 1px;
    opacity: 0.8;
}

/* 缩放按钮（+/-）挪到右上角，排在父组件「全屏/非全屏」按钮正下方。
   父组件那个按钮是 top:16px / right:16px、40×40；缩放控件宽 26px，
   居中在其正下方：right 23px = 16 + (40-26)/2，top 64px = 16 + 40 + 8 间距 */
.pnlm-container .pnlm-controls-container {
    top: 64px;
    left: auto;
    right: 23px;
}
</style>
