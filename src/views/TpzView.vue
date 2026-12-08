<script setup>
import PanoramaViewer from '@/components/panorama/PanoramaViewer.vue'

// 独立打包（vite.tpz.config.js）时 base 是 './'，所以素材路径走 BASE_URL，两种打包都能用
const BASE = import.meta.env.BASE_URL

// 立方体全景六面图，顺序固定：前/右/后/左/上/下。
// tpz 素材是标准三轴命名：pz=前(+Z)、px=右(+X)、nz=后(-Z)、nx=左(-X)、py=上(+Y)、ny=下(-Y)
// 用 JPG 不用 PNG：同样是 3000×3000，PNG 六面 65MB、JPG 只有 5.6MB，
// 部署到带宽小的服务器上（实测 300KB/s 左右）打开速度差十倍以上，画质肉眼看不出区别。
// 原始 PNG 仍留在 public/images/tpz/ 里，要换回来改扩展名即可。
const faces = [
    `${BASE}images/tpz/pz.jpg`, // 前
    `${BASE}images/tpz/px.jpg`, // 右
    `${BASE}images/tpz/nz.jpg`, // 后
    `${BASE}images/tpz/nx.jpg`, // 左
    `${BASE}images/tpz/py.jpg`, // 上
    `${BASE}images/tpz/ny.jpg`  // 下
]

// 单独打包成 720 单页时（dist-tpz），不需要「返回首页」按钮
defineProps({ home: { type: Boolean, default: true } })

// 默认视角：按客户给的参考截图反解出来的（无人机俯视站区，全景偏左看河）
const yaw = 328.95
const pitch = -4.45
const hfov = 119.5

// 监测项标注。yaw/pitch 由全景立体投影反解得到：把参考截图里设备所在的像素
// 反算成球面坐标，换任何视角都会跟着场景走。
//   水位 —— 河上的自记水位计房（红顶小屋）
//   水质 —— 水位计房外侧栈桥平台的左边角（客户箭头位置）
//   流量 —— 平台下方、太阳能板正下方的那根桥墩（客户箭头位置）
//   雨量 —— 观测场里翻斗式雨量计
//   蒸发 —— 观测场里的 E601 蒸发皿（圆形水泥坑里）
// dir: 'left' 文字牌挂左侧、'down' 挂落点下方 —— 三点挨得近，用来错开避免互相遮挡
// 数值为演示占位，接后端后替换
const hotspots = [
    { yaw: -54.2, pitch: -16.8, icon: 'fa-tint', label: '水位', value: '2.85', unit: 'm', color: '#ef4444' },
    { yaw: -56.4, pitch: -20.0, icon: 'fa-exchange', label: '流量', value: '1250', unit: 'm³/s', color: '#22c55e', dir: 'down' },
    { yaw: -60.6, pitch: -18.0, icon: 'fa-tint', label: '水质', value: 'Ⅲ类', color: '#a855f7', dir: 'left' },
    { yaw: 21.6, pitch: -14.6, icon: 'fa-tint', label: '雨量', value: '0', unit: 'mm', color: '#3b82f6' },
    { yaw: 20.2, pitch: -16.8, icon: 'fa-sun-o', label: '蒸发', value: '2.5', unit: 'mm', color: '#eab308', dir: 'left' }
]
</script>

<template>
    <!-- 独立页（路由 meta.bare）：不套站点外壳，全景直接铺满整个浏览器窗口 -->
    <div class="fixed inset-0 bg-black">
        <PanoramaViewer
            :faces="faces"
            :hotspots="hotspots"
            :yaw="yaw"
            :pitch="pitch"
            :hfov="hfov"
        />

        <!-- 返回首页（缩放按钮由 PanoramaViewer 排在本按钮正下方）；单独打包时没有首页，隐藏 -->
        <router-link
            v-if="home"
            to="/"
            class="absolute top-4 right-4 z-10 flex items-center justify-center rounded-full text-white shadow-lg transition-colors bg-black/45 hover:bg-black/65"
            style="width: 40px; height: 40px; backdrop-filter: blur(6px); border: 1px solid rgb(255 255 255 / 0.25);"
            title="返回首页"
        >
            <i class="fa fa-home" style="font-size: 18px;"></i>
        </router-link>
    </div>
</template>
