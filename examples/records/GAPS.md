# Gap map: the records app on sokkel-ui

This file gives what is necessary to convert the records app to the library, screen by screen. The
records app is a data-entry front end:

- It serves forms, and files what is filled in as responses, with a receipt for each.
- It forwards the responses to an upstream register, and reads the register's people back.
- It shows the places from which a record may come, on a tree and a map.

Its screens were compared with the parts of the library. They were then built again, in the neutral world
of Tidevann, as this example (`examples/records`). The example has the same kinds of screen, built only
from the public parts of the packages.

These words are used here for what the app has:

- **The register** is the upstream system to which responses are forwarded.
- **Periodic report**, **single event**, **registration** and **follow-up** are the four kinds of form.
- **People** are the tracked people of the register (households in the example).
- **Places** are its hierarchy of places.
- A **receipt** is a stored response.

**Covered** means that a library part draws it today, and the app only maps its data onto the part.
**Partly** says what is missing. **Not covered** has no part yet.

## Library work still left, in order

1. **Resizable sheets.** Done: `DetailSheet` and `SourceSheet` drag from their left edge, from 384 px to
   most of the window. They keep their width as panels do (`defaultSize`, `size` with `onSizeChange`,
   `resizable={false}`). The example keeps the width of each sheet with `useStored`.
2. **Repeating answers.** Done: `RepeatedGroup` with `useRepeated` draws a question that is answered more
   than once. It has a row of its control for each answer, with Remove, and it has Add. The bottle
   numbers of the water sample use it.
3. **Examples in tabs beside an editor, and a side rail that folds.** The expressions page keeps a rail
   of runnable examples. They are grouped under headings, in tabs for each language. The rail folds to a
   strip with its name written down it, as the presets of the playground do. Neither the grouped list in
   tabs nor a rail that folds to a strip is a part (`Split` and `Inspector` hold a fixed side).

    **Closed:** `FoldingRail` sets a rail beside the main content. The rail resizes from its inner edge
    and folds to a strip with its name written down it (under the content in a narrow container).
    `ExampleList` lists runnable examples under headings, in tabs for each language with `tabs`. The
    example has no expressions page. The presets of its playground use both (item 6).

4. **Two themes by their look.** The app offers seven themes. Five match those of the library (its
   default is tidevann, then indigo, paper, contrast and terminal). The other two are a steel-blue chrome
   over the familiar gray, and a warm white with an ember accent used only where the app acts. Add them
   to `tokens.json`, named for how they look (such as `steel` and `ember`).

    **Closed:** the themes `steel` and `ember`, light and dark, each with its line in `ThemePicker`. The
    example loads and offers its seven.

5. **A row's own detail in `DataTable`.** Closed: `detail` draws a row's own free-form detail under the
   row when it is open. It uses the same control, keys and `expanded` as a branch. The server page opens
   a kind of record into its search parameters, each with its type and what it does.
6. **`ApiPlayground`, the rest.** The parts asked for were:
    - an actions slot after Copy as curl (the app's Open in a new tab);
    - the body in `CodeEditor` with JSON colors in place of a text area;
    - parameter names completed from the hints;
    - a presets side that folds and resizes.

    **Closed:** `ApiPlayground` does these things:
    - It takes `actions` after Copy as curl (a node, or a function of the request and its address).
    - It edits the body as JSON in `CodeEditor`. This loads when a person chooses a method that sends a
      body. An app installs CodeMirror.
    - It completes the name of a parameter from `paramHints`.
    - It keeps its presets in a `FoldingRail` (`presetsRail`) that holds an `ExampleList`.

    The example keeps the width and fold of the rail. It leaves Open in a new tab out, because its server
    is simulated.

7. **The entry grid, the rest.** Closed: the `band` of a `DataTable` column draws band heads over the
   cells of the cut. From five cells up, this is by its smaller category. It also names a stacked line by
   band and header. A list with a `search` or `toolbar` keeps its bar. The count grid sets its questions
   in rows or columns (`Segmented`, kept with `useStored`). A run of eight lines or more has a search and
   Unfilled only (`SearchField`, `Toggle`).
8. **`TreeSelect` scopes.** Closed: `unavailable` draws a place outside the assignment of a form as shut,
   with its reason. The stock form is filed for each region, so its sites and country say so. `optional`
   starts the list with a Clear row.
9. **Counts beside a bar.** Closed: the `note` of a `BarList` item comes after its share. Thus the
   translations of the health page read "1,740 of 2,866 strings" beside each bar.
10. **The palette's foot and rows, the rest.** The verb of the foot follows the chosen row (Open, Switch,
    Run), where `paletteFoot` says Open. A row ends with its kind (Page, Form, Receipt) where its group
    does not already say it.

    **Closed:** `verb` on a palette row or its group sets the word of the foot for the chosen row
    (`appearanceCommands` says Switch). `kind` on a row ends the row. It is left out where the `kind` of
    its group says the same.

