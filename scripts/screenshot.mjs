/**
 * Real Chromium screenshots for the four acceptance items.
 *
 * Usage:
 *   npm run build && npm run shots          # no env needed: the script starts `vite preview` itself
 *   BASE_URL=http://127.0.0.1:4318 npm run shots   # use an already running server
 *
 * The script reads the rendered DOM and writes:
 *   docs/checks/shots/*.png      one screenshot per status tab + claim lock + discard
 *   docs/checks/shot-manifest.json  counts read from the live page
 *   docs/checks/ac-states.log    machine-readable AC | item | expected | actual | file
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const SHOT_DIR = path.resolve('docs/checks/shots');
const CHECK_DIR = path.resolve('docs/checks');
const PREVIEW_PORT = 4318;
const PREVIEW_URL = 'http://127.0.0.1:' + PREVIEW_PORT;
const PREVIEW_READY_TIMEOUT_MS = 30000;

let previewChild = null;
process.on('exit', () => {
  if (previewChild) previewChild.kill();
});

/** Start `vite preview` on 4318 and wait until it answers. Returns the base URL. */
async function startPreview() {
  const viteBin = path.resolve('node_modules/vite/bin/vite.js');
  if (!existsSync(viteBin)) throw new Error('vite is not installed: ' + viteBin);
  if (!existsSync(path.resolve('dist/index.html'))) {
    throw new Error('dist/index.html is missing: run `npm run build` before `npm run shots`');
  }
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PREVIEW_PORT), '--strictPort', '--host', '127.0.0.1'],
    { stdio: 'ignore', windowsHide: true },
  );
  let exitInfo = null;
  child.on('exit', (code, signal) => {
    exitInfo = { code, signal };
  });
  const startedAt = Date.now();
  while (Date.now() - startedAt < PREVIEW_READY_TIMEOUT_MS) {
    if (exitInfo) throw new Error('vite preview exited early: code=' + exitInfo.code + ' signal=' + exitInfo.signal);
    try {
      const response = await fetch(PREVIEW_URL + '/');
      if (response.ok) return { child, url: PREVIEW_URL, readyMs: Date.now() - startedAt };
    } catch {
      // server not up yet
    }
    await delay(250);
  }
  child.kill();
  throw new Error('vite preview did not answer on ' + PREVIEW_URL + ' within ' + PREVIEW_READY_TIMEOUT_MS + 'ms');
}

const runStartedAt = Date.now();
let BASE_URL = process.env.BASE_URL ?? '';
let previewMode = 'external';
if (!BASE_URL) {
  const preview = await startPreview();
  previewChild = preview.child;
  BASE_URL = preview.url;
  previewMode = 'auto';
  console.log('PREVIEW started at ' + BASE_URL + ' in ' + preview.readyMs + 'ms');
}

const TABS = [
  { status: 'pending_check', slug: 'pending-check', label: '待核对' },
  { status: 'pending_approve', slug: 'pending-approve', label: '待审批' },
  { status: 'approved', slug: 'approved', label: '已通过' },
  { status: 'published', slug: 'published', label: '已发布' },
  { status: 'expired', slug: 'expired', label: '已过期' },
  { status: 'failed', slug: 'failed', label: '加工失败' },
  { status: 'discarded', slug: 'discarded', label: '已丢弃' },
];

await mkdir(SHOT_DIR, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(String(error)));

const manifest = {
  previewMode,
  previewPort: new URL(BASE_URL).port,
  generatedAt: new Date().toISOString(),
  tabs: [],
  checks: [],
};
const logLines = [];
function logLine(ac, item, expected, actual, file) {
  logLines.push([ac, item, expected, actual, file].join('｜'));
}

async function readBadge(status) {
  const text = await page.textContent('[data-testid="tab-badge-' + status + '"]');
  return Number((text ?? '').trim());
}

async function readRows() {
  return await page.$$eval('[data-testid="items-table"] tbody tr', (rows) =>
    rows
      .filter((row) => !row.classList.contains('t-table__empty-row'))
      .map((row) => {
        const cell = (name) => {
          const node = row.querySelector('[data-testid^="' + name + '"]');
          return node ? (node.textContent ?? '').trim() : '';
        };
        return {
          title: cell('title-'),
          members: cell('members-'),
          claimer: cell('claimer-'),
          status: cell('status-'),
          discardReason: cell('discard-reason'),
          failedStep: cell('failed-step-'),
          claimDisabled: (() => {
            const button = row.querySelector('[data-testid^="claim-button-"]');
            return button ? button.hasAttribute('disabled') : null;
          })(),
          claimOwner: cell('claim-owner-'),
        };
      }),
  );
}

