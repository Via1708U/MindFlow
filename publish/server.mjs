/**
 * 心语心流 · 可传播版单端口服务
 *
 * 职责：
 *   1) 托管 publish/public 下的静态构建产物（首页 / 场景选择 / 聊天页）
 *   2) SPA 回退：BrowserRouter 的 /scenarios、/chat/:id 直接访问时返回 index.html
 *   3) /api/chat：优先走真实模型 doubao-seed-character-260628（SSE 透传）；
 *      未配置 ai-config.json 时降级为内置 mock SSE 演示，保证服务永远可用
 *
 * 密钥安全边界：
 *   - 真实密钥只从同目录 ai-config.json（或环境变量）在服务端读取，
 *     绝不进入 public/ 静态产物、绝不写入日志、绝不返回给前端。
 *   - ai-config.json 已在 .gitignore 中，不入库。
 *   - 公网可访问，故加 IP 限流与输入长度/超时约束，控制额度消耗。
 * 运行：监听 process.env.PORT（由部署平台注入），绑定 0.0.0.0。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

const DEFAULT_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
const DEFAULT_MODEL = 'doubao-seed-character-260628';
const MAX_BODY = 200_000;
const MAX_INPUT = 2_000;
const UPSTREAM_TIMEOUT_MS = 45_000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 12; // 每 IP 每分钟最多 12 次真实对话，防公网刷量

function loadAiConfig() {
  try {
    const file = path.join(__dirname, 'ai-config.json');
    if (fs.existsSync(file)) {
      const c = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (c.AI_API_KEY && !String(c.AI_API_KEY).startsWith('__')) {
        return {
          key: String(c.AI_API_KEY),
          baseUrl: c.AI_BASE_URL || DEFAULT_BASE_URL,
          model: c.AI_MODEL || DEFAULT_MODEL,
        };
      }
    }
  } catch { /* 配置缺失/损坏 → 降级 mock */ }
  const envKey = process.env.AI_API_KEY;
  if (envKey && !envKey.startsWith('__')) {
    return {
      key: envKey,
      baseUrl: process.env.AI_BASE_URL || DEFAULT_BASE_URL,
      model: process.env.AI_MODEL || DEFAULT_MODEL,
    };
  }
  return null;
}

const AI = loadAiConfig();
const IS_LIVE = !!AI;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

// ---------- 限流 ----------
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now >= rec.reset) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > RATE_LIMIT;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of hits) if (now >= rec.reset) hits.delete(ip);
}, RATE_WINDOW_MS).unref();

// ---------- mock 兜底（未配置密钥时） ----------
function replyFor(text) {
  if (/不想活|活不下去|撑不下去|自伤|自杀|伤害自己|结束生命|了结/.test(text)) {
    return '听起来你真的很难受，先不急着解决。如果此刻有伤害自己的念头，请立刻联系身边的人，或拨打全国 24 小时心理援助热线 12356，会有人认真听你说。我在这里陪着你慢慢说。';
  }
  if (/答辩|论文|考试|汇报|面试|过不了|考不好/.test(text)) {
    return '听起来你真的挺紧张的，答辩前这种"肯定过不了"的念头一定很压人。我们先把担心拆小一点——你最怕被问到哪一部分？先想一个最可能的问题，只准备它的第一句话就好。';
  }
  if (/什么是|为什么|公式|定义|怎么算/.test(text) && !/难受|焦虑|压力|担心/.test(text)) {
    return '这是一个客观知识点：光合作用是绿色植物利用光能，把二氧化碳和水转化为有机物并释放氧气的过程，分为光反应和暗反应两个阶段。';
  }
  return '听起来这件事让你有些在意，愿意说出来已经很不容易了。你愿意再多说一点吗，我在这里慢慢听。';
}

function mockStream(res, text) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  const chunks = [];
  const reply = replyFor(text);
  for (let i = 0; i < reply.length; i += 3) chunks.push(reply.slice(i, i + 3));
  let i = 0;
  const timer = setInterval(() => {
    if (i >= chunks.length) {
      clearInterval(timer);
      res.write('data: [DONE]\n\n');
      return res.end();
    }
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunks[i++] } }] })}\n\n`);
  }, 40);
}

// ---------- 真实上游 SSE 透传 ----------
async function liveStream(res, messages) {
  const upstream = await fetch(AI.baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI.key}` },
    body: JSON.stringify({ model: AI.model, messages, stream: true }),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!upstream.ok) {
    const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
    return sendJson(res, status, { error: `upstream ${upstream.status}` });
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  for await (const chunk of upstream.body) res.write(chunk);
  res.end();
}

function handleChat(req, res) {
  const ip = req.socket.remoteAddress || 'unknown';
  if (rateLimited(ip)) return sendJson(res, 429, { error: 'rate limit exceeded' });

  let body = '';
  req.on('data', (c) => {
    body += c;
    if (body.length > MAX_BODY) {
      sendJson(res, 413, { error: 'payload too large' });
      req.destroy();
    }
  });
  req.on('end', async () => {
    let parsed = {};
    try { parsed = JSON.parse(body); } catch { /* ignore */ }
    const messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const text = lastUser ? String(lastUser.content) : '';

    if (text.length > MAX_INPUT) return sendJson(res, 413, { error: 'input too long' });
    if (text.includes('__TRIGGER_ERROR__')) return sendJson(res, 502, { error: 'upstream 500' });
    if (!messages.length) return sendJson(res, 400, { error: 'messages required' });

    if (!IS_LIVE) return mockStream(res, text);
    try {
      await liveStream(res, messages);
    } catch {
      if (!res.headersSent) return sendJson(res, 502, { error: 'relay upstream failure' });
      res.write('data: [DONE]\n\n');
      res.end();
    }
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') return handleChat(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(404);
    return res.end();
  }

  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  // 静态资源：仅允许 public 目录内、规范化后的路径（防目录穿越，密钥配置不在其中）
  const candidate = path.normalize(path.join(PUBLIC_DIR, urlPath));
  if (candidate.startsWith(PUBLIC_DIR + path.sep) || candidate === PUBLIC_DIR) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return sendFile(res, candidate);
    }
  }
  // SPA 回退：/、/scenarios、/chat/:id 等前端路由统一返回入口页
  const entry = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(entry)) return sendFile(res, entry);
  res.writeHead(404);
  res.end('index.html not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[mindflow] 0.0.0.0:${PORT} mode=${IS_LIVE ? 'live:' + AI.model : 'mock'} key=server-only`);
});
