<script setup>
import { homeIntro, station } from '@/api/station'

// 模块快捷入口（纯导航配置，不含业务数据）
const homeButtons = [
    { module: 'station-info', label: '测站信息', desc: '基本情况 · 监测设备 · 大断面', icon: 'fa-info-circle', bg: 'bg-blue-100', darkBg: 'dark:bg-blue-900/30', color: 'text-primary dark:text-secondary' },
    { module: 'realtime-monitoring', label: '实时监测', desc: '720°全景 · 要素标注', icon: 'fa-tachometer', bg: 'bg-green-100', darkBg: 'dark:bg-green-900/30', color: 'text-success dark:text-green-400' },
    { module: 'water-features', label: '水情特征', desc: '水位 · 流量 · 降水 · 蒸发', icon: 'fa-bar-chart', bg: 'bg-yellow-100', darkBg: 'dark:bg-yellow-900/30', color: 'text-warning dark:text-yellow-400' },
    { module: 'upstream-water', label: '上游水情', desc: '测站分布 · 来水比例', icon: 'fa-arrow-up', bg: 'bg-purple-100', darkBg: 'dark:bg-purple-900/30', color: 'text-purple-600 dark:text-purple-400' },
    { module: 'management', label: '管理制度', desc: '任务书 · 测报方案', icon: 'fa-file-text', bg: 'bg-red-100', darkBg: 'dark:bg-red-900/30', color: 'text-danger dark:text-red-400' },
    { module: 'culture', label: '文化建设', desc: '发展历程 · 荣誉 · 图集', icon: 'fa-star', bg: 'bg-indigo-100', darkBg: 'dark:bg-indigo-900/30', color: 'text-indigo-600 dark:text-indigo-400' }
]
</script>

<template>
    <div class="home-layout">
        <!-- 左：实景图 + 简介 -->
        <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg overflow-hidden module-card home-intro">
            <!-- 实景图（取自 720 全景，不是网图），左下角压标题与关键信息 -->
            <div class="hero-wrap">
                <img :src="homeIntro.image" :alt="homeIntro.imageAlt">
                <div class="hero-mask"></div>
                <div class="hero-caption">
                    <h2>{{ station.name }}</h2>
                    <p>{{ station.address }} · {{ station.basin }}{{ station.waterSystem }}</p>
                    <div class="hero-tags">
                        <span v-for="h in homeIntro.highlights" :key="h.label">
                            {{ h.label }}　<b>{{ h.value }}</b>
                        </span>
                    </div>
                </div>
            </div>

            <div class="home-text">
                <h3 class="text-xl font-semibold mb-3">{{ homeIntro.title }}</h3>
                <div class="space-y-2">
                    <p v-for="p in homeIntro.paragraphs" :key="p.label">
                        <strong>{{ p.label }}：</strong>{{ p.text }}
                    </p>
                </div>
            </div>
        </div>

        <!-- 右：快速入口 -->
        <div class="home-buttons">
            <router-link
                v-for="b in homeButtons"
                :key="b.module"
                :to="{ name: b.module }"
                class="btn-touch rounded-xl shadow-md"
                :class="[b.bg, b.darkBg]"
            >
                <div class="text-center">
                    <i :class="['fa', b.icon, b.color, 'text-3xl', 'mb-2']"></i>
                    <p class="font-medium">{{ b.label }}</p>
                    <p class="btn-desc">{{ b.desc }}</p>
                </div>
            </router-link>
        </div>
    </div>
</template>

<style scoped>
/* 首页两栏：大屏自适应，跟其它页一样用 rem 让根字号缩放带动整体 */
.home-layout {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 2rem;
    /* 首页底部还有页脚，比其它页多扣一条页脚高度，保证不出滚动条 */
    height: calc(100vh - 18.5rem);
}
.home-intro {
    display: flex;
    flex-direction: column;
    min-height: 0;
}
.hero-wrap {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
}
.hero-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 55%;
    display: block;
}
.hero-mask {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(3, 24, 43, 0.82) 0%, rgba(3, 24, 43, 0.35) 38%, rgba(3, 24, 43, 0) 70%);
}
.hero-caption {
    position: absolute;
    left: 1.5rem;
    right: 1.5rem;
    bottom: 1.25rem;
    color: #fff;
}
.hero-caption h2 {
    font-size: 1.75rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.45);
}
.hero-caption p {
    margin-top: 0.25rem;
    font-size: 0.875rem;
    color: rgba(255, 255, 255, 0.85);
}
.hero-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    color: rgba(255, 255, 255, 0.8);
}
.hero-tags b {
    color: #fff;
    font-weight: 600;
}
.home-text {
    flex: 0 0 auto;
    padding: 1.25rem 1.5rem;
    color: #374151;
    font-size: 0.9375rem;
    line-height: 1.7;
}
.dark .home-text {
    color: #d1d5db;
}
.home-buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 1fr;
    gap: 1rem;
}
.home-buttons .btn-touch {
    min-height: 0;
    height: 100%;
}
.btn-desc {
    margin-top: 0.375rem;
    font-size: 0.75rem;
    color: #6b7280;
}
.dark .btn-desc {
    color: #9ca3af;
}
</style>
