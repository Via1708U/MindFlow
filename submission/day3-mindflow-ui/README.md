# 第 3 课改进提交 · 心语心流 MindFlow（Group 03）

> 日期：2026-12-23 ｜ 主题：UI/UX 迭代（去 AI 味 · 全渠道适配 · 陪伴感交互）

## 作品链接

- 线上链接（新 UI 已部署）：https://mindflow-chat.app.workbuddy.host/?sharecode=STTUL5MAXH
  - 说明：云端沙箱无法访问校内内网模型服务（`tokenfactory.xjtlu.edu.cn` 解析为 10.7.88.170），因此线上对话目前会返回 `upstream 404`；配置公网可访问的 OpenAI 兼容接口后可恢复真模型回复。本地运行 + 校内/VPN 环境已验证真模型与 Skill 回复可用。
- 本地可运行查看（含新 UI，未配密钥时为内置兜底回复）：

```bash
cd MindFlow
npm install
npm run build
PORT=8890 node publish/server.mjs
# 打开 http://localhost:8890/
```

- 要接真实模型：按 `publish/ai-config.example.json` 创建 `publish/ai-config.json`，填入火山方舟 `AI_API_KEY`；启动日志出现 `mode=live:doubao-seed-character-260628` 即为真模型。**密钥只放服务端，不要提交到本仓库。**

页面路径：`/`（首页）→ `/scenarios`（场景选择）→ `/chat/academic-stress`（学业压力聊天）。

## 这一轮改了什么

1. **整套 UI 重做（去 AI 味）**：纸面暖灰底 + 墨绿单色、宋体标题、细分隔线与刻尺母题；替换掉 emoji 图标、圆角色块卡片和浅绿洗底。
2. **全渠道自适应**：手机（≤599 单列、按钮全宽）、平板（600–899 放大字号、场景两列）、笔记本/宽屏（≥900 首页两栏：左栏任务流、右栏插画；聊天列限宽居中）。
3. **心情打卡与「倾诉一下」融合为一张陪伴卡片**：5 档变成柔和色球 + 刻尺式选中；选到「有点低落 / 不太开心 / 有些烦乱」时，卡片里的回应会温柔地建议去点「倾诉一下」，按钮同时轻轻呼吸。原有文案、回显 `已选择：{档位}`、当日回显、可改选全部保留。
4. **让回复不像秒回的 AI**：先显示「正在输入」三个点约 0.4 秒，再以稍快节拍逐字上屏（约 45–130 字/秒，越长越快），末尾保留流式光标；不改模型规则与回复逻辑。
5. **语音输入（离线）**：接入浏览器本地 Vosk 中文小模型（`vosk-browser` + `vosk-model-small-cn-0.22`，约 42MB，放在 `public/models/`，首次点语音才加载）。允许停顿和沉默，不会自动结束；用户点「说完了」才提交；识别中实时上屏，结束后可继续编辑再发送。
6. **去掉输入框下方 `0 / 2000` 字数计数**；服务端 2000 字符上限保留作为兜底。
7. **细节**：「倾诉一下」hover 的快速白光改为顶部慢慢渗下的柔光 + 轻抬升 + 光晕；插画换成本地生成的水彩风，无文字、无水印。

关键文件：`src/styles/shell-v2.css`、`src/pages/HomePage.tsx`、`src/components/MoodCheckin.tsx`、`src/pages/ChatPage.tsx`、`src/lib/chatController.ts`、`public/assets/home-hero.jpg`、`public/models/vosk-model-small-cn-0.22.tar.gz`。

## 演示截图（合成输入，已脱敏）

| 文件 | 说明 |
| --- | --- |
| `screenshots/01-home-mobile.png` | 手机首页：陪伴卡片初始态 |
| `screenshots/02-home-mobile-low-mood.png` | 选中「有点低落」：温柔回应并引导点「倾诉一下」 |
| `screenshots/03-scenarios-mobile.png` | 场景页：目录式列表，未开放场景灰显不跳转 |
| `screenshots/04-chat-mobile-typing.png` | 聊天页：回复逐字上屏 + 「正在输入」节拍，底部有「语音输入」 |
| `screenshots/05-chat-mobile-reply.png` | 聊天页：回复完成后的完整布局（输入区常驻底部） |
| `screenshots/06-home-desktop.png` | 桌面 1280px：首页两栏（左任务流、右插画） |

> 截图由本地 `PORT=8891 node publish/server.mjs`（无密钥、内置 mock 回复）截取，用于展示 UI 与交互；真实模型回复需配置密钥后验证。

## 自动化与验证结果

- `npm run build` 通过；`npx playwright test` **16/16 通过**（A1–A12）。
- 手机 390px、平板 768px、笔记本 1024px、宽屏 1280px 逐页截图核对；无横向溢出，5 档文案完整，主按钮首屏可见。
- 离线语音：用合成中文语音（「我下周要答辩，有点担心」）经虚拟麦克风喂入，能识别中文并实时上屏；静音 1.8 秒仍保持收音；点「说完了」后文字保留。
- 真实模型链路代码未改动（`POST /api/chat` → SSE），仍指向 `doubao-seed-character-260628`；由于本地没有密钥，**公网真模型 + 新 UI 的联合验证尚未做**。

## 同伴怎么试的、结果怎么样

- **同伴复试：待进行。** 本轮尚未完成「换一位未参与修改的同学，从输入独立走到结果」的复试。
- 已完成的替代验证：自动化 e2e 全绿 + 本机四档宽度走查 + 合成语音走通语音输入。
- 待验证项：
  1. 未参与同学能否独立完成：打卡 → 场景页 → 学业压力 → 发出第一条消息并读懂回复；
  2. 手机真实设备（≤420px）上的触摸与语音权限体验；
  3. 接真实模型后，新 UI 下的回复观感与打字节拍是否合适。

## 卡点与待办

1. **原线上链接已失效且不在当前账号**，需要本组自己的 WorkBuddy 重新部署 `publish/` 整个目录（不能只传 `publish/public/`），并填好 `publish/ai-config.json`；部署后把新链接补到本文件顶部。
2. 语音使用 42MB 离线小模型，首次点击需下载并加载数秒；小模型准确率中等（合成音测试中「我下周」曾被识别成「亚洲」），可后续换更大模型或接在线 ASR。
3. 2000 字限制仍保留在服务端与校验层（只隐藏了界面计数）；若确需取消上限，需前后端一起改并评估公网额度风险。

## 版本与材料位置

- 改前：`18b5b47` + 分支 `feature/mvp-07-acceptance`（原项目副本见本仓库 `projects/group-03/exam-anxiety-chatbot/`）
- 改后：本地 `Desktop/MindFlow` 最新版本；`publish/public/` 已同步为最新构建（含离线语音模型，约 48MB）
- 相关文档：`docs/layouts/home.md`、`docs/layouts/chat.md`、`docs/design.md`、`CHANGELOG.md`
