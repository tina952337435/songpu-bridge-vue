import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const root = fileURLToPath(new URL('./', import.meta.url))
const outDir = resolve(root, 'dist-tpz')

// public 目录不整体拷贝（里面还有主站的图片、PDF 等跟 720 无关的东西），
// 而且只挑页面真正引用的 JPG 六面图（同目录下还有 65MB 的原始 PNG，不能带进产物）
const PANO_FACES = ['pz', 'px', 'nz', 'nx', 'py', 'ny'].map(n => `${n}.jpg`)

function copyPanoImages() {
    const from = resolve(root, 'public/images/tpz')
    const to = resolve(outDir, 'images/tpz')
    return {
        name: 'copy-pano-images',
        apply: 'build',
        closeBundle() {
            mkdirSync(to, { recursive: true })
            for (const name of PANO_FACES) {
                if (!statSync(join(from, name)).isFile()) {
                    throw new Error(`缺少全景面 ${name}，请确认 public/images/tpz/ 下有这个文件`)
                }
                copyFileSync(join(from, name), join(to, name))
            }
        }
    }
}

// 只打 720 全景单页（npm run build:tpz）：
// 独立的入口 tpz.html，产物 dist-tpz/ 里只有 index.html + js/css + images/tpz，
// 站点其它页面和素材根本不存在，给客户发布时就只看得到这一个 720。
export default defineConfig({
    plugins: [
        vue(),
        tailwindcss(),
        copyPanoImages()
    ],
    // 相对路径：放到服务器任意目录、或者子路径下都能直接跑
    base: './',
    publicDir: false,
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    build: {
        outDir: 'dist-tpz',
        emptyOutDir: true,
        sourcemap: false,
        chunkSizeWarningLimit: 10000,
        rollupOptions: {
            input: fileURLToPath(new URL('./tpz.html', import.meta.url))
        }
    }
})
