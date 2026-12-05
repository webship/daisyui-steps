'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions and no hooks. It holds the plumbing the steps use, and that a
// project can require for its own steps: the wait budgets, the poll on the page, the page side's library (finding a
// component by the name a person reads and reading its state), clicks, and the failure messages.
//
// daisyUI is a style sheet (a Tailwind CSS plugin of component classes) and ships no JavaScript. Its interactive parts
// are built on the browser's own controls: a <dialog> for a modal, a checkbox for the drawer and a collapse, radios for
// an accordion and for tabs, a <details> for a drop-down menu, a theme controller (a radio or checkbox) or data-theme
// for a theme. So the steps drive those controls the way a person does and read their state (dialog.open, checked,
// details.open) together with what daisyUI draws for it (shown, its height, its opacity), and wait for the movement
// (daisyUI's transitions) to end. Never for a fixed time.
//
// Everything builds on webship-js's own helpers (`friendly`, `failure`) so the steps fail the way the core webship-js
// steps do.

const webship = require('webship-js/tests/step-definitions/webship');

const { failure } = webship;

/**
 * The page side: a function that builds the library the probes of `poll` and `call` receive. It runs in the page, a
 * fresh copy at every look, so it needs no script put into the page; an element is passed back and forth as a
 * reference, a number it keeps in a `data-webship-ref` attribute.
 */
