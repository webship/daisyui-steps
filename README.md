<p align="center"><img src="https://raw.githubusercontent.com/webship/daisyui-steps/2.0.x/assets/logo.svg" alt="daisyUI logo" width="96"></p>

# daisyui-steps

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/daisyui-steps) · [GitHub](https://github.com/webship/daisyui-steps) · [Issues](https://github.com/webship/daisyui-steps/issues) · [Releases](https://github.com/webship/daisyui-steps/releases) · [Docs](https://webship.co/docs/webship-js/2.0.x/daisyui-step-definitions) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for the components of any site that uses daisyUI,
for [webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser
automation harness built on Playwright and Cucumber-js.

`@webship-js/daisyui-steps` works on any site whose styles are built with
daisyUI 5, and on 4 wherever the same step holds: dialogs (its modal, a
`<dialog>`), side panels (its drawer), drop-down menus (its dropdown, a
`<details>`), panels and accordions (its collapse), tabs, alerts, the states of
form fields, loading spinners, progress bars and themes.

daisyUI is a Tailwind CSS plugin of component classes: it ships no JavaScript.
Its interactive parts are built on the browser's own controls: a `<dialog>`
opened with `showModal()`, a checkbox for the drawer and a collapse, radios
for an accordion and for tabs, a `<details>` for a drop-down menu, a theme
controller (a radio or checkbox) or `data-theme` for a theme. So the steps
drive those controls the way a person does and read their state (the dialog
open, the checkbox checked, the details open) together with what daisyUI draws
for it, and wait for its transitions to end. A closed collapse keeps its body
at a height of 0 (visible but empty on 5, hidden on 4): the steps read what a
person sees, a visible area with readable text, the same on both. No step
sleeps for a fixed time.

No step phrase names the framework: a scenario reads `When I open the "New
planting" dialog`, `When I expand the "Compost" panel` and `When I switch the
theme to "Dark"`.

CI serves the pack's demo site (`demo-site/`, pages with daisyUI's own built
style sheet, no Tailwind build at run time) with DDEV on the runner and runs
the whole suite against its daisyUI 5 pages twice, the assertions that must
fail and a contrast check, then the same against its 4 pages; see
[`.github/workflows/test.yml`](.github/workflows/test.yml).

## The versions

The latest daisyUI is 5.8.3. The pack runs on it, and on 4.12.24 too: daisyUI 4
was the line from November 2023 to February 2025, and daisyUI 5 needs Tailwind
CSS 4, so the many sites still built with Tailwind CSS 3 run daisyUI 4. The demo
serves both: 5.8.3 at its root, 4.12.24 under `/4/`. Both ship a ready-built
style sheet (`daisyui.css` and `themes.css` on 5, `dist/full.css` on 4), which
the demo vendors as it is: no network and no Tailwind build at run time. Those
style sheets carry daisyUI's components and themes, not Tailwind's layout
utilities, so the demo's own `css/demo.css` holds the few lines of layout its
pages need.

## Phrases shared with the other component packs

This pack speaks the same phrases as the packs for Bootstrap, UIkit, Bulma,
Material UI and Headless UI (`When I open the "..." dialog`, `When I expand the
"..." panel`, `Then the "..." tab should be active`, `Then I should see a success
alert "..."` ...): a feature written for a dialog reads the same whatever draws
it. So **a project loads only one of these packs**, the one of the framework
its site uses; two of them in the same `cucumber.js` make those steps
ambiguous. The pack goes beside the platform's own (the Drupal, WordPress,
Laravel ... step packs): none of its phrases is shared with them.

