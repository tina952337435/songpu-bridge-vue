<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const items = [
    { module: 'home', label: '首页', icon: 'fa-home' },
    { module: 'station-info', label: '测站信息', icon: 'fa-info-circle' },
    { module: 'realtime-monitoring', label: '实时监测', icon: 'fa-tachometer' },
    { module: 'water-features', label: '水情特征', icon: 'fa-bar-chart' },
    { module: 'upstream-water', label: '上游水情', icon: 'fa-arrow-up' },
    { module: 'management', label: '管理制度', icon: 'fa-file-text' },
    { module: 'culture', label: '文化建设', icon: 'fa-star' }
]

function go(module) {
    router.push({ name: module })
}


</script>

<template>
    <div class="nav-wrap">
        <!-- 托板：垫在导航条下面，比它更宽 -->
        <div class="nav-shelf"></div>
        <nav class="bottom-nav">
        <div class="bottom-nav-inner">
            <button
                v-for="item in items"
                :key="item.module"
                class="bottom-nav-btn"
                :class="{ active: route.name === item.module }"
                @click="go(item.module)"
            >
                <span class="nav-icon"><i :class="'fa ' + item.icon"></i></span>
                <span class="nav-label">{{ item.label }}</span>
                <span class="nav-card"></span>
            </button>
        </div>
        </nav>
    </div>
</template>
