<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { sig } from '@/utils/number'

/**
 * 数字滚动：数值变化时从旧值平滑滚到新值（首次从 0 滚上来）。
 * 每次真正发生变化时，整体闪一下高亮，提示观众「数据更新了」。
 */
const props = defineProps({
    value: { type: [Number, String], default: null },
    // 固定小数位（水位 2、雨量 1）
    decimals: { type: Number, default: null },
    // 有效数字（流量 3），与 decimals 二选一
    sigDigits: { type: Number, default: null },
    duration: { type: Number, default: 1500 }
})

const display = ref('—')
const flash = ref(false)
let raf = null
let flashTimer = null
let first = true

function format(n) {
    if (props.sigDigits) return sig(n, props.sigDigits)
    if (props.decimals != null) return n.toFixed(props.decimals)
    return String(n)
}

function animate(from, to) {
    cancelAnimationFrame(raf)
    const start = performance.now()
    const step = now => {
        const t = Math.min(1, (now - start) / props.duration)
        const eased = 1 - Math.pow(1 - t, 3)      // easeOutCubic
        display.value = format(from + (to - from) * eased)
        if (t < 1) raf = requestAnimationFrame(step)
        else display.value = format(to)
    }
    raf = requestAnimationFrame(step)
}

watch(
    () => props.value,
    (nv, ov) => {
        const to = Number(nv)
        if (nv == null || nv === '' || !Number.isFinite(to)) {
            display.value = nv == null || nv === '' ? '—' : String(nv)
            return
        }
        const from = Number.isFinite(Number(ov)) && ov !== null && ov !== '' ? Number(ov) : 0
        animate(from, to)

        // 首次不闪，之后每次更新闪一下
        if (!first) {
            flash.value = true
            clearTimeout(flashTimer)
            flashTimer = setTimeout(() => { flash.value = false }, 900)
        }
        first = false
    },
    { immediate: true }
)

onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    clearTimeout(flashTimer)
})
</script>

<template>
    <span class="anim-num" :class="{ 'anim-flash': flash }">{{ display }}</span>
</template>

<style scoped>
.anim-num {
    display: inline-block;
    font-variant-numeric: tabular-nums;
    transition: color 0.3s ease, text-shadow 0.3s ease;
}
/* 数值更新时的高亮，0.9s 淡出 */
.anim-flash {
    animation: numFlash 1.2s ease-out;
}
@keyframes numFlash {
    0% {
        color: #bae6fd;
        text-shadow: 0 0 20px rgba(56, 189, 248, 1), 0 0 40px rgba(56, 189, 248, 0.7);
        transform: scale(1.08);
    }
    100% {
        color: inherit;
        text-shadow: none;
        transform: scale(1);
    }
}
</style>
