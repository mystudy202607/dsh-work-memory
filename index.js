import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const inject = ['webServer'];

const API = '/work-memory/api';
const STATE_DIR = join(homedir(), '.dsh', 'storages', 'work-memory');
const STATE_FILE = join(STATE_DIR, 'state.json');
const MAX_BODY = 1024 * 1024;
const COOKIE_CANDIDATES = [
  process.env.WORK_MEMORY_BILI_COOKIES,
  join(homedir(), '.codex', 'skills', 'v2rayn-node-test', 'web', 'data', 'bili_cookies.json'),
].filter(Boolean);

let writeQueue = Promise.resolve();
function serialize(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

function emptyState() {
  return { version: 1, memories: [], artifacts: [], syncedAt: null, lastSyncError: null, lastAutoError: null };
}

async function loadState() {
  try {
    const raw = JSON.parse(await readFile(STATE_FILE, 'utf8'));
    return {
      ...emptyState(),
      ...raw,
      memories: Array.isArray(raw.memories) ? raw.memories : [],
      artifacts: Array.isArray(raw.artifacts) ? raw.artifacts : [],
    };
  } catch {
    return emptyState();
  }
}

async function saveState(state) {
  await mkdir(STATE_DIR, { recursive: true });
  const tmp = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(state, null, 2), 'utf8');
  await rename(tmp, STATE_FILE);
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY) throw new Error('请求体过大');
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('请求不是合法 JSON');
  }
}

function findCookieFile() {
  return COOKIE_CANDIDATES.find((file) => existsSync(file));
}

function collectCookies(value, map) {
  if (Array.isArray(value)) {
    for (const item of value) collectCookies(item, map);
    return;
  }
  if (!value || typeof value !== 'object') return;
  if (typeof value.name === 'string' && typeof value.value === 'string') {
    map.set(value.name, value.value);
    return;
  }
  for (const item of Object.values(value)) collectCookies(item, map);
}

function readCookies() {
  const file = findCookieFile();
  if (!file) throw new Error('找不到 B 站登录文件；请先登录或设置 WORK_MEMORY_BILI_COOKIES');
  const map = new Map();
  try {
    collectCookies(JSON.parse(readFileSync(file, 'utf8')), map);
  } catch (error) {
    throw new Error(`读取 B 站登录文件失败：${error instanceof Error ? error.message : String(error)}`);
  }
  const cookie = [...map.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  if (!cookie) throw new Error('B 站登录文件里没有可用 Cookie');
  return cookie;
}

const BILI_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  referer: 'https://member.bilibili.com/platform/home',
  'accept-language': 'zh-CN,zh;q=0.9',
};

async function fetchJson(url, cookie) {
  const response = await fetch(url, { headers: { ...BILI_HEADERS, cookie } });
  if (!response.ok) throw new Error(`B 站接口 HTTP ${response.status}`);
  const data = await response.json();
  if (data?.code !== 0) throw new Error(`B 站接口 ${data?.code ?? '未知'}：${data?.message ?? '请求失败'}`);
  return data;
}

async function fetchBilibiliArtifacts() {
  const cookie = readCookies();
  const all = [];
  let total = Infinity;
  for (let page = 1; page <= 20 && all.length < total; page += 1) {
    const url = `https://member.bilibili.com/x/web/archives?pn=${page}&ps=50&coop=1&interactive=0`;
    const data = await fetchJson(url, cookie);
    const rows = data.data?.arc_audits ?? data.data?.archives ?? [];
    const count = Number(data.data?.page?.count ?? rows.length);
    if (Number.isFinite(count)) total = count;
    if (!Array.isArray(rows) || rows.length === 0) break;
    for (const row of rows) {
      const archive = row?.Archive ?? row;
      if (!archive?.bvid) continue;
      all.push({
        bvid: archive.bvid,
        aid: archive.aid ?? null,
        title: archive.title ?? '',
        ctime: archive.ctime ?? null,
        ptime: archive.ptime ?? null,
        duration: archive.duration ?? null,
        state: archive.state ?? null,
        stateDesc: archive.state_desc ?? '',
        cover: archive.cover ?? '',
        copyright: archive.copyright ?? null,
        tags: archive.tag ?? '',
        desc: archive.desc ?? '',
        tid: archive.tid ?? null,
        stat: row?.stat ?? null,
      });
    }
    if (rows.length < 50) break;
  }
  if (all.length === 0) throw new Error('B 站没有返回任何视频');
  return all.sort((left, right) => (right.ctime ?? 0) - (left.ctime ?? 0));
}

async function syncBilibili() {
  const artifacts = await fetchBilibiliArtifacts();
  return serialize(async () => {
    const state = await loadState();
    state.artifacts = artifacts;
    state.syncedAt = new Date().toISOString();
    state.lastSyncError = null;
    await saveState(state);
    return state;
  });
}

const MEMORY_KINDS = new Set(['session', 'gain', 'task']);

