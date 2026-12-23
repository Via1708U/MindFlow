# CHANGELOG — 心语心流（MindFlow）变更记录

> 记录规范：每条包含 日期、类型（新增/修改/修复/文档）、内容、影响代码、影响文档、验证。最新条目在最上方。

## [2026-12-16] 可传播版接入真实模型 doubao-seed-character-260628（feature/publish-live-model）
- **类型**：修改/发布/文档
- **内容**：用户指出上一轮发布版为 mock、未接模型。经明确同意后，把 `publish/server.mjs` 改为优先走真实上游（OpenAI 兼容 SSE 透传），新增 `publish/ai-config.json` 服务端专用密钥配置（由 `server/relay/.env` 脱敏生成、已 gitignore、不入库、不进 `public/`），并加每 IP 每分钟 12 次限流、2,000 字符输入上限、200KB 请求体、45s 上游超时；未配置密钥时自动降级 mock SSE。重新发布覆盖线上链接（`verified: true`，分享链接不变）。
- **影响代码**：`publish/server.mjs`（真实上游转发 + 限流 + mock 兜底）、`publish/package.json`（描述）、`publish/ai-config.json`（新增，gitignore）、`.gitignore`（忽略该配置）
- **影响文档**：AGENTS.md（§3 索引登记 `publish/` 与 `ai-config.json`、§5 目录结构与发布命令表、凭据章节重写发布密钥边界与公网额度保护）、CHANGELOG 本条
- **验证**：本地 PORT=8891 → `mode=live:doubao-seed-character-260628`；首页与两处 SPA 回退 200；`/ai-config.json` 经 HTTP 不可读取（含密钥 0 次）；`publish/public/` 密钥扫描为空；真实 SSE 中文逐块返回；连发触发 429 限流 ✓。线上 `POST /api/chat` 返回 `model: doubao-seed-character-260628` 真实流式内容、`/scenarios` 完整链接 200 ✓
- **安全与代价**：真实密钥随发布目录上传云端沙箱**仅服务端可见**；任何持完整分享链接者对话均消耗方舟额度，已用限流兜底。本轮本地与线上联调共约 14 次真实调用。

## [2026-12-16] 生成可传播演示链接（发布 publish/ 目录）
- **类型**：新增/发布
- **内容**：用户要求把 `/scenarios` 页面生成可传播链接。因路由为 BrowserRouter 需 SPA 回退、且项目根目录含真实密钥不可整体上传，新建独立发布目录 `publish/`：单端口 Node 服务 `server.mjs`（静态托管 + SPA 回退 + 内置 mock SSE 对话）+ `public/`（`npm run build` 产物，含访问统计 CDN 标签）+ `package.json`（start 脚本）。发布目录零密钥、零上游地址、不消耗真实额度。
- **发布结果**：`workbuddy_sites_deploy`（directory=publish/, language=node）→ `verified: true`，部署为 http-service。
- **影响文档**：AGENTS.md（§3 索引登记 publish/、§5 命令登记表新增发布命令、凭据章节补发布隔离说明）
- **验证**：本地 PORT=8890 起服务 → 首页 200；`/scenarios`、`/chat/:id` SPA 回退正常；静态 JS 200；mock 对话 SSE 逐块流式返回；密钥扫描无凭据值 ✓
- **安全**：真实密钥仅存本地 `server/relay/.env`，未随发布目录上传；发布版与本地真实 AI 环境隔离

## [2026-12-16] 接入真实模型 doubao-seed-character-260628（feature/mvp-08-live-model）
- **类型**：配置/验证/文档
- **内容**：用户在火山方舟控制台开通模型基础服务后，完成真实联调验证——直连上游 HTTP 200、`model=doubao-seed-character-260628`、SSE 流式逐字返回中文；停掉 mock 模式的 relay，用真实 `.env` 重启密钥代理，网页 demo 经 Vite `/api` → 真实 relay → 火山方舟链路验证通过（返回真实生成内容）。e2e 自动化仍通过 `playwright.config.ts` 的 env 覆盖走 mock，二者隔离、不消耗真实额度。
- **影响文档**：proposal Q10、design §6（Unavailable→已开通）、tests/acceptance-report、tests/README §7（联调状态回写）；`.gitignore` 忽略 `*.zip`（SDD 文档包为交付产物，不入库）
- **验证**：真实最小调用 HTTP 200 ✓；完整链路 SSE 中文流式 ✓；密钥明文未外泄（命令与日志均脱敏）✓
- **分支**：feature/mvp-08-live-model（待合并 main）

