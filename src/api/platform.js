// 原生直连数据平台（仅 APK / Capacitor 环境使用）
//
// 浏览器里跨域预检会被平台 405 拦截，所以 web 版走 server/index.js 的代理；
// 打 APK 后电视上跑不了 Node 代理，这里用 CapacitorHttp（原生 HTTP，无跨域预检）
// 直接调数据平台，把 server/index.js 里的 token 自动获取 / 续期 / 取数逻辑原样搬过来。
//
// 对外函数与 src/api/realtime.js 保持一致，返回结构也一致，调用方无感知。
import { CapacitorHttp } from '@capacitor/core'

// ---------------- 配置（与 server/index.js 的 defaults 一致） ----------------
const CFG = {
    base: 'http://220.196.89.130:36521',
    tokenUrl: 'http://220.196.89.130:36521/SWZZ_DATA_employee/GetToken',
    userField: 'USERNAME',
    passField: 'PWD',
    username: 'swzz_spdq',
    password: 'Swzz_spdq@20261120',
    waterPid: '2026031114184492913-2',
    flowPid: '2026031114184492913-4,2019011015353464106',
    rainPid: '201901101419326076-1-1',
    stationCode: '63401120',
    upstream: [
        { key: 'pingwang', name: '平望站', river: '太浦河', stcd: '63205350', levelPid: '2026031114184492913-7' },
        { key: 'sanjiaodu', name: '三角渡站', river: '上游支流', stcd: '63402600', levelPid: '2026031114184492913-2' },
        { key: 'mishidu', name: '米市渡站', river: '黄浦江上游', stcd: '63401100', levelPid: '2026031114184492913-2', noFlow: true },
        { key: 'songpu', name: '松浦大桥站', river: '黄浦江干流', stcd: '63401120', levelPid: '2026031114184492913-2', current: true }
    ]
}

// ---------------- token 管理 ----------------
let currentToken = null
let tokenExp = 0

function decodeExp(token) {
    try {
        const seg = token.split('.')[1]
        const b64 = seg.replace(/-/g, '+').replace(/_/g, '/')
        const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
        return JSON.parse(atob(padded)).exp || 0
    } catch {
        return 0
    }
}

async function getToken() {
    const resp = await CapacitorHttp.post({
        url: CFG.tokenUrl,
        headers: { 'Content-Type': 'application/json' },
        data: { [CFG.userField]: CFG.username, [CFG.passField]: CFG.password }
    })
    const data = toJson(resp.data)
    const tok = data && data.data
    if (!tok || typeof tok !== 'string') {
        throw new Error('获取 token 失败：' + (data.Message || data.msg || data.message || '未知错误'))
    }
    return tok
}

async function ensureToken(force = false) {
    const need = force || !currentToken || tokenExp === 0 || tokenExp - Date.now() / 1000 < 300
    if (!need) return currentToken
    const tok = await getToken()
    currentToken = tok
    tokenExp = decodeExp(tok)
    return tok
}

// ---------------- 工具 ----------------
function toJson(d) {
    if (d == null) return {}
    if (typeof d === 'string') { try { return JSON.parse(d) } catch { return {} } }
    return d
}

function fmt(d) {
    const p = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function notLoggedIn(data) {
    if (!data || typeof data !== 'object') return false
    const code = String(data.code ?? '')
    const msg = String(data.msg || data.message || '')
    return code === '-401' || /未登录|身份验证失败|重新登录/.test(msg)
}

async function callPlatform(path, params, token) {
    const resp = await CapacitorHttp.post({
        url: CFG.base + path,
        headers: { 'Content-Type': 'application/json', Authorization: token },
        data: params
    })
    return toJson(resp.data)
}

async function callData(path, params) {
    let token = await ensureToken()
    let data = await callPlatform(path, params, token)
    if (notLoggedIn(data)) {
        token = await ensureToken(true)
        data = await callPlatform(path, params, token)
    }
    return data
}

function latestOf(data, stcd) {
    const list = Array.isArray(data && data.data) ? data.data : []
    const mine = list.filter(d => String(d.stcd) === String(stcd))
    if (!mine.length) return null
    return mine.reduce((a, b) => (String(b.tm) > String(a.tm) ? b : a))
}

// ---------------- 对外函数（返回结构与代理 /api 一致） ----------------
export async function fetchWaterLevel() {
    const now = new Date()
    const from = new Date(now.getTime() - 3 * 3600 * 1000)
    const data = await callData('/GetWaterViewNew/queryBySWNew', {
        pid: CFG.waterPid, stime: fmt(from), etime: fmt(now)
    })
    const row = latestOf(data, CFG.stationCode)
    return {
        ok: !!row,
        value: row ? Number(row.upz) : null,
        unit: 'm',
        time: row ? row.tm : null,
        station: row ? row.stnm : null
    }
}

export async function fetchFlow() {
    const now = new Date()
    const from = new Date(now.getTime() - 12 * 3600 * 1000)
    const data = await callData('/SWZZ_RTSQ_ST_FLOW_R/queryByLLNew', {
        pid: CFG.flowPid, stime: fmt(from), etime: fmt(now)
    })
    const row = latestOf(data, CFG.stationCode)
    return {
        ok: !!row,
        value: row ? Number(row.q) : null,
        unit: 'm³/s',
        time: row ? row.tm : null,
        station: row ? row.stnm : null
    }
}

export async function fetchRain() {
    const now = new Date()
    const from = new Date(now.getTime() - 24 * 3600 * 1000)
    const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/queryDRPList', {
        pid: CFG.rainPid, stime: fmt(from), etime: fmt(now), pathname: 'SUM'
    })
    const row = latestOf(data, CFG.stationCode)
    return {
        ok: !!row,
        value: row && row.drp != null ? Number(row.drp) : null,
        unit: 'mm',
        time: row ? row.tm : null,
        station: row ? row.stnm : null
    }
}

