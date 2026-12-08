/**
 * 松浦大桥数字水文站 —— 实时数据代理（Node 原生，无需第三方依赖）
 *
 * 为什么需要它：
 *  1. 数据平台的 OPTIONS 预检返回 405，浏览器跨域直接调不通；
 *  2. 平台接口需要 token，账号密码不能暴露给前端；
 *  3. token 会过期，由本服务在服务端自动获取、过期自动刷新。
 *
 * 大屏无需登录：前端直接调 /api/*，本服务用 GetToken 拿到的 token 去请求平台。
 *
 * 对外提供：
 *   GET /api/realtime/level     最新水位
 *   GET /api/realtime/flow      最新流量
 *   GET /api/realtime/rain      最新雨量
 *   GET /api/upstream/stations  上游 4 站
 *   GET /api/process/:kind      过程数据（水位/雨量/流量/水雨情）
 *   GET /api/health             健康检查
 *
 * 启动：node server/index.js
 * 配置：server/config.json（账号写在 token.username / token.password）
 */
import http from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// ---------------- 配置 ----------------
const defaults = {
    port: 3001,
    platformBase: 'http://220.196.89.130:36521',
    // GetToken：服务端自动取 token 的账号
    token: {
        url: 'http://220.196.89.130:36521/SWZZ_DATA_employee/GetToken',
        userField: 'USERNAME',
        passField: 'PWD',
        username: 'swzz_spdq',
        password: 'Swzz_spdq@20261120'
    },
    // 数据接口的固定 pid
    waterPid: '2026031114184492913-2',
    flowPid: '2026031114184492913-4,2019011015353464106',
    rainPid: '201901101419326076-1-1',
    // 上游测站分布图：平望站挂在另一个 pid 下
    upstream: [
        { key: 'pingwang', name: '平望站', river: '太浦河', stcd: '63205350', levelPid: '2026031114184492913-7' },
        { key: 'sanjiaodu', name: '三角渡站', river: '上游支流', stcd: '63402600', levelPid: '2026031114184492913-2' },
        { key: 'mishidu', name: '米市渡站', river: '黄浦江上游', stcd: '63401100', levelPid: '2026031114184492913-2', noFlow: true },
        { key: 'songpu', name: '松浦大桥站', river: '黄浦江干流', stcd: '63401120', levelPid: '2026031114184492913-2', current: true }
    ],
    stationCode: '63401120'
}

let config = { ...defaults }
const cfgPath = join(__dirname, 'config.json')
if (existsSync(cfgPath)) {
    const user = JSON.parse(readFileSync(cfgPath, 'utf8'))
    config = { ...defaults, ...user, token: { ...defaults.token, ...(user.token || {}) } }
}
if (process.env.PORT) config.port = +process.env.PORT
if (process.env.PLATFORM_BASE) config.platformBase = process.env.PLATFORM_BASE

// ---------------- token 管理（服务端自动取、自动续） ----------------
let currentToken = null
let tokenExp = 0   // 过期时间戳（秒）

function decodeExp(token) {
    try {
        const seg = token.split('.')[1]
        const b64 = seg.replace(/-/g, '+').replace(/_/g, '/')
        const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
        const obj = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'))
        return obj.exp || 0
    } catch {
        return 0
    }
}

async function getToken() {
    const t = config.token
    const resp = await fetch(t.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [t.userField]: t.username, [t.passField]: t.password })
    })
    const data = await resp.json().catch(() => ({}))
    const tok = data && data.data
    if (!tok || typeof tok !== 'string') {
        throw new Error('获取 token 失败：' + (data.Message || data.msg || data.message || '未知错误'))
    }
    return tok
}

// 提前 5 分钟刷新，避免边界；force 时强制重新取
async function ensureToken(force = false) {
    const need = force || !currentToken || tokenExp === 0 || tokenExp - Date.now() / 1000 < 300
    if (!need) return currentToken
    const tok = await getToken()
    currentToken = tok
    tokenExp = decodeExp(tok)
    console.log(`[token] 已获取，剩余 ${Math.round((tokenExp - Date.now() / 1000) / 60)} 分钟`)
    return tok
}

// ---------------- 工具 ----------------
function json(res, code, data) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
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
    const resp = await fetch(config.platformBase + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: token },
        body: JSON.stringify(params)
    })
    return resp.json()
}

// 调数据接口；token 失效时自动重新获取一次再试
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

// ---------------- 路由 ----------------
const server = http.createServer(async (req, res) => {
    try {
        return await handleRequest(req, res)
    } catch (e) {
        console.error('[realtime-proxy] 请求异常:', e)
        if (!res.headersSent) json(res, 500, { ok: false, msg: '服务内部错误：' + e.message })
        else res.end()
    }
})

