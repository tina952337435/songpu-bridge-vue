// 一条命令同时起「数据代理 + 前端开发服务器」，避免忘记开代理导致登录 500。
// 用法：npm run dev:all
import { spawn } from 'node:child_process'

function run(name, cmd, args, color) {
    const child = spawn(cmd, args, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] })
    const tag = `\x1b[${color}m[${name}]\x1b[0m `
    const pipe = stream => stream.on('data', d => {
        process.stdout.write(tag + d.toString().replace(/\n$/, '') + '\n')
    })
    pipe(child.stdout)
    pipe(child.stderr)
    child.on('exit', code => {
        console.log(`${tag}退出（code=${code}）`)
        // 一个挂了就把另一个也停掉，避免只剩一半在跑
        shutdown(code ?? 0)
    })
    return child
}

const children = []
let stopping = false

function shutdown(code) {
    if (stopping) return
    stopping = true
    children.forEach(c => { try { c.kill() } catch { /* ignore */ } })
    setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

children.push(run('proxy', 'node', ['server/index.js'], '36'))
children.push(run('vite', 'npx', ['vite'], '35'))
