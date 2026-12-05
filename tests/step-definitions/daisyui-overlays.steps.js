'use strict';

// What opens over the page or out of a button: dialogs (daisyUI's modal, a <dialog>), side panels (its drawer, a
// checkbox) and drop-down menus (its dropdown, a <details>). daisyUI ships no script: the browser's own controls open
// and close them, and daisyUI fades them in and out. The steps drive those controls the way a person does and wait
// until the component is shown (or gone) and has stopped moving.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./daisyui-helpers');

function describe(s) {
  if (!s || s.gone) return 'it is no longer on the page';
  return `it is ${s.shown ? 'shown' : 'not shown'} (${s.open ? 'open' : 'closed'}, classes "${s.classes}")`;
}

async function waitShown(world, kind, ref, want) {
  return h.poll(world, (lib, a) => { const s = lib.state(a.kind, a.ref); return { done: !!s.shown === a.want && !s.moving, state: s }; }, { kind, ref, want }, h.budget(world));
}

const OPEN_HINT = {
  dialog: 'a daisyUI dialog opens with the showModal() of its <dialog> (a button with onclick="<id>.showModal()"); name the button that opens it: When I open the "..." dialog with the "..." button',
  'side panel': 'a daisyUI side panel opens when its .drawer-toggle checkbox is checked: a <label for="<the checkbox\'s id>"> opens it.',
  'drop-down menu': 'a daisyUI drop-down menu built on <details> opens with a click on its <summary>.',
};

async function shownOrFail(world, kind, name, ref, after) {
  const r = await waitShown(world, kind, ref, true);
  if (r.done) return;
  throw h.failure(world.page, `Expected the "${name}" ${kind} to be shown ${after}, but ${describe(r.state)}.`, { hint: OPEN_HINT[kind] });
}

async function closedOrFail(world, kind, name, ref, after) {
  const r = await waitShown(world, kind, ref, false);
  if (r.done) return;
  throw h.failure(world.page, `Expected the "${name}" ${kind} to be closed ${after}, but ${describe(r.state)}.`, {
    hint: kind === 'dialog' ? 'a <dialog> closes with Escape, a button in its form method="dialog", or (with a .modal-backdrop form) a click on its backdrop; a dialog without a backdrop form stays open on a click outside, on purpose.'
      : kind === 'side panel' ? 'a side panel closes when its checkbox is unchecked: its overlay (a label for the checkbox) or a close label inside it.'
        : 'a <details> drop-down menu closes with a click on its <summary> (or a choice the page closes it on).',
  });
}

/**
 * Open a dialog, a side panel or a drop-down menu and wait until it is shown and has stopped moving: for a dialog,
 * its <dialog> open and drawn; for a side panel, its drawer's checkbox checked and the panel in the window; for a
 * drop-down menu, its <details> open and its menu drawn. Without "with the ... button", the step clicks what opens
 * it: for a dialog, the visible button whose onclick calls its showModal(); for a side panel, the visible label for
 * its checkbox; for a drop-down menu, its summary. One already shown is left as it is.
 *
 * Example #1: When I open the "New planting" dialog
 * Example #2: When I open the "New planting" dialog with the "Plan a planting" button
 * Example #3: When I open the "Garden tools" side panel
 * Example #4: When I open the "Season" drop-down menu
 * Example #5: When we open the "Season" dropdown menu
 */
When(/^(?:I |we )?open the "([^"]*)" (dialog|side panel|drop-?down menu)(?: with the "([^"]*)" (button|link))?$/, async function (name, word, trigger, role) { // eslint-disable-line no-unused-vars
  const kind = h.kindOf(word);
  if (trigger) {
    await h.clickNamed(this, trigger, 0, `the "${trigger}" button`);
    const ref = await h.resolve(this, kind, name);
    await shownOrFail(this, kind, name, ref, `after the "${trigger}" button was clicked`);
    return;
  }
  const ref = await h.resolve(this, kind, name);
  if ((await h.call(this, 'state', kind, ref)).shown) return;
  const opener = await h.call(this, 'opener', kind, ref);
  if (!opener) {
    throw h.failure(this.page, `Could not open the "${name}" ${kind}: no visible button or label on the page opens it.`, { hint: OPEN_HINT[kind] });
  }
  await h.clickRef(this, opener, `what opens the "${name}" ${kind}`);
  await shownOrFail(this, kind, name, ref, 'after what opens it was clicked');
});

