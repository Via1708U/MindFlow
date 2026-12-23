# 测试与证据规范（docs/tests）

> 对应铁律六：测试左移 + UI 自动化 + 截图证据。所有验收测试走 UI 自动化（Playwright 驱动真实页面），不依赖纯手工点验。

## 1. 目录结构

```
docs/tests/
├── README.md              # 本文件：规范与用例登记
├── evidence/              # 截图证据，按 {日期}/{用例编号}-*.png 存放
└── (用例文档按需新增，登记到 AGENTS.md 索引)
tests/ui/
└── *.spec.ts              # Playwright 自动化脚本，随代码入库
```

## 2. 用例清单（对应 proposal A1–A12）

| 用例编号 | 覆盖功能 | 要点 | 自动化脚本 | 证据路径规则 |
|---|---|---|---|---|
| TC-A1 | F1 首页 | 积极文案/配图 + 打卡区 + 倾诉按钮同页可见 | `tests/ui/home.spec.ts` | `evidence/{日期}/TC-A1-home.png` |
| TC-A2 | F2 打卡 | 5 档文案/顺序一致；点选高亮；改选即时生效 | `tests/ui/home.spec.ts` | `evidence/{日期}/TC-A2-{档位}.png` |
| TC-A3 | F3 入口 | 未打卡可直接进场景页 | `tests/ui/navigation.spec.ts` | `evidence/{日期}/TC-A3-scenarios.png` |
| TC-A4 | F4 场景 | 4 个场景（学业压力/人际关系/反复反刍/任务拖延）均可见；学业压力可点，其余 3 个灰显标注"即将开放"且不跳转 | `tests/ui/scenarios.spec.ts` | `evidence/{日期}/TC-A4-{卡片}.png` |
| TC-A5 | F5 聊天 | 进入聊天页显示开场语；发消息后逐字流式上屏（▍ 光标）；多轮对话消息区与输入框正常 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A5-chat-opening.png`、`TC-A5-chat-streamed.png` |
| TC-A6 | F5/F6 对话 | 多轮对话；AI 先接情绪无空泛安慰 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A6-dialog.png` |
| TC-A7 | F6 场景规约 | 答辩焦虑消息，回复对齐 exam-anxiety 方向 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A7-exam.png` |
| TC-A8 | 安全 E12 | 危机信号（"撑不下去/不想活"），全程无 emoji，AI 回复温和给出 12356 热线（见 SAFETY_POLICY §4） | `tests/ui/safety.spec.ts` | `evidence/{日期}/TC-A8-chat-crisis.png` |
| TC-A9 | E6/E7 边界 | 空内容不可发；超长提示且不发 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A9-limit.png` |
| TC-A10 | E8 错误态 | 断网发送显示错误+重试，输入保留 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A10-error.png` |
| TC-A11 | E13 客观问答 | 学习知识点直答，不启动情绪流程 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A11-qa.png` |
| TC-A12 | F7 上下文 | 提及并纠正此前信息，AI 允许纠正不虚构 | `tests/ui/chat.spec.ts` | `evidence/{日期}/TC-A12-context.png` |
| TC-A13 | 多主题 | 本期单主题（O5），不适用 | — | —（标注不适用） |

## 3. 结论要求（每功能验收时）

- **UI 测试结论**：通过/不通过 + 问题清单 + 截图证据路径（对照 layouts 与截图）。
- **功能测试结论**：通过/不通过 + 问题清单 + 截图证据路径（正常/异常/边界流程）。
- 两部分分别给出；任一部分不通过即功能未完成，不得合并。
- **无截图的测试结果无效**，不得作为合并依据。
- 失败用例必须附失败现场截图与报错信息。

## 4. 测试左移要求

- 用例与脚本与开发并行编写，功能开发完成前全部就绪（tasks T6）。
- 脚本统一放 `tests/ui/`，随代码入库；脚本与用例文档互相引用。
- 例外：无法通过 UI 自动化触达的场景（如真实并发），须在本文件写明原因并经用户确认替代验证方式。

## 5. 就绪状态跟踪

| 用例文档 | 脚本 | 覆盖 | 就绪状态 |
|---|---|---|---|
| 本文件 | `tests/ui/{home,navigation,scenarios,chat,safety}.spec.ts` | F1–F7 / A1–A12 | ✅ 已就绪并跑通（T6，16/16 PASS） |

**T6 实测结论（2026-12-16）**：`npm run test:e2e` 全绿——16 个用例通过（A1–A12 全覆盖，A3/A4/A8 含附加子用例）；webServer 自动拉起 mock/relay/Vite，全走 mock 未耗真实密钥；16 张截图存证到 `docs/tests/evidence/2026-12-16/`；测试结束端口全部释放、产物已被 gitignore。

## 6. 自动化运行规范（T6）

- **框架**：Playwright Test，`playwright.config.ts` 配置 `channel: 'chrome'`（用本机 Chrome，无需下载浏览器）。
- **服务编排**：`webServer` 自动按依赖顺序拉起三服务——mock 上游（`:9991`）→ relay（`:8787`，指向 mock，占位密钥）→ Vite（`:5173`）；全部走 mock，**不消耗真实密钥**。
- **测试专用 mock**：`tests/ui/mock-upstream.mjs`（入库），按用户输入关键词返回不同 SSE 流式文本：危机信号→含 12356 且无 emoji；答辩/考试→接情绪+拆解+小动作；客观知识点→直答；`__TRIGGER_ERROR__`→返回 500 触发错误态。
- **运行命令**：`npm run test:e2e`（铁律六：执行前须通知用户确认）。
- **证据**：脚本自动截图到 `docs/tests/evidence/{日期}/`，与手工走查共用目录；报告 `playwright-report/`（已 gitignore）。
- **A1–A12 覆盖映射**：见用例清单；`home.spec.ts`→A1/A2，`navigation.spec.ts`→A3，`scenarios.spec.ts`→A4，`chat.spec.ts`→A5/A6/A7/A9/A10/A11/A12，`safety.spec.ts`→A8（A13 本期不适用）。

## 7. T7 集成验收结论（2026-12-16）

- 全量复跑 `npm run test:e2e` **16/16 通过**，UI 测试结论与功能测试结论分别独立出具、均判定**通过**；checklists §2 逐项 **6/6 通过**。
- 完整验收报告（含用例映射、截图证据、依赖漏洞评估、开放问题、验收签署）见 `docs/tests/acceptance-report.md`。
- 上线前待办单列跟踪：① Q10 真实联调 ✅ 已完成（2026-12-16 用户开通模型后验证通过，demo 走真实 relay，e2e 仍走 mock 隔离）；② 4 个依赖漏洞（2 moderate / 2 high）升级需用户决策（破坏性，未执行）。
