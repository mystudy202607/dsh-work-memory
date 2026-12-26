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
  return { version: 1, memories: [], artifacts: [], syncedAt: null, lastSyncError: null };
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

async function saveMemory(body) {
  const kind = body?.kind === 'gain' ? 'gain' : 'session';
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

export function apply(ctx) {
  const webServer = typeof ctx.get === 'function' ? ctx.get('webServer') : ctx.webServer;
  if (!webServer) return;
  ctx.effect(
    () => webServer.register({ kind: 'prefix', path: API, handler: handleApi }),
    'work-memory: api',
  );
}