function pageLibrary() {
  const norm = (t) => String(t === null || t === undefined ? '' : t)
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[   ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = (t) => norm(t).toLowerCase();
  const all = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function ref(el) {
    if (!el) return 0;
    let id = el.getAttribute('data-webship-ref');
    if (!id) {
      window.__webshipDaisyRef = (window.__webshipDaisyRef || 0) + 1;
      id = String(window.__webshipDaisyRef);
      el.setAttribute('data-webship-ref', id);
    }
    return Number(id);
  }
  function deref(r) {
    return r ? document.querySelector(`[data-webship-ref="${r}"]`) : null;
  }

  /** Drawn on the page and seen: connected, not display none, not visibility hidden, not transparent, with a box. */
  function rendered(el) {
    if (!el || !el.isConnected) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      // A closed <details> draws nothing but its <summary>.
      if (e.parentElement && e.parentElement.tagName === 'DETAILS' && !e.parentElement.open && e.tagName !== 'SUMMARY') return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function text(el) {
    return el ? norm(el.innerText !== undefined ? el.innerText : el.textContent) : '';
  }

  function labelledBy(el) {
    const ids = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
    return norm(ids.map((id) => { const t = document.getElementById(id); return t ? t.textContent : ''; }).join(' '));
  }

  /** Pick the item named `name` among `items` ({ names: [...] }): exactly, without regard to case, then by its start. */
  function pick(items, name) {
    const want = norm(name);
    const wantLow = want.toLowerCase();
    return items.find((i) => i.names.some((n) => norm(n) === want))
      || items.find((i) => i.names.some((n) => lower(n) === wantLow))
      || items.find((i) => i.names.some((n) => lower(n).startsWith(wantLow)))
      || null;
  }

  /** Still moving: a CSS transition or animation running in the element (or in what it holds), or its box not the
   * same as at the last look. */
  function moving(el, key) {
    if (!el || !el.isConnected) return false;
    try {
      if (el.getAnimations({ subtree: true }).some((a) => a.playState === 'running')) return true;
    } catch (e) { /* an old browser: the box remains */ }
    const boxes = window.__webshipDaisyBoxes || (window.__webshipDaisyBoxes = {});
    const r = el.getBoundingClientRect();
    const box = [r.left, r.top, r.width, r.height].map((v) => Math.round(v)).join(',');
    const k = key || String(ref(el));
    const was = boxes[k];
    boxes[k] = box;
    return was !== box;
  }

  // Dialogs: daisyUI's .modal, a <dialog> (or, on older pages, a checkbox .modal-toggle beside a .modal). Named by its
  // aria-labelledby, its aria-label, or the first heading of its .modal-box.
  function dialogs() {
    return all('.modal').map((el) => {
      const box = el.querySelector('.modal-box');
      const heading = box && box.querySelector('h1, h2, h3, h4, h5, h6');
      const names = [labelledBy(el), el.getAttribute('aria-label') || '', heading ? heading.textContent : '', el.id || ''].map(norm).filter(Boolean);
      return { ref: ref(el), names };
    });
  }
  function dialogToggle(el) {
    const id = el.id;
    const t = id ? document.querySelector(`input.modal-toggle#${CSS.escape(id.replace(/-?modal$/, ''))}, input.modal-toggle[id="${CSS.escape(id)}-toggle"]`) : null;
    return t || (el.previousElementSibling && el.previousElementSibling.matches('input.modal-toggle') ? el.previousElementSibling : null);
  }
  function dialogState(el) {
    const open = el.tagName === 'DIALOG' ? el.open : !!(dialogToggle(el) && dialogToggle(el).checked) || el.classList.contains('modal-open');
    const box = el.querySelector('.modal-box') || el;
    return { open, shown: open && rendered(box) && Number(getComputedStyle(el).opacity) > 0.99, moving: moving(el), classes: norm(el.className) };
  }

  // Side panels: daisyUI's drawer, its checkbox .drawer-toggle and its .drawer-side. Named by the aria-label of its
  // side or its toggle, or the title of its menu.
  function sidePanels() {
    return all('.drawer').map((el) => {
      const side = el.querySelector(':scope > .drawer-side');
      const toggle = el.querySelector(':scope > .drawer-toggle');
      const title = side && side.querySelector('.menu-title');
      const names = [side ? side.getAttribute('aria-label') || '' : '', toggle ? toggle.getAttribute('aria-label') || '' : '', title ? title.textContent : '', el.id || ''].map(norm).filter(Boolean);
      return { ref: ref(el), names };
    });
  }
  function sidePanelState(el) {
    const toggle = el.querySelector(':scope > .drawer-toggle');
    const side = el.querySelector(':scope > .drawer-side');
    const panel = side && Array.from(side.children).find((c) => !c.classList.contains('drawer-overlay'));
    let inView = false;
    if (panel && rendered(panel)) {
      const r = panel.getBoundingClientRect();
      inView = r.right > 20 && r.left < window.innerWidth - 20;
    }
    const always = el.className.split(/\s+/).some((c) => /(^|:)drawer-open$/.test(c)) && getComputedStyle(side || el).position !== 'fixed';
    const open = !!(toggle && toggle.checked) || always;
    return { open, shown: open && inView, always, moving: moving(side || el, `side-${ref(el)}`), toggle: toggle ? ref(toggle) : 0, classes: norm(el.className) };
  }

  // Drop-down menus: daisyUI's .dropdown, a <details> with its <summary> (or, on older pages, a .dropdown opened by the
  // focus of its button). Named by the text of its summary (or its button).
  function dropdownParts(el) {
    const trigger = el.tagName === 'DETAILS' ? el.querySelector(':scope > summary') : el.querySelector(':scope > [tabindex], :scope > button, :scope > .btn, :scope > label');
    return { trigger, menu: el.querySelector(':scope > .dropdown-content') };
  }
  function dropdowns() {
    return all('.dropdown').map((el) => {
      const { trigger } = dropdownParts(el);
      const names = [trigger ? trigger.textContent : '', trigger ? trigger.getAttribute('aria-label') || '' : '', el.id || ''].map(norm).filter(Boolean);
      return { ref: ref(el), names };
    });
  }
  function dropdownState(el) {
    const { menu } = dropdownParts(el);
    const open = el.tagName === 'DETAILS' ? el.open : el.matches(':focus-within') || el.classList.contains('dropdown-open');
    return { open, shown: open && rendered(menu), moving: moving(menu || el), classes: norm(el.className) };
  }
  function menuItems(r) {
    const el = deref(r);
    if (!el) return [];
    const menu = dropdownParts(el).menu;
    if (!menu) return [];
    return all('li', menu).filter((li) => !li.classList.contains('menu-title')).map((li) => {
      const a = li.querySelector(':scope > a, :scope > button, :scope > span') || li;
      return {
        ref: ref(a), names: [a.textContent, a.getAttribute('aria-label') || ''].map(norm).filter(Boolean),
        active: a.classList.contains('menu-active') || a.classList.contains('active') || a.getAttribute('aria-current') === 'true',
        disabled: li.classList.contains('menu-disabled') || li.classList.contains('disabled') || a.getAttribute('aria-disabled') === 'true' || a.hasAttribute('disabled'),
      };
    });
  }

  function find(kind, name) {
    const items = kind === 'dialog' ? dialogs() : kind === 'side panel' ? sidePanels() : dropdowns();
    const hit = pick(items, name);
    return { ref: hit ? hit.ref : 0, names: items.map((i) => i.names[0] || '(unnamed)') };
  }
  function state(kind, r) {
    const el = deref(r);
    if (!el) return { gone: true, shown: false };
    return kind === 'dialog' ? dialogState(el) : kind === 'side panel' ? sidePanelState(el) : dropdownState(el);
  }

  /** The control that opens a component: for a dialog, a button whose onclick calls its showModal() (or a label for
   * its toggle); for a side panel, a visible label for its checkbox; for a drop-down menu, its summary (or button). */
  function opener(kind, r) {
    const el = deref(r);
    if (!el) return 0;
    if (kind === 'drop-down menu') { const t = dropdownParts(el).trigger; return t && rendered(t) ? ref(t) : 0; }
    if (kind === 'side panel') {
      const toggle = el.querySelector(':scope > .drawer-toggle');
      const label = toggle && toggle.id ? all(`label[for="${CSS.escape(toggle.id)}"]`).find((l) => rendered(l) && !l.classList.contains('drawer-overlay') && !el.querySelector(':scope > .drawer-side').contains(l)) : null;
      return label ? ref(label) : 0;
    }
    const id = el.id;
    if (!id) return 0;
    const hit = all('button, a, [role="button"], label').find((b) => rendered(b) && !el.contains(b) && (
      (b.getAttribute('onclick') || '').includes(`${id}.showModal`) || (b.getAttribute('onclick') || '').includes(`'${id}'`)
      || (b.tagName === 'LABEL' && dialogToggle(el) && b.htmlFor === dialogToggle(el).id)
      || b.getAttribute('data-target') === id || b.getAttribute('aria-controls') === id));
    return hit ? ref(hit) : 0;
  }

  /** The control that closes a component: a dialog's ✕ (a button named close in a form method="dialog", or a label
   * for its toggle); a side panel's own close label inside it, else its overlay; a drop-down menu's summary. */
  function closer(kind, r) {
    const el = deref(r);
    if (!el) return 0;
    if (kind === 'drop-down menu') { const t = dropdownParts(el).trigger; return t ? ref(t) : 0; }
    if (kind === 'side panel') {
      const side = el.querySelector(':scope > .drawer-side');
      const toggle = el.querySelector(':scope > .drawer-toggle');
      const labels = side && toggle && toggle.id ? all(`label[for="${CSS.escape(toggle.id)}"]`, side) : [];
      const own = labels.find((l) => !l.classList.contains('drawer-overlay') && rendered(l));
      return own ? ref(own) : 0;
    }
    const box = el.querySelector('.modal-box') || el;
    const x = all('form[method="dialog"] button, label', box).find((b) => rendered(b) && /^(close|✕|×|x)$/i.test(norm(b.getAttribute('aria-label') || b.textContent)));
    return x ? ref(x) : 0;
  }

  /** A point of the window a person clicks to close a component from outside: a dialog's backdrop (beside its box),
   * a side panel's overlay (beside the panel). */
  function pointOutside(kind, r) {
    const el = deref(r);
    if (!el) return null;
    const inner = kind === 'dialog' ? (el.querySelector('.modal-box') || el) : (el.querySelector(':scope > .drawer-side > :not(.drawer-overlay)') || el);
    const box = inner.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const candidates = [[w - 10, h - 10], [10, h - 10], [w - 10, Math.round(h / 2)], [10, Math.round(h / 2)], [Math.round(w / 2), h - 10], [w - 10, 10]];
    for (const [x, y] of candidates) {
      if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) continue;
      const hit = document.elementFromPoint(x, y);
      if (hit && !inner.contains(hit)) return { x, y };
    }
    return null;
  }

  // Panels: daisyUI's .collapse (its checkbox, or a radio for an accordion, or a <details>), named by its
  // .collapse-title. Expanded: its control checked (or open) and its .collapse-content drawn with a height.
  function panels() {
    return all('.collapse').map((el) => {
      const title = el.querySelector(':scope > .collapse-title, :scope > summary.collapse-title, :scope > summary');
      const input = el.querySelector(':scope > input');
      const names = [title ? title.textContent : '', input ? input.getAttribute('aria-label') || '' : ''].map(norm).filter(Boolean);
      return { ref: ref(el), names };
    });
  }
  function panelState(r) {
    const el = deref(r);
    if (!el) return { gone: true };
    const input = el.querySelector(':scope > input');
    const content = el.querySelector(':scope > .collapse-content');
    const on = el.tagName === 'DETAILS' ? el.open : (input ? input.checked : el.classList.contains('collapse-open'));
    const shown = !!content && rendered(content) && content.getBoundingClientRect().height > 2;
    return { open: on, shown, control: input ? ref(input) : ref(el.querySelector(':scope > summary') || el), kind: input ? input.type : 'details', moving: moving(el), text: content ? text(content) : '' };
  }

  // Tabs: daisyUI's .tabs; a tab is a radio input.tab (named by its aria-label) whose panel is the .tab-content after
  // it, or a link/button .tab (named by its text) with .tab-active.
  function tabs() {
    return all('.tabs .tab').map((t) => ({ ref: ref(t), names: [t.getAttribute('aria-label') || '', t.tagName === 'INPUT' ? '' : t.textContent].map(norm).filter(Boolean) }));
  }
  function tabState(r) {
    const t = deref(r);
    if (!t) return { gone: true };
    const active = t.tagName === 'INPUT' ? t.checked : t.classList.contains('tab-active') || t.getAttribute('aria-selected') === 'true';
    const panel = t.tagName === 'INPUT' && t.nextElementSibling && t.nextElementSibling.classList.contains('tab-content') ? t.nextElementSibling
      : (t.getAttribute('aria-controls') ? document.getElementById(t.getAttribute('aria-controls')) : null);
    return { active, panel: panel ? ref(panel) : 0, panelShown: rendered(panel), panelText: panel ? text(panel) : '' };
  }
  function activeTabs() {
    return tabs().filter((t) => tabState(t.ref).active).map((t) => t.names[0]);
  }

  // Alerts: daisyUI's .alert, of a colour (alert-info, alert-success, alert-warning, alert-error).
  const KINDS = ['info', 'success', 'warning', 'error'];
  function alertInfo(el) {
    const kind = KINDS.find((k) => el.classList.contains(`alert-${k}`)) || '';
    return { ref: ref(el), kind, text: text(el), rendered: rendered(el) };
  }
  function alerts(wanted, kind) {
    const want = lower(wanted);
    return all('.alert').map(alertInfo).filter((a) => a.rendered && a.text.toLowerCase().includes(want) && (!kind || a.kind === kind));
  }
  function allAlerts() {
    return all('.alert').map(alertInfo).filter((a) => a.rendered);
  }

  // Fields: a control named by its label (for/id, aria-labelledby, a wrapping label, aria-label). daisyUI draws the
  // states with input-success / input-error (and select-, textarea-); its message is a text line in the same field.
  function controls() {
    return all('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select').map((el) => {
      const names = [];
      if (el.id) all(`label[for="${CSS.escape(el.id)}"]`).forEach((l) => names.push(l.textContent));
      names.push(labelledBy(el));
      const wrap = el.closest('label');
      if (wrap) { const t = wrap.querySelector('.label-text, .label, legend'); names.push(t ? t.textContent : ''); }
      names.push(el.getAttribute('aria-label') || '', el.getAttribute('placeholder') || '');
      return { ref: ref(el), names: names.map(norm).filter(Boolean) };
    });
  }
  function fieldState(r) {
    const el = deref(r);
    if (!el) return { gone: true };
    const cls = el.className;
    const invalid = /\b(input|select|textarea)-error\b/.test(cls) || el.getAttribute('aria-invalid') === 'true';
    const valid = /\b(input|select|textarea)-success\b/.test(cls);
    const field = el.closest('label, .form-control, fieldset, .fieldset') || el.parentElement;
    const helps = all('.label-text-alt, .fieldset-label, .validator-hint, .label', field).filter((h) => h !== el && rendered(h) && !h.contains(el)).map(text).filter(Boolean);
    return { state: invalid ? 'invalid' : valid ? 'valid' : 'neither', classes: norm(cls), helps };
  }
  function invalidFields() {
    return controls().filter((c) => fieldState(c.ref).state === 'invalid').map((c) => c.names[0]);
  }

  // Loading: daisyUI's .loading (a spinner, dots, a ring ...), drawn.
  function spinners() {
    return all('.loading').filter(rendered).map((el) => el.getAttribute('aria-label') || norm(el.className));
  }
  function progressBars() {
    return all('progress').map((el) => {
      const names = [el.getAttribute('aria-label') || '', labelledBy(el), el.id || ''];
      if (el.id) all(`label[for="${CSS.escape(el.id)}"]`).forEach((l) => names.push(l.textContent));
      const max = Number(el.getAttribute('max')) || 1;
      return { ref: ref(el), names: names.map(norm).filter(Boolean), percent: el.hasAttribute('value') ? (Number(el.value) / max) * 100 : null };
    });
  }

  // Themes: daisyUI's theme controllers (a radio or checkbox .theme-controller, named by its aria-label, its label or
  // its value) and the theme the page is drawn in: the value of the checked controller (daisyUI applies it with CSS),
  // else data-theme on the page.
  function themeControllers() {
    return all('input.theme-controller').map((i) => {
      const names = [i.getAttribute('aria-label') || '', i.closest('label') ? i.closest('label').textContent : '', i.value];
      return { ref: ref(i), value: i.value, checked: i.checked, names: names.map(norm).filter(Boolean) };
    });
  }
  function themeState() {
    const checked = themeControllers().filter((c) => c.checked && c.value);
    const attr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || '';
    let settled = true;
    try { settled = document.getAnimations().every((a) => a.playState !== 'running'); } catch (e) { /* an old browser */ }
    return { theme: checked.length ? checked[checked.length - 1].value : attr, attr, controllers: themeControllers().map((c) => c.names[0]), settled, scheme: getComputedStyle(document.documentElement).colorScheme };
  }

  return {
    norm, lower, ref, deref, rendered, text, pick, moving, dialogs, sidePanels, dropdowns, menuItems, find, state, opener,
    closer, pointOutside, panels, panelState, tabs, tabState, activeTabs, alerts, allAlerts, controls, fieldState,
    invalidFields, spinners, progressBars, themeControllers, themeState,
  };
}

const LIBRARY = pageLibrary.toString();

/** The per-assertion wait budget: `minWaitTime.page` from cucumber.js, at least 10 seconds (COMPONENT_WAIT_MS sets it
 * outright; the run of the assertions that must fail uses a short one). */
function budget(world) {
  const fixed = Number(process.env.COMPONENT_WAIT_MS);
  if (Number.isFinite(fixed) && fixed > 0) return Math.min(fixed, 40000);
  const page = world && world.minWaitTime && world.minWaitTime.page;
  return Math.min(Math.max(page || 0, 10000), 40000);
}

/** The budget of the waits for something the page does by itself: a spinner that goes, a bar that fills (30 s). */
function longBudget(world) {
  const fixed = Number(process.env.COMPONENT_WAIT_MS);
  if (Number.isFinite(fixed) && fixed > 0) return Math.min(fixed * 3, 40000);
  return Math.min(Math.max(budget(world), 30000), 40000);
}

function norm(text) {
  return String(text === null || text === undefined ? '' : text)
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[   ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function listed(values, max) {
  const items = [...new Set((values || []).map(norm).filter(Boolean))];
  const limit = max || 12;
  if (!items.length) return '(none)';
  const shown = items.slice(0, limit).map((v) => `"${v}"`).join(', ');
  return items.length > limit ? `${shown} and ${items.length - limit} more` : shown;
}

function excerpt(text, max) {
  const clean = norm(text);
  const limit = max || 160;
  return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Run a function of the page side's library: `call(world, 'find', 'dialog', 'New planting')`. */
async function call(world, name, ...args) {
  return world.page.evaluate(([lib, fn, list]) => {
    // eslint-disable-next-line no-new-func
    const L = (new Function(`return (${lib})`))()();
    return L[fn](...list);
  }, [LIBRARY, name, args]);
}

/** Look at the page every 50 ms, from Node (never with a timer of the page, which webship-js would count as pending
 * work), until `probe` returns a value with `done: true` or the time is up. Returns the last value it gave. */
async function poll(world, probe, arg, timeout) {
  const deadline = Date.now() + timeout;
  const source = probe.toString();
  let last = { done: false };
  for (;;) {
    let value;
    try {
      value = await world.page.evaluate(([lib, src, a]) => {
        // eslint-disable-next-line no-new-func
        const L = (new Function(`return (${lib})`))()();
        // eslint-disable-next-line no-new-func
        return (new Function(`return (${src})`))()(L, a);
      }, [LIBRARY, source, arg]);
    } catch (e) {
      value = { done: false, error: e.message };
    }
    if (value && typeof value === 'object') last = value;
    if (last.done || Date.now() >= deadline) return last;
    await sleep(50);
  }
}

function locatorOf(world, ref) {
  return world.page.locator(`[data-webship-ref="${ref}"]`);
}

/** Click an element by its reference, as a person would. A control daisyUI covers (the invisible input over a
 * collapse's title is the one a person's click lands on) is clicked where it is. */
async function clickRef(world, ref, what) {
  try {
    await locatorOf(world, ref).click({ timeout: budget(world) });
  } catch (e) {
    throw failure(world.page, `Could not click ${what}.`, { found: excerpt(e.message.split('\n')[0], 200), hint: 'it must be visible and enabled, and not covered by another element.' });
  }
}

/** Click a button or a link named by what a person reads, inside the element of `scopeRef` when given. */
async function clickNamed(world, name, scopeRef, what) {
  const scope = scopeRef ? locatorOf(world, scopeRef) : world.page;
  for (const loc of [scope.getByRole('button', { name, exact: true }), scope.getByRole('link', { name, exact: true }), scope.getByRole('button', { name }), scope.getByRole('link', { name })]) {
    const count = await loc.count();
    for (let i = 0; i < count; i += 1) {
      if (await loc.nth(i).isVisible()) {
        try {
          await loc.nth(i).click({ timeout: budget(world) });
        } catch (e) {
          throw failure(world.page, `Could not click ${what}.`, { found: excerpt(e.message.split('\n')[0], 200), hint: 'it must be visible and enabled, and not covered by another element.' });
        }
        return;
      }
    }
  }
  const names = await scope.locator('button:visible, a:visible, [role=button]:visible').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
  throw failure(world.page, `Expected ${what} to click, but there is none.`, { found: `the buttons and links there: ${listed(names)}`, hint: 'a button or a link is named by its text or its aria-label.' });
}

const HINTS = {
  dialog: 'a dialog (a daisyUI .modal, a <dialog>) is named by its aria-labelledby, its aria-label or the heading of its .modal-box.',
  'side panel': 'a side panel (a daisyUI .drawer) is named by the aria-label of its .drawer-side or its toggle, or the title of its menu.',
  'drop-down menu': 'a drop-down menu (a daisyUI .dropdown, a <details>) is named by the text of its <summary>.',
};

/** Find a dialog, a side panel or a drop-down menu by its name, waiting for it; fails with the names there are. */
async function resolve(world, kind, name) {
  const result = await poll(world, (lib, a) => { const f = lib.find(a.kind, a.name); return { done: !!f.ref, ...f }; }, { kind, name }, budget(world));
  if (result.ref) return result.ref;
  throw failure(world.page, `Expected a ${kind} "${name}" on the page, but there is none.`, { found: `the ${kind}s on the page: ${listed(result.names)}`, hint: HINTS[kind] });
}

/** Find a component of a list (`panels`, `tabs`, `controls`) by its name, waiting for it. */
async function resolveIn(world, list, name, noun, hint) {
  const result = await poll(world, (lib, a) => { const items = lib[a.list](); const hit = lib.pick(items, a.name); return { done: !!hit, ref: hit ? hit.ref : 0, names: items.map((i) => i.names[0]) }; }, { list, name }, budget(world));
  if (result.ref) return result.ref;
  throw failure(world.page, `Expected a ${noun} "${name}" on the page, but there is none.`, { found: `the ${noun}s on the page: ${listed(result.names)}`, hint });
}

const KIND_WORDS = { dialog: 'dialog', 'side panel': 'side panel' };
function kindOf(word) {
  return KIND_WORDS[word] || 'drop-down menu';
}

module.exports = {
  budget, longBudget, norm, listed, excerpt, sleep, call, poll, locatorOf, clickRef, clickNamed, resolve, resolveIn, kindOf, failure, pageLibrary, HINTS,
};
