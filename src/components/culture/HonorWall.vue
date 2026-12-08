<script setup>
import { ref, computed, onDeactivated } from 'vue'
import { honorItems } from '@/api/station'

// 荣誉墙：一面墙挂满荣誉牌匾。集体荣誉在前、个人荣誉在后，
// 有照片的挂牌匾照片，无照片的（奖杯奖状）用文字牌。
// 点击照片弹大图查看（lightbox）。
// 另外提供一个「播放模式」：像 PPT 一样一张一张自动放映，可暂停/手动切换。

const lightbox = ref(-1)   // 当前大图索引，-1 关闭
const hasPhoto = computed(() => honorItems.filter(h => h.img).length)

// ---- 播放模式 ----
const mode = ref('grid')       // grid | play
const playIndex = ref(0)
const playing = ref(true)
const SLIDE_MS = 3000          // 每张停留 3 秒（进度条动画走完即翻页）

function startPlay(i = 0) {
    mode.value = 'play'
    playIndex.value = i
    playing.value = true
}
function exitPlay() {
    mode.value = 'grid'
    playing.value = true
}
function playPrev() {
    playIndex.value = (playIndex.value - 1 + honorItems.length) % honorItems.length
}
function playNext() {
    playIndex.value = (playIndex.value + 1) % honorItems.length
}
function togglePlay() {
    playing.value = !playing.value
}
// 进度条走完自动切下一张（暂停时 CSS 动画也会停）
function onProgressEnd() {
    if (playing.value) playNext()
}
// 手动切页时重置进度条（换 key 让动画重新开始）
const progressKey = computed(() => playIndex.value)

// 切到别的子块（3D/图集/历程）时自动退出播放，回来还是默认的照片墙
onDeactivated(() => { mode.value = 'grid' })

function open(i) {
    if (honorItems[i].img) lightbox.value = i
}
function close() { lightbox.value = -1 }
function prev() {
    // 上/下一张只在上图照片之间跳
    let i = lightbox.value - 1
    while (i >= 0 && !honorItems[i].img) i--
    if (i >= 0) lightbox.value = i
}
function next() {
    let i = lightbox.value + 1
    while (i < honorItems.length && !honorItems[i].img) i++
    if (i < honorItems.length) lightbox.value = i
}
</script>

<template>
    <div class="honor-wall">
        <!-- 照片墙 -->
        <div v-show="mode === 'grid'" class="honor-grid">
            <div
                v-for="(h, i) in honorItems"
                :key="i"
                class="honor-item"
                :class="{ 'honor-text': !h.img }"
                @click="open(i)"
            >
                <template v-if="h.img">
                    <img :src="h.img" :alt="h.name" loading="lazy">
                    <div class="honor-name"><span>{{ h.name }}</span></div>
                    <span class="honor-tag">{{ h.type }}</span>
                </template>
                <template v-else>
                    <div class="honor-text-inner">
                        <i class="fa fa-trophy"></i>
                        <p>{{ h.name }}</p>
                    </div>
                </template>
            </div>
        </div>

        <!-- PPT 式播放 -->
        <div v-if="mode === 'play'" class="honor-play">
            <div class="play-top">
                <span class="play-counter">{{ playIndex + 1 }} / {{ honorItems.length }}</span>
                <button class="play-exit" @click="exitPlay"><i class="fa fa-times"></i> 退出播放</button>
            </div>

            <div class="play-stage">
                <transition name="slide">
                    <div :key="playIndex" class="play-slide">
                        <img v-if="honorItems[playIndex].img" :src="honorItems[playIndex].img" :alt="honorItems[playIndex].name">
                        <div v-else class="play-text">
                            <i class="fa fa-trophy"></i>
                            <p>{{ honorItems[playIndex].name }}</p>
                        </div>
                    </div>
                </transition>
            </div>

            <div class="play-caption">
                <span class="play-type">{{ honorItems[playIndex].type }}荣誉</span>
                <h4>{{ honorItems[playIndex].name }}</h4>
            </div>

            <!-- 进度条 + 控制 -->
            <div class="play-bar">
                <i :key="progressKey" :style="{ animationPlayState: playing ? 'running' : 'paused' }" @animationend="onProgressEnd"></i>
            </div>
            <div class="play-controls">
                <button @click="playPrev"><i class="fa fa-step-backward"></i></button>
                <button class="play-toggle" @click="togglePlay">
                    <i :class="'fa ' + (playing ? 'fa-pause' : 'fa-play')"></i>
                </button>
                <button @click="playNext"><i class="fa fa-step-forward"></i></button>
            </div>
        </div>

        <!-- 播放按钮：照片墙底部居中（播放中隐藏，退出按钮仍在右上角） -->
        <div v-if="mode === 'grid'" class="play-footer">
            <button class="play-entry" title="像 PPT 一样播放" @click="startPlay(0)">
                <i class="fa fa-play"></i> 播放
            </button>
        </div>

        <!-- 大图查看 -->
        <div v-if="lightbox >= 0" class="honor-lightbox" @click.self="close">
            <button class="lb-close" @click="close"><i class="fa fa-times"></i></button>
            <button class="lb-nav lb-prev" @click="prev"><i class="fa fa-chevron-left"></i></button>
            <div class="lb-stage">
                <img :src="honorItems[lightbox].img" :alt="honorItems[lightbox].name">
                <p class="lb-caption">{{ honorItems[lightbox].name }}</p>
            </div>
            <button class="lb-nav lb-next" @click="next"><i class="fa fa-chevron-right"></i></button>
        </div>
    </div>