23 of its 25 steps are of that shared family; the other two are daisyUI's own,
in neutral words that match no other pack's: `When I switch the theme to
"..."` and `Then the theme should be "..."`.

### Not in this pack

Some steps of the family are left out, because daisyUI's components do not do
what they check. A project moving from the Bootstrap pack meets these:

| Left out | Why |
| --- | --- |
| `When I press Escape in the "..." drop-down menu`, `... side panel` | A `<details>` menu and a checkbox drawer do not close on Escape (a `<dialog>` does: that step is here). |
| `When I click outside the "..." drop-down menu` | A `<details>` menu stays open on a click outside; it closes with its summary or a choice the page answers to. |
| `When I dismiss the alert "..."`, `Then the alert "..." should be dismissible` | daisyUI's alerts have no close button of their own. |
| The navigation bar's toggle, notifications that hide by themselves, carousels, tooltips, popovers, badges, list items | daisyUI's navbar has no toggle (a drawer does that), and the others have no state a script sets. |
| `Then the page should use the components script` | daisyUI has no script. |

## From nothing to a green run

What the machine needs: git, Node.js 24 or later with npm, and Docker with
[DDEV](https://ddev.com) for the demo site (or no container at all: `npx
http-server` serves the same pages).

**1. A site.** Any site built with daisyUI works (step 5 points the suite at
it). To start, use the demo site of this repository. Start it with DDEV:

```bash
git clone https://github.com/webship/daisyui-steps.git
cd daisyui-steps/demo-site
ddev start
```

The site answers at `http://daisyui-steps-demo.ddev.site`. Without DDEV, from
the `daisyui-steps` folder, `npx --yes http-server@14.1.1 demo-site -p 8080 -s`
serves it at `http://127.0.0.1:8080`.