/**
 * Close a dialog with its ✕ (a button named close in its form method="dialog"), a side panel with its own close
 * label (else its overlay, beside the panel), or a drop-down menu with its summary, and wait until it is gone and has
 * stopped moving. One already closed is left as it is.
 *
 * Example #1: When I close the "New planting" dialog
 * Example #2: When I close the "Garden tools" side panel
 * Example #3: When I close the "Season" drop-down menu
 * Example #4: When we close the "New planting" dialog
 * Example #5: When I close the "Season" dropdown menu
 */
When(/^(?:I |we )?close the "([^"]*)" (dialog|side panel|drop-?down menu)$/, async function (name, word) {
  const kind = h.kindOf(word);
  const ref = await h.resolve(this, kind, name);
  if (!(await h.call(this, 'state', kind, ref)).shown) return;
  const closer = await h.call(this, 'closer', kind, ref);
  if (closer) {
    await h.clickRef(this, closer, `the close button of the "${name}" ${kind}`);
  } else if (kind === 'side panel') {
    const point = await h.call(this, 'pointOutside', kind, ref);
    if (!point) throw h.failure(this.page, `Could not close the "${name}" side panel: it has no close label and nothing beside it to click.`, { hint: 'a drawer closes with its .drawer-overlay, a label for its checkbox.' });
    await this.page.mouse.click(point.x, point.y);
  } else {
    throw h.failure(this.page, `Could not close the "${name}" ${kind}: it has no close button.`, { hint: `close it with one of its buttons: When I press "..." in the "${name}" dialog` });
  }
  await closedOrFail(this, kind, name, ref, 'after its close button was clicked');
});

/**
 * Press Escape in a shown dialog, as a person does (the browser closes a <dialog> on Escape), and let the page
 * answer. The next step says whether it closed.
 *
 * Example #1: When I press Escape in the "New planting" dialog
 * Example #2: When I press Escape in the "Lock the shed?" dialog
 * Example #3: When we press Escape in the "New planting" dialog
 * Example #4: And I press Escape in the "New planting" dialog
 * Example #5: When I press Escape in the "new planting" dialog
 */
When(/^(?:I |we )?press Escape in the "([^"]*)" dialog$/, async function (name) {
  const ref = await h.resolve(this, 'dialog', name);
  const s = await h.call(this, 'state', 'dialog', ref);
  if (!s.shown) throw h.failure(this.page, `Could not press Escape in the "${name}" dialog: ${describe(s)}.`, { hint: `open it first: When I open the "${name}" dialog` });
  await this.page.keyboard.press('Escape');
  await waitShown(this, 'dialog', ref, false).then(() => null);
});

/**
 * Click outside a shown dialog (on its backdrop, beside its box) or a shown side panel (on its overlay, beside the
 * panel), at a point of the window the page receives, and let the page answer. A dialog with a .modal-backdrop form
 * closes; one without stays open, and the next step says so.
 *
 * Example #1: When I click outside the "New planting" dialog
 * Example #2: When I click outside the "Lock the shed?" dialog
 * Example #3: When I click outside the "Garden tools" side panel
 * Example #4: When we click outside the "New planting" dialog
 * Example #5: When we click outside the "Garden tools" side panel
 */
When(/^(?:I |we )?click outside the "([^"]*)" (dialog|side panel)$/, async function (name, word) {
  const kind = h.kindOf(word);
  const ref = await h.resolve(this, kind, name);
  const s = await h.call(this, 'state', kind, ref);
  if (!s.shown) throw h.failure(this.page, `Could not click outside the "${name}" ${kind}: ${describe(s)}.`, { hint: `open it first: When I open the "${name}" ${kind}` });
  const point = await h.call(this, 'pointOutside', kind, ref);
  if (!point) throw h.failure(this.page, `Could not find a point outside the "${name}" ${kind} to click.`, { hint: 'the component covers the whole window.' });
  await this.page.mouse.click(point.x, point.y);
  await h.poll(this, (lib, a) => { const t = lib.state(a.kind, a.ref); return { done: !t.moving }; }, { kind, ref }, h.budget(this));
});

