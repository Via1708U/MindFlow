/**
 * 轻量密钥代理（T5 / N2）。
 * 职责：仅转发对话请求到上游 LLM（OpenAI 兼容 /chat/completions），流式透传 SSE。
 * 密钥只从 server/relay/.env 读取，绝不写入前端代码、文档或日志。
 * 不记录消息正文、不落库（O2/N2）。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const envFile = path.join(__dirname, '.env');
  const out = { ...process.env };
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key && !(key in out)) out[key] = val;
    }
  }
  return out;
}

const ENV = loadEnv();
const API_KEY = ENV.AI_API_KEY;
const BASE_URL = ENV.AI_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
const MODEL = ENV.AI_MODEL || 'doubao-pro-32k';
const PORT = Number(ENV.RELAY_PORT || 8787);

if (!API_KEY || API_KEY.startsWith('__')) {
  console.error('[relay] AI_API_KEY 未配置：请在 server/relay/.env 填入实际密钥后再启动（N2）。');
  process.exit(1);
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method !== 'POST' || req.url !== '/api/chat') {
    return sendJson(res, 404, { error: 'not found' });
  }

  let raw = '';
  try {
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1_000_000) return sendJson(res, 413, { error: 'payload too large' });
    }
    const payload = JSON.parse(raw);
    const messages = payload?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return sendJson(res, 400, { error: 'messages required' });
    }

    const upstream = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream: true,
      }),
    });

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
      return sendJson(res, status, { error: `upstream ${upstream.status}` });
    }

    // SSE 透传：不解析、不记录正文，逐块转发
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    for await (const chunk of upstream.body) {
      res.write(chunk);
    }
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      sendJson(res, 502, { error: 'relay upstream failure' });
    } else {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log(`[relay] listening on http://localhost:${PORT}（密钥已脱敏加载）`);
});
