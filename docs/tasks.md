# 心语心流（MindFlow）任务清单（tasks）

> 排序原则：基础设施 → 核心功能 → 界面 → 最终验收
> features 分支：`feature/mvp-{任务关键词}`；每任务验收通过并留痕后方可合并 main。
> 测试左移：用例与 UI 自动化脚本须在对应功能开发中同步完成，功能开发结束时脚本必须就绪（T6）。

## T1 项目脚手架与 Git 基线
- 优先级：P0
- 前置依赖：无
- 涉及文件/模块：项目根、Vite+React+TS 配置、`.gitignore`、`AGENTS.md`、`CHANGELOG.md`、目录结构（design §11）
- 具体工作内容：初始化 Vite React TS 工程；建立 design §11 目录；配置路由依赖；完成文档体系（proposal/design/layouts/rules/skills/tests）；建 main 基线提交。
- 完成标准：`npm run dev` 可启动空白页；目录结构与 design §11 一致；文档索引齐全；Git 有基线提交。
- 验证方式：`ls` 核对目录；`git log --oneline` 见基线提交；本地启动首页（启动前按铁律六通知用户确认）。
- 是否可并行：否

## T2 规约与安全规则落地（数据与规则层）
- 优先级：P0
- 前置依赖：T1
- 涉及文件/模块：`src/skills/*`、`docs/skills/*`、`docs/SAFETY_POLICY.md`、`src/config/scenarioCatalog.ts`
- 具体工作内容：把 6 份规约文本放入运行时可加载位置；建立 SAFETY_POLICY 引用链（正文待用户确认前以占位运行，禁止空约束放行）；配置场景目录（学业压力 available=true，其余占位）。
- 完成标准：6 份规约与 `docs/skills/` 内容一致；sceneCatalog 返回学业压力可用、其余不可用；SAFETY_POLICY 缺失时系统拒绝进入对话（E9）。
- 验证方式：单测/脚本读取 6 份文本非空；页面场景页显示正确可用态。
- 是否可并行：否（依赖 T1 目录）

## T3 心情打卡组件与本地存储
- 优先级：P1
- 前置依赖：T2
- 涉及文件/模块：`src/components/MoodCheckin.tsx`、`src/lib/moodStorage.ts`、H5 布局
- 具体工作内容：按截图实现 5 档心情（图标+文案+顺序一致）；选中/改选反馈；localStorage 读写当日记录（O3）；localStorage 异常降级不崩。
- 完成标准：5 档文案与截图完全一致；点选高亮、改选即时生效（E1）；刷新后当日回显；存储异常不阻塞。
- 验证方式：UI 自动化（T6 对应用例）+ 手工核对截图；刷新回显验证。
- 是否可并行：与 T4 部分并行（首页组装依赖两者）

## T4 首页与场景选择页（含跳转）
- 优先级：P1
- 前置依赖：T2、T3
- 涉及文件/模块：`src/pages/HomePage.tsx`、`src/pages/ScenarioPage.tsx`、路由配置
- 具体工作内容：首页顶部积极文案/配图（文案素材待确认，先用占位）；组装打卡区与"倾诉一下"按钮；场景页列表与可用/禁用态；跳转与防重复（E2/E3）；返回行为（E5）。
- 完成标准：主路径 Home→场景→返回可走通；未打卡可直接进场景页；灰显卡片不跳转；文案/配图区已预留。
- 验证方式：UI 自动化（T6）；页面状态对照 layouts/home、layouts/scenarios。
- 是否可并行：与 T3 并行组装

## T5 聊天页与 AI 对话（核心）
- 优先级：P0
- 前置依赖：T2、T4
- 涉及文件/模块：`src/pages/ChatPage.tsx`、`src/lib/chatController.ts`、`src/lib/sessionStore.ts`、`src/lib/promptBuilder.ts`、`src/lib/aiClient.ts`、`server/relay`
- 具体工作内容：消息列表与输入区；发送校验（空/超长/防重复 E4/E6/E7）；session 上下文（F7/E5）；prompt 组装（system=场景+功能+安全，优先声明安全）；代理转发（密钥走环境变量，N2）；错误态与重试（E8）；危机信号兜底禁 emoji（E12）。
- 完成标准：多轮对话走通；AI 回复符合规约方向（先接情绪再处理事）；错误态保留输入并可重试；危机信号无 emoji；密钥不出现在前端/文档。
- 验证方式：UI 自动化（T6）；A6–A12 验收项逐条；人工抽检对话质量对齐规约。
- 是否可并行：否（核心依赖前置）

## T6 测试用例与 UI 自动化脚本（测试左移）
- 优先级：P0
- 前置依赖：T1（框架就绪即可开始编写，与 T3/T4/T5 并行）
- 涉及文件/模块：`docs/tests/*.md`、`tests/ui/*.spec.ts`、`tests/ui/mock-upstream.mjs`、`playwright.config.ts`、`docs/tests/evidence/`
- 具体工作内容：编写 A1–A12 对应用例文档；实现 Playwright UI 自动化脚本（首页打卡、跳转、场景可用态、聊天发送/错误/重试、危机态文案断言）；测试专用 mock 上游按关键词返回危机/答辩/客观/错误 SSE 回复，webServer 编排三服务一键拉起；约定截图证据目录 `docs/tests/evidence/{日期}/{用例编号}-*.png`；登记到 AGENTS.md 用例登记表。
- 完成标准：功能开发完成时用例与脚本全部就绪；每条用例有截图证据路径；脚本可执行。
- 验证方式：运行脚本产出截图；核对用例与 A1–A12 一一对应。
- **实测状态（2026-12-16）**：5 个 spec 已落地——home(A1/A2)、navigation(A3)、scenarios(A4)、chat(A5/A6/A7/A9/A10/A11/A12)、safety(A8)；A13 本期不适用。mock 走查不耗真实密钥。待执行 `npm run test:e2e` 产出自动化截图与报告。
- 是否可并行：是（与 T3/T4/T5 并行，须在 T5 结束前完成）

## T7 集成验收、文档同步与合并
- 优先级：P0
- 前置依赖：T3、T4、T5、T6 全部完成
- 涉及文件/模块：全项目；`AGENTS.md`、`CHANGELOG.md`、各文档
- 具体工作内容：执行全部 UI 自动化，输出 UI 测试结论与功能测试结论（分别独立）；收集截图证据；按 checklists §2 验收；同步可能因实现而变化的文档；CHANGELOG 留痕；合并 feature 分支到 main。
- 完成标准：UI 测试通过、功能测试通过、文档已同步、CHANGELOG 已留痕四项齐全；截图齐全；合并完成。
- 验证方式：检查测试报告与截图目录；`git log` 见合并提交；三件套核对通过。
- 是否可并行：否

## 任务-需求覆盖核对

| 需求 | 覆盖任务 |
|---|---|
| F1/F2/F3 | T3、T4 |
| F4 | T2、T4 |
| F5/F6/F7 | T2、T5 |
| E1–E14 | T3（E1）、T4（E2/E3/E5）、T5（E4/E6/E7/E8/E9/E12/E13） |
| N1–N5 | T2、T5、T7 |
| 验收 A1–A12 | T6、T7 |
