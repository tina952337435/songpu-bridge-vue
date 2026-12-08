import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
    const theme = ref('light')
    const popup = ref({ visible: false, type: '', title: '' })
    // 实时监测 720° 全景的「页内全屏」：不触发浏览器全屏，只是铺满整个视口，
    // 同时把顶部菜单、底部导航、数据面板都藏起来
    const panoramaFullscreen = ref(false)

    function applyTheme() {
        document.documentElement.classList.toggle('dark', theme.value === 'dark')
    }

    function initTheme() {
        // 大屏不再提供深色切换入口，固定浅色，避免系统深色模式下卡片变暗
        theme.value = 'light'
        applyTheme()
    }

    function toggleTheme() {
        theme.value = theme.value === 'dark' ? 'light' : 'dark'
        localStorage.setItem('theme', theme.value)
        applyTheme()
    }

    function openPopup(type, title) {
        popup.value = { visible: true, type, title }
    }

    function closePopup() {
        popup.value.visible = false
    }

    function setPanoramaFullscreen(v) {
        panoramaFullscreen.value = v
    }

    return { theme, popup, panoramaFullscreen, initTheme, toggleTheme, openPopup, closePopup, setPanoramaFullscreen }
})
