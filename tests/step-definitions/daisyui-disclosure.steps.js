'use strict';

// What a page shows and hides in place: panels and accordions (daisyUI's collapse, a checkbox or a radio, or a
// <details>) and tabs (its radio tabs, or links with tab-active). A closed collapse keeps its body at a height of 0
// (visible but empty on daisyUI 5, hidden on 4): the steps read what a person sees, a visible area with readable text,
// the same on both.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./daisyui-helpers');

const PANEL_HINT = 'a panel is a daisyUI .collapse, named by its .collapse-title (or its input\'s aria-label).';
const TAB_HINT = 'a tab is an item of a daisyUI .tabs: a radio input.tab named by its aria-label, or a link or button .tab named by its text.';

async function panelTo(world, ref, want) {
  return h.poll(world, (lib, a) => { const s = lib.panelState(a.ref); return { done: s.shown === a.want && !s.moving, state: s }; }, { ref, want }, h.budget(world));
}

function describePanel(s) {
  return `it is ${s.shown ? 'expanded' : 'collapsed'} (its control ${s.open ? 'on' : 'off'})`;
}

/**
 * Expand or collapse a panel, named by its title, with a click where a person clicks it (on daisyUI, the invisible
 * checkbox or radio over the title), and wait until its body is shown with its text (or has no visible area left)
 * and stopped moving. An accordion item (a radio) cannot be collapsed by a click on itself: the step fails, saying
 * to open another item instead. A panel already in that state is left as it is.
 *
 * Example #1: When I expand the "Compost" panel
 * Example #2: When I collapse the "Compost" panel
 * Example #3: When I expand the "Where are the seeds?" panel
 * Example #4: When we expand the "When do we meet?" panel
 * Example #5: When I expand the "compost" panel
 */
When(/^(?:I |we )?(expand|collapse) the "([^"]*)" panel$/, async function (action, name) {
  const want = action === 'expand';
  const ref = await h.resolveIn(this, 'panels', name, 'panel', PANEL_HINT);
  const first = await h.poll(this, (lib, a) => { const s = lib.panelState(a.ref); return { done: !s.moving, state: s }; }, { ref }, h.budget(this));
  const s = first.state || {};
  if (s.shown === want) return;
  if (!want && s.kind === 'radio') {
    throw h.failure(this.page, `Could not collapse the "${name}" panel: it is an item of an accordion (a radio), which closes when another item opens.`, { hint: 'expand another item of the accordion instead.' });
  }
  await h.clickRef(this, s.control, `the "${name}" panel`);
  const result = await panelTo(this, ref, want);
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" panel to be ${want ? 'expanded' : 'collapsed'} after it was clicked, but ${describePanel(result.state || {})}.`, {
    hint: 'a daisyUI collapse opens with its checkbox (or radio, or <details>) and needs no script: check the input is the first child of the .collapse.',
  });
});

/**
 * A panel is expanded (its body shown, with a visible area and readable text) or collapsed (no visible area left),
 * at rest. The same on both versions.
 *
 * Example #1: Then the "Compost" panel should be expanded
 * Example #2: Then the "Compost" panel should be collapsed
 * Example #3: Then the "When do we meet?" panel should be expanded
 * Example #4: And the "Where are the seeds?" panel should be collapsed
 * Example #5: But the "When do we meet?" panel should be collapsed
 */
Then(/^the "([^"]*)" panel should be (expanded|collapsed)$/, async function (name, wanted) {
  const ref = await h.resolveIn(this, 'panels', name, 'panel', PANEL_HINT);
  const result = await panelTo(this, ref, wanted === 'expanded');
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" panel to be ${wanted}, but ${describePanel(result.state || {})}.`, {
    hint: `${wanted === 'expanded' ? 'expand' : 'collapse'} it first: When I ${wanted === 'expanded' ? 'expand' : 'collapse'} the "${name}" panel`,
  });
});

/**
 * An expanded panel, or the panel of a tab, shows a text (a part of its visible text); with "not", does not (a
 * collapsed panel and a hidden tab panel show nothing).
 *
 * Example #1: Then the "Compost" panel should show "Turn the heap every two weeks."
 * Example #2: Then the "Compost" panel should not show "Turn the heap"
 * Example #3: Then the "South bed" tab should show "Tomatoes and basil."
 * Example #4: Then the "North bed" tab should not show "Tulips"
 * Example #5: And the "When do we meet?" panel should show "first Saturday"
 */