async function handleRequest(req, res) {
    const url = new URL(req.url, `http://${req.headers.host}`)
    const path = url.pathname

    // 最新水位
    if (path === '/api/realtime/level' && req.method === 'GET') {
        const now = new Date()
        const from = new Date(now.getTime() - 3 * 3600 * 1000)
        const data = await callData('/GetWaterViewNew/queryBySWNew', {
            pid: config.waterPid, stime: fmt(from), etime: fmt(now)
        })
        const row = latestOf(data, config.stationCode)
        return json(res, 200, {
            ok: !!row,
            value: row ? Number(row.upz) : null,
            unit: 'm',
            time: row ? row.tm : null,
            station: row ? row.stnm : null
        })
    }

    // 最新流量
    if (path === '/api/realtime/flow' && req.method === 'GET') {
        const now = new Date()
        const from = new Date(now.getTime() - 12 * 3600 * 1000)
        const data = await callData('/SWZZ_RTSQ_ST_FLOW_R/queryByLLNew', {
            pid: config.flowPid, stime: fmt(from), etime: fmt(now)
        })
        const row = latestOf(data, config.stationCode)
        return json(res, 200, {
            ok: !!row,
            value: row ? Number(row.q) : null,
            unit: 'm³/s',
            time: row ? row.tm : null,
            station: row ? row.stnm : null
        })
    }

    // 最新雨量
    if (path === '/api/realtime/rain' && req.method === 'GET') {
        const now = new Date()
        const from = new Date(now.getTime() - 24 * 3600 * 1000)
        const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/queryDRPList', {
            pid: config.rainPid, stime: fmt(from), etime: fmt(now), pathname: 'SUM'
        })
        const row = latestOf(data, config.stationCode)
        return json(res, 200, {
            ok: !!row,
            value: row && row.drp != null ? Number(row.drp) : null,
            unit: 'mm',
            time: row ? row.tm : null,
            station: row ? row.stnm : null
        })
    }

    // 上游测站分布图
    if (path === '/api/upstream/stations' && req.method === 'GET') {
        const now = new Date()
        const levelFrom = fmt(new Date(now.getTime() - 3 * 3600 * 1000))
        const flowFrom = fmt(new Date(now.getTime() - 12 * 3600 * 1000))
        const nowStr = fmt(now)

        const pids = [...new Set(config.upstream.map(u => u.levelPid))]
        const levelsByPid = {}
        await Promise.all(pids.map(async pid => {
            levelsByPid[pid] = await callData('/GetWaterViewNew/queryBySWNew', {
                pid, stime: levelFrom, etime: nowStr
            })
        }))

        const flowData = await callData('/SWZZ_RTSQ_ST_FLOW_R/queryByLLNew', {
            pid: config.flowPid, stime: flowFrom, etime: nowStr
        })

        const stations = config.upstream.map(u => {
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
        return json(res, 200, { ok: true, stations })
    }

    // 过程数据
    if (path.startsWith('/api/process/') && req.method === 'GET') {
        const kind = path.slice('/api/process/'.length)
        const qs = url.searchParams.get('stime')
        const qe = url.searchParams.get('etime')
        let stime, etime
        if (qs && qe) {
            stime = qs.replace('T', ' ')
            etime = qe.replace('T', ' ')
        } else {
            const hours = { '24h': 24, '3d': 72, '7d': 168 }[url.searchParams.get('range')] || 24
            const now = new Date()
            stime = fmt(new Date(now.getTime() - hours * 3600 * 1000))
            etime = fmt(now)
        }
        const stcd = config.stationCode

        const norm = rows => (rows || [])
            .map(r => ({ ...r, _t: String(r.tm || '') }))
            .filter(r => r._t)
            .sort((a, b) => (a._t < b._t ? -1 : a._t > b._t ? 1 : 0))

        if (kind === 'level') {
            const data = await callData('/GetWaterViewNew/selectListByHis', { stcd, pathname: 'Minute', stime, etime })
            const pts = norm(data.data).map(r => ({ t: r._t, v: r.upz == null ? null : Number(r.upz) })).filter(p => p.v != null)
            return json(res, 200, { ok: true, label: '水位', unit: 'm', points: pts })
        }
        if (kind === 'rain') {
            const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/queryDRPDANZHANList', { stcd, stime, etime, pathname: 'HOUR' })
            const pts = norm(data.data).map(r => ({ t: r._t, v: r.drp == null ? null : Number(r.drp) })).filter(p => p.v != null)
            return json(res, 200, { ok: true, label: '雨量', unit: 'mm', points: pts })
        }
        if (kind === 'flow') {
            const data = await callData('/SWZZ_RTSQ_ST_FLOW_R/selectHisQV', { stcd, pathname: 'Minute', stime, etime })
            const pts = norm(data.data).map(r => ({
                t: r._t, v: r.q == null ? null : Number(r.q), vv: r.v == null ? null : Number(r.v)
            })).filter(p => p.v != null)
            return json(res, 200, { ok: true, label: '流量', unit: 'm³/s', points: pts })
        }
        if (kind === 'water-rain') {
            const data = await callData('/SWZZ_RTSQ_ST_PPTN_R/querySWDRPDANZHANListSYL', { stcd: `${stcd},${stcd}`, stime, etime, pathname: 'HOUR' })
            const pts = norm(data.data).map(r => ({
                t: r._t, level: r.upz == null ? null : Number(r.upz), rain: r.drp == null ? null : Number(r.drp)
            }))
            return json(res, 200, { ok: true, points: pts })
        }
        return json(res, 200, { ok: false, msg: '未知的过程类型：' + kind })
    }

    if (path === '/api/health') return json(res, 200, { ok: true })

    json(res, 404, { ok: false, msg: 'not found' })
}

server.listen(config.port, async () => {
    console.log(`[realtime-proxy] listening on http://localhost:${config.port}`)
    // 启动时就拿一次 token，出问题早点暴露
    try {
        await ensureToken()
    } catch (e) {
        console.error('[realtime-proxy] 首次获取 token 失败：', e.message)
    }
})
