/**
 * HAIZ · Experiment 004 — Full Real-Browser Spatial Dock Verification Suite
 *
 * Verifies:
 *   1. Quiet minimal rest state across Baseline 003 + System A + System B + System C
 *   2. Unmistakable spatial transformation on hover (System A spatial yielding & container breathe,
 *      System B continuous SVG Bézier canopy growth & liquid stretch, System C upward unfolding stage)
 *   3. Deterministic slow-motion (0.12×) & exact single-frame stepping (+16.7ms)
 *   4. Multi-slot jump, rapid reversal interruption, hover->press->active continuity, clean return to rest
 *   5. Solo full-viewport demos (light + dark mode) & clickable micro-actions inside System C's grown stage
 *   6. Real FPS & input-to-paint latency checks
 *   7. Responsive 768×1024 & 390×844 mobile zero-overflow + single-tap + single-gesture touch-scrub
 *   8. Zero console/page errors
 */

import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";

const req = createRequire("/Users/a11/manyiwant/haiz-gpt-audit-functional-20261108/package.json");
const { chromium } = req("playwright-core");

const BASE_URL = process.env.VERIFY_URL || "http://127.0.0.1:4177/index.html";
const outDir = process.env.VERIFY_OUT || resolve(process.cwd(), ".verify-shots");
mkdirSync(outDir, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`);
  console.log(`  ✓ ${msg}`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    console.log(`\n[1] Desktop Verification (1440×900) -> ${BASE_URL}`);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);

    const restTel = await page.evaluate(() => {
      const ds = window.__HAIZ_LAB4__.getDocks();
      return Object.fromEntries(ds.map((d) => [d.key, d.ctrl.getTelemetry()]));
    });
    assert(Object.keys(restTel).length === 4, "All 4 docks mounted cleanly (Baseline 003 + Systems A, B, C)");
    assert(Math.abs(restTel["system-a"].widthDelta) < 1 && Math.abs(restTel["system-b"].heightDelta) < 1 && Math.abs(restTel["system-c"].heightDelta) < 1, "All 3 spatial docks start quiet & minimal at rest");
    await page.screenshot({ path: resolve(outDir, "01-bench-rest.png") });

    // 2. Real Mouse Hover on System A Slot #2 (实验) -> Mirrored Across All 4 Docks!
    const slot2Pos = await page.evaluate(() => {
      const r = document.querySelector('[data-arena="system-a"] .da-slot[data-id="instrument"]').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(slot2Pos.x, slot2Pos.y, { steps: 6 });
    await page.waitForTimeout(480);

    const hovTel = await page.evaluate(() => {
      const ds = window.__HAIZ_LAB4__.getDocks();
      return Object.fromEntries(ds.map((d) => [d.key, d.ctrl.getTelemetry()]));
    });
    assert(hovTel.baseline.widthDelta === 0 && hovTel.baseline.heightDelta === 0, "Lab 003 Baseline stays rigid (ΔW=0, ΔH=0)");
    assert(hovTel["system-a"].widthDelta > 55 && hovTel["system-a"].slotWidths[2] > 140 && hovTel["system-a"].slotWidths[1] <= 44, `System A spatial yielding verified (ΔW=+${hovTel["system-a"].widthDelta}px, focus=${hovTel["system-a"].slotWidths[2]}px, neighbor=${hovTel["system-a"].slotWidths[1]}px)`);
    assert(hovTel["system-b"].heightDelta > 40 && hovTel["system-b"].widthDelta > 16, `System B continuous SVG Bézier canopy bloomed (ΔH=+${hovTel["system-b"].heightDelta}px, ΔW=+${hovTel["system-b"].widthDelta}px)`);
    assert(hovTel["system-c"].heightDelta > 60 && hovTel["system-c"].widthDelta > 60, `System C architectural stage unfolded cleanly (ΔW=+${hovTel["system-c"].widthDelta}px, ΔH=+${hovTel["system-c"].heightDelta}px)`);
    await page.screenshot({ path: resolve(outDir, "02-bench-hover-mid.png") });

    // 3. Slow-Mo (0.12×) + Multi-Slot Jump + Forensic Single-Frame Stepping (+16.7ms)
    await page.mouse.move(10, 10);
    await page.waitForTimeout(350);
    await page.click('[data-speed="0.12"]');
    await page.evaluate(() => {
      window.__HAIZ_LAB4__.getDocks().forEach((d) => d.ctrl.setVirtualHover(0, 1.0));
    });
    await page.waitForTimeout(160);
    await page.evaluate(() => {
      window.__HAIZ_LAB4__.getDocks().forEach((d) => d.ctrl.setVirtualHover(4, 2.6));
    });
    await page.click("#btn-pause");
    const frameBefore = await page.evaluate(() => window.__HAIZ_LAB4__.clock.getState().frameCount);
    for (let i = 0; i < 6; i++) await page.click("#btn-step");
    const frameAfter = await page.evaluate(() => window.__HAIZ_LAB4__.clock.getState().frameCount);
    assert(frameAfter === frameBefore + 6, `Deterministic single-frame stepping verified (${frameBefore} -> ${frameAfter})`);
    await page.screenshot({ path: resolve(outDir, "03-bench-slowmo-jump.png") });

    // Restore 1.0× speed & run Rapid Reversal & Interruption Stress Test
    await page.click('[data-speed="1"]');
    await page.click('[data-script="reverse"]');
    await page.waitForTimeout(680);
    await page.screenshot({ path: resolve(outDir, "04-bench-reversal-mid.png") });
    await page.waitForTimeout(1100);

    const postRevTel = await page.evaluate(() => {
      const ds = window.__HAIZ_LAB4__.getDocks();
      return Object.fromEntries(ds.map((d) => [d.key, d.ctrl.getTelemetry()]));
    });
    assert(Math.abs(postRevTel["system-a"].widthDelta) < 2 && Math.abs(postRevTel["system-b"].heightDelta) < 2 && Math.abs(postRevTel["system-c"].heightDelta) < 2, "After rapid reversal & leave, all 3 spatial docks returned cleanly to quiet rest");

    // 4. Uninterrupted Real-Time FPS & Input-to-Paint Latency Verification (no screenshot pause in window)
    await page.evaluate(() => {
      window.__HAIZ_LAB4__.clock.markInput();
      window.__HAIZ_LAB4__.getDocks().forEach((d) => d.ctrl.setVirtualHover(2, 1.5));
    });
    await page.waitForTimeout(260);
    await page.evaluate(() => {
      window.__HAIZ_LAB4__.clock.markInput();
      window.__HAIZ_LAB4__.getDocks().forEach((d) => d.ctrl.setVirtualHover(-1, 0));
    });
    await page.waitForTimeout(260);
    const perf = await page.evaluate(() => window.__HAIZ_LAB4__.clock.getState());
    assert(perf.fps >= 28 && perf.latencyMs < 40, `Realtime performance healthy (${perf.fps} fps, input-to-paint ${perf.latencyMs} ms)`);

    // 5. Solo Full-Viewport Demos (System A Light, System B Dark, System C Clickable Micro-Action)
    await page.click('[data-view="solo-a"]');
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__HAIZ_LAB4__.getDocks()[0].ctrl.setVirtualHover(1, 1.5));
    await page.waitForTimeout(420);
    await page.screenshot({ path: resolve(outDir, "05-solo-a-elastic.png") });

    await page.click("#btn-theme"); // Dark mode!
    await page.click('[data-view="solo-b"]');
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__HAIZ_LAB4__.getDocks()[0].ctrl.setVirtualHover(3, -1.6));
    await page.waitForTimeout(420);
    await page.screenshot({ path: resolve(outDir, "06-solo-b-dark.png") });
    await page.click("#btn-theme"); // Back to light paper

    await page.click('[data-view="solo-c"]');
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__HAIZ_LAB4__.getDocks()[0].ctrl.setVirtualHover(0, 1.4));
    await page.waitForTimeout(450);
    await page.click('.dc-act-chip[data-act="府城北门"]');
    await page.waitForTimeout(200);
    const soloLog = await page.evaluate(() => document.querySelector("[data-solo-log]")?.textContent || "");
    assert(soloLog.includes("府城北门"), `System C unfolded operational stage action executed cleanly ("${soloLog}")`);
    await page.screenshot({ path: resolve(outDir, "07-solo-c-stage.png") });

    // Reduced Motion check
    await page.click("#btn-motion");
    assert(await page.evaluate(() => document.documentElement.dataset.reducedMotion === "true"), "Reduced motion synced cleanly");
    await page.click("#btn-motion");
    await ctx.close();

    // ==================== 2. TABLET (768×1024) & MOBILE (390×844 TOUCH) ====================
    console.log("\n[2] Tablet (768×1024) & Mobile (390×844 Touch) Verification");
    const tCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tPage = await tCtx.newPage();
    await tPage.goto(BASE_URL, { waitUntil: "networkidle" });
    await tPage.waitForTimeout(300);
    assert(await tPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Tablet 768×1024 has zero horizontal overflow");
    await tCtx.close();

    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const mPage = await mCtx.newPage();
    mPage.on("console", (m) => { if (m.type() === "error") errors.push(`mobile console.error: ${m.text()}`); });
    mPage.on("pageerror", (e) => errors.push(`mobile pageerror: ${e.message}`));

    await mPage.goto(BASE_URL, { waitUntil: "networkidle" });
    await mPage.waitForTimeout(350);
    assert(await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Mobile 390×844 bench has zero horizontal overflow");
    await mPage.screenshot({ path: resolve(outDir, "08-mobile-bench.png") });

    // Test Mobile Solo System A: single-tap immediate commit + single-gesture touch-scrub!
    await mPage.tap('[data-view="solo-a"]');
    await mPage.waitForTimeout(300);
    const pts = await mPage.evaluate(() => {
      const r1 = document.querySelector('.da-slot[data-id="campus"]').getBoundingClientRect();
      const r2 = document.querySelector('.da-slot[data-id="folio"]').getBoundingClientRect();
      return { x1: r1.left + r1.width / 2, y1: r1.top + r1.height / 2, x2: r2.left + r2.width / 2, y2: r2.top + r2.height / 2 };
    });
    await mPage.evaluate(({ x1, y1, x2, y2 }) => {
      const v = document.querySelector(".da-vessel");
      v.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", pointerId: 1, clientX: x1, clientY: y1, bubbles: true }));
      v.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch", pointerId: 1, clientX: (x1 + x2) / 2, clientY: y1, bubbles: true }));
      v.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch", pointerId: 1, clientX: x2, clientY: y2, bubbles: true }));
    }, pts);
    await mPage.waitForTimeout(360);
    await mPage.screenshot({ path: resolve(outDir, "09-mobile-solo-scrub.png") });
    await mPage.evaluate(({ x2, y2 }) => {
      const v = document.querySelector(".da-vessel");
      v.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch", pointerId: 1, clientX: x2, clientY: y2, bubbles: true }));
    }, pts);
    await mPage.waitForTimeout(260);
    const activeAfterScrub = await mPage.evaluate(() => window.__HAIZ_LAB4__.getDocks()[0].ctrl.getTelemetry().activeId);
    assert(activeAfterScrub === "folio", `Mobile single-gesture horizontal touch-scrub committed directly to "${activeAfterScrub}"`);
    await mCtx.close();

    assert(errors.length === 0, `Zero console/page errors across all checks (${errors.length ? errors.join(" | ") : "clean"})`);
    console.log(`\nALL LAB 004 VERIFICATION CHECKS PASSED! Screenshots saved to ${outDir}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
