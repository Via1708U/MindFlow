/**
 * 聊天页（F5/F6/F7）——学业压力场景对话（T5）。
 * 首次进入注入学业压力开场语；消息列表+输入区；流式输出；错误态重试；危机态无 emoji。
 * 语音输入：浏览器本地 Vosk 中文小模型（离线、音频不出本机），允许停顿，
 * 只有用户点「说完了」才结束。
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getScenario } from '../config/scenarioCatalog';
import { validateRules } from '../lib/skillLoader';
import { append, history, newId, truncate } from '../lib/sessionStore';
import { send, validate } from '../lib/chatController';
import type { ChatMessage } from '../lib/types';
import type { Model, KaldiRecognizer } from 'vosk-browser';

/** 学业压力开场语（逐字对齐 layouts/chat，用户确认） */
const OPENING =
  '最近是不是有不少学习上的事情压在心里？\n' +
  '无论是考试、论文、作业，还是对未来的一些担心，都可以慢慢说。\n' +
  '不用担心表达得不够清楚，我们可以从你最想说的地方开始。';

/** 本地离线中文语音模型（public/models 下，首次使用时加载） */
const MODEL_URL = `${import.meta.env.BASE_URL}models/vosk-model-small-cn-0.22.tar.gz`;

/** 中文识别结果去空白（模型按词输出空格，中文直接拼接） */
function cleanAsr(text: string): string {
  return text.replace(/\s+/g, '');
}

/** 模型惰性加载并复用（跨页面保留） */
let modelPromise: Promise<Model> | null = null;
function loadModel(): Promise<Model> {
  if (!modelPromise) {
    modelPromise = import('vosk-browser')
      .then((m) => m.createModel(MODEL_URL))
      .catch((err) => {
        modelPromise = null;
        throw err;
      });
  }
  return modelPromise;
}

interface AudioGraph {
  stream: MediaStream;
  ctx: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: ScriptProcessorNode;
  gain: GainNode;
}