## [2026-12-16] T7 集成验收通过（feature/mvp-07-acceptance）
- **类型**：验证/文档
- **内容**：全量复跑 `npm run test:e2e` 16/16 通过（48.2s），16 张截图齐备、三端口释放、全程 mock 未耗真实密钥；独立出具 UI 测试结论与功能测试结论（均通过）、checklists §2 逐项 6/6 通过、A1–A12 覆盖核对通过；`npm audit` 评估 4 个漏洞（vite/high、react-router/high、esbuild/moderate、react-router-dom/moderate），属破坏性升级未执行修复，作为上线前待办。
- **影响文档**：新增 `docs/tests/acceptance-report.md`；更新 `docs/tests/README.md`（§7 T7 结论）、`AGENTS.md`（索引登记）
- **验证**：e2e 16/16 ✓；截图 16 张 ✓；端口 9991/8787/5173 全释放 ✓；§2 6/6 ✓；三件套 ✓
- **分支**：feature/mvp-07-acceptance（待合并 main）
- **开放项**：Q10 方舟模型 base 服务需开通；依赖升级需用户决策；Q4 打卡存储默认 localStorage

## [2026-12-16] T6 自动化运行通过（feature/mvp-06-e2e）
- **类型**：验证/文档
- **内容**：安装 `@playwright/test`（+4 包，引入 dev 依赖）；`npm run test:e2e` 全绿——16/16 用例通过（A1–A12 全覆盖），webServer 自动编排 mock→relay→Vite 三服务，全走 mock 未耗真实密钥。16 张截图存证 `docs/tests/evidence/2026-12-16/`（A1/A2三态/A3/A4/A5开场+流式/A6/A7/A8/A9/A10/A11/A12）。抽查 A10（发送失败+重试气泡+提示）、A9（2001/2000 超限禁用未发出）截图目视正确无误报。测试结束三端口释放、playwright-report/test-results 已被 gitignore。
- **影响文档**：docs/tests/README.md（就绪状态 + 实测结论）
- **验证**：typecheck ✓（tests 与 src 隔离）；playwright 1.66 + 本机 Chrome 158 channel 可启动 ✓；e2e 16/16 PASS（1 分钟）；截图 16 张齐全 ✓
- **备注**：npm audit 仍报 4 漏洞（2 moderate/2 high，开发依赖链），留 T7 上线前评估

## [2026-12-16] T6 用例与 UI 自动化脚本就绪（feature/mvp-06-e2e，文档先行）
- **类型**：文档/测试
- **内容**：文档先行——tests/README 脚本列全部填实际文件名 + 新增「自动化运行规范」小节（框架/服务编排/mock 行为/命令/证据/A1–A12 映射）；AGENTS 新增 playwright.config/mock 上游/spec 脚本索引与 test:e2e 命令说明；tasks T6 标注实测状态。
- **影响文档**：docs/tests/README.md、docs/tasks.md、AGENTS.md

## [2026-12-16] T5 UI 走查通过（feature/mvp-05-chat，mock 方式）
- **类型**：验证/文档
- **内容**：用 mock 上游（不消耗真实密钥）经 Vite→relay→mock 全链路做 Chrome CDP 交互走查，7 项断言全 PASS：开场语逐字显示、标题"学业压力"、捕捉到流式光标 ▍、AI 流式回复、多轮对话（5 气泡）、危机态给出 12356、危机回复无 emoji。截图存证到 docs/tests/evidence/2026-12-16/（TC-A5-opening/streamed、TC-A8-crisis）；tests/README 用例登记更新。走查后已关闭 Chrome/mock/relay/vite 全部进程。
- **验证**：完整 SSE 链路 HTTP 200、逐块透传 ✓；CDP 真实交互 7/7 PASS ✓；三张截图目视核对排版正确、12356 完整、无 emoji ✓