</template>

<style scoped>
.honor-wall {
    height: 100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    padding-bottom: 2.75rem;
}
.honor-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.875rem;
    padding: 0.25rem;
    overflow: auto;
    flex: 1 1 auto;
    min-height: 0;
}
.honor-item {
    position: relative;
    aspect-ratio: 4 / 3;
    border-radius: 0.5rem;
    overflow: hidden;
    cursor: pointer;
    background: #fff;
    border: 1px solid #e6ebf2;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    transition: transform 0.2s, box-shadow 0.2s;
}
.honor-item:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 22px rgba(14, 165, 233, 0.22);
}
.honor-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}
.honor-name {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 1.25rem 0.5rem 0.5rem;
    background: linear-gradient(to top, rgba(3, 24, 43, 0.85) 0%, rgba(3, 24, 43, 0) 100%);
}
.honor-name span {
    display: block;
    color: #fff;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
}
.honor-tag {
    position: absolute;
    top: 0.375rem;
    right: 0.375rem;
    padding: 0.125rem 0.5rem;
    border-radius: 0.25rem;
    background: rgba(14, 165, 233, 0.9);
    color: #fff;
    font-size: 0.6875rem;
}
/* 无照片的奖杯奖状：金色文字牌 */
.honor-item.honor-text {
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: default;
    background: linear-gradient(160deg, #fef6e0 0%, #fbe9bf 100%);
    border: 1px solid #f1d68a;
}
.honor-text-inner {
    text-align: center;
    padding: 0.5rem;
}
.honor-text-inner i {
    display: block;
    font-size: 1.5rem;
    color: #d4a017;
    margin-bottom: 0.375rem;
}
.honor-text-inner p {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #8a6a12;
    line-height: 1.35;
}

/* lightbox */
.honor-lightbox {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: rgba(0, 0, 0, 0.78);
    display: flex;
    align-items: center;
    justify-content: center;
}
.lb-stage {
    max-width: 76vw;
    max-height: 84vh;
    text-align: center;
}
.lb-stage img {
    max-width: 100%;
    max-height: 78vh;
    border-radius: 0.5rem;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
}
.lb-caption {
    margin-top: 0.75rem;
    color: #fff;
    font-size: 1rem;
    font-weight: 600;
}
.lb-close {
    position: absolute;
    top: 1.25rem;
    right: 1.5rem;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    font-size: 1.125rem;
}
.lb-close:hover {
    background: rgba(255, 255, 255, 0.3);
}
.lb-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
    font-size: 1.25rem;
}
.lb-nav:hover {
    background: rgba(255, 255, 255, 0.28);
}
.lb-prev { left: 1.5rem; }
.lb-next { right: 1.5rem; }