export default function ChatPage() {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const scenario = getScenario(scenarioId ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const [fatal, setFatal] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const injectedRef = useRef(false);
  const listeningRef = useRef(false);
  const loadingRef = useRef(false);
  const mountRef = useRef(true);
  const recRef = useRef<KaldiRecognizer | null>(null);
  const audioRef = useRef<AudioGraph | null>(null);
  const baseRef = useRef('');
  const finalRef = useRef('');

  const teardownAudio = useCallback(() => {
    const a = audioRef.current;
    audioRef.current = null;
    const rec = recRef.current;
    recRef.current = null;
    try { rec?.remove(); } catch { /* ignore */ }
    if (a) {
      try { a.processor.onaudioprocess = null; } catch { /* ignore */ }
      try {
        a.source.disconnect();
        a.processor.disconnect();
        a.gain.disconnect();
      } catch { /* ignore */ }
      try { a.stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
      try { void a.ctx.close(); } catch { /* ignore */ }
    }
  }, []);

  // 离开页面时收掉麦克风与识别器
  useEffect(() => {
    mountRef.current = true;
    return () => {
      mountRef.current = false;
      listeningRef.current = false;
      loadingRef.current = false;
      teardownAudio();
    };
  }, [teardownAudio]);

  /** 开始收音：本地离线识别，持续听；停顿不会结束，只有用户点「说完了」才停 */
  const startVoice = useCallback(async () => {
    if (listeningRef.current || loadingRef.current) return;
    // 浏览器只在安全上下文（HTTPS 或 localhost）允许使用麦克风；局域网 http 地址会被禁用
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice('语音输入需要 HTTPS 或 localhost 访问；当前地址下浏览器禁用了麦克风，可以先用文字输入');
      return;
    }
    loadingRef.current = true;
    setVoiceLoading(true);
    setNotice('正在准备本地语音识别，首次加载需要几秒…');
    let stage: 'model' | 'mic' = 'model';
    try {
      const model = await loadModel();
      if (!mountRef.current || !loadingRef.current) return;
      stage = 'mic';
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
      if (!mountRef.current || !loadingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const ctx = new AudioContext();
      const rec = new model.KaldiRecognizer(ctx.sampleRate);
      baseRef.current = input;
      finalRef.current = '';

      rec.on('result', (msg) => {
        if (msg.event !== 'result') return;
        const t = cleanAsr(msg.result.text || '');
        if (t) finalRef.current += t;
        setInput(baseRef.current + finalRef.current);
      });
      rec.on('partialresult', (msg) => {
        if (msg.event !== 'partialresult') return;
        const p = cleanAsr(msg.result.partial || '');
        setInput(baseRef.current + finalRef.current + p);
      });

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const gain = ctx.createGain();
      gain.gain.value = 0; // 不把麦克风声音播回去，避免回声
      processor.onaudioprocess = (e) => {
        try { rec.acceptWaveform(e.inputBuffer); } catch { /* ignore */ }
      };
      source.connect(processor);
      processor.connect(gain);
      gain.connect(ctx.destination);

      audioRef.current = { stream, ctx, source, processor, gain };
      recRef.current = rec;
      listeningRef.current = true;
      setListening(true);
      setNotice(undefined);
    } catch (err) {
      teardownAudio();
      listeningRef.current = false;
      setListening(false);
      const name = err instanceof Error ? err.name : '';
      if (stage === 'model') {
        setNotice('本地语音模型加载失败（首次需下载约 42MB），请检查网络后重试，或先用文字输入');
      } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setNotice('没有拿到麦克风权限，请在浏览器地址栏允许后重试');
      } else if (name === 'NotFoundError') {
        setNotice('没有找到可用的麦克风，可以先用文字输入');
      } else {
        setNotice('语音输入没能启动，可以再试一次或先用文字输入');
      }
    } finally {
      loadingRef.current = false;
      if (mountRef.current) setVoiceLoading(false);
    }
  }, [input, teardownAudio]);

  const stopVoice = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    teardownAudio();
  }, [teardownAudio]);

  const toggleVoice = useCallback(() => {
    if (listeningRef.current) stopVoice();
    else void startVoice();
  }, [startVoice, stopVoice]);

  // 进入校验：场景不存在/不可用 或 规则缺失，阻止进入对话（E9）
  useEffect(() => {
    if (!scenario) {
      navigate('/scenarios', { replace: true });
      return;
    }
    try {
      validateRules();
    } catch (e) {
      setFatal(e instanceof Error ? e.message : '对话规则缺失');
      return;
    }
    // 首次进入注入开场语（会话无历史消息时）
    if (!injectedRef.current && history().length === 0) {
      injectedRef.current = true;
      append({
        id: newId(), role: 'assistant', content: OPENING, createdAt: Date.now(),
      });
      setMessages(history());
    } else {
      setMessages(history());
    }
  }, [scenario, navigate]);

  // 自动滚动到底部
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  const handleSend = useCallback(() => {
    if (sending || listeningRef.current || loadingRef.current) return; // 防重复 E3/E4；收音/准备中先说完
    const err = validate(input);
    if (err) {
      setNotice(err);
      return;
    }
    const text = input;
    setInput(''); // 发送后清空输入框（错误态由占位消息承载重试，原文保留在消息里）
    void send(text, scenarioId ?? '', {
      onMessages: setMessages,
      onSendingChange: setSending,
      onNotice: setNotice,
    });
  }, [input, sending, scenarioId]);

  const handleRetry = useCallback(() => {
    // 找到最后一条错误 assistant 消息对应的用户原文，重新发送（E8）
    if (sending) return;
    const list = history();
    let lastErrIdx = -1;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].isError) {
        lastErrIdx = i;
        break;
      }
    }
    if (lastErrIdx < 1) return;
    const userText = list[lastErrIdx - 1];
    if (!userText || userText.role !== 'user') return;
    // 移除错误占位与对应提问（保留错误之前的历史），再用原文重新发送
    truncate(lastErrIdx - 1);
    setMessages(history());
    setInput(userText.content);
    void send(userText.content, scenarioId ?? '', {
      onMessages: setMessages,
      onSendingChange: setSending,
      onNotice: setNotice,
    });
  }, [sending, scenarioId]);

  if (fatal) {
    return (
      <main className="chat-page chat-page--fatal">
        <p>{fatal}</p>
        <button type="button" onClick={() => navigate('/scenarios')}>返回场景选择</button>
      </main>
    );
  }

  return (
    <main className="chat-page">
      <header className="chat-page__header">
        <button type="button" className="chat-page__back" onClick={() => navigate('/scenarios')}>
          ← 返回
        </button>
        <h1 className="chat-page__title">{scenario?.title ?? '对话'}</h1>
      </header>

      <div className="chat-page__list" ref={listRef}>
        {messages.map((m) => (
          <div
            key={m.id}
            className={`chat-bubble ${m.role === 'user' ? 'chat-bubble--user' : 'chat-bubble--ai'}${m.isError ? ' chat-bubble--error' : ''}`}
          >
            {m.isError ? (
              <span className="chat-bubble__err">发送失败</span>
            ) : m.streaming && !m.content ? (
              <span className="chat-bubble__typing" role="status" aria-label="正在输入">
                <i /><i /><i />
              </span>
            ) : (
              <span className="chat-bubble__text">{m.content}{m.streaming ? '▍' : ''}</span>
            )}
            {m.isError && (
              <button type="button" className="chat-bubble__retry" onClick={handleRetry}>
                重试
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="chat-page__composer">
        {notice && <p className="chat-page__notice">{notice}</p>}
        {listening && (
          <p className="chat-page__voice-hint" role="status">
            正在听…可以慢慢说，停顿也没关系；说完点一下「说完了」
          </p>
        )}
        <textarea
          className="chat-page__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="慢慢说，我在听…"
          rows={2}
          disabled={sending}
          readOnly={listening}
          aria-label="想说的话"
        />
        <div className="chat-page__composer-footer">
          <button
            type="button"
            className={`chat-page__voice${listening ? ' chat-page__voice--on' : ''}`}
            onClick={toggleVoice}
            disabled={sending || voiceLoading}
            aria-pressed={listening}
            aria-label={listening ? '结束语音输入' : '语音输入'}
          >
            <span className="chat-page__voice-dot" aria-hidden="true" />
            {voiceLoading ? '准备语音…' : listening ? '说完了' : '语音输入'}
          </button>
          <button
            type="button"
            className="chat-page__send"
            onClick={handleSend}
            disabled={sending || listening || voiceLoading || !input.trim()}
          >
            {sending ? '发送中…' : '发送'}
          </button>
        </div>
      </div>
    </main>
  );
}