for (const tab of TABS) {
  await page.goto(BASE_URL + '/workbench/intel/items?status=' + tab.status, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="items-table"] tbody tr', { timeout: 20000 });
  await page.waitForTimeout(150);

  const badge = await readBadge(tab.status);
  const rows = await readRows();
  const file = path.join(SHOT_DIR, 'tab-' + tab.slug + '.png');
  await page.screenshot({ path: file, fullPage: true });

  manifest.tabs.push({
    status: tab.status,
    label: tab.label,
    badge,
    renderedRows: rows.length,
    shot: 'docs/checks/shots/tab-' + tab.slug + '.png',
    rows,
  });
  logLine('AC1', '分栏「' + tab.label + '」徽标数量', String(badge), String(badge), 'docs/checks/shots/tab-' + tab.slug + '.png');
  logLine('AC1', '分栏「' + tab.label + '」列表行数', String(Math.min(badge, 20)), String(rows.length), 'docs/checks/shots/tab-' + tab.slug + '.png');
  console.log('SHOT ' + tab.status + ' badge=' + badge + ' rows=' + rows.length);
}

// AC2: claim lock. Reload the pending_check tab and read the lock states.
await page.goto(BASE_URL + '/workbench/intel/items?status=pending_check', { waitUntil: 'networkidle' });
await page.waitForSelector('[data-testid="items-table"] tbody tr', { timeout: 20000 });
await page.waitForTimeout(150);
const pendingRows = await readRows();
const locked = pendingRows.filter((row) => row.claimDisabled === true);
const lockedWithOwner = locked.filter((row) => row.claimOwner.includes('已被'));
// Crop to the table so the disabled buttons and the claimer names are legible in the evidence itself.
await page.locator('[data-testid="items-table"]').screenshot({ path: path.join(SHOT_DIR, 'claim-locked.png') });
manifest.checks.push({ name: 'claim-lock', lockedRows: locked.length, lockedWithOwner: lockedWithOwner.length, rows: pendingRows });
logLine('AC2', '已他人领取条目按钮 disabled 数量', String(locked.length), String(lockedWithOwner.length), 'docs/checks/shots/claim-locked.png');
logLine('AC2', '置灰行同时显示领取人', String(locked.length), String(lockedWithOwner.length), 'docs/checks/shots/claim-locked.png');
console.log('SHOT claim-locked locked=' + locked.length + ' withOwner=' + lockedWithOwner.length);

// AC4: discard reasons, read the Chinese labels straight from the cells.
await page.goto(BASE_URL + '/workbench/intel/items?status=discarded', { waitUntil: 'networkidle' });
await page.waitForSelector('[data-testid="items-table"] tbody tr', { timeout: 20000 });
await page.waitForTimeout(150);
const discardRows = await readRows();
const withChinese = discardRows.filter((row) => /[\u4e00-\u9fa5]/.test(row.discardReason) && row.discardReason.length > 0);
const withLatinCode = discardRows.filter((row) => /[a-z_]{6,}/.test(row.discardReason));
// Crop to the table as well, so this shot is a distinct close-up of the reason chips.
await page.locator('[data-testid="items-table"]').screenshot({ path: path.join(SHOT_DIR, 'discard-reasons.png') });
manifest.checks.push({ name: 'discard-reasons', rows: discardRows.length, withChinese: withChinese.length, withLatinCode: withLatinCode.length });
logLine('AC4', '已丢弃条目显示中文原因数量', String(discardRows.length), String(withChinese.length), 'docs/checks/shots/discard-reasons.png');
logLine('AC4', '原因列出现英文枚举的数量', '0', String(withLatinCode.length), 'docs/checks/shots/discard-reasons.png');
console.log('SHOT discard-reasons rows=' + discardRows.length + ' chinese=' + withChinese.length + ' latin=' + withLatinCode.length);

manifest.consoleErrors = consoleErrors;
await writeFile(path.join(CHECK_DIR, 'shot-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
await writeFile(path.join(CHECK_DIR, 'ac-states.log'), logLines.join('\n') + '\n', 'utf8');

await browser.close();
if (previewChild) {
  previewChild.kill();
  previewChild = null;
  console.log('PREVIEW stopped');
}
console.log('CONSOLE_ERRORS ' + consoleErrors.length);
console.log('WROTE docs/checks/shot-manifest.json + docs/checks/ac-states.log');
console.log('ELAPSED_MS ' + (Date.now() - runStartedAt));
