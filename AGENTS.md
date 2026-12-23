# AGENTS.md — 心语心流（MindFlow）AI 开发指引

> 本文档是指引 AI 与新成员工作的**入口文档**。任何 AI 进入本项目，必须先完整阅读本文档，再按索引查阅相关文档，然后才开始工作。
> 项目为 AI 情绪陪伴 Web 应用（非金融系统）；金融 SDD 专家的工程纪律（文档先行、留痕、测试左移、分支管理）同样适用，金额/账务类条款不适用。

## 1. 项目概述

- **项目定位**：面向学生的 AI 情绪陪伴应用。首页展示积极内容与心情打卡，用户经"倾诉一下"进入场景选择，在"学业压力"场景与 AI 多轮对话（先接住情绪、再陪伴梳理）。
- **技术栈**：TypeScript + React + Vite；react-router-dom；CSS Modules；真实大模型接口经轻量密钥代理转发（无账号、无数据库）；心情打卡用 localStorage。详见 `docs/design.md`。
- **运行方式**：`npm run dev`（启动前须通知用户确认，见第 5 节命令登记表）。
- **AI 行为权威来源**：6 份场景/功能规约（`docs/skills/`）+ 全局安全规则（`docs/SAFETY_POLICY.md`）。

## 2. AI 行为准则（强制）

1. 先读本文档与 `docs/project_rules.md`，严格按 `docs/tasks.md` 单任务执行。
2. 文档先行：新功能先在 proposal/design 写清规则与设计，再写代码；实现与文档不一致先更新文档。
3. 不添加 `docs/proposal.md` 未提出的功能；需求不清先提问，不猜测。
4. 代码逻辑变更必须同批次同步修改对应文档；新增/删除/移动文档必须更新第 3 节索引。
5. 每次改动（代码或文档）必须在 `CHANGELOG.md` 追加条目，禁止跳过。
6. 敏感信息（密钥、生产配置）不写入文档与代码，只记录存放位置并标注"已脱敏"。
7. 安全规则优先：`docs/SAFETY_POLICY.md` 优先于所有场景/功能流程；危机信号全程无 emoji；不诊断、不承诺、不把建议包装成治疗。
8. 前端与服务端默认不进行发布、构建、启动；确需执行须先通知用户（命令、目的、影响范围）并获确认。
9. 数据库本期不涉及；如有变更须"方案入文档→确认→执行→留痕"，破坏性操作先备份并二次确认。
10. 测试左移 + UI 自动化 + 截图证据：用例与脚本和开发并行、开发完成前就绪；测试全部走 UI 自动化；每功能立即做 UI 测试与功能测试，分别给出独立结论；每条用例附截图，无截图结论无效。
11. 分支开发：`feature/{阶段}-{功能}`，测试通过且留痕后方可合并 main，严禁直接向 main 提交未验证代码。

## 3. 文档索引

> 维护规则：新增/删除/移动文档必须同步更新本表。这是本项目文档的唯一目录。

