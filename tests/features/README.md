# Features

Reference features for the demo site of this repository (`demo-site/`, a page for every component, with the markup
of daisyUI's documentation and its own built style sheet). Copy a feature into your project and replace the pages,
names and texts with those of your site: a dialog's heading, a menu's summary, a panel's title, a tab's label.

| Feature | Covers |
| --- | --- |
| `dialogs` | A `<dialog>` opened with its button, by another step or with a named button, closed with its ✕, a button of its form, Escape and a click on its backdrop; a dialog without a backdrop that stays on a click outside. |
| `side-panels` | The drawer opened with its label, closed with its overlay and with a click beside it. |
| `menus` | A `<details>` drop-down menu opened and closed with its summary, a choice that changes the page, active and disabled items. |
| `panels` | A collapse opened and closed, an accordion whose items close each other. |
| `tabs` | Radio tabs and the panel of each, a tab named without regard to case. |
| `alerts` | Alerts of each colour, valid and invalid fields with their lines. |
| `loading` | A spinner and a progress bar during an upload. |
| `themes` | The light, dark and another light theme with a theme controller, and an accessibility audit. |

`@daisy5` marks a scenario that holds on daisyUI 5 only, `@daisy4` one for the 4 pages only; the default run of
`cucumber.js` leaves out `@daisy4`, the 4 lane (`npm run test:v4`) leaves out `@daisy5`. A run leaves the site as it
found it: the demo site is static, and every change a scenario makes lives in its own browser.
