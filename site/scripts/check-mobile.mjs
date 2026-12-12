import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const {chromium} = createRequire(import.meta.url)('playwright-core');
const root = path.resolve(import.meta.dirname, '../.vitepress/dist');
const report = path.resolve(root, '../cache/mobile-performance.json');
const server = await preview({
  configFile: false,
  base: '/me/',
  build: {outDir: root},
  preview: {host: '127.0.0.1', port: 4173, strictPort: false, open: false},
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.platform === 'win32' ? 'msedge' : 'chrome',
    headless: true,
  });
  const page = await browser.newPage({
    viewport: {width: 390, height: 844},
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', {rate: 4});
  const url = server.resolvedUrls.local[0];
  await page.goto(new URL('graph.html', url).href);
  const stage = page.locator('.graph-stage');
  await stage.scrollIntoViewIfNeeded();
  await page.waitForSelector('.graph-stage.motion-active [data-node]');
  await page.evaluate(() => {
    window.samples = {frames: [], tasks: []};
    const observer = new PerformanceObserver((list) =>
      window.samples.tasks.push(...list.getEntries().map((e) => e.duration)),
    );
    observer.observe({type: 'longtask'});
    let last = performance.now();
    function tick(now) {
      if (now > last) window.samples.frames.push(now - last);
      last = now;
      window.sampleId = requestAnimationFrame(tick);
    }
    window.sampleId = requestAnimationFrame(tick);
  });
  const heap = async () =>
    (await session.send('Runtime.getHeapUsage')).usedSize;
  const before = await heap();
  const box = await stage.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const touch = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', {type, touchPoints});
  const pair = (d) => [
    {id: 1, x: x - d, y},
    {id: 2, x: x + d, y},
  ];
  await touch('touchStart', pair(40));
  for (let d = 45; d <= 105; d += 5) await touch('touchMove', pair(d));
  await touch('touchEnd', []);
  const camera = page.locator('.graph-stage svg > g[transform]');
  const zoomed = await camera.getAttribute('transform');
  assert.ok(Number(zoomed.match(/scale\(([^)]+)/)[1]) > 2, 'pinch zoom');
  assert.ok(
    (await page.locator('[data-node][style*="display: none"]').count()) > 0,
    'offscreen nodes culled',
  );
  await page.getByRole('button', {name: '复位', exact: true}).click();
  await stage.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.samples.frames.length >= 100, null, {
    timeout: 20000,
  });
  const after = await heap();
  const {frames, tasks} = await page.evaluate(() => {
    cancelAnimationFrame(window.sampleId);
    return window.samples;
  });
  frames.sort((a, b) => a - b);
  const metrics = {
    viewport: '390x844',
    cpuSlowdown: 4,
    frames: frames.length,
    frameP95Ms: frames[Math.ceil(frames.length * 0.95) - 1],
    longTasks: tasks.length,
    longestTaskMs: Math.max(0, ...tasks),
    heapBefore: before,
    heapAfter: after,
    heapDelta: after - before,
  };
  fs.mkdirSync(path.dirname(report), {recursive: true});
  fs.writeFileSync(report, JSON.stringify(metrics, null, 2));
  console.log(metrics);
  assert.deepEqual(errors, []);
  assert.ok(metrics.frameP95Ms < 120, 'graph frame p95 exceeds 120 ms');
  assert.ok(
    metrics.longestTaskMs < 1200,
    'graph main-thread task exceeds 1.2 s',
  );
  assert.ok(
    metrics.heapDelta < 64 * 1024 * 1024,
    'graph heap growth exceeds 64 MiB',
  );
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
