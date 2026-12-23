# MindFlow（心语心流）· 源码与部署包

> 打包日期：2026-12-16 ｜ 对应 main 提交：`87cdb26`

## 一、包内结构

```
MindFlow/
├── src/                     前端源码（React + TypeScript + Vite，页面/组件/逻辑/技能规约）
├── public/                  前端静态资源
├── server/relay/            本地轻量密钥代理（Node，读取 .env，转发火山方舟 SSE）
│   ├── index.mjs
│   └── .env.example         ← 脱敏模板，需复制为 .env 并填入你的密钥
├── tests/ui/                Playwright 自动化用例（A1–A12，走内置 mock，不耗真实额度）
├── docs/                    SDD 五件套 + 技能规约 + 验收报告 + 测试证据截图
├── publish/                 可传播部署目录（独立自包含，可直接部署）
│   ├── server.mjs           单端口 Node 服务：静态托管 + SPA 回退 + /api/chat 真实模型 SSE + 限流
│   ├── public/              前端构建产物（含访问统计标签）
│   ├── package.json         start 脚本
│   └── ai-config.example.json  ← 脱敏模板，部署用密钥配置示例
├── AGENTS.md                工程规范与索引（SDD 单点事实源）
├── CHANGELOG.md             变更记录
├── package.json / package-lock.json / vite.config.ts / tsconfig.json / playwright.config.ts
├── index.html
└── README-交付说明.md（本文件）
```

**本包不含任何真实密钥**：`server/relay/.env`、`publish/ai-config.json` 已排除，均由模板代替。

## 二、本地开发（真实模型）

```bash
# 1. 安装依赖
npm install

# 2. 配置密钥（模板 → 实际）
cp server/relay/.env.example server/relay/.env
# 编辑 server/relay/.env，把 __YOUR_ARK_API_KEY__ 换成你的火山方舟 API Key

# 3. 终端 A：启动密钥代理（默认 localhost:8787）
npm run relay

# 4. 终端 B：启动前端（默认 http://localhost:5173，/api 代理到 8787）
npm run dev
```

页面路径：`/`（首页）→ `/scenarios`（场景选择）→ `/chat/academic-stress`（学业压力聊天）。

## 三、部署（可传播版）

`publish/` 是独立自包含的单端口服务，直接部署该目录即可（Node 环境，监听 `$PORT`、绑定 `0.0.0.0`）。

### 方式 A：配置文件（推荐）
```bash
cp publish/ai-config.example.json publish/ai-config.json
# 填入你的 AI_API_KEY
```
`ai-config.json` 仅 `publish/server.mjs` 在服务端读取，不进 `public/`、不写日志、不返回前端；HTTP 访问 `/ai-config.json` 会被 SPA 回退拦截。

### 方式 B：环境变量
设置 `AI_API_KEY`（可选 `AI_BASE_URL` / `AI_MODEL`），不建配置文件即可。

### 本地预演
```bash
PORT=8890 node publish/server.mjs
# 启动日志会打印 mode=live:doubao-seed-character-260628
```
**未配置密钥时**服务自动降级为内置 mock SSE 演示，保证永远可访问。

### 内置的公网额度保护
- 每 IP 每分钟 12 次 `/api/chat` 限流（超限 429）
- 单条输入 ≤ 2,000 字符；请求体 ≤ 200KB；上游 45s 超时
- 无消息正文日志、不落库

> 注意：任何拿到部署链接的人对话都会消耗你的方舟额度，上线前请确认限流参数符合预期（在 `publish/server.mjs` 顶部 `RATE_LIMIT` 可调）。

## 四、自动化测试（不耗真实额度）

```bash
npm install
npx playwright install chromium   # 首次需要
npm run test:e2e                  # 自动拉起 mock 上游 / relay / Vite，全部走 mock
```
测试证据截图见 `docs/tests/evidence/2026-12-16/`。

## 五、SDD 文档索引（详见 AGENTS.md §3）

| 文档 | 作用 |
|---|---|
| `docs/proposal.md` | 需求提案与范围、开放问题 |
| `docs/design.md` | 架构、数据流、接口与安全设计 |
| `docs/layouts/` | 页面布局与交互说明 |
| `docs/tasks.md` | 任务拆解与验收对应 |
| `docs/project_rules.md` | 工程规则 |
| `docs/SAFETY_POLICY.md` / `docs/skills/` | 安全策略与六项技能规约 |
| `docs/tests/` | 测试说明、验收报告、截图证据 |
| `CHANGELOG.md` | 全部变更留痕 |