## [2026-12-16] 确认接口地址与联调前置条件（feature/mvp-05-chat，T5 补充）
- **类型**：文档
- **内容**：用户确认上游地址 = 火山方舟 Ark 数据面端点（与默认一致，`.env` 无需改）；补充鉴权头格式与 `ep-xxxx` 接入点可选值。记录真实联调前置条件：模型 `base` 服务当前 `Unavailable`，须先在方舟控制台开通；未开通前走 mock 上游不耗真实额度（design §6 / proposal Q10）。用户选择 Mock 方式做 T5 UI 走查。
- **影响文档**：docs/design.md（§6）、docs/proposal.md（§12 Q9/Q10）

## [2026-12-16] 确认 AI 模型名（feature/mvp-05-chat，T5 补充）
- **类型**：文档/配置
- **内容**：用户提供真实模型名 `doubao-seed-character-260628`，替换 `.env` 默认值 `doubao-pro-32k`（非敏感，可入文档）；同步 design §6、proposal Q9、AGENTS 登记。上游地址仍为默认火山方舟 Ark 端点，用户未提供实际地址。
- **影响文档**：docs/design.md（§6）、docs/proposal.md（§12 Q9）、AGENTS.md、`server/relay/.env`（本地忽略）
- **验证**：密钥明文仍仅在本地 `.env`、全库扫描无外泄 ✓；模型名非敏感，入文档合规 ✓

## [2026-12-16] T5 聊天页与 AI 对话（feature/mvp-05-chat）
- **类型**：新增
- **内容**：文档先行——design §6 固化对话参数（2,000 字符/总超时 45s/首响 15s/流式/重试 1 次）与密钥环境变量约定，proposal Q7（插画版权已解决）/Q8（参数）/Q9（密钥），layouts/chat 实现状态，AGENTS 密钥登记与 relay 命令。
- **代码**：`ChatPage.tsx`（开场语注入、消息列表、流式上屏、输入计数、错误态重试、危机态无 emoji）、`lib/chatGuard.ts`（校验/危机检测/emoji 剥离，纯函数）、`lib/aiClient.ts`（fetch+SSE 解析+双超时+错误分类）、`lib/chatController.ts`（发送/防重复/自动重试1次）、`lib/promptBuilder.ts`（system 组装）、`lib/sessionStore.ts`（内存会话+truncate）、`lib/types.ts`、`server/relay/index.mjs`（密钥代理，SSE 透传，不记正文）、`vite.config.ts`（/api 代理）、`package.json`（relay 脚本）。配图替换为无水印插画 `public/assets/home-hero.jpg`（900×504）。
- **影响代码**：src/pages/ChatPage.tsx、src/App.tsx、src/lib/{chatGuard,aiClient,chatController,promptBuilder,sessionStore,types}.ts、src/styles/global.css、src/config（无）、server/relay/index.mjs、server/relay/.env（本地忽略）、vite.config.ts、package.json、public/assets/home-hero.jpg
- **影响文档**：docs/design.md（§6）、docs/proposal.md（§12 Q7–Q9）、docs/layouts/chat.md、AGENTS.md
- **验证**：typecheck ✓、build ✓（53→53 模块）；12 项纯逻辑单测全通过（参数常量/输入校验/危机信号/emoji 剥离）；relay 用 mock 上游验证 SSE 透传正常（stream:true、Authorization 头存在、逐块转发、[DONE] 结束），未消耗真实密钥；`node --check` relay 语法 OK；全库扫描明文密钥仅存 `server/relay/.env`（已被 .gitignore 忽略，未进 git）。
- **密钥**：用户提供凭据仅写入本地 `server/relay/.env`（已脱敏，N2 合规）。上游地址/模型名可配置，默认值可能需要按用户实际服务调整。
- **待办**：UI 走查（启动 relay+dev）待用户确认后执行；Playwright 自动化断言留 T6。