/* ===== 播放入口按钮 ===== */
.play-footer {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0.25rem;
    display: flex;
    justify-content: center;
    z-index: 5;
}
.play-entry {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0.875rem;
    border-radius: 999px;
    font-size: 0.8125rem;
    font-weight: 600;
    color: #fff;
    background: linear-gradient(135deg, #0ea5e9, #38bdf8);
    box-shadow: 0 6px 16px rgba(14, 165, 233, 0.35);
    transition: filter 0.2s, transform 0.2s;
}
.play-entry:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
}

/* ===== PPT 式播放 ===== */
.honor-wall { position: relative; }
.honor-play {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding: 0.25rem 0 0;
    z-index: 6;
}
.play-top {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.5rem;
}
.play-counter {
    font-size: 0.875rem;
    font-weight: 600;
    color: #0ea5e9;
    letter-spacing: 0.05em;
}
.play-exit {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.3125rem 0.75rem;
    border-radius: 999px;
    font-size: 0.8125rem;
    color: #475569;
    background: #eef2f7;
}
.play-exit:hover { background: #e2e8f0; }

.play-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    padding: 0.25rem;
}
.play-slide {
    position: absolute;
    inset: 0.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
}
.play-stage img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    border-radius: 0.5rem;
    box-shadow: 0 14px 40px rgba(15, 23, 42, 0.18);
    background: #fff;
}
.play-text {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    padding: 2rem 2.5rem;
    border-radius: 1rem;
    background: linear-gradient(160deg, #fef6e0 0%, #fbe9bf 100%);
    border: 1px solid #f1d68a;
}
.play-text i { font-size: 3rem; color: #d4a017; }
.play-text p { font-size: 1.25rem; font-weight: 700; color: #8a6a12; text-align: center; }

.play-caption {
    flex: 0 0 auto;
    text-align: center;
    margin-top: 0.5rem;
}
.play-type {
    display: inline-block;
    margin-bottom: 0.25rem;
    padding: 0.125rem 0.5rem;
    border-radius: 999px;
    font-size: 0.75rem;
    color: #fff;
    background: #0ea5e9;
}
.play-caption h4 {
    font-size: 1.25rem;
    font-weight: 700;
    color: #1e293b;
}

/* 进度条 */
.play-bar {
    flex: 0 0 auto;
    width: 60%;
    height: 4px;
    margin-top: 0.75rem;
    border-radius: 999px;
    background: #e2e8f0;
    overflow: hidden;
}
.play-bar i {
    display: block;
    height: 100%;
    width: 100%;
    transform-origin: left center;
    background: linear-gradient(90deg, #0ea5e9, #38bdf8);
    animation: slideProgress 3s linear forwards;
}
@keyframes slideProgress {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
}

.play-controls {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-top: 0.5rem;
}
.play-controls button {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #0ea5e9;
    background: #eaf6ff;
    font-size: 0.875rem;
    transition: background 0.2s;
}
.play-controls button:hover { background: #d6ecff; }
.play-controls .play-toggle {
    width: 2.75rem;
    height: 2.75rem;
    color: #fff;
    background: linear-gradient(135deg, #0ea5e9, #38bdf8);
    box-shadow: 0 6px 16px rgba(14, 165, 233, 0.35);
}

/* 切换动画：从右上方「飞入」+ 放大 + 虚化消散 */
.slide-enter-active {
    transition:
        opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
        filter 0.55s ease;
}
.slide-leave-active {
    transition: opacity 0.32s ease, transform 0.32s ease;
}
.slide-enter-from {
    opacity: 0;
    transform: translate3d(140px, -60px, 0) scale(0.55) rotate(-5deg);
    filter: blur(8px);
}
.slide-leave-to {
    opacity: 0;
    transform: translate3d(-90px, 40px, 0) scale(0.85);
}

/* 停留期间照片缓慢放大（Ken Burns），让静止画面也有呼吸 */
.play-stage img {
    animation: kenBurns 3.2s ease-out forwards;
}
@keyframes kenBurns {
    from { transform: scale(1); }
    to { transform: scale(1.045); }
}
</style>
