#!/usr/bin/env node
'use strict';

// Checks that the demo site stays readable in the light theme and in the dark theme: the links of the navigation bar,
// the buttons, the text of a card, the alerts and the lines under the fields, each at a contrast of at least 4.5:1
// against what is behind it (WCAG's level for normal text). The dark theme is set the way daisyUI documents, with
// data-theme="dark" on the page, and the check waits for the page's colours to stop moving before it measures.
//
// It reads the colour a person sees: the text colour with its transparency laid over the first opaque background
// behind it. daisyUI's colours are oklch(); the browser turns them into RGB through a canvas.
//
// Usage: node tests/check-contrast.js   (the site of cucumber.js, or LAUNCH_URL, must be up)

const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { chromium } = require(require.resolve('playwright', { paths: [require.resolve('webship-js/package.json', { paths: [ROOT] })] }));

const base = (process.env.LAUNCH_URL || require(path.join(ROOT, 'cucumber.js')).default.worldParameters.launchUrl).replace(/\/$/, '');
const MIN = 4.5;
const PAGES = {
  'index.html': ['.navbar a', '.menu a'],
  'alerts.html': ['.alert span'],
  'form.html': ['.label-text', '.label', '.label-text-alt'],
  'themes.html': ['.card-title', '.card-body p'],
  'dialogs.html': ['.btn'],
};

function measure() {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const lum = ({ r, g, b }) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const behind = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.a > 0.5) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0 && el.getClientRects().length > 0 && el.textContent.trim(); };
  return (selectors) => selectors.flatMap((sel) => Array.from(document.querySelectorAll(sel)).filter(visible).map((el) => {
    const t = rgb(getComputedStyle(el).color);
    const bg = behind(el);
    const a = t.a * Number(getComputedStyle(el).opacity || 1);
    const fg = { r: t.r * a + bg.r * (1 - a), g: t.g * a + bg.g * (1 - a), b: t.b * a + bg.b * (1 - a) };
    const l1 = lum(fg);
    const l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return { name: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100 };
  }));
}

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  let checked = 0;
  try {
    for (const theme of ['light', 'dark']) {
      for (const [page, selectors] of Object.entries(PAGES)) {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const p = await ctx.newPage();
        await p.goto(`${base}/${page}`);
        await p.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme);
        await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
        const results = await p.evaluate(`(${measure.toString()})()(${JSON.stringify(selectors)})`);
        for (const r of results) {
          checked += 1;
          if (r.ratio < MIN) problems.push(`${page} (${theme}): "${r.name}" at ${r.ratio}:1`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
  if (!checked) {
    console.error(`Nothing to measure was found on ${base}.`);
    process.exit(1);
  }
  if (problems.length) {
    console.error(`${problems.length} text(s) under ${MIN}:1, of ${checked}:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`${checked} texts of the navigation bar, buttons, cards, alerts and fields, each at ${MIN}:1 or more, in the light and the dark theme.`);
})();