async function saveMemory(body) {
  const kind = MEMORY_KINDS.has(body?.kind) ? body.kind : 'session';
  const title = String(body?.title ?? '').trim();
  const text = String(body?.body ?? '').trim();
  if (!title) throw new Error('标题不能为空');
  if (!text) throw new Error('内容不能为空');
  if (title.length > 200) throw new Error('标题太长');
  if (text.length > 5000) throw new Error('内容太长');
  return serialize(async () => {
    const state = await loadState();
    state.memories.unshift({
      id: randomUUID(),
      kind,
      title,
      body: text,
      source: 'manual',
      createdAt: new Date().toISOString(),
    });
    await saveState(state);
    return state;
  });
}

async function deleteMemory(body) {
  const id = String(body?.id ?? '');
  if (!id) throw new Error('缺少记录 id');
  return serialize(async () => {
    const state = await loadState();
    state.memories = state.memories.filter((item) => item.id !== id);
    await saveState(state);
    return state;
  });
}

async function handleApi(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.slice(API.length);
  try {
    if (req.method === 'GET' && path === '/state') {
      sendJson(res, 200, { ok: true, state: await loadState() });
      return;
    }
    if (req.method === 'POST' && path === '/save') {
      sendJson(res, 200, { ok: true, state: await saveMemory(await readJson(req)) });
      return;
    }
    if (req.method === 'POST' && path === '/delete') {
      sendJson(res, 200, { ok: true, state: await deleteMemory(await readJson(req)) });
      return;
    }
    if (req.method === 'POST' && path === '/sync') {
      try {
        sendJson(res, 200, { ok: true, state: await syncBilibili() });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const state = await loadState();
        state.lastSyncError = message;
        await serialize(() => saveState(state));
        sendJson(res, 502, { ok: false, error: message, state });
      }
      return;
    }
    sendJson(res, 404, { ok: false, error: '接口不存在' });
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}

const AUTO_SYSTEM = `你是工作记忆提炼器。输入是一个刚完成的任务记录。只输出一个 JSON 对象，不要 Markdown、不要解释。
格式：
{"skip":false,"title":"不超过24字的标题","body":"2到3句中文，不超过120字，只写：用户要做什么；实际完成或结论；关键验证/改动。未完成或下一步只在确实存在时写。"}
如果本轮只是寒暄、确认、重复、没有实质任务，输出 {"skip":true}。
要求：
- 只写这一任务的精华，不写寒暄和工具流水账。
- 不写“原文件已存在”“读取确认”这类环境性过程细节，除非它是关键证据。
- 不编造；不确定就写“未验证”。只复述输入里明确出现的事实，不要补写输入没有出现的操作、数字、登录或授权结果。
- 不包含密钥、验证码、2FA/TOTP、Cookie、API key、密码，也不推断或“计算”这些内容。
- 如果任务只是在指导登录、两步验证、恢复码、账号授权、粘贴凭证：输出 {"skip":true}，不要记录。
- 标题要具体、可搜索；不要写“任务总结”“会话纪要”这类空话。`;

const AUTO_SENSITIVE = /(验证码|二次验证|两步验证|2FA|TOTP|恢复码|密钥|密码|Cookie|SESSDATA|bili_jct|access[_ -]?token|api[_ -]?key|登录成功|登录失败)/i;

let summaryQueue = Promise.resolve();
const summaryInFlight = new Set();

function contentText(content) {
  if (typeof content === 'string') return content.trim();
  if (!Array.isArray(content)) return '';
  return content
    .map((block) => {
      if (typeof block === 'string') return block;
      if (block?.type === 'text') return block.text ?? '';
      if (block?.type === 'image') return '[图片]';
      return '';
    })
    .filter(Boolean)
    .join('\n')
    .trim();
}

function buildTaskTranscript(session, event) {
  const events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : [];
  if (!Array.isArray(events) || events.length === 0) return null;
  const endIndex = events.findIndex((item) => item.seq === event.seq);
  const end = endIndex >= 0 ? endIndex : events.length - 1;
  let start = -1;
  for (let index = end - 1; index >= 0; index -= 1) {
    if (events[index].type === 'turn/start') {
      start = index;
      break;
    }
  }
  if (start < 0) return null;

  const parts = [];
  let hasHuman = false;
  let hasAssistant = false;
  for (let index = start + 1; index <= end; index += 1) {
    const item = events[index];
    if (item.type === 'user/message') {
      const source = item.data?.source ?? item.source;
      if (source?.kind !== 'user') continue;
      const text = contentText(item.data?.content);
      if (text) {
        parts.push(`用户：${text}`);
        hasHuman = true;
      }
    } else if (item.type === 'assistant/message') {
      const message = item.data?.message ?? item.data;
      const text = contentText(message?.content);
      if (text) {
        parts.push(`助手：${text}`);
        hasAssistant = true;
      }
    } else if (item.type === 'tool/call') {
      parts.push(`[调用工具：${item.data?.name ?? 'unknown'}]`);
    }
  }
  if (!hasHuman || !hasAssistant) return null;
  const transcript = parts.join('\n').trim();
  if (!transcript) return null;
  return transcript.length > 12000 ? `${transcript.slice(0, 12000)}\n…` : transcript;
}

function parseAutoSummary(text) {
  let raw = String(text ?? '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) raw = fenced[1].trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let value;
  try {
    value = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  if (value?.skip === true) return { skip: true };
  const title = String(value?.title ?? '').trim();
  const body = String(value?.body ?? '').trim();
  if (!title || !body) return null;
  return { skip: false, title: title.slice(0, 80), body: body.slice(0, 600) };
}

async function callSummaryModel(ctx, transcript, maxTokens = 700) {
  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : ctx.llm;
  const modelService = typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : ctx.agentDefaultModel;
  const selection = modelService?.currentSelection?.();
  if (!selection?.provider || !selection?.model) throw new Error('DSH 默认模型不可用');
  if (!llm || typeof llm.stream !== 'function') throw new Error('DSH 模型服务不可用');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  let text = '';
  let finishKind = '';
  try {
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      // The DSH default model may currently be set to high/max reasoning.
      // Automatic summaries must reserve their whole budget for the JSON
      // answer, so explicitly turn reasoning off.
      reasoningEffort: 'off',
      system: AUTO_SYSTEM,
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: `任务记录：\n${transcript}` }],
        },
      ],
      temperature: 0.15,
      maxTokens,
      signal: controller.signal,
    });
    for await (const chunk of stream) {
      if (chunk.type === 'text-delta') text += chunk.text;
      if (chunk.type === 'finish') {
        finishKind = chunk.reason?.kind ?? '';
        if (chunk.reason?.kind === 'error') {
          throw new Error(chunk.reason.failure?.message || '模型调用失败');
        }
        if (chunk.reason?.kind === 'aborted') throw new Error('自动摘要已中止');
      }
    }
  } finally {
    clearTimeout(timer);
  }
  const result = text.trim();
  if (!result) {
    throw new Error(`模型没有返回自动摘要${finishKind ? `（finish=${finishKind}）` : ''}`);
  }
  if (finishKind === 'max-tokens') throw new Error('自动摘要输出被截断');
  return result;
}

