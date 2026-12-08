<script setup>
import { ref, shallowRef, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as pdfjsLib from 'pdfjs-dist/build/pdf'
// 直接用 Vite 的 ?worker 建 worker 端口，不靠 workerSrc 的 URL 推断。
// 用 workerSrc 时安卓 WebView 里常走「fake worker」兜底，而那套兜底又拿不到
// WorkerMessageHandler，就报 "Setting up fake worker failed"。
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.js?worker'

// 用 pdf.js 自己渲染（不用浏览器自带阅读器：那套会跟随系统变黑底、表现不一致）。
// 所有页竖向排开、连续滚动 —— 滚轮就能往下看，不用点上一页/下一页。
// 页面用 IntersectionObserver 懒渲染，几十页的大文件也只画看得到的那几页。
pdfjsLib.GlobalWorkerOptions.workerPort = new PdfWorker()

const props = defineProps({
    src: { type: String, required: true }
})

const scrollEl = ref(null)
const doc = shallowRef(null)
const pageSizes = ref([])     // 每页原始尺寸（scale=1）
const total = ref(0)
const current = ref(1)
const loading = ref(true)
const errorMsg = ref('')
const zoom = ref(1)   // 默认 100% = 整页适配
const scale = ref(1)

let observer = null
let renderToken = 0
const canvasMap = new Map()   // 页码 -> canvas 元素
const renderedKey = new Map() // 页码 -> 已渲染的 scale（避免重复渲染）

function setCanvas(no, el) {
    if (el) canvasMap.set(no, el)
    else canvasMap.delete(no)
}

function computeScale() {
    if (!scrollEl.value || !pageSizes.value.length) return
    // 默认「整页可见」：宽高都塞得下，滚轮往下就是下一页；zoom=1 即适配，放大再按比例变大
    const availW = scrollEl.value.clientWidth - 32
    const availH = scrollEl.value.clientHeight - 32
    const maxW = Math.max(...pageSizes.value.map(s => s.w))
    const maxH = Math.max(...pageSizes.value.map(s => s.h))
    scale.value = Math.max(0.15, Math.min(availW / maxW, availH / maxH) * zoom.value)
}

async function renderPage(no) {
    const canvas = canvasMap.get(no)
    if (!canvas || !doc.value) return
    if (renderedKey.get(no) === scale.value) return
    renderedKey.set(no, scale.value)
    const token = renderToken
    try {
        const page = await doc.value.getPage(no)
        if (token !== renderToken) return
        const dpr = window.devicePixelRatio || 1
        const vp = page.getViewport({ scale: scale.value * dpr })
        canvas.width = Math.floor(vp.width)
        canvas.height = Math.floor(vp.height)
        canvas.style.width = Math.floor(vp.width / dpr) + 'px'
        canvas.style.height = Math.floor(vp.height / dpr) + 'px'
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
    } catch (e) {
        if (e && e.name !== 'RenderingCancelledException') renderedKey.delete(no)
    }
}

function observeAll() {
    if (observer) observer.disconnect()
    observer = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (en.isIntersecting) renderPage(Number(en.target.dataset.page))
        })
    }, { root: scrollEl.value, rootMargin: '600px 0px' })
    document.querySelectorAll('.pdf-page-wrap').forEach(el => observer.observe(el))
}

function rerender(keepScroll = true) {
    const ratio = keepScroll && scrollEl.value
        ? scrollEl.value.scrollTop / Math.max(1, scrollEl.value.scrollHeight)
        : 0
    renderToken++
    renderedKey.clear()
    canvasMap.forEach(c => { c.width = 0; c.height = 0 })
    computeScale()
    nextTick(() => {
        if (keepScroll && scrollEl.value) {
            scrollEl.value.scrollTop = ratio * scrollEl.value.scrollHeight
        }
        observeAll()
    })
}

async function loadDoc(url) {
    loading.value = true
    errorMsg.value = ''
    current.value = 1
    renderedKey.clear()
    canvasMap.clear()
    if (observer) { observer.disconnect(); observer = null }
    if (doc.value) { try { doc.value.destroy() } catch { /* ignore */ } doc.value = null }

    try {
        const d = await pdfjsLib.getDocument(url).promise
        doc.value = d
        total.value = d.numPages
        const sizes = []
        for (let i = 1; i <= d.numPages; i++) {
            const p = await d.getPage(i)
            const vp = p.getViewport({ scale: 1 })
            sizes.push({ w: vp.width, h: vp.height })
        }
        pageSizes.value = sizes
        loading.value = false
        await nextTick()
        renderToken++
        computeScale()
        // 容器高度可能还没稳定，稍后再校一次
        setTimeout(() => rerender(false), 80)
        if (scrollEl.value) scrollEl.value.scrollTop = 0
        observeAll()
    } catch (e) {
        errorMsg.value = 'PDF 加载失败：' + (e && e.message ? e.message : e)
        loading.value = false
    }
}