/**
 * A dialog, a side panel or a drop-down menu is shown (with "not": gone), at rest: a dialog open and drawn, a side
 * panel's checkbox checked and its panel in the window, a drop-down menu's <details> open and its menu drawn and
 * seen (a closed <details> draws nothing, whatever its menu's style says).
 *
 * Example #1: Then the "New planting" dialog should be shown
 * Example #2: Then the "New planting" dialog should not be shown
 * Example #3: Then the "Garden tools" side panel should be shown
 * Example #4: Then the "Season" drop-down menu should not be shown
 * Example #5: Then the "Lock the shed?" dialog should be shown
 */
Then(/^the "([^"]*)" (dialog|side panel|drop-?down menu) should( not)? be shown$/, async function (name, word, not) {
  const kind = h.kindOf(word);
  const ref = await h.resolve(this, kind, name);
  if (not) await closedOrFail(this, kind, name, ref, 'now');
  else await shownOrFail(this, kind, name, ref, 'now');
});

/**
 * A shown dialog, side panel or drop-down menu shows a text (a part of its visible text, without regard to letter
 * case, white space and the kind of quote marks); with "not", does not.
 *
 * Example #1: Then the "New planting" dialog should show "Tulips in the north bed"
 * Example #2: Then the "Garden tools" side panel should show "Watering cans"
 * Example #3: Then the "Season" drop-down menu should show "Summer"
 * Example #4: Then the "New planting" dialog should not show "Roses"
 * Example #5: And the "Lock the shed?" dialog should show "The shed stays open"
 */
Then(/^the "([^"]*)" (dialog|side panel|drop-?down menu) should( not)? show "([^"]*)"$/, async function (name, word, not, wanted) {
  const kind = h.kindOf(word);
  const ref = await h.resolve(this, kind, name);
  const result = await h.poll(this, (lib, a) => {
    const el = lib.deref(a.ref);
    const s = lib.state(a.kind, a.ref);
    const inner = el && (el.querySelector('.modal-box') || el.querySelector(':scope > .drawer-side') || el.querySelector(':scope > .dropdown-content') || el);
    const t = inner ? lib.text(inner) : '';
    const has = s.shown && lib.lower(t).includes(lib.lower(a.wanted));
    return { done: (a.not ? !has : has) && !s.moving, shown: s.shown, text: t };
  }, { kind, ref, wanted, not: !!not }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" ${kind} ${not ? 'not ' : ''}to show "${wanted}", but ${!result.shown ? 'it is not shown' : (not ? 'it does' : 'it does not')}.`, {
    found: result.shown ? `it reads "${h.excerpt(result.text, 140)}"` : undefined,
    hint: result.shown ? 'the text is a part of what the component shows.' : `open it first: When I open the "${name}" ${kind}`,
  });
});

/**
 * Press a button of a shown dialog, named by its text or aria-label (a button of its form method="dialog" closes
 * it); the next step says what happened.
 *
 * Example #1: When I press "Save planting" in the "New planting" dialog
 * Example #2: When I press "Cancel" in the "New planting" dialog
 * Example #3: When I press "Lock it" in the "Lock the shed?" dialog
 * Example #4: When we press "Leave it open" in the "Lock the shed?" dialog
 * Example #5: When I press "Close" in the "New planting" dialog
 */