Then(/^the "([^"]*)" (panel|tab) should( not)? show "([^"]*)"$/, async function (name, word, not, wanted) {
  if (word === 'panel') {
    const ref = await h.resolveIn(this, 'panels', name, 'panel', PANEL_HINT);
    const result = await h.poll(this, (lib, a) => { const s = lib.panelState(a.ref); const has = s.shown && lib.lower(s.text).includes(lib.lower(a.wanted)); return { done: (a.not ? !has : has) && !s.moving, state: s }; }, { ref, wanted, not: !!not }, h.budget(this));
    if (result.done) return;
    const s = result.state || {};
    throw h.failure(this.page, `Expected the "${name}" panel ${not ? 'not ' : ''}to show "${wanted}", but ${!s.shown ? 'it is collapsed' : (not ? 'it does' : 'it does not')}.`, {
      found: s.shown ? `it reads "${h.excerpt(s.text, 120)}"` : undefined,
      hint: s.shown ? 'the text is a part of what the panel shows.' : `expand it first: When I expand the "${name}" panel`,
    });
  }
  const ref = await h.resolveIn(this, 'tabs', name, 'tab', TAB_HINT);
  const result = await h.poll(this, (lib, a) => { const s = lib.tabState(a.ref); const has = s.panelShown && lib.lower(s.panelText).includes(lib.lower(a.wanted)); return { done: a.not ? !has : has, state: s }; }, { ref, wanted, not: !!not }, h.budget(this));
  if (result.done) return;
  const s = result.state || {};
  throw h.failure(this.page, `Expected the panel of the "${name}" tab ${not ? 'not ' : ''}to show "${wanted}", but ${!s.panel ? 'the tab has no panel' : !s.panelShown ? 'its panel is hidden' : (not ? 'it does' : 'it does not')}.`, {
    found: s.panelShown ? `its panel reads "${h.excerpt(s.panelText, 120)}"` : undefined,
    hint: !s.panel ? 'the panel of a radio tab is the .tab-content right after it.' : `switch to it first: When I switch to the "${name}" tab`,
  });
});

/**
 * Switch to a tab, named by its label: click it (a radio input.tab, or a link or button .tab) and wait until it is
 * the active one (checked, or tab-active) and its panel, when it has one, is shown.
 *
 * Example #1: When I switch to the "South bed" tab
 * Example #2: When I switch to the "Herb spiral" tab
 * Example #3: When I switch to the "North bed" tab
 * Example #4: When we switch to the "South bed" tab
 * Example #5: When I switch to the "south bed" tab
 */
When(/^(?:I |we )?switch to the "([^"]*)" tab$/, async function (name) {
  const ref = await h.resolveIn(this, 'tabs', name, 'tab', TAB_HINT);
  await h.clickRef(this, ref, `the "${name}" tab`);
  const result = await h.poll(this, (lib, a) => { const s = lib.tabState(a.ref); return { done: s.active && (!s.panel || s.panelShown), state: s }; }, { ref }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" tab to be active after it was clicked, but ${result.state.active ? 'its panel is hidden' : 'it is not'}.`, {
    found: `the active tabs: ${h.listed(await h.call(this, 'activeTabs'))}`,
    hint: 'a radio tab is active when it is checked, and daisyUI shows the .tab-content right after it; a link tab needs the page\'s own script to move tab-active.',
  });
});

/**
 * A tab is active (its radio checked, or tab-active), or with "not" is not.
 *
 * Example #1: Then the "North bed" tab should be active
 * Example #2: Then the "South bed" tab should not be active
 * Example #3: Then the "Herb spiral" tab should be active
 * Example #4: And the "North bed" tab should not be active
 * Example #5: Then the "South bed" tab should be active
 */
Then(/^the "([^"]*)" tab should( not)? be active$/, async function (name, not) {
  const ref = await h.resolveIn(this, 'tabs', name, 'tab', TAB_HINT);
  const result = await h.poll(this, (lib, a) => { const s = lib.tabState(a.ref); return { done: s.active === !a.not, state: s }; }, { ref, not: !!not }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the "${name}" tab ${not ? 'not ' : ''}to be active, but it is ${result.state.active ? '' : 'not '}active.`, {
    found: `the active tabs: ${h.listed(await h.call(this, 'activeTabs'))}`,
    hint: not ? 'switch to another tab first.' : `switch to it first: When I switch to the "${name}" tab`,
  });
});