async function extractAutoSummary(ctx, transcript) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const input = attempt === 0 ? transcript : (transcript.length > 6000 ? transcript.slice(-6000) : transcript);
    const maxTokens = attempt === 0 ? 700 : 1000;
    try {
      const raw = await callSummaryModel(ctx, input, maxTokens);
      const parsed = parseAutoSummary(raw);
      if (!parsed) throw new Error('自动摘要输出不是合法 JSON');
      if (parsed.skip) return parsed;
      if (AUTO_SENSITIVE.test(`${parsed.title}\n${parsed.body}`)) {
        console.warn('[work-memory] auto summary skipped: sensitive login/credential content');
        return { skip: true };
      }
      return parsed;
    } catch (error) {
      lastError = error;
      console.warn(`[work-memory] auto summary attempt ${attempt + 1} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw lastError ?? new Error('自动摘要失败');
}

async function summarizeTask(ctx, task) {
  if (summaryInFlight.has(task.key)) return;
  const before = await loadState();
  if (before.memories.some((item) => item.autoKey === task.key)) return;
  summaryInFlight.add(task.key);
  try {
    const parsed = await extractAutoSummary(ctx, task.transcript);
    if (parsed.skip) return;
    await serialize(async () => {
      const state = await loadState();
      if (state.memories.some((item) => item.autoKey === task.key)) return;
      state.memories.unshift({
        id: randomUUID(),
        kind: 'task',
        title: parsed.title,
        body: parsed.body,
        source: 'auto',
        autoKey: task.key,
        sessionId: task.sessionId,
        turn: task.turn,
        createdAt: new Date().toISOString(),
      });
      state.lastAutoError = null;
      await saveState(state);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      const state = await loadState();
      state.lastAutoError = message;
      await serialize(() => saveState(state));
    } catch {
      // A state write failure must not affect the conversation.
    }
    console.warn(`[work-memory] auto summary failed: ${message}`);
  } finally {
    summaryInFlight.delete(task.key);
  }
}

function enqueueTaskSummary(ctx, session, event) {
  if (event?.type !== 'turn/end' || event.data?.reason?.kind !== 'completed') return;
  const transcript = buildTaskTranscript(session, event);
  if (!transcript) return;
  const task = {
    key: `${session.id ?? 'session'}:${event.data?.turn ?? event.seq}`,
    sessionId: session.id ?? null,
    turn: event.data?.turn ?? null,
    transcript,
  };
  summaryQueue = summaryQueue
    .then(() => summarizeTask(ctx, task))
    .catch((error) => {
      console.warn(`[work-memory] auto summary queue error: ${error instanceof Error ? error.message : String(error)}`);
    });
}

export function apply(ctx) {
  const webServer = typeof ctx.get === 'function' ? ctx.get('webServer') : ctx.webServer;
  if (webServer) {
    ctx.effect(
      () => webServer.register({ kind: 'prefix', path: API, handler: handleApi }),
      'work-memory: api',
    );
  }
  if (typeof ctx.on === 'function') {
    ctx.effect(
      () => ctx.on('session/event', (session, event) => enqueueTaskSummary(ctx, session, event), { global: true }),
      'work-memory: auto capture',
    );
  }
}
