'use strict';

// What a page tells a person: alerts (daisyUI's .alert, of a colour; they have no close button of their own), field
// states (input-success, input-error, and the line under the field), loading spinners (.loading) and progress bars.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./daisyui-helpers');

const kindWord = (word) => (word === 'danger' ? 'error' : word);

function allFound(all) {
  return `the alerts on the page: ${(all || []).map((a) => `${a.kind || 'plain'}: "${h.excerpt(a.text, 70)}"`).join('; ') || '(none)'}`;
}

/**
 * An alert is shown with a text (a part of it, without regard to letter case, white space and the kind of quote
 * marks): a daisyUI .alert, of a colour when one is named (alert-info, alert-success, alert-warning, alert-error; the
 * step takes "danger" for error too). With "not", no such alert is shown. An alert the page adds is waited for.
 *
 * Example #1: Then I should see the alert "The rain barrel is full."
 * Example #2: Then I should see a success alert "The rain barrel is full."
 * Example #3: Then I should see an error alert "The greenhouse heater has stopped."
 * Example #4: Then I should not see the warning alert "The rain barrel"
 * Example #5: Then we should see the info alert "The next work day is on Saturday."
 */
Then(/^(?:I |we )?should( not)? see (?:the|an?) (?:(success|danger|error|warning|info) )?alert "([^"]*)"$/, async function (not, word, text) {
  const kind = word ? kindWord(word) : '';
  const result = await h.poll(this, (lib, a) => { const hits = lib.alerts(a.text, a.kind); return { done: a.not ? hits.length === 0 : hits.length > 0, all: lib.allAlerts() }; }, { text, kind, not: !!not }, h.budget(this));
  if (result.done) return;
  const what = `${kind ? `${kind} ` : ''}alert "${text}"`;
  const article = /^[aeiou]/.test(what) ? 'an' : 'a';
  throw h.failure(this.page, not ? `Expected no ${what}, but it is shown.` : `Expected ${article} ${what}, but there is none.`, {
    found: allFound(result.all),
    hint: 'the text is a part of the alert\'s text; the kind is its colour (its class alert-<kind>).',
  });
});

async function resolveField(world, label) {
  return h.resolveIn(world, 'controls', label, 'field', 'a field is named by its label (a <label for>, aria-labelledby, the label text around it) or its aria-label.');
}

/**
 * A field is shown as valid or invalid: daisyUI's input-success (valid) or input-error (invalid) on its input,
 * select or textarea (aria-invalid="true" counts as invalid). A field with neither is neither.
 *
 * Example #1: Then the "Email" field should be shown as invalid
 * Example #2: Then the "Member" field should be shown as valid
 * Example #3: Then the "email" field should be shown as invalid
 * Example #4: And the "Member" field should be shown as valid
 * Example #5: Then the "Email" field should be shown as invalid
 */
Then(/^the "([^"]*)" field should be shown as (valid|invalid)$/, async function (label, wanted) {
  const ref = await resolveField(this, label);
  const result = await h.poll(this, (lib, a) => { const s = lib.fieldState(a.ref); return { done: s.state === a.wanted, s }; }, { ref, wanted }, h.budget(this));
  if (result.done) return;
  const s = result.s || {};
  throw h.failure(this.page, `Expected the "${label}" field to be shown as ${wanted}, but it is shown as ${s.state === 'neither' ? 'neither valid nor invalid' : s.state}.`, {
    found: `its classes "${s.classes}"`,
    hint: 'daisyUI shows a valid field with input-success (select-, textarea-) and an invalid one with input-error.',
  });
});

/**
 * A field shows a message: the text (a part of it) of a line under it in its field (label-text-alt on 4, the label or
 * fieldset line on 5, a validator hint).
 *
 * Example #1: Then the "Email" field should show the message "This email is not valid."
 * Example #2: Then the "Member" field should show the message "This name is free."
 * Example #3: Then the "Email" field should show the feedback "not valid"
 * Example #4: And the "Member" field should show the message "free"
 * Example #5: Then the "email" field should show the message "This email is not valid."
 */
