<script setup>
import { ref } from 'vue'
import CrossSectionChart from '@/components/charts/CrossSectionChart.vue'
import { stationOverview, equipment, crossSectionChart } from '@/api/station'
import { crossSectionTable } from '@/api/mock'

const index = ref(0)
const total = 3
// 大断面图里的实时水位（由图表组件取到后回传，用于副标题展示）
const liveLevel = ref(null)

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
    <div class="station-carousel" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
        <div class="station-track" :style="{ transform: 'translateX(-' + index * 100 + '%)' }">
            <!-- 子块 1：一览表 -->
            <div class="station-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card overview-card">
                    <h3 class="text-xl font-semibold mb-4">测站基本信息一览表</h3>
                    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
                        <div class="lg:col-span-2">
                            <div class="rounded-xl overflow-hidden shadow-sm" style="background: #ECF6FD;">
                                <svg viewBox="0 0 460 380" style="width: 100%; height: 26rem;" preserveAspectRatio="xMidYMid meet">
                                    <rect width="460" height="380" fill="#ECF6FD"/>
                                    <path d="M -10 200 C 100 170, 160 250, 240 230 S 380 170, 470 200" fill="none" stroke="#0ea5e9" stroke-width="36" opacity="0.22"/>
                                    <path d="M -10 200 C 100 170, 160 250, 240 230 S 380 170, 470 200" fill="none" stroke="#38bdf8" stroke-width="6"/>
                                    <circle cx="250" cy="225" r="13" fill="#ff4d4f" stroke="#ffffff" stroke-width="3"/>
                                    <circle cx="250" cy="225" r="4.5" fill="#ffffff"/>
                                    <text x="250" y="195" text-anchor="middle" font-size="15" font-weight="bold" fill="#111827">松浦大桥站</text>
                                    <text x="250" y="262" text-anchor="middle" font-size="12" fill="#6b7280">叶榭镇团结村</text>
                                    <text x="26" y="196" font-size="13" font-weight="bold" fill="#0369a1">黄浦江</text>
                                    <text x="14" y="256" font-size="12" fill="#6b7280">← 上游</text>
                                    <text x="446" y="196" text-anchor="end" font-size="12" fill="#6b7280">下游 →</text>
                                    <text x="446" y="362" text-anchor="end" font-size="12" fill="#0ea5e9">上海市松江区</text>
                                </svg>
                            </div>
                        </div>
                        <div class="lg:col-span-3 overflow-x-auto">
                            <table class="min-w-full text-sm">
                                <thead>
                                    <tr class="border-b border-gray-200 dark:border-gray-700">
                                        <th class="py-1.5 px-3 text-left whitespace-nowrap">项目</th>
                                        <th class="py-1.5 px-3 text-left">内容</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
                                    <tr v-for="(row, i) in stationOverview" :key="i">
                                        <td class="py-1.5 px-3 font-medium whitespace-nowrap">{{ row.key }}</td>
                                        <td class="py-1.5 px-3 whitespace-pre-line">{{ row.value }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 子块 2：设备信息 -->
            <div class="station-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card equipment-card">
                    <h3 class="text-xl font-semibold mb-4">监测设备信息</h3>
                    <div class="equipment-grid">
                        <div v-for="(e, i) in equipment" :key="i" class="equipment-item">
                            <img :src="e.img" :alt="e.name">
                            <h4>{{ e.name }}</h4>
                            <p v-for="(s, j) in e.specs" :key="j">{{ s }}</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 子块 3：大断面图 -->
            <div class="station-slide">
                <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card">
                    <h3 class="text-xl font-semibold mb-4">大断面图</h3>
                    <p class="text-sm text-gray-500 mb-3">
                        <!-- {{ crossSectionChart.sectionName }} · 施测 {{ crossSectionChart.surveyDate }} · 测时水位 {{ crossSectionChart.UPZ }}m -->
                        <template v-if="liveLevel !== null"><b style="color:#0ea5e9;">实时水位 {{ liveLevel }}m</b></template>
                    </p>
                    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
                        <div class="lg:col-span-5">
                            <CrossSectionChart @level="v => (liveLevel = v)" />
                        </div>
                        <!-- 测点数据表（暂时隐藏） -->
                        <div class="lg:col-span-2 overflow-auto hidden" style="max-height: 440px;">
                            <table class="min-w-full text-sm">
                                <thead class="sticky top-0" style="background: #ECF6FD;">
                                    <tr class="border-b border-gray-200 dark:border-gray-700">
                                        <th class="py-2 px-3 text-left">起点距(m)</th>
                                        <th class="py-2 px-3 text-left">河底高程(m)</th>
                                        <th class="py-2 px-3 text-left">水深(m)</th>
                                        <th class="py-2 px-3 text-left">流速(m/s)</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                                    <tr v-for="(r, i) in crossSectionTable" :key="i">
                                        <td class="py-2 px-3">{{ r.distance }}</td>
                                        <td class="py-2 px-3">{{ r.bed }}</td>
                                        <td class="py-2 px-3">{{ r.depth }}</td>
                                        <td class="py-2 px-3">{{ r.velocity }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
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
