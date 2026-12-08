<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { galleryPhotos } from '@/api/station'

// 历史图集：一张大图 + 底部缩略图条，自动轮播；大图下方显示当前照片标题
const mainImg = ref(galleryPhotos[0].img)
const caption = ref(galleryPhotos[0].title)
const index = ref(0)
const thumbsBox = ref(null)
let timer = null

function setGallery(i) {
    index.value = (i + galleryPhotos.length) % galleryPhotos.length
    mainImg.value = galleryPhotos[index.value].img
    caption.value = galleryPhotos[index.value].title
    nextTick(() => {
        if (!thumbsBox.value) return
        const thumb = thumbsBox.value.children[index.value]
        if (thumb) {
            const targetLeft = thumb.offsetLeft - thumbsBox.value.offsetWidth / 2 + thumb.offsetWidth / 2
            thumbsBox.value.scrollTo({ left: targetLeft, behavior: 'smooth' })
        }
    })
}

function stopAuto() {
    if (timer) { clearInterval(timer); timer = null }
}
function startAuto() {
    stopAuto()
    timer = setInterval(() => setGallery(index.value + 1), 4000)
}

onMounted(() => { setGallery(0); startAuto() })
onBeforeUnmount(() => stopAuto())
</script>

<template>
    <div class="gallery">
        <div class="gallery-main">
            <img :src="mainImg" alt="大图">
        </div>
        <p class="gallery-caption">{{ caption }}</p>
        <div class="gallery-thumbs" ref="thumbsBox">
            <div
                v-for="(g, i) in galleryPhotos"
                :key="i"
                class="gallery-thumb"
                :class="{ active: i === index }"
                @click="setGallery(i); startAuto()"
            >
                <img :src="g.img" :alt="g.title" loading="lazy">
            </div>
        </div>
    </div>
</template>

<style scoped>
.gallery-caption {
    flex: 0 0 auto;
    margin: 0.5rem 0 0.25rem;
    text-align: center;
    font-size: 0.9375rem;
    font-weight: 600;
    color: #374151;
}
.dark .gallery-caption {
    color: #d1d5db;
}
</style>
