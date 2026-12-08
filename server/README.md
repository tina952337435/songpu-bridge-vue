# 实时数据代理服务

大屏前端不直接调数据平台，原因：

1. 数据平台的 OPTIONS 预检返回 405，浏览器跨域直接调不通；
2. 平台接口需要 token，账号密码不能暴露给前端；
3. token 会过期，由本服务在服务端自动获取、过期自动刷新。

**大屏无需登录**：前端直接调 `/api/*`，本服务用 GetToken 拿到的 token 去请求平台。

## 启动

```bash
node server/index.js
# 或一条命令同时起代理 + 前端：
npm run dev:all
```

默认监听 `http://localhost:3001`。启动时会自动 GetToken 一次，token 剩余约 12 小时，快过期时自动刷新。

## 配置（server/config.json）

复制 `config.example.json` 为 `config.json`，改账号：

| 字段 | 说明 |
|---|---|
| `token.username` / `token.password` | GetToken 的账号密码 |
| `platformBase` | 数据平台地址 |
| `waterPid` / `flowPid` / `rainPid` | 各接口固定 pid |
| `stationCode` | 本站编码 `63401120` |

## 对外接口（全部无需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/realtime/level` | 最新水位 |
| GET | `/api/realtime/flow` | 最新流量 |
| GET | `/api/realtime/rain` | 最新雨量 |
| GET | `/api/upstream/stations` | 上游 4 站 |
| GET | `/api/process/level` | 水位过程（分钟级） |
| GET | `/api/process/rain` | 雨量过程（小时） |
| GET | `/api/process/flow` | 流量过程（分钟级） |
| GET | `/api/process/water-rain` | 水雨情（小时） |
| GET | `/api/health` | 健康检查 |

## 部署到 nginx

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
}
```
