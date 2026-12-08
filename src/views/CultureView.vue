<script setup>
import { ref } from 'vue'
import Panorama3D from '@/components/culture/Panorama3D.vue'
import HistoryGallery from '@/components/culture/HistoryGallery.vue'
import HistoryTimeline from '@/components/culture/HistoryTimeline.vue'
import HonorWall from '@/components/culture/HonorWall.vue'

const index = ref(0)
const total = 4

function goTo(i) {
    index.value = Math.max(0, Math.min(i, total - 1))
}
function prev() { goTo(index.value - 1) }
function next() { goTo(index.value + 1) }

let touchStartX = null
function onTouchStart(e) { touchStartX = e.touches[0].clientX }
function onTouchEnd(e) {
    if (touchStartX === null) return
    const dx = e.changedTouches[0].clientX - touchStartX
    if (Math.abs(dx) > 50) dx < 0 ? next() : prev()
    touchStartX = null
}
</script>

<template>
    <div class="culture-carousel" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
        <div class="culture-track" :style="{ transform: 'translateX(-' + index * 100 + '%)' }">
            <!-- 子块 1：3D 全景漫游 -->
            <div class="culture-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
                    <h3 class="text-xl font-semibold mb-4">3D 全景漫游</h3>
                    <Panorama3D />
                </div>
            </div>

            <!-- 子块 2：荣誉墙 -->
            <div class="culture-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
                    <h3 class="text-xl font-semibold mb-4">荣誉墙</h3>
                    <HonorWall />
                </div>
            </div>

            <!-- 子块 3：行业活动与人才培养 -->
            <div class="culture-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
                    <h3 class="text-xl font-semibold mb-4">行业活动与人才培养</h3>
                    <HistoryGallery />
                </div>
            </div>

            <!-- 子块 4：历史发展历程 -->
            <div class="culture-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
                    <h3 class="text-xl font-semibold mb-4">发展历程</h3>
                    <HistoryTimeline />
                </div>
            </div>
        </div>

        <button class="carousel-arrow prev" :disabled="index === 0" @click="prev" aria-label="上一个">
            <i class="fa fa-chevron-left"></i>
        </button>
        <button class="carousel-arrow next" :disabled="index === total - 1" @click="next" aria-label="下一个">
            <i class="fa fa-chevron-right"></i>
        </button>
        <div class="carousel-dots">
            <span v-for="i in total" :key="i" class="dot" :class="{ active: i - 1 === index }"></span>
        </div>
    </div>
</template>
