# 心语心流（MindFlow）技术设计（design）

> 文档版本：v0.1　|　最后更新：2026-12-16　|　对应需求：`docs/proposal.md` F1–F7 / E1–E14 / N1–N5
> 本文档回答"怎么做"。任何设计条目均可追溯到 proposal 的需求编号；未在 proposal 出现的功能不在此实现。

## 1. 技术选型及理由

- **前端框架：React + Vite + TypeScript**
  - 选它：组件化适合首页/场景/聊天多页面，Vite 启动快、生态成熟，便于 UI 自动化挂载测试。
  - 不选 Vue/原生 HTML：团队既有调研与项目以 React 生态更常见（如需可调整）；原生 HTML 在多状态页面（空态/错误态/对话列表）维护成本高。
- **路由：react-router-dom**
  - 选它：首页→场景→聊天是明确的页面跳转（F3/F4/F5），需要可回退的路由栈与 URL。
  - 不选全局 state 手写切页：返回行为（E5）与深链 easier with router。
- **样式：CSS Modules + 设计变量（单主题）**
  - 选它：本期单主题（O5），用 CSS 变量集中管理颜色/间距，便于后续扩展但本期不实现切换。
  - 不选 Tailwind 等：MVP 无需引入额外构建约定，降低上手成本。
- **AI 接入：真实大模型 HTTP 接口，经轻量密钥代理转发**
  - 选它：用户在本期技术确认中明确要求"接真实 AI 接口"（对应 proposal §9 N2 与对话功能 F6）；密钥不得出现在前端代码与文档，因此需要一个只做转发、不存业务数据的轻量代理（Node/Edge Function），密钥存于代理侧环境变量（标注"已脱敏"）。
  - 不选前端直连大模型：会把密钥暴露在浏览器，违反 N2。
  - 不选完整后端+数据库：用户未选择"含后端与账号"，本期无账号、无库表（O2/O3），代理仅为密钥中转，不做持久化。
- **本地存储：localStorage（仅心情打卡）**
  - 选它：打卡记录本期仅本地保存（O3），无需后端。
  - 不选 IndexedDB：数据结构简单（单条心情+日期），localStorage 足够。

## 2. 总体架构

```
┌─────────────────────────── 浏览器（React SPA） ───────────────────────────┐
│                                                                          │
│  ┌────────────┐   ┌──────────────┐   ┌────────────────────────────────┐  │
│  │  HomePage  │──▶│ ScenarioPage │──▶│ ChatPage（学业压力场景）        │  │
│  │  文案/配图  │   │  场景列表     │   │  消息列表 / 输入框 / 发送按钮   │  │
│  │  心情打卡   │   │  可用/禁用态  │   │                                │  │
│  └─────┬──────┘   └──────────────┘   └───────────────┬────────────────┘  │
│        │ localStorage                                │                   │
│        ▼                                             ▼                   │
│  ┌──────────────┐                          ┌──────────────────────────┐  │
│  │ moodStorage  │                          │ chatController（发送/重试/│ │
│  └──────────────┘                          │ 空态/错误态/防重复）      │  │
│                                             └────────────┬─────────────┘  │
│                                                          │                │
│                        ┌───────────────────────────────────▼─────────┐    │
│                        │ promptBuilder：组装 system=场景+功能+安全规则 │    │
│                        │ + 会话上下文 + 用户消息                       │    │
│                        └───────────────────────┬─────────────────────┘    │
└────────────────────────────────────────────────┼──────────────────────────┘
                                                 │ HTTPS（仅转发，不落库）
                             ┌───────────────────▼────────────────────┐
                             │ 轻量密钥代理（Node/Edge Function）      │
                             │ · 仅转发请求/响应，无账号、无数据库      │
                             │ · API_KEY 存环境变量（已脱敏）          │
                             └───────────────────┬────────────────────┘
                                                 │ HTTPS
                             ┌───────────────────▼────────────────────┐
                             │ 大模型服务（按配置选择 provider）       │
                             └────────────────────────────────────────┘
```