In the [Webship Workspace](https://github.com/webship/workspace), its daisyUI
plugin serves the same demo site in a container instead, in a sites folder of
the workspace (`dev/` here; `test/`, `sandboxes/` and `demos/` work the same),
on DDEV or with `--runtime docker`, `podman` or `kubernetes`:

```bash
bash core/scripts/plugins.sh --require daisyui --with-needs
bash core/scripts/plugins.sh --activate daisyui --with-needs
bash core/scripts/plugins.sh --install daisyui
bash dev/cmd-daisyui-project.sh daisysite --install
```

That site answers at `https://daisysite.ddev.site` (`--daisyui 4` serves the 4
pages there instead). Neither site has accounts: the steps need none.

**2. A test project**, in another folder:

```bash
mkdir daisyui-tests && cd daisyui-tests
npm init -y
npm install --save-dev webship-js @webship-js/daisyui-steps
npx init-webship-js
```

**3. `cucumber.js`.** Replace the file with the wiring of the pack:

```javascript
module.exports = {
  default: {
    requireModule: ['tsx/cjs'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',
      'node_modules/@webship-js/daisyui-steps/tests/step-definitions/*.js',
      'tests/step-definitions/**/*.js',
    ],
    paths: ['tests/features/**/*.feature'],
    // Work in progress, the assertions that must fail, and the scenarios of the 4 pages only
    // stay out of a normal run (for the 4 pages: 'not @wip and not @must-fail and not @daisy5').
    tags: 'not @wip and not @must-fail and not @daisy4',
    format: ['@cucumber/pretty-formatter', 'json:tests/reports/cucumber_report.json'],
    worldParameters: {
      launchUrl: process.env.LAUNCH_URL || 'http://daisyui-steps-demo.ddev.site',
      javascript: { mode: 'warn', levels: ['error'] },
      minWaitTime: { page: 3000, before_scenario: 0, after_scenario: 0, before_step: 0, after_step: 0 },
    },
  },
};
```

**4. A first feature**, `tests/features/first-run.feature`:

```gherkin
Feature: First run
  Scenario: A dialog opens, shows its text and closes
    Given I am on "/dialogs.html"
    When I open the "New planting" dialog
    Then the "New planting" dialog should show "Tulips in the north bed"
    When I close the "New planting" dialog
    Then no dialog should be shown

  Scenario: The dark theme
    Given I am on "/themes.html"
    When I switch the theme to "Dark"
    Then the theme should be "dark"
```

**5. Run it.** Set `LAUNCH_URL` to the address of the site:

```bash
LAUNCH_URL=http://daisyui-steps-demo.ddev.site npm test
```

From there, copy the features of [`tests/features/`](tests/features/) (they
also ship in the package): together they use every step of the pack.

### On a site of your own

The steps read daisyUI's standard markup, so the features of your site name its
own components: the headings of its dialogs, the summaries of its menus, the
titles of its panels, the labels of its tabs.

In the Webship Workspace, any project with a testing setup takes the pack
beside its platform's own:

```bash
bash dev/cmd-tools-testing.sh mysite --add-steps daisyui
```

### What the suite tests

The features of this repository run every step of the pack against the demo
site, in CI on every change: dialogs (opened with their button or by another
step, closed with their ✕, a button of their form, Escape and a click on their
backdrop, a dialog without a backdrop that stays on a click outside), a side
panel (opened with its label, closed with its overlay and a click beside it),
a drop-down menu (opened and closed with its summary, a choice that changes the
page, active and disabled items), panels and an accordion, tabs, alerts of each
colour, valid and invalid fields, a spinner and a progress bar during an
upload, themes (light, dark, another light theme) and an accessibility audit.
The 4 lane runs the same features against the 4 pages. `npm run test:contrast`
checks that the navigation bar, the buttons, the cards, the alerts and the
fields stay at 4.5:1 or more in the light and the dark theme.

## Requirements

- Node.js 24 or later
- A webship-js 2.0 test project (webship-js 2.0.20 or later)
- A site built with daisyUI 5 (or 4)

## Install

```bash
npm install --save-dev webship-js @webship-js/daisyui-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the [`@webship.co/workspace-daisyui`](https://webship.co/docs/webship-workspace/1.0.x/plugins/daisyui) plugin builds a site and wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-daisyui#install).

## Users and roles

None: the sites this covers have no sign-in, so no account is needed.

## Test users

None. The demo site is static and has no sign-in; the steps need no account on
any site (log in with your platform's own step pack when a page needs it).

```json
{}
```

## What is included

| File | Steps | Covers |
| --- | --- | --- |
| `daisyui-overlays.steps.js` | 10 | Dialogs, side panels and drop-down menus: open (with their own control or a named button), close, Escape (a dialog), a click outside (a dialog, a side panel), shown or not, what they show, a button pressed in a dialog, an item chosen from a menu, the active and disabled items of a menu, none of a kind shown. |
| `daisyui-disclosure.steps.js` | 5 | Panels and accordions (expand, collapse, their state, what they show; and the panel of a tab), tabs (switch to one, active or not). |
| `daisyui-feedback.steps.js` | 8 | Alerts (of a colour), a field shown as valid or invalid, the line under it, how many fields are invalid, loading spinners (shown, gone), progress bars (at a value, reaching one). |
| `daisyui-theme.steps.js` | 2 | The theme: switch it with a theme controller, the theme the page is drawn in (with its colours). |
| `daisyui-helpers.js` | | Shared plumbing for the files above and for your own steps: the wait budgets, the poll on the page, the page side (finding a component by the name a person reads and reading its state), clicks, the failure messages. It registers no step. |

## How the steps find things and wait

- **By what a person reads.** A dialog by its `aria-labelledby`, its
  `aria-label` or the heading of its `.modal-box`; a side panel by the
  `aria-label` of its `.drawer-side` or its toggle, or the title of its menu; a
  drop-down menu by the text of its `<summary>`; a panel by its
  `.collapse-title`; a tab by its `aria-label` (a radio tab) or its text; an
  alert by a part of its text; a field by its label; a theme controller by its
  `aria-label`, its label or its value. A name matches exactly, then without
  regard to case, then by its start.
- **On the native control and what is drawn.** A dialog is shown when its
  `<dialog>` is open and its box drawn; a side panel when its checkbox is
  checked and the panel is in the window; a drop-down menu when its `<details>`
  is open and its menu drawn and seen (a closed `<details>` draws nothing,
  whatever its menu's style says); a panel is expanded when its body has a
  visible area and readable text; a tab is active when its radio is checked.
- **As a person does.** daisyUI lays an invisible checkbox or radio over a
  panel's title, and a person's click lands on it: the steps click that
  control. A side panel closes with its overlay, as a person would.
- **The theme is what a person sees.** A theme controller applies its theme
  with CSS (`:has()`), leaving `data-theme` as it was: `Then the theme should be
  "dark"` reads the checked controller (else `data-theme`) and checks the page's
  background agrees with the theme's colour scheme; `When I switch the theme to
  "..."` waits for the background to change.
- **No fixed sleeps.** A step waits at most `minWaitTime.page` (at least 10
  seconds); a spinner and a progress bar at most 30. The page is looked at every
  50 milliseconds from Node.js, never with a timer of the page.
- **Failures say what was found.** `Expected the "Compost" panel to be
  expanded, but it is collapsed (its control off).` with a hint on where to look.

## Steps

One example of each step; the JSDoc block above each definition holds five.

### `daisyui-overlays.steps.js` (10)

- `When I open the "New planting" dialog`
- `When I close the "Garden tools" side panel`
- `When I press Escape in the "New planting" dialog`
- `When I click outside the "Lock the shed?" dialog`
- `Then the "Season" drop-down menu should not be shown`
- `Then the "New planting" dialog should show "Tulips in the north bed"`
- `When I press "Save planting" in the "New planting" dialog`
- `When I choose "Summer" from the "Season" drop-down menu`
- `Then "Winter" should be disabled in the "Season" drop-down menu`
- `Then no side panel should be shown`

### `daisyui-disclosure.steps.js` (5)

- `When I expand the "Compost" panel`
- `Then the "When do we meet?" panel should be collapsed`
- `Then the "South bed" tab should show "Tomatoes and basil."`
- `When I switch to the "South bed" tab`
- `Then the "North bed" tab should be active`

### `daisyui-feedback.steps.js` (8)

- `Then I should see a success alert "The rain barrel is full."`
- `Then the "Email" field should be shown as invalid`
- `Then the "Email" field should show the message "This email is not valid."`
- `Then 1 field should be shown as invalid`
- `Then I should see a loading spinner`
- `When I wait for the loading spinner to disappear`
- `Then the "Upload" progress bar should be at 0%`
- `Then the "Upload" progress bar should reach 100%`

### `daisyui-theme.steps.js` (2)

- `When I switch the theme to "Dark"`
- `Then the theme should be "dark"`

## Testing this package

```bash
npm install
npm run demo:serve &       # the demo site at http://127.0.0.1:8080 (or: cd demo-site && ddev start)
npm run test:examples      # the examples and the features against the step patterns
npm run test:paths         # a feature or a scenario named on the command line runs alone
npx cucumber-js --dry-run  # no undefined and no ambiguous step
LAUNCH_URL=http://127.0.0.1:8080 npm test              # the suite, against the 5 pages
LAUNCH_URL=http://127.0.0.1:8080 npm run test:v4       # the suite, against the 4 pages
LAUNCH_URL=http://127.0.0.1:8080 npm run test:must-fail   # assertions that must fail, each with its message
LAUNCH_URL=http://127.0.0.1:8080 npm run test:contrast    # readable in the light and the dark theme
```

`tests/must-fail/` holds scenarios that assert something that is not true on the
demo site; `npm run test:must-fail` checks that each one fails at its last step,
with the message it announces and a hint. `MUST_FAIL_TAGS="@must-fail and not
@daisy5"` runs them against the 4 pages.

## The demo site

[`demo-site/`](demo-site/) is a set of static pages, one per component, with
made-up notes of a made-up garden club: the markup of daisyUI's documentation
for each component, with texts of its own. It uses no icon font and loads
nothing from another site. Its fields' help lines and its first button use
daisyUI's neutral colours rather than `text-success`, `text-error` and
`btn-primary`, whose default shades fall under 4.5:1 there (the contrast check
measured 2.0:1 to 3.1:1 for the help lines on white, and 4.1:1 for a primary
button in daisyUI 5's dark theme).

- daisyUI is released under the
  [MIT licence](https://github.com/saadeghi/daisyui/blob/master/LICENSE),
  copyright Pouya Saadeghi; its built style sheets (5.8.3 in
  `demo-site/vendor/`, 4.12.24 in `demo-site/4/vendor/`) are in this repository
  with their `LICENSE` beside them.

## How the steps were written

Every component a step touches was opened in a real browser first, on both
versions, and its native control, its drawn state and its transitions were read
before and after each action. The steps were written from that, and are proven
on daisyUI 5.8.3 and 4.12.24 (the demo site), in English, with Chromium.

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## License

MIT

## Logo

The daisyUI logo in this README comes from Simple Icons 16.37.0, filled with the colour the set lists for the brand; the set is CC0-1.0. The daisyUI name and logo are their owner's; this pack is not affiliated with or endorsed by them.