export async function fetchUpstreamStations() {
    const now = new Date()
    const levelFrom = fmt(new Date(now.getTime() - 3 * 3600 * 1000))
    const flowFrom = fmt(new Date(now.getTime() - 12 * 3600 * 1000))
    const nowStr = fmt(now)

    const pids = [...new Set(CFG.upstream.map(u => u.levelPid))]
    const levelsByPid = {}
    await Promise.all(pids.map(async pid => {
        levelsByPid[pid] = await callData('/GetWaterViewNew/queryBySWNew', {
            pid, stime: levelFrom, etime: nowStr
        })
    }))

    const flowData = await callData('/SWZZ_RTSQ_ST_FLOW_R/queryByLLNew', {
        pid: CFG.flowPid, stime: flowFrom, etime: nowStr
    })

    const stations = CFG.upstream.map(u => {
        const levelRow = latestOf(levelsByPid[u.levelPid], u.stcd)
        const flowRow = latestOf(flowData, u.stcd)
        return {
            key: u.key,
            name: u.name,
            river: u.river,
            current: !!u.current,
            level: levelRow && levelRow.upz != null ? Number(levelRow.upz) : null,
            flow: (u.noFlow || !flowRow || flowRow.q == null) ? null : Number(flowRow.q),
            time: (levelRow && levelRow.tm) || (flowRow && flowRow.tm) || null
        }
    })
    return { ok: true, stations }
}

export async function fetchProcess(kind, stime = '', etime = '') {
    let s = stime, e = etime
    if (s && e) {
        s = s.replace('T', ' ')
        e = e.replace('T', ' ')
    } else {
        const now = new Date()
        s = fmt(new Date(now.getTime() - 24 * 3600 * 1000))
        e = fmt(now)
    }
    const stcd = CFG.stationCode

    const norm = rows => (rows || [])
        .map(r => ({ ...r, _t: String(r.tm || '') }))
        .filter(r => r._t)
        .sort((a, b) => (a._t < b._t ? -1 : a._t > b._t ? 1 : 0))

    if (kind === 'level') {
        const data = await callData('/GetWaterViewNew/selectListByHis', { stcd, pathname: 'Minute', stime: s, etime: e })
        const pts = norm(data.data).map(r => ({ t: r._t, v: r.upz == null ? null : Number(r.upz) })).filter(p => p.v != null)
        return { ok: true, label: '水位', unit: 'm', points: pts }
    }
    if (kind === 'rain') {
        const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/queryDRPDANZHANList', { stcd, stime: s, etime: e, pathname: 'HOUR' })
        const pts = norm(data.data).map(r => ({ t: r._t, v: r.drp == null ? null : Number(r.drp) })).filter(p => p.v != null)
        return { ok: true, label: '雨量', unit: 'mm', points: pts }
    }
    if (kind === 'flow') {
        const data = await callData('/SWZZ_RTSQ_ST_FLOW_R/selectHisQV', { stcd, pathname: 'Minute', stime: s, etime: e })
        const pts = norm(data.data).map(r => ({
            t: r._t, v: r.q == null ? null : Number(r.q), vv: r.v == null ? null : Number(r.v)
        })).filter(p => p.v != null)
        return { ok: true, label: '流量', unit: 'm³/s', points: pts }
    }
    if (kind === 'water-rain') {
        const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/querySWDRPDANZHANListSYL', { stcd: `${stcd},${stcd}`, stime: s, etime: e, pathname: 'HOUR' })
        const pts = norm(data.data).map(r => ({
            t: r._t, level: r.upz == null ? null : Number(r.upz), rain: r.drp == null ? null : Number(r.drp)
        }))
        return { ok: true, points: pts }
    }
    return { ok: false, msg: '未知的过程类型：' + kind }
}