## 3. 模块划分与职责

| 模块 | 职责 | 对外接口 | 依赖 |
|---|---|---|---|
| `pages/HomePage` | 展示积极文案/配图、心情打卡、倾诉入口（F1/F2/F3） | 无（页面级） | moodStorage, router |
| `pages/ScenarioPage` | 场景列表，学业压力可点、其余禁用（F4） | 无 | router, scenarioCatalog |
| `pages/ChatPage` | 对话界面，消息列表与输入（F5） | 无 | chatController, router |
| `components/MoodCheckin` | 5 档心情选择、选中反馈（F2/E1） | `value, onChange` | 无 |
| `lib/moodStorage` | 心情记录的本地读写（O3） | `save(mood), loadToday()` | localStorage |
| `config/scenarioCatalog` | 场景元数据与可用状态（F4/O1） | `list()` | 无 |
| `lib/chatController` | 发送、重试、防重复、空/超长校验、错误态（E3/E4/E6/E7/E8） | `send(text), retry()` | aiClient, sessionStore |
| `lib/sessionStore` | 当前会话内消息与上下文（F7/E5） | `append, history, reset` | 内存（模块级） |
| `lib/promptBuilder` | 组装 system（场景+功能+安全）+ 上下文 + 输入（F6） | `build(history, text)` | skills 文本、SAFETY_POLICY |
| `lib/aiClient` | 调用密钥代理的 HTTP 客户端（F6） | `chat(payload)` | fetch |
| `skills/*` | 场景与功能规约原文（AI 行为权威来源，F6/F7） | 文本 | SAFETY_POLICY.md |
| `server/relay` | 密钥代理：转发请求，注入密钥（N2） | `POST /api/chat` | 环境变量 API_KEY |

## 4. 端到端数据流

**主路径（F1→F5）**
1. 首页加载 → 读取 `moodStorage.loadToday()` 回显今日打卡（若有）。
2. 用户点选心情 → `MoodCheckin.onChange` → `moodStorage.save(mood)`（E1 以最后一次为准）。
3. 点击"倾诉一下" → `navigate('/scenarios')`（E2 不强制打卡；E3 防重复跳转）。
4. 点击"学业压力" → `navigate('/chat/academic-stress')`（E5 保留会话上下文）。
5. 用户输入并发送 → `chatController.send`：
   - 校验空/超长（E6/E7）→ 不通过则提示且不发送；
   - 防重复（E4）→ 追加用户消息到 sessionStore；
   - `promptBuilder.build(history, text)` → 得到 messages；
   - `aiClient.chat(messages)` → 经代理转发到大模型；
   - 成功后追加 AI 消息并渲染；失败进入错误态（E8）。

**危机信号分支（E12）**：在 prompt 中要求模型识别危机信号；前端在渲染 AI 回复时额外做关键词兜底检测，命中则本轮对话禁止 emoji 输出，并把后续回复引导至 `SAFETY_POLICY` 流程（以 system 层强约束为主，前端兜底为辅）。

## 5. 核心数据结构

```ts
// 心情枚举（F2）
type Mood = 'great' | 'okay' | 'down' | 'unhappy' | 'upset';
// 展示映射（逐字对齐截图②，顺序即数组顺序）：
//   great→{label:'很不错', icon:'☀️'}   okay→{label:'还可以', icon:'🌱'}
//   down→{label:'有点低落', icon:'☁️'}  unhappy→{label:'不太开心', icon:'🌧️'}
//   upset→{label:'有些烦乱', icon:'🌪️'}
// 选中回显："已选择：{label}"

interface MoodRecord { date: string; mood: Mood; }   // localStorage: key = "mindflow.mood"

interface Scenario {
  id: string;            // 'academic-stress' | 'relationships' | 'rumination' | 'procrastination'
  title: string;         // '学业压力' | '人际关系' | '反复反刍' | '任务拖延'
  available: boolean;    // MVP: 仅学业压力 true
  placeholderText?: string; // '即将开放'
}

// 场景目录（config/scenarioCatalog，用户确认清单 Q3）
// academic-stress   学业压力   available=true   → /chat/academic-stress
// relationships     人际关系   available=false  → 即将开放
// rumination        反复反刍   available=false  → 即将开放
// procrastination   任务拖延   available=false  → 即将开放

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  isError?: boolean;     // 错误态占位（E8）
}

interface ChatSession {
  scenarioId: string;
  messages: ChatMessage[];
}

interface ChatRequest {  // 发往密钥代理
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  scenarioId: string;
}
```