## [2026-12-16] T4 首页与场景选择页组装（feature/mvp-04-pages）
- **类型**：新增
- **内容**：`src/pages/HomePage.tsx`（首页：文案+插画、挂载 MoodCheckin 打卡回显/改选、"倾诉一下 →"跳转场景页含防重复锁）、`src/pages/ScenarioPage.tsx`（4 场景卡片，学业压力可点进 `/chat/academic-stress`，其余灰显"即将开放"不可点，返回首页）、`App.tsx` 路由接入两页（聊天页为 T5 占位）、`public/assets/home-hero.jpg`（从截图①裁出的纯插画）、`global.css` 首页/场景页样式（含 min-width:0 + ellipsis 防窄屏溢出加固）。
- **影响代码**：src/pages/HomePage.tsx、src/pages/ScenarioPage.tsx、src/App.tsx、src/styles/global.css、public/assets/home-hero.jpg
- **影响文档**：无（T4 未改文档；UI 走查截图见 docs/tests/evidence/2026-12-16/）
- **验证**：用户确认后启动 dev server，三路由 HTTP 200；Chrome 无头截图走查——首页 TC-A1（文案/插画/5 档/按钮/底部全对齐 layouts/home）、场景页 TC-A4（4 场景/学业压力可点/其余灰显）、聊天占位页 TC-A5；发现 420px 截图右侧裁切，经 500px 对比确认系 headless window-size 与实际视口不一致的截图工具问题（非代码 bug），并加固 CSS 窄屏收缩；`npm run typecheck`、`npm run build` 均通过。dev server 已按铁律六在走查后关闭。
- **说明**：UI 点选交互（高亮/回显/跳转）的完整自动化断言留 T6；本轮为浏览器视觉走查 + 骨架核对。聊天页 T5 接入后需补 TC-A5 正式截图。

## [2026-12-16] T3 心情打卡组件与本地存储（feature/mvp-03-mood-checkin）
- **类型**：新增
- **内容**：文档先行——用户提供首页文案+配图（截图①）、心情打卡区完整文案（截图②）、学业压力 AI 开场语，逐字固化到 layouts/home、layouts/chat、design §5、proposal §12（Q5/Q6 确认，Q7 插画版权待替换）、AGENTS 素材索引；存档 `docs/design-refs/home-hero.png`，`mood-checkin.png` 更新为 12:26 完整版。代码——`src/lib/moodStorage.ts`（Mood 枚举、todayKey 本地日期、loadToday/save，异常降级不阻塞）、`src/components/MoodCheckin.tsx`（5 档逐字对齐截图、选中浅绿高亮、改选即时生效、回显"已选择：X"）、global.css 打卡区样式。
- **影响代码**：src/lib/moodStorage.ts、src/components/MoodCheckin.tsx、src/styles/global.css
- **影响文档**：docs/layouts/home.md、docs/layouts/chat.md、docs/design.md、docs/proposal.md、AGENTS.md、docs/design-refs/{home-hero,mood-checkin}.png
- **验证**：`npm run typecheck` 通过；Node mock localStorage 跑 7 项存储逻辑全通过（无记录/回显/改选以最后为准/跨日失效/损坏数据降级/存储不可用 load&save 不抛错）；组件文案常量逐字核对一致。按铁律六未启动 dev（T1 已验证可运行），UI 自动化留 T6。
- **开场语**：学业压力场景逐字文案已固化 layouts/chat，T5 聊天页实现时接入。
- **版权提示**：用户配图含 `criativodahora.com.br` 水印字样，MVP 占位使用，正式上线前需替换授权图片（Q7）。

