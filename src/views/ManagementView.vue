<script setup>
import { ref } from 'vue'
import PdfViewer from '@/components/PdfViewer.vue'
import { managementDocs } from '@/api/station'

// 默认选中第一份
const index = ref(0)
</script>

<template>
    <div class="management-layout grid grid-cols-1 lg:grid-cols-4 gap-6">
        <!-- 左：制度列表 -->
        <div class="lg:col-span-1">
            <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card h-full">
                <h3 class="text-xl font-semibold mb-4">制度列表</h3>
                <ul class="space-y-3">
                    <li v-for="(d, i) in managementDocs" :key="d.file">
                        <button
                            class="w-full text-left p-3 rounded-lg transition-colors"
                            :class="i === index ? 'text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'"
                            :style="i === index ? { background: '#0ea5e9', borderRadius: '0.5rem' } : {}"
                            @click="index = i"
                        >
                            <i class="fa fa-file-text-o mr-2"></i>{{ d.name }}
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <!-- 右：制度 PDF 在线预览 -->
        <div class="lg:col-span-3">
            <div class="bg-white dark:bg-dark-card rounded-xl shadow-lg p-6 module-card h-full preview-card">
                <div class="preview-body">
                    <!-- 自己用 pdf.js 渲染，不用浏览器自带阅读器（那套会跟随系统变黑底） -->
                    <PdfViewer :src="managementDocs[index].file" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.management-layout {
    /* 与其它页一致：头部和底部之间上下留白相等 */
    height: calc(100vh - 15.875rem);
    /* 行高锁死成一屏：否则 PDF 画布有固有高度，会把整页越撑越高 */
    grid-template-rows: 100%;
}
.management-layout > div {
    min-height: 0;
}
.preview-card {
    display: flex;
    flex-direction: column;
    min-height: 0;
}
.preview-body {
    flex: 1 1 auto;
    min-height: 0;
    border-radius: 0.5rem;
    overflow: hidden;
    background: #eef2f7;
}
</style>
