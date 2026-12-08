<script setup>
import { ref, onActivated } from 'vue'
import { waterFeatures } from '@/api/station'

// 每次切进本页重播一次入场动画（keep-alive 缓存下需要换 key 才能重放）
const playKey = ref(0)
onActivated(() => { playKey.value++ })
</script>

<template>
    <div :key="playKey" class="water-features-grid">
        <div
            v-for="(f, i) in waterFeatures"
            :key="f.title"
            class="card-rise wf-card bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card"
            :style="{ animationDelay: (i * 110) + 'ms' }"
        >
            <div class="flex items-center mb-4">
                <div class="w-12 h-12 rounded-lg flex items-center justify-center mr-4" :class="f.iconBox">
                    <i :class="['fa', f.icon, f.iconColor, 'text-2xl']"></i>
                </div>
                <h3 class="text-xl font-semibold">{{ f.title }}</h3>
            </div>

            <ul class="wf-list">
                <li v-for="(it, j) in f.items" :key="j" class="wf-row">
                    <!-- 指标名（浅灰小字）与数值（蓝色加粗大字）分开，一眼看出重点 -->
                    <span class="wf-label">{{ it.label }}</span>
                    <span class="wf-value">
                        {{ it.value }}<small v-if="it.unit">{{ it.unit }}</small>
                    </span>
                    <span class="wf-time">{{ it.time || '' }}</span>
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped>
/* 上面三块、下面两块：6 列栅格，上排每块 2 列，下排每块 3 列 */
.water-features-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 1.5rem;
    min-height: calc(100vh - 15.875rem);
    align-content: center;
}
.wf-card:nth-child(-n + 3) {
    grid-column: span 2;
}
.wf-card:nth-child(n + 4) {
    grid-column: span 3;
}

.wf-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}
.wf-row {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    padding-bottom: 0.375rem;
    border-bottom: 1px dashed rgba(148, 163, 184, 0.28);
}
.wf-row:last-child {
    border-bottom: none;
}
.wf-label {
    flex: 0 0 auto;
    font-size: 0.9375rem;
    color: #64748b;
    white-space: nowrap;
}
.wf-value {
    flex: 1 1 auto;
    text-align: right;
    font-size: 1.375rem;
    font-weight: 700;
    color: #0ea5e9;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}
.wf-value small {
    margin-left: 0.125rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #64748b;
}
.wf-time {
    flex: 0 0 auto;
    min-width: 10rem;
    text-align: right;
    font-size: 0.75rem;
    color: #94a3b8;
    white-space: nowrap;
}
</style>