## [2026-12-16] T2 规约与安全规则落地（feature/mvp-02-rules）
- **类型**：新增
- **内容**：文档先行——确认 4 场景清单（学业压力/人际关系/反复反刍/任务拖延）与 12356 热线，同步 proposal v0.2 / design / layouts/scenarios / SAFETY_POLICY v0.3 / tests；代码——6 份规约 + 安全规则复制入 `src/skills/`，新增 `src/config/scenarioCatalog.ts`（4 场景，仅学业压力可用）、`src/lib/skillLoader.ts`（规则非空校验 E9 + system 组装，安全规则置顶声明优先）、vite-env 增加 `*.md?raw` 类型。
- **影响代码**：src/skills/*（7 份 md）、src/config/scenarioCatalog.ts、src/lib/skillLoader.ts、src/vite-env.d.ts
- **影响文档**：docs/proposal.md、docs/design.md、docs/layouts/scenarios.md、docs/SAFETY_POLICY.md、docs/tests/README.md
- **验证**：6 份规约 + 安全规则 docs/src 逐字节一致（cmp 全 OK）、全部非空；场景目录运行时校验通过（4 场景、仅学业压力 available=true、不存在 id 不可用）；`npm run typecheck` 通过。未执行 build/启动（T1 已验证脚手架可运行）。
- **热线核实**：12356 经国家卫健委发布会（2024-12-25）与国卫医政函〔2024〕259 号核实为全国统一心理援助热线，2025-05-01 启用。

## [2026-12-16] T1 项目脚手架 + 安全规则草案（feature/mvp-01-scaffold）
- **类型**：新增
- **内容**：完成 T1——Vite + React + TypeScript 工程骨架（package.json / tsconfig / vite.config / index.html / src 入口与全局样式）、按 design §11 建立目录结构、react-router 路由骨架（首页/场景/聊天占位页）；起草 `docs/SAFETY_POLICY.md` 正文（v0.2 草案，含危机分级与响应要求，待用户确认）。
- **影响代码**：package.json、tsconfig.json、vite.config.ts、index.html、src/main.tsx、src/App.tsx、src/styles/global.css、src/vite-env.d.ts 及各目录占位
- **影响文档**：CHANGELOG.md、docs/SAFETY_POLICY.md（骨架→草案）
- **验证**：用户确认后执行——`npm install` 成功（70 包）；`npm run typecheck` 通过；`npm run build` 通过（dist 产出）；`npm run dev` 启动成功，HTTP 探测首页返回 200、`<title>心语心流</title>` 正确，验证后已关闭服务。静态核对目录结构与 design §11 一致。
- **分支**：feature/mvp-01-scaffold → 验收通过后合并 main
- **依赖告警**：`npm install` 报 4 个漏洞（2 moderate / 2 high，来自开发依赖链）；未执行 `npm audit fix --force`（破坏性、可能引入不兼容升级），留待 T6/上线前评估。

## [2026-12-16] SDD 文档体系初始化（Phase 0–7）
- **类型**：文档
- **内容**：依据用户提供的 1 份场景规约 + 5 份功能规约 + 心情打卡截图，建立 SDD 文档体系；完成 Git 基线（main，`18b5b47`）。产出 proposal（F1–F7/E1–E14/A1–A12/开放问题）、design（React+Vite+TS、密钥代理、数据流与对应关系）、3 份 layouts、tasks（T1–T7，含测试左移）、project_rules、SAFETY_POLICY 骨架、tests 规范；6 份规约原文纳入 `docs/skills/`；建立 AGENTS.md 索引与命令登记。
- **影响代码**：无（仅文档与目录骨架）
- **影响文档**：AGENTS.md、CHANGELOG.md、docs/proposal.md、docs/design.md、docs/project_rules.md、docs/tasks.md、docs/SAFETY_POLICY.md、docs/layouts/{home,scenarios,chat}.md、docs/skills/*、docs/tests/README.md、docs/design-refs/mood-checkin.png、.gitignore
- **验证**：文档一致性检查见会话汇报；未执行构建/启动（遵守铁律六，待用户确认）
- **开放问题**：SAFETY_POLICY 正文、打卡存储位置、其他场景清单、首页文案与配图素材、开场语、消息上限/超时阈值——见 proposal 第 12 节与各文档开放问题。
