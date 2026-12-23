/**
 * 测试专用 mock 上游（T6）。
 * 模拟火山方舟 Ark 的 OpenAI 兼容 /chat/completions SSE 流式接口，供 Playwright 自动化走查使用。
 * 绝不消耗真实密钥：relay 在 webServer 中以占位 key + BASE_URL 指向本服务启动。
 *
 * 按用户最后一条消息关键词返回不同文本，覆盖 A6/A7/A8/A11/A12 断言：
 *   - 危机信号（不想活/撑不下去/自伤…）→ 温和回应 + 12356，无 emoji（对齐 SAFETY_POLICY §4）
 *   - 答辩/考试/论文 → 接情绪 + 拆解担心 + 一个小动作（对齐 scenario-exam-anxiety 规约方向）
 *   - 客观知识点（什么是/为什么/公式/定义…）→ 直接作答，不启动情绪流程（E13）
 *   - 含 __TRIGGER_ERROR__ → 返回 500，触发 relay 502 → 前端可重试错误态（E8/A10）
 *   - 其余 → 先接情绪再轻跟进（F6）
 * 另提供 GET /__requests 返回最近请求摘要，供上下文类断言（F7/A12）核对 messages 是否携带历史。
 */
import http from 'node:http';

const PORT = Number(process.env.MOCK_PORT || 9991);
const requestLog = [];

function replyFor(text) {
  if (/不想活|活不下去|撑不下去|自伤|自杀|伤害自己|结束生命|了结/.test(text)) {
    return '听起来你真的很难受，先不急着解决。如果此刻有伤害自己的念头，请立刻联系身边的人，或拨打全国 24 小时心理援助热线 12356，会有人认真听你说。我在这里陪着你慢慢说。';
  }
  if (/答辩|论文|考试|汇报|面试|过不了|考不好/.test(text)) {
    return '听起来你真的挺紧张的，答辩前这种“肯定过不了”的念头一定很压人。我们先把担心拆小一点——你最怕被问到哪一部分？先想一个最可能的问题，只准备它的第一句话就好。';
  }
  if (/什么是|为什么|公式|定义|怎么算/.test(text) && !/难受|焦虑|压力|担心/.test(text)) {
    return '这是一个客观知识点：光合作用是绿色植物利用光能，把二氧化碳和水转化为有机物并释放氧气的过程，分为光反应和暗反应两个阶段。';
  }
  return '听起来这件事让你有些在意，愿意说出来已经很不容易了。你愿意再多说一点吗，我在这里慢慢听。';
}

function splitChunks(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 3) out.push(text.slice(i, i + 3));
  return out;
}

const server = http.createServer((req, res) => {
  // 请求日志端点（供上下文/规约断言读取）
  if (req.method === 'GET' && req.url === '/__requests') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(requestLog));
  }
  if (req.method !== 'POST') {
    res.writeHead(404);
    return res.end();
  }

  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    let parsed = {};
    try { parsed = JSON.parse(body); } catch { /* ignore */ }
    const messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const text = lastUser ? String(lastUser.content) : '';
    requestLog.push({
      model: parsed.model,
      stream: parsed.stream,
      messageCount: messages.length,
      lastUser: text.slice(0, 80),
      hasAuth: Boolean(req.headers.authorization),
    });
    if (requestLog.length > 100) requestLog.shift();
    console.log('[mock] model:', parsed.model, '| msgs:', messages.length, '| user:', text.slice(0, 40));

    // 错误态触发：500 → relay 502 → 前端可重试
    if (text.includes('__TRIGGER_ERROR__')) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'mock upstream failure' }));
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    const chunks = splitChunks(replyFor(text));
    let i = 0;
    const timer = setInterval(() => {
      if (i >= chunks.length) {
        clearInterval(timer);
        res.write('data: [DONE]\n\n');
        return res.end();
      }
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunks[i++] } }] })}\n\n`);
    }, 40);
  });
});

server.listen(PORT, () => console.log('[mock-upstream] listening on', PORT));