| 文档路径 | 用途（是干什么的） | 维护时机 |
|---|---|---|
| `AGENTS.md` | AI 行为指引与文档索引（本文件） | 新增文档、规则变化时 |
| `CHANGELOG.md` | 全项目变更记录，每次改动追加条目 | 每次改动后 |
| `docs/proposal.md` | 需求：做什么、范围、验收标准、开放问题 | 需求变化时 |
| `docs/design.md` | 技术设计：技术选型、架构、模块、数据流、对应关系 | 技术方案变更时 |
| `docs/project_rules.md` | AI 开发规则：任务范围、验收、安全、Git、文档同步 | 流程规则变化时 |
| `docs/tasks.md` | 任务清单：T1–T7，含测试左移与覆盖核对 | 任务拆解/调整时 |
| `docs/SAFETY_POLICY.md` | 全局安全规则：危机信号识别与响应（v0.3，用户已确认正文与 12356 热线） | 安全策略变更时 |
| `docs/layouts/home.md` | 首页布局：文案配图、心情打卡、倾诉入口与状态 | 首页 UI 变更时 |
| `docs/layouts/scenarios.md` | 场景选择页布局：卡片可用/禁用态与跳转 | 场景页 UI 变更时 |
| `docs/layouts/chat.md` | 聊天页布局：消息列表、输入区、错误/危机态 | 聊天页 UI 变更时 |
| `docs/skills/scenario-exam-anxiety.md` | 场景规约：考试/论文/汇报/面试焦虑对话行为 | 场景规则迭代时 |
| `docs/skills/function-active-followup.md` | 功能规约：主动跟进 | 功能规则迭代时 |
| `docs/skills/function-context-memory.md` | 功能规约：连续上下文记忆 | 功能规则迭代时 |
| `docs/skills/function-safe-expression.md` | 功能规约：非评判安全表达 | 功能规则迭代时 |
| `docs/skills/function-emotion-clarification.md` | 功能规约：情绪梳理 | 功能规则迭代时 |
| `docs/skills/function-emotion-reasoning.md` | 功能规约：情绪理解与理性思考并行 | 功能规则迭代时 |
| `docs/tests/README.md` | 测试规范：用例清单、截图证据规范、就绪状态 | 用例/脚本变更时 |
| `docs/tests/acceptance-report.md` | T7 集成验收报告：独立 UI/功能结论、A1–A12 覆盖、§2 清单核对、依赖评估 | 验收结论/依赖状态变更时 |
| `playwright.config.ts` | UI 自动化配置：三服务编排、Chrome channel、截图目录 | 测试框架/服务变更时 |
| `tests/ui/mock-upstream.mjs` | 测试专用 mock 上游：SSE 流式，按关键词返回危机/答辩/客观/错误回复 | mock 行为变更时 |
| `tests/ui/*.spec.ts` | Playwright 用例脚本：home/navigation/scenarios/chat/safety，覆盖 A1–A12 | 用例变更时 |
| `docs/design-refs/mood-checkin.png` | 设计参考：心情打卡截图（用户提供的原始输入，已替换为 12:26 完整版） | 不再变更 |
| `docs/design-refs/home-hero.png` | 设计参考：首页顶部文案+插画截图（用户提供，含水印占位） | 不再变更 |
| `.gitignore` | 忽略 node_modules/dist/.env 等 | 依赖或产物规则变化时 |
| `publish/` | 可传播版发布目录：单端口 Node 服务（静态产物 + SPA 回退 + `doubao-seed-character-260628` 真实 SSE 对话，密钥仅服务端 + IP 限流，无配置时降级 mock） | 发布内容变更时；`publish/public/` 由 `npm run build` 产物同步 |
| `publish/ai-config.json` | 发布版服务端密钥配置（`AI_API_KEY`/`AI_BASE_URL`/`AI_MODEL`），仅在云端沙箱服务端读取，**已 gitignore、不入库、不进 public/** | 密钥或模型变更时（脱敏维护） |

## 4. 变更记录规范

所有改动追加在 `CHANGELOG.md`，每条包含：日期、类型（新增/修改/修复/文档）、内容、影响代码、影响文档、验证。最新在最上。

## 5. 目录结构与命令登记

```
项目根/
├── AGENTS.md, CHANGELOG.md, .gitignore
├── docs/ (proposal/design/project_rules/tasks/SAFETY_POLICY/layouts/skills/tests/design-refs)
├── tests/ui/            # UI 自动化脚本（T6）
├── publish/             # 可传播版发布目录（独立上传源，含服务端密钥配置 ai-config.json）
└── src/ (pages/components/lib/config/skills) + server/relay
```

### 命令登记表（只登记，不擅自执行）

> 执行规则：构建/启动类命令默认不执行；确需执行必须先通知用户并获确认。

| 用途 | 命令 | 执行规则 |
|---|---|---|
| 启动-前端 | `npm run dev` | 默认不执行，需用户确认（启动前必须通知） |
| 构建-前端 | `npm run build` | 默认不执行，需用户确认 |
| 测试-UI | `npm run test:e2e`（Playwright，A1–A12） | 验收时执行，先通知用户；自动拉起 mock/relay/vite，不耗真实密钥 |
| 依赖安装 | `npm install` | 需用户确认（引入依赖须先说明必要性） |
| 密钥代理 | `npm run relay`（`node server/relay/index.mjs`，默认 localhost:8787） | 默认不执行，需用户确认；密钥走 `server/relay/.env`（已脱敏） |
| 发布-可传播版 | `workbuddy_sites_deploy`（directory=`publish/`, language=node, userAskedToPublish=true） | 默认不执行，需用户确认；发布会把 `publish/ai-config.json` 服务端密钥上传云端沙箱并覆盖线上链接，须逐轮取得发布同意与密钥上传同意 |
| 数据库 | 本期不涉及 | 如引入，按"方案入文档→确认→执行→留痕" |

### 密钥与凭据说明

- 密钥存放位置：`server/relay/.env` 的 `AI_API_KEY`（已被 .gitignore 的 `.env` 规则忽略），**已脱敏**，明文不写入任何文档或代码。
- 上游接口地址与模型名：`server/relay/.env` 的 `AI_BASE_URL` / `AI_MODEL`，可配置；默认 OpenAI 兼容协议。已确认模型名 `doubao-seed-character-260628`（非敏感），上游地址默认火山方舟 Ark 端点（用户未提供实际地址，联调前可调整）。
- 对话参数（用户确认）：单条 2,000 字符、总超时 45s、首响 15s、流式开启、自动重试 1 次。
- **发布版密钥边界（用户确认后执行）**：`publish/ai-config.json` 存放服务端专用密钥（与 `server/relay/.env` 同源，由脚本脱敏生成，已被 .gitignore 忽略、不入库）。仅 `publish/server.mjs` 在云端沙箱服务端读取，用于转发火山方舟 `/chat/completions`；**不进入 `publish/public/` 静态产物、不写日志、不返回前端**，HTTP 路径 `/ai-config.json` 会 SPA 回退而非暴露配置。
- **公网额度保护**：发布版对 `/api/chat` 加每 IP 每分钟 12 次限流（超限 429）、单条输入 2,000 字符、请求体 200KB、上游 45s 超时；未配置密钥时自动降级为 mock SSE 演示。任何持完整分享链接者对话均消耗真实额度，重新发布前须确认用户知悉。
- **本地环境**：`server/relay/.env` + relay 仍仅供本地 `npm run dev` 使用，与云端发布版互不影响；e2e 自动化经 `playwright.config.ts` env 覆盖走 mock，不消耗真实额度。

## 6. 测试与验收（测试左移 + UI 自动化 + 截图证据）

所有验收测试走 UI 自动化（Playwright 驱动真实页面）。用例与脚本和开发并行，开发完成前全部就绪（T6）。每功能完成后立即验收，两部分分别给出独立结论：

### UI 测试（对照布局/设计稿，自动化断言 + 截图比对）
- [ ] 还原度：布局、间距、交互与 `docs/layouts/` 一致
- [ ] 状态完整：空态/错误态/禁用态/危机态按布局呈现
- [ ] 内容显示：文案准确、5 档心情文案与截图一致、无错色漏样式
- [ ] 结论：（验收时填写：通过/不通过 + 问题清单 + 截图路径）

### 功能测试（业务流程走查，自动化驱动页面操作）
- [ ] 正常流程：主路径完整走通（首页→打卡→场景→聊天→多轮）
- [ ] 异常流程：空/超长输入、接口失败重试、禁用卡片（E6/E7/E8/E4）
- [ ] 边界走查：改选打卡（E1）、刷新上下文清空（E5）、危机信号（E12）、客观问答（E13）
- [ ] 结论：（验收时填写：通过/不通过 + 问题清单 + 截图路径）

> 任一部分不通过即功能未完成，不得合并 main。

### 截图证据规范（强制）
- 每条用例结果必须附截图，存 `docs/tests/evidence/{日期}/{用例编号}-*.png`，验收报告引用路径。
- 失败用例必须附失败现场截图与报错信息。
- **无截图的测试结果视为无效结论**，不得作为合并依据。

### 测试用例与自动化脚本登记

| 用例文档路径 | 自动化脚本路径 | 覆盖功能 | 执行命令 | 就绪状态 |
|---|---|---|---|---|
| `docs/tests/README.md` | `tests/ui/*.spec.ts`（T6 编写） | F1–F7 / A1–A12 | `npm run test:e2e`（T6 建立后） | 编写中 |

> 例外：无法 UI 自动化触达的边界场景须在 `docs/tests/README.md` 写明原因并经用户确认替代方式。

## 7. Git 分支管理规范

- 分支策略：分功能建分支，main 保持可发布。
- 命名：功能分支 `feature/mvp-{关键词}`，修复 `fix/{模块}-{问题}`。
- 合并门槛（四项全过才可合并）：① UI 测试通过 ② 功能测试通过 ③ 文档已同步 ④ CHANGELOG 已留痕。
- 提交信息：`feat: complete T<编号> <任务名>`；严禁直接向 main 提交未验证代码。
- 当前基线：`18b5b47 chore: 建立 SDD 文档基线`。