11. **`ApiLink` that opens.** Done: `ApiLink` `open` makes the whole chip one link that opens `href` in a
    new tab, in place of the copy button. The example still copies, because its server is simulated and
    has no address to open.
12. **A larger tile.** Done: `Stat` `size="lg"` draws the one figure that asks for work at the display
    size, larger than its neighbors, beside `emphasis`. The Received tile of the overview uses it.

These parts were added for this conversion, in this branch:

- `PeriodPicker` with `lib/periods`, `ApiPlayground` and `ServerMenu`;
- `ComputedField`, `YesNoField`, and `Columns` `fields` (fields lined up in a row);
- `DataTable` `chevron`, and `CommandPalette` `foot` (`Shell` `paletteFoot`);
- `TextLink` for a link inside text or among facts;
- a description for every theme, with `ThemePicker` `themeList`.

`Field` no longer mounts its control again as an issue comes or goes. Before, that closed the typed field
of the period picker.

## The frame

| The app's part                                                                                                                      | Library part now                                                                          | Coverage | What the app changes                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Left rail: mark and name home, entries with a second line, active bar, collapse button, drag to resize, a nested entry under Server | `Shell`, `Rail` (`description`, nested `entries`, `collapsed`, `defaultSize`, `markHref`) | Covered  | Drop its own layout. Its nav items become `RailGroup` entries. Hidden entries (forms off on a package) are left out of the groups.                                         |
| Rail foot: a Settings button                                                                                                        | `AccountMenu` with `local` and `onSettings`                                               | Covered  | The gear becomes the Settings item of the account row. There is no sign-in row unless the server asks for one.                                                             |
| Phone: a strip of nav buttons scrolling sideways                                                                                    | `Shell`'s drawer from the top bar                                                         | Covered  | The strip goes. The drawer has the same rail.                                                                                                                              |
| Header: section name on detail pages, identity, Sign out, palette button                                                            | `TopBar` (`trail`, `actions`), the palette's button                                       | Covered  | The section name becomes the trail. Identity and Sign out move to `AccountMenu`.                                                                                           |
| Server state in the header (dot, the server's name, version, menu with Check again)                                                 | `ServerMenu`                                                                              | Covered  | Map ok, unreachable, unknown and checking onto `up`, `down`, `checking`. Its lines (software, version, store mode) become `facts`. The toasts of the check stay the app's. |
| Status bar (a summary or a trail of links, a note at the right)                                                                     | `StatusLine` with `StatusItem`s as `Shell`'s `foot`                                       | Covered  | Its `useStatusLine` becomes a foot that the page holds, as the `useFoot` of the example does.                                                                              |
| Keys: ? for shortcuts, Cmd/Ctrl K, Cmd/Ctrl B for the rail                                                                          | `Shell` (`?`, the palette keys), `useShortcuts`, `ShortcutsDialog`                        | Covered  | Cmd/Ctrl B is the app's own binding. It toggles the `collapsed` of `Rail`.                                                                                                 |
| Toasts (submit outcomes, test data, clipboard, server check)                                                                        | `Toaster` and `toast` from `primitives/toast`                                             | Covered  | Calls go through the `toast.add` of the library.                                                                                                                           |
| Sign-in panel (token, credentials, issuer)                                                                                          | `SignIn` (`optional`, its own fields, server line, `probe`)                               | Covered  | Each posture is a set of `SignIn` fields and an error line.                                                                                                                |
| Not found, a project with no forms                                                                                                  | `PageState` (404 status), `Empty`                                                         | Covered  | Their sentences pass as the words of the state.                                                                                                                            |
| Delivery notices above a page                                                                                                       | `Banner` with an action                                                                   | Covered  | One banner for each notice, with Open as its action.                                                                                                                       |

## The palette

| The app's part                                                   | Library part now                                         | Coverage | What the app changes                                                                                      |
| ---------------------------------------------------------------- | -------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| Pages, Forms, Responses, Appearance, View, Help, Session groups  | `Shell` `palette`, `placeCommands`, `appearanceCommands` | Covered  | Pages come from the rail through `placeCommands`. The app builds the groups of forms and recent receipts. |
| Its own ranking (an id prefix first, then a label start)         | `paletteFilter` as a function                            | Covered  | Its scoring moves into the filter function.                                                               |
| Receipts found by an id prefix, a register lookup row            | `paletteSearch`                                          | Covered  | The lookup row is one search result that opens the search of the register.                                |
| Foot: the mark and name, the verb with Enter, the palette's keys | `paletteFoot`, `verb` on a row or group                  | Covered  | Its actions say Run, its themes Switch, the rest Open.                                                    |
| A kind noun at a row's end                                       | `kind` on a row, `kind` on its group                     | Covered  | The rows of a mixed group say their kind. A group of one kind sets it once.                               |

## Overview

| The app's part                                                                  | Library part now                                                       | Coverage | What the app changes                    |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------- | --------------------------------------- |
| Receipt tiles by state, each a link, Received edged                             | `Stat` `variant="tile"` with `dot`, `note`, `href`, `emphasis`, `size` | Covered  | Received is `size="lg"` while it waits. |
| Start a record: form cards with a kind chip and a count                         | `ItemCard`, `Badge` `kind`                                             | Covered  | Five kinds map onto five kind colors.   |
| This server: a strip with the server's name, its version, operations and a link | `Section`, `DescriptionList`, `StatusChip`, `Button` as a link         | Covered  |                                         |

## Forms

| The app's part                                                             | Library part now                                                                     | Coverage | What the app changes                                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------- | --------------------------------------------------------- |
| Sections by how a form is filed, each with a count and an explainer        | `Section` (`meta`, `description`)                                                    | Covered  |                                                           |
| Card grid per section                                                      | `ItemCard` in `Columns`                                                              | Covered  |                                                           |
| A program's registration with its stages under it, each row with a chevron | `DataTable` `variant="list"` with `chevron` and `onOpen`; `childRows` for the indent | Covered  | Stages as child rows of the registration give the indent. |

## Filling in a form

| The app's part                                                                                       | Library part now                                                                                   | Coverage | What the app changes                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header: back to All forms, title, kind, id, question count, API chip                                 | `PageHeader` (`onBack`, `code`, `meta`, `actions`), `ApiLink`                                      | Covered  |                                                                                                                                                                                     |
| Context cards side by side, each a label, a long sentence and a control                              | `Section` with `Columns` `fields` and `Field`                                                      | Covered  | Every control in a row lines up, whatever the length of its sentence.                                                                                                               |
| Reporting from: a place picker with search and browse                                                | `TreeSelect` with `unavailable` and `optional`                                                     | Covered  | The scope of the form becomes the reasons of `unavailable`. An optional place question sets `optional`.                                                                             |
| Reporting period: recent periods of the form's type, Other period typed in                           | `PeriodPicker`, `lib/periods`                                                                      | Covered  | Its period types map onto `daily` to `yearly`. A person types the uncommon ones through Other period (two-weekly, financial years, weeks from other days). The server grades these. |
| Visit date with seconds                                                                              | `DateTimeField` (`seconds`), `DateField`                                                           | Covered  |                                                                                                                                                                                     |
| The category the values are filed under (a list with entries shut by date or place)                  | `Field` with `Select`, a disabled item with its reason                                             | Covered  |                                                                                                                                                                                     |
| Who a registration is about: New, or Find in the register with a search and the chosen person's card | `ChoiceList`, `Search`, `DescriptionList`                                                          | Covered  | Composed. The example draws the minted identifier with `ComputedField` before it exists.                                                                                            |
| Answering for: the person's registration a visit reports against                                     | `Field` with a select of the registered people, a link to register one                             | Covered  |                                                                                                                                                                                     |
| Questions in cards by group, loose ones under Questions                                              | `Section` per group, `Columns` `fields`                                                            | Covered  |                                                                                                                                                                                     |
| Number, text, date, time, URL answers                                                                | `NumberField`, `TextField`, `DateField`, `TimeField`                                               | Covered  | Ranges move from hints to the `min` and `max` of the fields. The fields then show a value outside them with the issue mark.                                                         |
| A yes or no with Unanswer, and a yes-only question                                                   | `YesNoField` (`yesOnly`)                                                                           | Covered  |                                                                                                                                                                                     |
| A computed answer, read only, with the rule that works it out                                        | `ComputedField`                                                                                    | Covered  | The sentence of the rule is `why`, and its condition is `formula`.                                                                                                                  |
| Choices: a select with a clear, a search over long lists, an open choice                             | `NativeSelect` with Not answered, `AsyncSelect` (`onCreate`)                                       | Covered  |                                                                                                                                                                                     |
| A question answered more than once                                                                   | `RepeatedGroup`, `useRepeated`                                                                     | Covered  | The bottle numbers of the water sample.                                                                                                                                             |
| Attachment and quantity questions, which the app does not fill                                       | `FileField`; `NumberField` with a unit                                                             | Partly   | The app can start to fill attachments with `FileField`.                                                                                                                             |
| The grid of counts: a row per question, a column per category, a total, folding to rows              | `DataTable` with `tableEditing`, `groupBy`, `aggregate`, `band`, `stackBelow`, `search`, `toolbar` | Covered  | Its orientation is a `Segmented` kept with `useStored`. Its cut becomes columns with a `band`. Long runs filter in the app.                                                         |
| The rules the register enforces beyond the form, folded                                              | `Unfoldable` with a list                                                                           | Covered  |                                                                                                                                                                                     |
| Breaches and server refusals as alerts under the form                                                | `IssueMark` through `Field` `error`, `IssueCount` in `FormBar`                                     | Covered  | Issues move onto the fields that they are about. The count opens each.                                                                                                              |
| The bar: Submit, Fill with test data, a seed, Clear, the reasons Submit is shut                      | `FormBar` (`start`, `note`), `Button` `reason`, `IssueCount`                                       | Covered  | The stacked reasons become the reason of the button and the count.                                                                                                                  |

## Responses and receipts

| The app's part                                                                                                        | Library part now                                                | Coverage | What the app changes                                       |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------- | ---------------------------------------------------------- |
| State filter with counts and dots, kept in the address                                                                | `Segmented` (`count`, `dot`)                                    | Covered  |                                                            |
| Form filter, Reload                                                                                                   | `FilterChip`, `Button`                                          | Covered  |                                                            |
| Files set aside as unreadable, above the table                                                                        | `Banner` with a list                                            | Covered  | Composed.                                                  |
| The table: received, form, kind, state with a warning mark, answers, receipt                                          | `DataTable` with `rowActions` and `opened`                      | Covered  | The warning mark beside a state is an icon with a tooltip. |
| A receipt in a sheet over the list                                                                                    | `DetailSheet` (`chips`, `actions`, `foot`, `size`)              | Covered  | Its width is kept with `useStored`.                        |
| A receipt on a page                                                                                                   | `PageHeader`, the same body                                     | Covered  |                                                            |
| What arrived, what the record is filed for, the answers in form order, warnings, the register's refusal, a withdrawal | `Section`, `DescriptionList`, `DataTable`, `Banner`, `Timeline` | Covered  |                                                            |
| Raw response                                                                                                          | `SourceSheet` (`size`)                                          | Covered  | Its width is kept with `useStored`.                        |

## The register's people

| The app's part                                                                                           | Library part now                                               | Coverage | What the app changes                                                                             |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| Search by identifier, with what it searches said                                                         | `SearchField` in `DataTable`'s `search`, `Field` `description` | Covered  |                                                                                                  |
| Type chips, attribute and value filter                                                                   | `Segmented`, `FilterBar` or `FilterChip`                       | Covered  |                                                                                                  |
| The table of a page, Previous and Next                                                                   | `DataTable` `paging="server"` with `chevron`                   | Covered  |                                                                                                  |
| A person's page or sheet: identifiers, other values, registrations, visits folding open to their answers | `DescriptionList`, `DataTable` `variant="list"`, `Unfoldable`  | Partly   | Answers nested under groups, with a rule down their side, draw one level with `DescriptionList`. |
| One person's events under the responses                                                                  | `Search` and the same body                                     | Covered  |                                                                                                  |

## Places

| The app's part                                                                                | Library part now                                                                 | Coverage | What the app changes |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------- | -------------------- |
| The hierarchy: a filter, a lazy tree with levels, detached roots                              | `SubNav`, `Tree` (`query`, `loadChildren`, `meta`)                               | Covered  |                      |
| The map: boundaries, points, three emphasis tiers, a legend, notes on what could not be drawn | `MapView`, `BoundaryLayer`, `PointLayer`, `MapLegend` (`AREA_EMPHASIS`), `notes` | Covered  |                      |
| Map controls: full screen, globe, basemap menu with None, recenter                            | `MapView` `controls`, `BasemapSwitcher`                                          | Covered  |                      |
| A popup with Select over a clicked place                                                      | `MapPopup`                                                                       | Covered  |                      |
| The inspector: header, forms by kind, recorded here, children                                 | `Inspector`, `InspectorSection`                                                  | Covered  |                      |
| Three resizable panes, a narrow layout with tabs                                              | `SubNav` and `Inspector` sizes, `Tabs`                                           | Covered  |                      |

## Metadata health

| The app's part                                                               | Library part now                                 | Coverage | What the app changes                      |
| ---------------------------------------------------------------------------- | ------------------------------------------------ | -------- | ----------------------------------------- |
| Errors, warnings and notes as tiles                                          | `Stat` tiles                                     | Covered  |                                           |
| Translations per language with a bar and counts, each folding to its objects | `BarList` with `note`, `Unfoldable`, `DataTable` | Covered  | The counts go in the `note` of each item. |
| A filter that opens every section while typing                               | `SearchField`, `Unfoldable` `forced`             | Covered  |                                           |
| Findings by severity, then by kind of object                                 | `Unfoldable` per severity, `DataTable` `groupBy` | Covered  |                                           |

## Playground, expressions, server, code lists

| The app's part                                                                                                                | Library part now                                                                                                   | Coverage | What the app changes                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| The playground: method, path, parameter rows with chips, body, Send, status and time, body, Copy as curl, history, presets    | `ApiPlayground` (`actions`, `presetsRail`)                                                                         | Covered  | The app's `fetch` becomes `send`. Open in a new tab is an `actions` button.                                                           |
| Expressions: language, define, source editor, context picker, results per define with Table and Raw, diagnostics with a caret | `CodeEditor` (`defineLanguage`, ranged marks), `Select`, `Tabs`, `DataTable`, `Code`, `FoldingRail`, `ExampleList` | Covered  | The examples rail is a `FoldingRail` that holds an `ExampleList` in tabs. Its grammars are stream languages through `defineLanguage`. |
| The server: identity, authentication, operations, resource types folding to their parameters, raw document                    | `Section`, `DescriptionList`, `DataTable` with `detail`, `TagChips`, `Code`                                        | Covered  | A resource type opens into its parameters through `detail`.                                                                           |
| Code lists: tabs with counts, shelves, tables with chevrons, a concept table with paging, a code lookup sheet                 | `Segmented` or `Tabs`, `Section`, `DataTable` (`paging`), `DetailSheet`                                            | Covered  | Not built in the example. Every part that it needs is used on other pages.                                                            |

## Settings and themes

| The app's part                                      | Library part now                                                        | Coverage | What the app changes                        |
| --------------------------------------------------- | ----------------------------------------------------------------------- | -------- | ------------------------------------------- |
| Settings: search, Appearance and Keyboard shortcuts | `SettingsDialog`, `ShortcutsDialog`                                     | Covered  |                                             |
| Themes as a list of names with a line on each       | `ThemePicker` `themeList`, `THEMES` with `description`                  | Covered  | Its two own themes are `steel` and `ember`. |
| Light and dark                                      | `ThemePicker`'s scheme, `AccountMenu` scheme rows, `appearanceCommands` | Covered  |                                             |

## Small parts

| The app's part                                             | Library part now                                | Coverage | What the app changes                             |
| ---------------------------------------------------------- | ----------------------------------------------- | -------- | ------------------------------------------------ |
| API chip                                                   | `ApiLink` `open`                                | Covered  | The chip takes `open` and the address as `href`. |
| Links inside text and among facts (a place, a form, an id) | `TextLink` (`code`, `external`)                 | Covered  | Plain anchors become `TextLink`.                 |
| Kind badges, domain and machine badges                     | `Badge` (`kind`, `outline`, mono)               | Covered  |                                                  |
| Identifier chips                                           | `Badge` `outline` in a wrapping row, `TagChips` | Covered  |                                                  |
| Text with machine parts in backticks                       | `ProseText`                                     | Covered  |                                                  |
| A heading that opens what is under it                      | `Unfoldable`                                    | Covered  |                                                  |
| Links into the platform's other apps                       | `IconButton` with a tooltip                     | Covered  |                                                  |
| A side rail folding to a strip                             | `FoldingRail`                                   | Covered  |                                                  |
| Page states (reading, refused, not answering, empty)       | `PageState` (`status`)                          | Covered  |                                                  |

## Notes from building the example

- An add-on package installed with `file:` needs `"overrides": { "@winterop-com/sokkel-ui":
  "file:../../../packages/core" }` beside it. The reason is that the add-ons name the core as
  `workspace:*`.
- A page that changes the foot of the shell holds it through a small context (the `useFoot` of the
  example). `Shell` has no foot of its own for each page.
- The app's optional peers for these pages are `shiki` (raw records and the answer of the playground),
  and `react-day-picker` and `date-fns` (the calendar of the date fields).
