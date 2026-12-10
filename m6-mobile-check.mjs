import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import WebSocket from 'ws';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9333;
const ORIGIN = 'http://localhost:5173';
const SHOT_DIR = join(process.env.TEMP ?? '.', 'm6-shots');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

mkdirSync(SHOT_DIR, { recursive: true });

const edge = spawn(
  EDGE,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${join(process.env.TEMP ?? '.', `edge-m6-${Date.now()}`)}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let ws;
let nextId = 1;
const pending = new Map();
const listeners = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function once(method, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), timeout);
    const handler = (payload) => {
      clearTimeout(timer);
      const list = listeners.get(method) ?? [];
      listeners.set(
        method,
        list.filter((item) => item !== handler),
      );
      resolve(payload);
    };
    listeners.set(method, [...(listeners.get(method) ?? []), handler]);
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });

  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  }

  return result.result.value;
}

async function goto(path, wait = 1500) {
  await send('Page.navigate', { url: `${ORIGIN}${path}` });
  await sleep(wait);

  for (let i = 0; i < 20; i++) {
    const ready = await evaluate('document.readyState').catch(() => 'loading');
    if (ready === 'complete') break;
    await sleep(200);
  }
}

const metricsExpr = `(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const inScroller = (el) => {
    let p = el.parentElement;
    while (p) {
      const style = getComputedStyle(p);
      if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && p.getBoundingClientRect().width <= vw + 1) {
        return true;
      }
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if ((rect.right > vw + 1 || rect.left < -1) && !inScroller(el)) {
      const cls = typeof el.className === 'string' ? el.className.slice(0, 60) : '';
      offenders.push(el.tagName.toLowerCase() + '|' + cls + '|' + Math.round(rect.left) + '..' + Math.round(rect.right));
      if (offenders.length >= 6) break;
    }
  }
  return {
    vw,
    scrollWidth: doc.scrollWidth,
    overflow: doc.scrollWidth > vw + 1,
    offenders,
    path: location.pathname + location.search,
    height: doc.scrollHeight,
  };
})()`;

async function screenshot(name, width) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SHOT_DIR, `${name}-${width}.png`), Buffer.from(shot.data, 'base64'));
}

async function waitForDebugger() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(300);
  }
  throw new Error('Edge 调试端口未就绪');
}

let failed = false;

try {
  await waitForDebugger();

  const targetRes = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  const target = await targetRes.json();

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });

  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
      return;
    }
    if (message.method) {
      for (const handler of listeners.get(message.method) ?? []) handler(message.params);
    }
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  await goto('/');
  const nickname = `m6_${Date.now().toString().slice(-8)}`;
  const registerStatus = await evaluate(`fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ nickname: '${nickname}', password: 'test123456' })
  }).then((res) => res.status)`);

  await evaluate(`Promise.all([
    fetch('/api/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ gender: 'male', age: 28, heightCm: 175, goal: 'fat_loss', level: 'intermediate', equipment: 'gym', daysPerWeek: 4, sessionMinutes: 60 }) }),
    fetch('/api/body-records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ weightKg: 72, bodyFat: 20, recordedAt: '2026-11-01' }) }),
    fetch('/api/body-records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ weightKg: 70.5, bodyFat: 19, recordedAt: '2026-12-01' }) })
  ]).then((list) => list.map((res) => res.status))`);

  const planId = await evaluate(`(async () => {
    const match = await fetch('/api/plans/match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ type: '3day', goal: 'muscle_gain', level: 'beginner', daysPerWeek: 3, sessionMinutes: 45, equipment: 'dumbbell' }) }).then((res) => res.json());
    const saved = await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(match.data.plan) }).then((res) => res.json());
    return saved.data.plan.id;
  })()`);

  const publicRoomId = await evaluate(`fetch('/api/chat/rooms', { credentials: 'include' }).then((res) => res.json()).then((body) => body.data.rooms.find((room) => room.slug === 'public-fitness').id)`);

  await goto('/gear');
  const gearHref = await evaluate(`document.querySelector('a[href^="/gear/"]').getAttribute('href')`);
  await goto('/equipment');
  const equipmentHref = await evaluate(`document.querySelector('a[href^="/equipment/"]').getAttribute('href')`);

  console.log(`注册状态=${registerStatus} 计划=${planId} 群=${publicRoomId} 装备=${gearHref} 器械=${equipmentHref}`);

  const pages = [
    ['home', '/'],
    ['plans', '/plans'],
    ['plan-new', '/plans/new'],
    ['plan-detail', `/plans/${planId}`],
    ['plan-day', `/plans/${planId}/day/1?week=1`],
    ['diet', '/diet'],
    ['gear', '/gear'],
    ['gear-detail', gearHref],
    ['equipment', '/equipment'],
    ['equipment-detail', equipmentHref],
    ['rugby', '/rugby'],
    ['chat', '/chat'],
    ['chat-room', `/chat/${publicRoomId}`],
    ['me', '/me'],
    ['login', '/login'],
  ];

  for (const width of [375, 414]) {
    const height = width === 375 ? 667 : 896;
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: true,
    });

    console.log(`\n=== ${width}px ===`);

    for (const [name, path] of pages) {
      await goto(path, name === 'chat-room' ? 2200 : 1500);
      const metrics = await evaluate(metricsExpr);
      if (metrics.overflow) failed = true;
      const status = metrics.overflow ? 'OVERFLOW' : 'ok';
      console.log(
        `[${status}] ${name} ${metrics.path} vw=${metrics.vw} scrollWidth=${metrics.scrollWidth} h=${metrics.height}` +
          (metrics.offenders.length ? `\n    offenders: ${metrics.offenders.join(' ; ')}` : ''),
      );
      if (width === 375 && ['home', 'plans', 'plan-day', 'diet', 'chat', 'chat-room', 'me'].includes(name)) {
        await screenshot(name, width);
      }
    }
  }

  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: true });
  await goto('/');
  await send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await sleep(900);
  let banner = await evaluate(`document.body.innerText.includes('网络已断开')`);
  let method = 'CDP 离线模拟';
  if (!banner) {
    await evaluate(`window.dispatchEvent(new Event('offline'))`);
    await sleep(300);
    banner = await evaluate(`document.body.innerText.includes('网络已断开')`);
    method = '离线事件派发';
  }
  await send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await sleep(600);
  const restored = await evaluate(`!document.body.innerText.includes('网络已断开')`);
  console.log(`\n断网提示（${method}）：${banner ? 'PASS' : 'FAIL'}；恢复后隐藏：${restored ? 'PASS' : 'FAIL'}`);
  if (!banner || !restored) failed = true;

  console.log(`\n截图目录：${SHOT_DIR}`);
  console.log(`RESULT: ${failed ? 'FAIL' : 'PASS'}`);
} catch (error) {
  failed = true;
  console.error('检查失败：', error);
} finally {
  try {
    await send('Browser.close');
  } catch {
    // ignore
  }
  edge.kill();
  await sleep(500);
  process.exit(failed ? 1 : 0);
}
