<script setup>
import { computed } from 'vue'
import { timeline } from '@/api/station'

// 横向时间轴：中间一条分段轴线，上下列里程碑卡片
const PHASES = [
    { key: 'p1', name: '建站起步', cls: 'seg1' },
    { key: 'p2', name: '观测自动化', cls: 'seg2' },
    { key: 'p3', name: '监测能力拓展', cls: 'seg3' }
]

// 6 列，每列上下各一条：第 i 列放第 2i（上）、2i+1（下）
const columns = computed(() => {
    const cols = []
    for (let i = 0; i < timeline.length; i += 2) {
        cols.push({
            top: timeline[i],
            bottom: timeline[i + 1] || null
        })
    }
    return cols
})
</script>

<template>
    <div class="htl">
        <div class="htl-body">
            <!-- 轴线：三段 + 箭头 -->
            <div class="htl-axis">
                <div v-for="p in PHASES" :key="p.key" class="htl-seg" :class="p.cls">
                    <span>{{ p.name }}</span>
                </div>
            </div>

            <!-- 卡片列 -->
            <div class="htl-cols">
                <div v-for="(col, i) in columns" :key="i" class="htl-col" :style="{ animationDelay: (i * 90) + 'ms' }">
                    <!-- 上 -->
                    <template v-if="col.top">
                        <div class="htl-card top">
                            <span class="card-mark">{{ col.top.year.replace(/\D/g, '').slice(0, 4) }}</span>
                            <h4>{{ col.top.year }}</h4>
                            <p>{{ col.top.text }}</p>
                        </div>
                        <span class="htl-connector top"></span>
                        <span class="htl-dot"></span>
                    </template>

                    <!-- 下 -->
                    <template v-if="col.bottom">
                        <span class="htl-dot low"></span>
                        <span class="htl-connector bottom"></span>
                        <div class="htl-card bottom">
                            <span class="card-mark">{{ col.bottom.year.replace(/\D/g, '').slice(0, 4) }}</span>
                            <h4>{{ col.bottom.year }}</h4>
                            <p>{{ col.bottom.text }}</p>
                        </div>
                    </template>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.htl {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 520px;
    padding: 0.25rem 0;
}

/* 标题 */
/* 主体 */
.htl-body {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
}

/* 轴线 */
.htl-axis {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1.75rem;
    transform: translateY(-50%);
    display: flex;
    gap: 0.375rem;
    z-index: 1;
}
.htl-seg {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    color: #fff;
    font-size: 0.875rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    box-shadow: 0 6px 16px rgba(14, 165, 233, 0.22);
    /* 右端箭头 */
    clip-path: polygon(0 0, calc(100% - 1rem) 0, 100% 50%, calc(100% - 1rem) 100%, 0 100%);
    margin-right: -0.375rem;
}
.htl-seg:first-child {
    clip-path: polygon(0 0, calc(100% - 1rem) 0, 100% 50%, calc(100% - 1rem) 100%, 0 100%, 0.75rem 50%);
    padding-left: 1.5rem;
}
.htl-seg:last-child {
    clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 0.75rem 50%);
    padding-left: 1rem;
    margin-right: 0;
}
.seg1 { background: linear-gradient(135deg, #38bdf8, #0ea5e9); }
.seg2 { background: linear-gradient(135deg, #22d3ee, #0891b2); }
.seg3 { background: linear-gradient(135deg, #2563eb, #0ea5e9); }

/* 列 */
.htl-cols {
    position: relative;
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.75rem;
    height: 100%;
    z-index: 2;
}
.htl-col {
    position: relative;
    animation: colIn 0.5s ease both;
}
@keyframes colIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
}

/* 卡片 */
.htl-card {
    position: absolute;
    left: 0;
    right: 0;
    padding: 0.75rem 0.875rem;
    border-radius: 0.625rem;
    display: flex;
    flex-direction: column;
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid rgba(186, 230, 253, 0.9);
    box-shadow: 0 4px 14px rgba(14, 165, 233, 0.1);
}
.htl-card.top {
    bottom: calc(50% + 1.75rem);
    min-height: 12.5rem;
}
.htl-card.bottom {
    top: calc(50% + 1.75rem);
    min-height: 12.5rem;
}
.htl-card h4 {
    font-size: 1.375rem;
    font-weight: 700;
    color: #0ea5e9;
}
.htl-card p {
    margin-top: 0.5rem;
    font-size: 0.9375rem;
    line-height: 1.7;
    color: #64748b;
}
.dark .htl-card {
    background: rgba(30, 41, 59, 0.92);
    border-color: rgba(56, 189, 248, 0.3);
}
.dark .htl-card p { color: #94a3b8; }

.card-mark {
    position: absolute;
    right: 0.5rem;
    bottom: 0.125rem;
    font-size: 2.75rem;
    font-weight: 800;
    line-height: 1;
    color: rgba(14, 165, 233, 0.08);
    letter-spacing: -0.02em;
    pointer-events: none;
    user-select: none;
}

/* 连接线 + 节点 */
.htl-connector {
    position: absolute;
    left: 50%;
    width: 2px;
    height: 1.75rem;
    margin-left: -1px;
    background: #7dd3fc;
}
.htl-connector.top {
    bottom: 50%;
}
.htl-connector.bottom {
    top: 50%;
}
.htl-dot {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0.5rem;
    height: 0.5rem;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: #0ea5e9;
    border: 2px solid #fff;
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
    z-index: 3;
}

</style>
