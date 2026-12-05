'use strict';

// The theme a page is drawn in: daisyUI's themes, chosen with a theme controller (a radio or checkbox with the class
// theme-controller, which daisyUI applies with CSS, :has(), leaving data-theme as it was) or set as data-theme on the
// page. The steps check that the colours a person sees changed, not only the controller's value.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./daisyui-helpers');

/** The page's background as a person sees it: the first opaque background from the body up, as an RGB triple read
 * by the browser (a colour in oklch included), and its lightness. */
function backgroundProbe() {
  const ctx = document.createElement('canvas').getContext('2d');
  const rgb = (c) => { ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  let bg = { r: 255, g: 255, b: 255, a: 1 };
  for (const el of [document.body, document.documentElement]) {
    const c = getComputedStyle(el).backgroundColor;
    if (!/^rgba?\(0, 0, 0, 0\)$|transparent/.test(c)) { bg = rgb(c); if (bg.a > 0.5) break; }
  }
  const lum = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
  return { color: `rgb(${bg.r}, ${bg.g}, ${bg.b})`, light: lum > 127 };
}

async function background(world) {
  return world.page.evaluate(`(${backgroundProbe.toString()})()`);
}

async function themeOf(world) {
  return h.call(world, 'themeState');
}

/**
 * Switch the page's theme with its own theme controller, named by its label or its value ("Dark", "garden" ...), and
 * wait until the theme is applied: the controller checked, the page's colours changed from what they were (its
 * background), and the colours done moving. Fails when the page has no theme controller for that theme, or when the
 * colours do not change.
 *
 * Example #1: When I switch the theme to "Dark"
 * Example #2: When I switch the theme to "Light"
 * Example #3: When I switch the theme to "Garden"
 * Example #4: When we switch the theme to "dark"
 * Example #5: And I switch the theme to "Light"
 */
When(/^(?:I |we )?switch the theme to "([^"]*)"$/, async function (name) {
  const controllers = await h.call(this, 'themeControllers');
  if (!controllers.length) {
    throw h.failure(this.page, `Could not switch the theme to "${name}": the page has no theme controller.`, { hint: 'a daisyUI theme controller is a radio or checkbox with the class theme-controller and the theme as its value.' });
  }
  const hit = await h.call(this, 'pick', controllers, name);
  if (!hit) throw h.failure(this.page, `Could not switch the theme to "${name}": no theme controller is for it.`, { found: `the page's themes: ${h.listed(controllers.map((c) => c.names[0]))}`, hint: 'a theme controller is named by its aria-label, its label or its value.' });
  const before = await background(this);
  if (hit.checked) return;
  await h.clickRef(this, hit.ref, `the theme controller "${name}"`);
  const deadline = Date.now() + h.budget(this);
  let now = before;
  let state = await themeOf(this);
  while (Date.now() < deadline) {
    state = await themeOf(this);
    now = await background(this);
    if (state.theme === hit.value && state.settled && now.color !== before.color) return;
    await h.sleep(50);
  }
  throw h.failure(this.page, `Expected the theme "${name}" to be applied after its controller was clicked, but ${state.theme !== hit.value ? `the theme is "${state.theme || 'none'}"` : `the page's background stayed ${before.color}`}.`, {
    hint: 'daisyUI applies a checked theme controller with CSS (:has()); the page must load the theme (themes.css on 5, or the theme in its build).',
  });
});

/**
 * The page is drawn in a theme: the value of its checked theme controller, else its data-theme, is the one named,
 * and the colours a person sees agree: a light theme ("light", "cupcake", "garden" ...) on a light background, a dark
 * one ("dark", "night", "dracula" ...) on a dark background, as the theme's own color-scheme says.
 *
 * Example #1: Then the theme should be "dark"
 * Example #2: Then the theme should be "light"
 * Example #3: Then the theme should be "garden"
 * Example #4: And the theme should be "dark"
 * Example #5: Then the theme should be "Dark"
 */
Then(/^the theme should be "([^"]*)"$/, async function (name) {
  const want = h.norm(name).toLowerCase();
  const deadline = Date.now() + h.budget(this);
  let state = await themeOf(this);
  let bg = await background(this);
  while (Date.now() < deadline) {
    state = await themeOf(this);
    bg = await background(this);
    const schemeDark = /dark/.test(state.scheme) && !/light/.test(state.scheme);
    if (state.theme.toLowerCase() === want && state.settled && bg.light !== schemeDark) return;
    await h.sleep(50);
  }
  throw h.failure(this.page, `Expected the theme to be "${want}", but ${state.theme.toLowerCase() !== want ? `it is "${state.theme || 'none'}"` : `the page's background is ${bg.color}, which does not match the theme's ${state.scheme} colour scheme`}.`, {
    found: `the theme controllers: ${h.listed(state.controllers)}; data-theme "${state.attr}"`,
    hint: `switch it first: When I switch the theme to "${name}"`,
  });
});