## 6. 关键接口设计（参数已于 2026-12-16 由用户确认）

- 前端边界参数（T5 实现常量，见 `src/lib/chatController.ts` / `aiClient.ts`）：
  - **单条消息上限：2,000 字符**（E7，超限提示且不发送）。
  - **接口总超时：45 秒**（整条请求硬上限，超时中断并进入可重试错误态）。
  - **首次响应超时：15 秒**（45s 内若 15s 未收到首个 chunk，判定首响超时）。
  - **流式输出：开启**（SSE； assistant 回复逐 chunk 上屏）。
  - **自动重试：1 次**（仅可重试错误：首响超时/网络断/5xx/429；400 等参数错误不重试）。
- `POST /api/chat`（`server/relay` 轻量代理）
  - 入参：`ChatRequest`（`messages[]` + `scenarioId`）
  - 出参：**SSE 流式**，逐 chunk 转发上游 assistant 文本；结束时发送 `[DONE]`；错误以约定事件/状态返回。
  - 错误码：`400` 参数非法 / `429` 限流 / `502` 上游失败 / `500` 代理异常
  - 约束：代理仅透传，**不记录消息正文、不落库**；密钥从环境变量读取（`server/relay/.env`，已被 `.gitignore` 忽略），缺失时启动即报错（N2/E9 思路）；上游地址与模型名同样走环境变量，可配置。
- 前端 `aiClient.chat(payload, handlers)`：封装 `fetch` + `AbortController` 双超时（首响 15s / 总 45s）+ SSE 解析 + 可重试错误分类（E8）；重试由 `chatController` 统一调度（最多 1 次）。
- 密钥约定：用户提供的凭据串仅写入 `server/relay/.env` 的 `AI_API_KEY`；任何文档、前端代码、Git 提交中均不出现明文，仅在 AGENTS.md 记“存放位置 + 已脱敏”（N2）。
- **实际联调参数（用户提供，已确认）**：模型名 = `doubao-seed-character-260628`（非敏感，可写入配置与文档）；上游地址 = 火山方舟 Ark OpenAI 兼容数据面端点 `https://ark.cn-beijing.volces.com/api/v3/chat/completions`（Base URL `https://ark.cn-beijing.volces.com/api/v3`，用户已确认与默认一致）。`@` 前缀的推理接入点 ID（如 `ep-xxxx`）为可选替代值。鉴权 = `Authorization: Bearer <ARK_API_KEY>`。二者与密钥统一从 `server/relay/.env` 读取。
- **真实联调状态**：✅ 用户已在火山方舟控制台开通模型基础服务（按量在线推理，非 Coding Plan 路径）。2026-12-16 完成真实联调验证：鉴权有效、HTTP 200、`model=doubao-seed-character-260628`、SSE 流式逐字返回中文；网页 demo 已切换真实 relay（读 `.env`）运行。开发期 e2e 自动化仍走 mock 上游（`playwright.config.ts` 用 env 覆盖指向 mock + 占位密钥），不消耗真实额度；两者隔离，互不影响。

## 7. 状态流转

**心情打卡**：`未选择 → 已选中(某档) → 改选(另一档)`，无"锁定不可改"状态（E1）。

