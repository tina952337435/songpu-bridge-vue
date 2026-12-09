# 交接说明（换电脑继续看这份就够）

> 松浦大桥数字水文站 · Vue3 大屏 · 目标：纯安卓电视/平板装 APK 展示

## 一、当前状态（截至 2026-12）

- 已打成**独立 APK**：`android/app/build/outputs/apk/debug/app-debug.apk`（约 183MB，debug 签名可直接装）
- 数据层：APK 内**原生直连**数据平台（不用 Node 代理）；web 开发仍走 `/api` 代理
- 已修复：中文路径打包报错、http 明文拦截、视口宽度塌陷、纵向自适应（min(vw,vh) 根字号）、启动页白闪、PDF worker、上游地图溢出
- **待确认**：电视上「启动瞬间的白条」是闪一下就没了（正常，MIUI 动画）还是一直挂着（要拆包优化）

## 二、怎么跑

```bash
# 前端开发（需先跑代理才有实时数据）
npm run server        # 代理，端口 3001
npm run dev           # vite 开发，端口 5173

# 只打前端静态产物
npm run build         # 产出 dist/
```

## 三、打 APK

```bash
npm run build
npx cap sync android
cd android
# Windows 下把下面的路径换成你机器上的实际路径
set ANDROID_HOME=D:\Android\sdk
set JAVA_HOME=D:\Android\jdk\jdk-21.0.2
gradle assembleDebug        # 或用 /d/Android/gradle-8.14.3/bin/gradle
```

**关键：项目路径不能含中文**（会报 non-ASCII），已用 `android.overridePathCheck=true` 豁免。若新机器路径有中文，保留 `android/gradle.properties` 里的那行即可。

## 四、换电脑必须带走的（源码）

| 带走 | 重新生成即可 |
|---|---|
| `src/`、`public/`、`server/`、`scripts/` | `node_modules/`(208M) |
| 所有配置：`package.json` `vite.config.js` `vite.tpz.config.js` `capacitor.config.json` `index.html` `tpz.html` | `dist/`(182M) |
| `android/`（原生工程，排除 `build/`、`.gradle/`） | `android/app/build/` 等编译产物 |

`public/` 约 178M 是大头（历史图集照片 + PDF + 全景六面图），必须带，别删。

## 五、AI 上下文（记忆笔记）

Claude 的对话原文在旧电脑 `C:\Users\Administrator\.claude\projects\d--------------------0918---\` 下，不能直接迁移。关键结论都写在这 8 个记忆文件里，拷到新机器自己的 `~/.claude/projects/<新hash>/memory/` 即可让新会话接上：

`MEMORY.md`、`songpu-android-apk-build.md`（打包环境/命令/坑）、`songpu-bridge-vue3-migration.md`、`songpu-panorama-720.md`、`songpu-kiosk-deployment.md`、`songpu-realtime-auth.md`、`songpu-real-data.md`、`replace-data-keep-design.md`

## 六、铁律（客户验收基准）

**只换数据，不改设计。** 原 demo 的布局/配色/标题样式是验收基准，替换真实数据时不要顺手"优化"。

数据精度：水位 2 位小数、流量 3 位有效数字、雨量 1 位小数。
