#!/usr/bin/env node
/**
 * Captures the report screenshots from the web build, using the demo backend.
 *
 * Usage:
 *   1. npx expo start --web --port 8081
 *   2. node scripts/capture-screenshots.mjs [browserPath]
 *
 * Set SCREENSHOTS_DIR to choose where the images go. The default is the
 * documents folder next to this repository, so images never land in the code.
 *
 * Drives headless Chrome or Edge through the DevTools protocol. Clicks are real
 * input events, because React Native Web ignores scripted element.click().
 * Output: ../ToddlerWatch-docs/screenshots/*.png (390 x 844 points at 2x unless noted).
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const APP = 'http://localhost:8081';
const OUT = resolve(process.env.SCREENSHOTS_DIR ?? '../ToddlerWatch-docs/screenshots');
const PORT = 9333;
const CANDIDATES = [
  process.argv[2],
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const browser = CANDIDATES.find((p) => existsSync(p));
  if (!browser) throw new Error('No Chrome or Edge found. Pass its path as the first argument.');
  const profile = mkdtempSync(join(tmpdir(), 'tw-shots-'));
  const proc = spawn(browser, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--window-size=1200,1000',
    'about:blank',
  ]);
  for (let i = 0; i < 50; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = pages.find((p) => p.type === 'page');
      if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error('Browser did not start.');
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) {
      const { resolve: ok, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else ok(data.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((ok, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve: ok, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  return new Promise((ok) => (ws.onopen = () => ok({ send, close: () => ws.close() })));
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { proc, wsUrl } = await launch();
  const cdp = await connect(wsUrl);
  const { send } = cdp;

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.text);
    return result.value;
  };

  const viewport = (width, height) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 600 });

  const scheme = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });

  /** Finds a control by its accessible name (aria-label or visible text) and returns its centre. */
  const locate = (name, { nth = 0 } = {}) =>
    evaluate(`(() => {
      const name = ${JSON.stringify(name)};
      const all = [...document.querySelectorAll('[role=button],[role=checkbox],[role=tab],[role=link],a,button,input')];
      const matches = all.filter((el) => {
        const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
        const text = (el.textContent || '').trim();
        const r = el.getBoundingClientRect();
        // Tab buttons also contain an icon glyph, so match the end of their text.
        const tab = el.getAttribute('role') === 'tab' && text.endsWith(name);
        return r.width > 0 && r.height > 0 && (tab || label === name || label.startsWith(name + ',') || label.startsWith(name + '.') || text === name);
      });
      const el = matches[${nth}];
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);

  const click = async (name, options) => {
    let point = null;
    for (let i = 0; i < 25 && !point; i++) {
      point = await locate(name, options);
      if (!point) await sleep(200);
    }
    if (!point) throw new Error(`Could not find "${name}"`);
    await sleep(150);
    point = (await locate(name, options)) ?? point;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1 });
    }
    await sleep(700);
  };

  const type = async (field, text) => {
    await click(field);
    await send('Input.insertText', { text });
    await sleep(200);
  };

  /** Scrolls the screen with real wheel events, like a user would, until it stops moving. */
  const scroll = async (_y, { x = 195, y = 420 } = {}) => {
    for (let i = 0; i < 12; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 600 });
      await sleep(120);
    }
    await sleep(500);
  };

  const shot = async (file) => {
    await sleep(600);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${file}.png`), Buffer.from(data, 'base64'));
    console.log('saved', file);
  };

  const goto = async (path) => {
    await send('Page.navigate', { url: APP + path });
    await sleep(3500);
  };

  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await viewport(390, 844);
    await scheme('light');

    // Onboarding
    await goto('/');
    await shot('01-onboarding-welcome');
    await click('Next');
    await shot('02-onboarding-alerts');
    await click('Next');
    await shot('03-onboarding-robot');
    await click('Get started');
    await type('Email', 'demo@example.com');
    await type('Password', 'demo-pass');
    await shot('04-sign-in');
    await click('Sign in');
    await shot('05-consent');
    await click('I understand and agree');
    await click('Continue');
    await shot('06-notifications');
    await click('Not now', { nth: 0 });

    // Main tabs with an open hazard
    await shot('07-home-alert');
    await scroll(10000);
    await shot('08-home-alert-bottom');
    await click('Review alert');
    await shot('09-alert-detail');
    await scroll(10000);
    await shot('10-alert-detail-bottom');
    await evaluate('history.back()');
    await sleep(800);
    await click('Live');
    await shot('11-live');
    await scroll(10000);
    await shot('12-live-bottom');
    await click('Activity');
    await shot('13-activity');
    await click('Robot');
    await shot('14-robot');
    await scroll(10000);
    await shot('15-robot-manual-control');

    // In-app confirmation
    await click('Home');
    await click('Pause monitoring');
    await shot('16-confirm-pause');
    const cancels = await evaluate(`[...document.querySelectorAll('[role=button]')].filter((e) => (e.textContent || '').trim() === 'Cancel').length`);
    await click('Cancel', { nth: Math.max(0, cancels - 1) });

    // Settings and demo scenarios
    await click('Account and settings');
    await shot('17-settings');
    await scroll(10000);
    await shot('18-settings-bottom');

    const scenario = async (name) => {
      await click('Demo scenario');
      await click(name);
      await sleep(1500);
    };

    await scenario('Connection lost');
    await evaluate('history.back()');
    await sleep(800);
    await click('Home');
    await shot('19-home-connection-lost');
    await click('Live');
    await shot('20-live-connection-lost');

    await click('Home');
    await click('Account and settings');
    await scenario('Tracking lost');
    await evaluate('history.back()');
    await sleep(800);
    await click('Home');
    await shot('21-home-tracking-lost');

    await click('Account and settings');
    await scenario('Camera unavailable');
    await evaluate('history.back()');
    await sleep(800);
    await click('Home');
    await shot('22-home-camera-unavailable');

    await click('Account and settings');
    await scenario('Watching');
    await evaluate('history.back()');
    await sleep(800);
    await click('Home');
    await shot('23-home-watching');

    // Dark appearance follows the system setting
    await scheme('dark');
    await sleep(800);
    await shot('24-home-watching-dark');
    await click('Live');
    await shot('25-live-dark');
    await scheme('light');

    // Tablet width: content keeps a readable column
    await click('Home');
    await viewport(768, 1024);
    await sleep(1000);
    await shot('26-home-tablet');
  } finally {
    cdp.close();
    proc.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