When(/^(?:I |we )?press "([^"]*)" in the "([^"]*)" dialog$/, async function (button, name) {
  const ref = await h.resolve(this, 'dialog', name);
  const s = await h.call(this, 'state', 'dialog', ref);
  if (!s.shown) throw h.failure(this.page, `Could not press "${button}" in the "${name}" dialog: ${describe(s)}.`, { hint: `open it first: When I open the "${name}" dialog` });
  await h.clickNamed(this, button, ref, `the "${button}" button of the "${name}" dialog`);
  await h.poll(this, (lib, a) => { const t = lib.state('dialog', a.ref); return { done: !t.moving }; }, { ref }, h.budget(this));
});

/**
 * Choose an item of a drop-down menu, named by its text: the menu is opened first when it is not shown, then the
 * item clicked. A disabled item (menu-disabled, disabled or aria-disabled="true") is not clicked: the step fails,
 * as a person could not choose it.
 *
 * Example #1: When I choose "Summer" from the "Season" drop-down menu
 * Example #2: When I choose "Spring" from the "Season" drop-down menu
 * Example #3: When we choose "Summer" in the "Season" drop-down menu
 * Example #4: When I choose "summer" from the "Season" drop-down menu
 * Example #5: When I choose "Spring" from the "Season" dropdown menu
 */
When(/^(?:I |we )?choose "([^"]*)" (?:from|in) the "([^"]*)" drop-?down menu$/, async function (item, name) {
  const ref = await h.resolve(this, 'drop-down menu', name);
  if (!(await h.call(this, 'state', 'drop-down menu', ref)).shown) {
    const opener = await h.call(this, 'opener', 'drop-down menu', ref);
    if (opener) await h.clickRef(this, opener, `the button of the "${name}" drop-down menu`);
    await waitShown(this, 'drop-down menu', ref, true);
  }
  const items = await h.call(this, 'menuItems', ref);
  const hit = await h.call(this, 'pick', items, item);
  if (!hit) throw h.failure(this.page, `Expected an item "${item}" in the "${name}" drop-down menu, but there is none.`, { found: `its items: ${h.listed(items.map((i) => i.names[0]))}`, hint: 'an item is named by its text.' });
  if (hit.disabled) throw h.failure(this.page, `Could not choose "${item}" from the "${name}" drop-down menu: the item is disabled.`, { hint: `check it with: Then "${item}" should be disabled in the "${name}" drop-down menu` });
  await h.clickRef(this, hit.ref, `the item "${item}" of the "${name}" drop-down menu`);
  await h.poll(this, (lib, a) => { const t = lib.state('drop-down menu', a.ref); return { done: !t.moving }; }, { ref }, h.budget(this));
});

/**
 * An item of a drop-down menu is active (menu-active, or active on 4) or disabled (menu-disabled or disabled, or
 * aria-disabled="true"); with "not", it is not. The menu need not be open.
 *
 * Example #1: Then "Spring" should be active in the "Season" drop-down menu
 * Example #2: Then "Summer" should not be active in the "Season" drop-down menu
 * Example #3: Then "Winter" should be disabled in the "Season" drop-down menu
 * Example #4: Then "Summer" should not be disabled in the "Season" drop-down menu
 * Example #5: Then "Summer" should be active in the "Season" dropdown menu
 */
Then(/^"([^"]*)" should( not)? be (active|disabled) in the "([^"]*)" drop-?down menu$/, async function (item, not, wanted, name) {
  const ref = await h.resolve(this, 'drop-down menu', name);
  const result = await h.poll(this, (lib, a) => { const items = lib.menuItems(a.ref); const hit = lib.pick(items, a.item); return { done: !!hit && hit[a.wanted] === !a.not, hit, items: items.map((i) => i.names[0]) }; }, { ref, item, wanted, not: !!not }, h.budget(this));
  if (result.done) return;
  if (!result.hit) throw h.failure(this.page, `Expected an item "${item}" in the "${name}" drop-down menu, but there is none.`, { found: `its items: ${h.listed(result.items)}`, hint: 'an item is named by its text.' });
  throw h.failure(this.page, `Expected "${item}" ${not ? 'not ' : ''}to be ${wanted} in the "${name}" drop-down menu, but it is ${result.hit[wanted] ? '' : 'not '}${wanted}.`, {
    hint: wanted === 'active' ? 'an active item has the class menu-active (active on daisyUI 4).' : 'a disabled item\'s <li> has the class menu-disabled (disabled on 4), or its link aria-disabled="true".',
  });
});

/**
 * No dialog, side panel or drop-down menu is shown on the page.
 *
 * Example #1: Then no dialog should be shown
 * Example #2: Then no side panel should be shown
 * Example #3: Then no drop-down menu should be shown
 * Example #4: And no dialog should be shown
 * Example #5: Then no dropdown menu should be shown
 */
Then(/^no (dialog|side panel|drop-?down menu) should be shown$/, async function (word) {
  const kind = h.kindOf(word);
  const result = await h.poll(this, (lib, a) => {
    const items = a.kind === 'dialog' ? lib.dialogs() : a.kind === 'side panel' ? lib.sidePanels() : lib.dropdowns();
    const shown = items.filter((i) => lib.state(a.kind, i.ref).shown).map((i) => i.names[0] || '(unnamed)');
    return { done: shown.length === 0, shown };
  }, { kind }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected no ${kind} to be shown, but ${h.listed(result.shown)} ${result.shown.length > 1 ? 'are' : 'is'}.`, { hint: `close it first: When I close the "${result.shown[0]}" ${kind}` });
});