**页面导航**：`Home ⇄ ScenarioPage → ChatPage →（返回）ScenarioPage`。刷新后 sessionStore 回到空（E5）。

**消息发送**：`idle → sending（按钮禁用，E4）→ success | error（可重试，E8）`。错误消息保留输入框原文。

**场景卡片**：`available（可点）| disabled（禁用+提示，E4/O1）`。

**危机态**：`normal → crisis-detected（按安全规则输出，全程无 emoji）`，本轮不进入常规建议流程。

## 8. 错误处理

| 类别 | 场景 | 处理 | 对应 proposal |
|---|---|---|---|
| 可重试 | AI 超时/5xx/网络断 | 显示错误态+"重试"，保留输入 | E8/E11 |
| 可重试 | 429 限流 | 提示稍后重试 | E8 |
| 不可重试 | 400 参数非法/超长 | 前端提示，不发送 | E7 |
| 降级 | 密钥缺失/规则文件缺失 | 阻止进入对话并提示，不降级为无约束对话 | E9 |
| 安全兜底 | 危机信号 | 走 SAFETY_POLICY，禁 emoji | E12/N1 |

## 9. 权限、安全与隐私

- 密钥：仅存在于代理侧环境变量，代码与文档中不出现明文，AGENTS.md 只记"存放位置 + 已脱敏"（N2）。
- 对话内容：本期不落库、不做后端持久化；仅内存与请求链路中存在（N2/O2）。
- 心情打卡：仅 localStorage（用户设备本地），不上传（O3）。
- 敏感信息脱敏：日志不打印消息正文与密钥；错误提示面向用户，不含堆栈/内部信息（E8）。
- 安全规则优先：`docs/SAFETY_POLICY.md` 优先于任何场景/功能流程（N1/F6）；规则缺失时不放行对话（E9）。
- 不暴露内部规则：prompt 中的编号/代号不出现在给用户的话中（N3）。

## 10. 性能考虑与降级方案

- 首页不等待 AI 初始化，静态内容优先渲染（N5）。
- 代理无状态，可横向扩展；本期无高并发要求。
- 上游不可用时不静默改用"无约束模型"，而是给出错误态（E8/E9）。

## 11. 目录结构

```
项目根/
├── AGENTS.md
├── CHANGELOG.md
├── docs/                      # 本文档体系（proposal/design/layouts/tasks/rules/skills/tests）
│   ├── SAFETY_POLICY.md
│   ├── skills/                # 1 场景 + 5 功能规约原文（权威来源）
│   └── design-refs/           # 设计参考截图
├── tests/ui/                  # UI 自动化脚本（测试左移，见 tasks T6）
├── src/
│   ├── main.tsx
│   ├── pages/                 # HomePage / ScenarioPage / ChatPage
│   ├── components/            # MoodCheckin 等
│   ├── lib/                   # moodStorage/chatController/sessionStore/promptBuilder/aiClient
│   ├── config/                # scenarioCatalog
│   └── skills/                # 与 docs/skills 同步的规约文本（运行时加载）
└── server/relay/              # 轻量密钥代理（无账号、无数据库）
```

## 12. 需求-方案对应关系

| proposal 需求 | design 对应章节/模块 |
|---|---|
| F1 首页 | §3 HomePage、§4、layouts/home |
| F2 心情打卡 | §3 MoodCheckin+moodStorage、§5、layouts/home |
| F3 倾诉入口 | §3 HomePage、§4、layouts/home |
| F4 场景选择 | §3 ScenarioPage+scenarioCatalog、§5、layouts/scenarios |
| F5 聊天页 | §3 ChatPage+chatController、§4、layouts/chat |
| F6 AI 规约 | §1 AI 接入、§3 promptBuilder/skills、§9 |
| F7 上下文 | §3 sessionStore、§4 |
| E1–E14 | §7/§8 状态与错误处理表 |
| N1–N5 | §1/§9/§10 |
| O1–O7 | §1/§5/§11 边界体现 |