Then(/^the "([^"]*)" field should show the (?:message|feedback) "([^"]*)"$/, async function (label, text) {
  const ref = await resolveField(this, label);
  const result = await h.poll(this, (lib, a) => { const s = lib.fieldState(a.ref); return { done: s.helps.some((t) => lib.lower(t).includes(lib.lower(a.text))), s }; }, { ref, text }, h.budget(this));
  if (result.done) return;
  const helps = (result.s && result.s.helps) || [];
  throw h.failure(this.page, `Expected the "${label}" field to show the message "${text}", but it shows ${helps.length ? 'another' : 'none'}.`, {
    found: `its lines: ${h.listed(helps)}`, hint: 'the message of a field is a line in the same label, form control or fieldset.',
  });
});

/**
 * A number of fields (or none) are shown as invalid on the page.
 *
 * Example #1: Then 1 field should be shown as invalid
 * Example #2: Then no fields should be shown as invalid
 * Example #3: Then 2 fields should be shown as invalid
 * Example #4: Then no field should be shown as invalid
 * Example #5: And 1 field should be shown as invalid
 */
Then(/^(\d+|no) fields? should be shown as invalid$/, async function (count) {
  const want = count === 'no' ? 0 : Number(count);
  const result = await h.poll(this, (lib, a) => { const f = lib.invalidFields(); return { done: f.length === a.want, f }; }, { want }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected ${want === 0 ? 'no' : want} field${want === 1 ? '' : 's'} to be shown as invalid, but ${result.f.length} ${result.f.length === 1 ? 'is' : 'are'}.`, {
    found: `the invalid fields: ${h.listed(result.f)}`, hint: 'an invalid field has input-error (or aria-invalid="true").',
  });
});

/**
 * Something is loading (with "not": nothing is): a daisyUI .loading (spinner, dots, ring ...) drawn on the page.
 * Web-first: the step waits for one to appear (with "not", for all to go), up to the pack's budget.
 *
 * Example #1: Then I should see a loading spinner
 * Example #2: Then I should not see a loading spinner
 * Example #3: Then we should see a loading spinner
 * Example #4: And I should see a loading spinner
 * Example #5: Then we should not see a loading spinner
 */
Then(/^(?:I |we )?should( not)? see a loading spinner$/, async function (not) {
  const result = await h.poll(this, (lib, a) => { const s = lib.spinners(); return { done: a.not ? s.length === 0 : s.length > 0, s }; }, { not: !!not }, h.budget(this));
  if (result.done) return;
  throw h.failure(this.page, not ? `Expected no loading spinner, but ${h.listed(result.s)} ${result.s.length > 1 ? 'are' : 'is'} loading.` : 'Expected a loading spinner, but nothing is loading.', {
    hint: not ? 'wait for it first: When I wait for the loading spinner to disappear' : 'a loading spinner is a daisyUI .loading element.',
  });
});

/**
 * Wait until no loading spinner is drawn, for at most 30 seconds.
 *
 * Example #1: When I wait for the loading spinner to disappear
 * Example #2: When I wait for the loading spinners to disappear
 * Example #3: When we wait for the loading spinner to disappear
 * Example #4: And I wait for the loading spinner to disappear
 * Example #5: When we wait for the loading spinners to disappear
 */
When(/^(?:I |we )?wait for the loading spinners? to disappear$/, async function () {
  const result = await h.poll(this, (lib) => { const s = lib.spinners(); return { done: s.length === 0, s }; }, null, h.longBudget(this));
  if (result.done) return;
  throw h.failure(this.page, `Expected the loading spinners to disappear, but ${h.listed(result.s)} ${result.s.length > 1 ? 'are' : 'is'} still loading.`, { hint: 'the page\'s own script takes the .loading element away when the work is done.' });
});

async function barAt(world, name, value, timeout, reach) {
  const found = await h.poll(world, (lib, a) => { const bars = lib.progressBars(); const hit = a.name ? lib.pick(bars, a.name) : bars[0]; return { done: !!hit, ref: hit ? hit.ref : 0, names: bars.map((b) => b.names[0] || '(unnamed)') }; }, { name: name || '' }, h.budget(world));
  if (!found.ref) throw h.failure(world.page, `Expected ${name ? `a progress bar "${name}"` : 'a progress bar'} on the page, but there is none.`, { found: `the progress bars on the page: ${h.listed(found.names)}`, hint: 'a progress bar is a <progress> (daisyUI\'s .progress), named by its aria-label, its label or its id.' });
  const want = Number(value);
  const result = await h.poll(world, (lib, a) => { const bar = lib.progressBars().find((b) => b.ref === a.ref); const p = bar ? bar.percent : null; return { done: p !== null && (a.reach ? p >= a.want - 0.5 : Math.abs(p - a.want) < 0.5), p }; }, { ref: found.ref, want, reach }, timeout);
  if (result.done) return;
  const what = name ? `the "${name}" progress bar` : 'the progress bar';
  throw h.failure(world.page, `Expected ${what} to ${reach ? 'reach' : 'be at'} ${value}%, but it is ${result.p === null || result.p === undefined ? 'indeterminate (no value)' : `at ${Math.round(result.p * 10) / 10}%`}.`, { hint: 'the value is the bar\'s value over its max (a <progress> without a value is indeterminate).' });
}

/**
 * A progress bar is at a value now (its value over its max, in percent). Without a name, the first one.
 *
 * Example #1: Then the progress bar should be at 0%
 * Example #2: Then the "Upload" progress bar should be at 100%
 * Example #3: Then the "Upload" progress bar should be at 0%
 * Example #4: Then the progress bar should be at 100%
 * Example #5: Then the "upload" progress bar should be at 0%
 */
Then(/^the (?:"([^"]*)" )?progress bar should be at (\d+(?:\.\d+)?)%$/, async function (name, value) {
  await barAt(this, name, value, h.budget(this), false);
});

/**
 * A progress bar reaches a value (that value or more), waiting for at most 30 seconds. Without a name, the first one.
 *
 * Example #1: Then the progress bar should reach 100%
 * Example #2: Then the "Upload" progress bar should reach 100%
 * Example #3: Then the "Upload" progress bar should reach 60%
 * Example #4: And the progress bar should reach 100%
 * Example #5: Then the "upload" progress bar should reach 100%
 */
Then(/^the (?:"([^"]*)" )?progress bar should reach (\d+(?:\.\d+)?)%$/, async function (name, value) {
  await barAt(this, name, value, h.longBudget(this), true);
});
