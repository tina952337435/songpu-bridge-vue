// 实时数据接口层：统一入口。
// - web 开发 / 服务器部署：走本站代理 /api/*（server/index.js），不直接访问平台；
// - APK（Capacitor 原生）：走 src/api/platform.js，原生 HTTP 直连数据平台，绕开跨域。
import { Capacitor } from '@capacitor/core'
import * as native from './platform'

const API = '/api'
const IS_NATIVE = Capacitor.isNativePlatform()

class ApiError extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

async function request(path, options = {}) {
    let resp
    try {
        resp = await fetch(API + path, {
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            ...options
        })
    } catch (e) {
        throw new ApiError('数据服务连接失败，请确认代理服务已启动', 0)
    }
    let data = {}
    try { data = await resp.json() } catch { /* ignore */ }
    if (!resp.ok) {
        // 500 且没有业务消息 = Vite 转发不到后端（代理进程没启动）
        if (resp.status === 500 && !data.msg) {
            throw new ApiError('数据服务未启动：请先运行 npm run server', 500)
        }
        throw new ApiError(data.msg || `请求失败（${resp.status}）`, resp.status)
    }
    return data
}

// 过程数据（弹窗页签）：kind = level | rain | flow | water-rain，range = 24h | 3d | 7d
export function fetchProcess(kind, stime = '', etime = '') {
    if (IS_NATIVE) return native.fetchProcess(kind, stime, etime)
    const q = stime && etime
        ? `stime=${encodeURIComponent(stime)}&etime=${encodeURIComponent(etime)}`
        : 'range=24h'
    return request(`/process/${kind}?${q}`)
}

// 上游测站分布图：4 个站的水位 + 流量
export function fetchUpstreamStations() {
    return IS_NATIVE ? native.fetchUpstreamStations() : request('/upstream/stations')
}

// 最新水位：{ ok, value, unit, time }
export function fetchWaterLevel() {
    return IS_NATIVE ? native.fetchWaterLevel() : request('/realtime/level')
}

// 最新流量：{ ok, value, unit, time }
export function fetchFlow() {
    return IS_NATIVE ? native.fetchFlow() : request('/realtime/flow')
}

// 最新雨量（近 24 小时累计）：{ ok, value, unit, time }
export function fetchRain() {
    return IS_NATIVE ? native.fetchRain() : request('/realtime/rain')
}

export { ApiError }