// 滚动时更新「第几页」指示
function onScroll() {
    const el = scrollEl.value
    if (!el) return
    const mid = el.scrollTop + el.clientHeight * 0.35
    let acc = 0
    for (let i = 0; i < pageSizes.value.length; i++) {
        const h = pageSizes.value[i].h * scale.value + 16
        if (mid < acc + h) { current.value = i + 1; return }
        acc += h
    }
    current.value = pageSizes.value.length
}

let resizeTimer = null
let stageObserver = null
function onResize() {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => rerender(true), 200)
}

watch(() => props.src, url => loadDoc(url))
watch(zoom, () => rerender(true))

onMounted(() => {
    window.addEventListener('resize', onResize)
    // 容器尺寸变化（首次挂载、切页、窗口缩放）时重新算缩放和重绘
    stageObserver = new ResizeObserver(() => onResize())
    if (scrollEl.value) stageObserver.observe(scrollEl.value)
    loadDoc(props.src)
})
onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize)
    if (stageObserver) stageObserver.disconnect()
    clearTimeout(resizeTimer)
    if (observer) observer.disconnect()
    renderToken++
    if (doc.value) { try { doc.value.destroy() } catch { /* ignore */ } }
})
</script>

<template>
    <div class="pdf-viewer">
        <div class="pdf-bar">
            <span class="pdf-page">
                第 <b>{{ current }}</b> / {{ total }} 页
            </span>
            <span class="pdf-gap"></span>
            <button class="pdf-btn" :disabled="zoom <= 1" @click="zoom = Math.max(1, +(zoom - 0.2).toFixed(2))" title="缩小">
                <i class="fa fa-search-minus"></i>
            </button>
            <span class="pdf-zoom">{{ Math.round(zoom * 100) }}%</span>
            <button class="pdf-btn" :disabled="zoom >= 2.5" @click="zoom = Math.min(2.5, +(zoom + 0.2).toFixed(2))" title="放大">
                <i class="fa fa-search-plus"></i>
            </button>
            <a class="pdf-btn" :href="src" target="_blank" rel="noopener" title="新窗口打开">
                <i class="fa fa-external-link"></i>
            </a>
        </div>

        <div ref="scrollEl" class="pdf-stage" @scroll.passive="onScroll">
            <div v-if="loading" class="pdf-tip"><i class="fa fa-spinner fa-spin"></i> 正在加载…</div>
            <div v-else-if="errorMsg" class="pdf-tip">{{ errorMsg }}</div>
            <div
                v-for="(s, i) in pageSizes"
                :key="i"
                class="pdf-page-wrap"
                :data-page="i + 1"
                :style="{ width: s.w * scale + 'px', height: s.h * scale + 'px' }"
            >
                <canvas :ref="el => setCanvas(i + 1, el)"></canvas>
                <span class="pdf-page-no">{{ i + 1 }}</span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pdf-viewer {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: #eef2f7;
}
.pdf-bar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.375rem 0.75rem;
    background: #ffffff;
    border-bottom: 1px solid #e5e9f0;
    border-radius: 0.5rem 0.5rem 0 0;
    color: #374151;
    font-size: 0.8125rem;
}
.pdf-page b {
    color: #0ea5e9;
    font-weight: 600;
}
.pdf-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.75rem;
    height: 1.75rem;
    padding: 0 0.375rem;
    border-radius: 0.375rem;
    color: #374151;
    background: transparent;
    transition: background 0.15s;
}
.pdf-btn:hover:not(:disabled) {
    background: #e8f1fb;
}
.pdf-btn:disabled {
    opacity: 0.35;
    cursor: default;
}
.pdf-gap {
    flex: 1 1 auto;
}
.pdf-zoom {
    min-width: 2.75rem;
    text-align: center;
    color: #4b5563;
}
.pdf-stage {
    flex: 1 1 auto;
    min-height: 0;
    /* 放大后页面会比可视区宽，允许横向拖动查看（配合上面的「整页适配 × 2」） */
    overflow: auto;
    padding: 0.75rem 0.75rem 1rem;
    display: flex;
    flex-direction: column;
    /* safe center：内容比容器宽时从左缘开始，不会被裁掉左边 */
    align-items: safe center;
    gap: 1rem;
    scroll-behavior: auto;
    background: #eef2f7;
}
.pdf-page-wrap {
    position: relative;
    flex: 0 0 auto;
    background: #fff;
    box-shadow: 0 2px 10px rgb(15 23 42 / 0.12);
    border-radius: 0.125rem;
    overflow: hidden;
}
.pdf-page-wrap canvas {
    display: block;
    width: 100%;
    height: 100%;
}
.pdf-page-no {
    position: absolute;
    right: 0.5rem;
    bottom: 0.375rem;
    padding: 0 0.375rem;
    border-radius: 0.25rem;
    background: rgb(15 23 42 / 0.06);
    color: #94a3b8;
    font-size: 0.6875rem;
    line-height: 1.5;
    pointer-events: none;
}
.pdf-tip {
    align-self: center;
    margin-top: 2rem;
    color: #6b7280;
    font-size: 0.875rem;
}
</style>
