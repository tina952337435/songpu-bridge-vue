<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const date = ref('')
const time = ref('')
const week = ref('')
let timer = null

function update() {
    const now = new Date()
    const p = n => String(n).padStart(2, '0')
    date.value = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
    week.value = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()]
    time.value = `${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`
}

onMounted(() => {
    update()
    timer = setInterval(update, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
    <header
        class="bg-white dark:bg-dark-bg shadow-md fixed top-0 left-0 right-0 z-40 transition-colors duration-300"
        style="background: linear-gradient(90deg, #0ea5e9 0%, #38bdf8 100%);"
    >
        <div class="container mx-auto px-6 py-4" style="max-width: 90%;">
            <div class="flex flex-col md:flex-row justify-between items-center">
                <div class="flex items-center mb-4 md:mb-0">
                    <img
                        src="/images/中国水文.png"
                        alt="中国水文"
                        class="h-12 w-auto mr-2"
                        style="filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.15));"
                    >
                    <h1 class="text-2xl font-bold text-primary dark:text-secondary" style="color: #fff; white-space: nowrap;">
                        松浦大桥水文测站数字展示系统
                    </h1>
                </div>

                <!-- 天气 + 日期时间：一块半透明玻璃条，信息分区清楚 -->
                <div class="head-meta">
                    <div class="meta-weather">
                        <i class="fa fa-sun-o"></i>
                        <span class="meta-weather-text">晴</span>
                        <b>20-28℃</b>
                    </div>
                    <span class="meta-divider"></span>
                    <div class="meta-date">
                        <span>{{ date }} {{ week }}</span>
                        <b>{{ time }}</b>
                    </div>
                </div>
            </div>
        </div>

        <!-- 波浪装饰 -->
        <svg class="block w-full" viewBox="0 0 1440 60" preserveAspectRatio="none" style="height: 22px; display: block;">
            <path d="M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z" fill="#f0f9ff">
                <animate
                    attributeName="d"
                    dur="9s"
                    repeatCount="indefinite"
                    values="
                        M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z;
                        M0,30 C240,0 480,60 720,30 C960,0 1200,60 1440,30 L1440,60 L0,60 Z;
                        M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z
                    "
                />
            </path>
        </svg>
    </header>
</template>

<style scoped>
.head-meta {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 1.125rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 255, 255, 0.32);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-shadow: 0 4px 16px rgba(2, 61, 110, 0.12);
    color: #fff;
    white-space: nowrap;
}
.meta-weather {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.9375rem;
}
.meta-weather i {
    font-size: 1.125rem;
    color: #fde047;
    filter: drop-shadow(0 0 6px rgba(253, 224, 71, 0.5));
}
.meta-weather-text {
    font-weight: 600;
}
.meta-weather b {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    opacity: 0.9;
}
.meta-divider {
    width: 1px;
    height: 1.5rem;
    background: rgba(255, 255, 255, 0.35);
}
.meta-date {
    display: flex;
    flex-direction: column;
    line-height: 1.25;
    text-align: right;
}
.meta-date span {
    font-size: 0.75rem;
    opacity: 0.85;
}
.meta-date b {
    font-size: 1.0625rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
}
</style>
