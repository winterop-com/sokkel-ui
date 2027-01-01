# Plan

The library comes first. Apps adopt it when it is complete. Every component has a story in Storybook with
data of a real shape. CI renders every story at every narrow width. It fails a story that throws an error
or scrolls sideways.

## Distribution

The library is eleven packages, built from one Bun workspace and released together at one version. They
are the core, the engine add-ons, the app-parts add-ons (media and presentation) and the domain add-ons.

- `@winterop-com/sokkel-ui` (`packages/core`): the core. Every app installs it. It holds:
    - the tokens and themes, the primitives, the patterns, layout, forms, tables and the shell;
    - the players that chat uses, the board, the calendar, the schema parts and `CodeEditor`;
    - the frame of the dashboard and its panels with no chart;
    - the hooks and helpers.
- `@winterop-com/sokkel-ui-charts` (`packages/charts`): `Chart`, its kinds, and the frame, legend and
  grid around it. It also holds the dashboard panels that ECharts draws. It brings ECharts as a
  dependency.
- `@winterop-com/sokkel-ui-maps` (`packages/maps`), on maplibre: `MapView` with its layers, legends,
  popups, basemaps and period slider. It also holds the tracks and the tools around them (ruler,
  coordinates, go to, follow, compass).
- `@winterop-com/sokkel-ui-graph` (`packages/graph`): the graph canvas, views and editor, on React Flow.
  elk does their layout, and d3-force keeps a network live.
- `@winterop-com/sokkel-ui-scene` (`packages/scene`): 3D scenes on three.js. It holds the scene canvas,
  its handles and the bars over it.
- `@winterop-com/sokkel-ui-terminal` (`packages/terminal`): `TerminalView` and `Terminal`, on xterm.js.
- `@winterop-com/sokkel-ui-media` (`packages/media`): the music and video app parts.
    - They are `MediaBar` with its layouts and fullscreen view, and these: `TrackList`,
      `ReorderableTrackList`, `ChapterList`, `Lyrics`, `Transcript`, `SleepTimerMenu`, `MediaCard`,
      `Artwork`, `useMediaSession`, `useQueue`, `VideoStatsOverlay`, `UpNext`, `ChannelRow`,
      `MediaActions`, `WatchLayout` and `hlsSource`.
    - `hlsSource` plays an HTTP live stream in `VideoPlayer` through hls.js, an optional peer.
- `@winterop-com/sokkel-ui-presentation` (`packages/presentation`): the presentation parts. It is the
  second app-parts package beside media, with no engine and no domain.
    - `Deck` is the slide set that a talk or an explainer plays, with `DeckPlayer`.
    - The slide layouts are `TitleSlide`, `StepsSlide`, `StatementSlide`, `ComparisonSlide`,
      `QuoteSlide`, `PictureSlide` and `Slide`, with `Kicker`.
    - `LowerThird` and `ChapterBadge` are the titles over a picture.
- `@winterop-com/sokkel-ui-fhir` (`packages/fhir`), the first domain add-on: the languages of the
  health-data standards, FHIRPath and CQL, for `CodeEditor`. It is the plugin `fhir`.
- `@winterop-com/sokkel-ui-dhis2` (`packages/dhis2`), a domain add-on for the DHIS2 platform. It holds
  the platform's expression languages for `CodeEditor`, as the plugin `dhis2`. It also holds the health
  checks of a DHIS2 server as data.
- `@winterop-com/sokkel-ui-tracking` (`packages/tracking`), a domain add-on for map tracking consoles. It
  has geodesy and MGRS, and it holds:
    - tracks read from flight, AIS, orbit and network connection data;
    - incidents read from earthquake, disaster and weather warning feeds;
    - server health checks.

An app installs the core and the add-ons that it draws with. Thus only an app that uses an engine
installs that engine. Only an app that plays music or video installs the music and video parts. Only an
app that presents installs the presentation parts.

These limits hold for the add-ons:

- Each add-on has the core as a peer dependency at the same version, and imports it by its name.
- The core never imports an add-on, and no add-on imports another. `src/rules.test.ts` checks this.
- A part that needs no engine and belongs to no domain goes in the core. The exceptions are the music and
  video app parts in the media package and the presentation parts in the presentation package.
- What both of those packages read (the chapter helpers, `lib/chapters`) stays in the core, because no
  add-on imports another.

These are the dependencies of the core:

- What the frame of every app draws with: Base UI, lucide, the class helpers and the Plex fonts. The list
  of the palette is the library's own. It was taken from cmdk without its dialog.
- dnd-kit, which is small. Only the parts that drag load it.
- The English emoji list, which `EmojiPicker` loads the first time that a picker opens. This is data that
  the core holds itself. `bun run emoji-data` writes it from `emojibase-data`.
- Every library that only some parts need, as an optional peer dependency. They are the engines left in
  the core (Mermaid, KaTeX, CodeMirror) and these: Shiki, react-markdown and its plugins, ajv,
  react-day-picker, date-fns, embla, input-otp, react-resizable-panels, `@shadcn/react` and the Geist
  fonts. The README lists which part needs which library.

Mermaid draws every diagram written as text. KaTeX draws every formula, through remark-math and
rehype-katex in `Markdown`. `Markdown` loads KaTeX and its stylesheet the first time that a message holds
math.

A part loads a heavy library on first use wherever the part can draw before the library arrives. Thus the
start of a page holds only what draws at once:

- `MapView` loads maplibre, with a spinner after a moment. `loadMapEngine` loads it ahead.
- `Chart` and `ChartGrid` load the builders of the kinds beside ECharts.
- The preview of a basemap loads when the switcher shows it.
- `useSchemaForm` and `CodeEditor` load ajv. `loadSchemaChecks` loads it ahead. The form takes input at
  once, and refuses a submit until its checks are there.
- `TimeRangePicker` and the date fields load the calendar when the pointer is first over them or they
  first get the focus.
- The highlighter loads Shiki with the first code. The code is plain until then.
- `MediaBar` loads its fullscreen view after the bar is drawn.
- Every menu loads Base UI's menu when the page is drawn. These are `primitives/dropdown-menu`,
  `primitives/context-menu`, `AccountMenu` and the parts drawn with them. Until then, a stand-in draws
  the trigger. It looks the same and reads the same. A press or a right click on it opens the menu as
  soon as the menu is there.
- A menu bar has the menu at once (`primitives/menubar` imports it), because its keys need it.
- `DataTable` loads three things after it is drawn: Base UI's checkbox, the watch that measures its
  content cells again, and the lists of its menus. It loads them only when it selects, has a content
  column or draws a column or sort menu. Until then its selection boxes are drawn the same and take a
  press the same. Thus a plain table holds none of this.
- The scroll memory of `DataTable` loads the first time that a table with a `scrollKey` is drawn.

`CheckboxField` and the sets of choices in `SchemaForm` draw a plain box in the same look
(`PlainCheckbox`, a button that ticks). Thus a forms page also holds none of Base UI's checkbox. A module
that only asks if a node is a part finds this from a mark, so it does not import the part
(`isSoundVisualizer`). `chartLegend` names the legend of a kind and does not import it. A frame loads
that legend the first time that it lists one. The table mode of a legend loads `DataTable` the first time
that it is drawn.

`dist/` is built, not committed. Thus an install from a repository URL gets no compiled code (bun also
blocks the install scripts of such a dependency). The tag workflow publishes the eleven packages to
GitHub Packages, and apps pin that version.

The `exports` map of each package names every module that an app may import. It has one entry for each
module, with its `types` and `import`, and no wildcard for code. These modules are public:

- the components and the parts that they export;
- the primitives and the hooks;
- the helpers that an app calls (`lib/appearance`, `lib/commands`, `lib/desktop`, `lib/highlighter`,
  `lib/stored` and similar) and those that the stories and examples use;
- the registry of the chart kinds, as `kinds`;
- the styles, the lists of sources, the theme files and `tokens.json`.

Every component exports the type of its props as `<Component>Props`. A type that those props name is
exported beside it.

What only the library's own parts use is private:

- the contexts that a part gives to what it draws (`shell-context`, and the `context` of the map and of
  the graph);
- the builder of each chart kind, and the arithmetic, look and engine that the kinds share;
- the layout sizes of the player bar (`bar-growth`);
- the stores behind hooks (`lib/uploads`, `lib/overlay`, `lib/shortcuts`, `lib/scroll-memory`,
  `media-session`, `follow`);
- layout constants, such as the text of the table head.

A core module that an add-on imports is public, because an add-on imports the core by name as an app
does. For that reason these are public: `hooks/use-panel-size`, `hooks/use-clamped`,
`hooks/use-theme-name`, `lib/title-lines`, `media/one-sound` and `media/video-source`. `PRIVATE` in
`scripts/components-index.ts` lists each private module with the reason. `src/rules.test.ts` fails:

- a module that is in neither the map nor that list;
- a private module in the map;
- an import of a path that the map does not export, from the packages, the stories, the examples, the
  tools or the docs;
- a component without its `<Component>Props`.

Agents find the parts in three ways, all made from the packages:

- `llms.txt`: the packages, how to install and import them, and the rules that an app follows.
- `docs/components.md`: every exported component with its import path, what it is and a story. `bun run
  components` writes it.
- `registry.json`: the same parts and the hooks in the shadcn registry schema, for agent tools that read
  a registry. `bun run registry` writes it from what the components index reads.

An item in the registry is one module, named by its import path (`data-table`, `primitives-button`,
`chart`, `media-bar`, `use-copy`). Each item has:

- a type: `registry:ui` for a primitive, `registry:component` for any other part and `registry:hook` for
  a hook;
- the first sentence of its doc comment;
- the published packages at the current version as its `dependencies` (the core, and the add-on that it
  is in);
- its package, import path, exports and story in `meta`.

No item has `files`. The CLI of a registry installs the package, and the `docs` of the item show the
import. Thus nothing is copied into an app. Pages serves the registry beside Storybook, at
`r/registry.json`, with the file of each item at `r/<name>.json`. CI and the release fail when
`registry.json` is not what the sources make (`bun run registry -- --check`). Thus the release PR that
moves the version also runs `bun run registry`.

Each package holds only the library: `dist/`, the sources beside it and its styles (the core also has its
tokens). It holds no stories, story fixtures or tests.

The `styles.css` of each package is Tailwind source that scans only the components of that package. Every
package has one except the domain add-ons, which draw no components. The `styles.css` of the core leaves
out the primitives that no part draws. An app that draws one adds its list itself.

The `styles.css` of the core also holds Tailwind, the fonts, the tokens and the base styles. That of an
add-on is imported after it in the same stylesheet. Thus the CSS of an app holds the classes of the
packages that it uses and none of the classes of the stories. Every app runs Tailwind 4.3.5 or later
itself.

Some apps want only the classes of their own imports. For them, the core also exports `styles-base.css`
(`styles.css` pointed at no module).

Every package also exports a list of sources for each module, `sources/<module>.css`. The build writes it
from the imports of the module. It holds an `@source` for each module of its package that the module
reaches. It also holds the core's list for each core module that it uses. After `styles-base.css`, the
app imports the list of each module that it imports.

The themes are in the core. Storybook gets the classes of every package and of the stories from its own
entry, `.storybook/storybook.css`. This imports the styles of each package and adds the stories as a
source. The stories in `src/stories/` import the packages by their names. In Storybook and the tests,
those names resolve to the sources of the packages, so neither needs a build.

`examples/` holds apps that use the packages as an app does. Each example is a Tidevann product in a
folder of its own, `examples/<name>/`:

- `web/` is its Vite app. It installs the packages from `packages/` and imports only their public entry
  points.
- `electron/` and `tauri/` are thin desktop shells that load the build of that app under the example's
  own name.

What the examples share (the fake backend, the window frame and the mark) is `examples/shared/`. Each app
installs it as a local package. The examples workflow builds every app and checks every shell, so a break
in a package fails a check and not an app. In CI each app installs the packed tarballs, as a release
packs them (`scripts/examples-packed.ts`), and not the folders. Thus a module that the `files` or
`exports` of a package leaves out also fails there.

The parts with much logic have tests of what they do. These tests draw the parts in happy-dom, and
operate them with presses and keys:

- the paging (client and server), the selection and the keys of `DataTable`;
- `MediaBar`, `SchemaForm`, and `Search` with `useSearch`;
- the drag of the board (dnd-kit's keyboard drag);
- the core hooks: `useStore` and `useStored`, `useSubmit`, `usePanelSize`, `useRepeated`, `useClock`,
  `useShortcuts` and `useCommands`, `useOverlay`, `useScheme` and `useAppearance`, `useAttachmentField`.

`size/` holds the size budget: a forms page, a dashboard, a map page and a music page. CI builds each one
against the packages and measures it gzipped (the JavaScript at start, what loads later, the CSS). A
check fails when a page grows past its budget in `size/budget.json` or bundles an engine that it does not
use. Thus a forms page never holds ECharts, maplibre, React Flow, xterm.js, hls.js, CodeMirror, Mermaid
or KaTeX.

A budget is the measured size of the app plus 0.2 kB. If a change makes the start of an app larger, first
make it smaller: load what the change adds on first use. If a change makes it larger on purpose, raise
its budget in the same PR.

The forms page imports only the core package. The dashboard adds the charts package, the map page the
maps package and the music page the media package. `forms-lean` is the forms page on `styles-base.css`
and the lists of sources of its modules, so the lean path is also measured.

The design system for decks and mockups is also made from the repository, never by hand. `bun run
design-system` writes the files of a Design System artifact into `dist/design-system/project/`. AI design
tools read this format when they build slides and mockups. The files hold:

- the tokens of tidevann in light and dark from `tokens.json`. Each token has a usage note. Every text
  pair that a note names is checked at 4.5:1 in both schemes;
- the faces that the core ships;
- a brand book and a themes section;
- every component module of the core, as `docs/components.md` lists them. They are bundled as one script
  on `window.Sokkel`, with React from the page and the stylesheet of the core.

Each component module has a live preview in Tidevann's data (`scripts/design-system/parts.ts` and the
files under `parts/` beside it). It also has its types, and a guide from its doc comment,
`docs/components.md` and its props. A module with no preview fails the run unless `LEFT_OUT` there gives
the reason. Mermaid's diagram is left out, because its engine alone is as large as the rest of the core.
The add-ons, the other themes, the compact density and the other text sizes are not in it, as its brand
book says. `--out <dir>` writes it to another place, and `--only` writes only the previews that you name.

`bun scripts/design-system/check.ts` mounts every preview in Chromium, light and dark, as the artifact
shows it. It fails a preview that throws, logs an error, uses the network or draws nothing. It runs
locally, never in CI. A person publishes the design system by hand, marked as synced from code. A re-sync
passes `--created <iso>`, the `createdOnFiles.at` of the published artifact, so it keeps its creation
date. It uploads only the files that changed, `design-system.json` last.

## The design contract

sokkel-design (`winterop-com/sokkel-design`) is the contract that every renderer implements: sokkel-ui,
sokkel-gpui and sokkel-tui. It has a spec for each part and pattern, written once. A spec gives the
options, the sizes for each density, the states with the paint of each, the keys and the English words.

`design/` holds a copy of its `index.json` and the JSON under `schema/`, `parts/` and `patterns/`. The
copy is at the commit that `design/pin.json` names, and is never edited here. `bun run design --check`
fails when the copy is not that of the commit. CI and the release run it, and skip it where they cannot
reach GitHub.

`src/parts.test.ts` checks every spec in `design/` against the components. It runs offline and without a
browser, from what React draws on the server and from the sources. It checks that:

- each word that the spec lists is the component's English default, and each default is in the spec;
- the values of each option are the variant keys or the values of the prop;
- the lengths of each size are the tokens that its classes use (a height by its density token,
  `h-(--density-control-sm)` for `density.control-sm`);
- the paint of each state is the class that its selector picks, as the cascade would, in light and in
  dark. Thus `primary/80` on hover is `hover:bg-primary/80`;
- each key binding is handled where the source shows it.

What only a browser shows (a tooltip on focus, Base UI's Escape) is listed beside the part with the
reason. The `drift` entries of a spec for sokkel-ui are differences on purpose. The test names the checks
that each entry covers, and passes on them. It fails when one is no longer different, so fixed drift
leaves the spec.

A spec whose `status` is `preview` is for a part that is new in its round, whose looks may still change.
The test checks only its words, messages, options, keys and routes. It leaves its sizes, paints and
layout until the spec is `stable`.

When `parts.test` fails, the component or the spec is wrong. If the component is wrong, it is fixed here.
If the spec is wrong, the spec changes first, in a sokkel-design PR. Until that PR lands, the difference
waits in the test's `PENDING` with the note "spec change pending". Then the pin moves past it.

To move the pin, run `bun run design --ref main` (or a tag or commit). For a local checkout whose changes
are committed and pushed, run `bun run design --from ../sokkel-design`. Both write the copy and
`pin.json`. The move is committed with all the changes that the new specs need in the components.

## Themes

`packages/core/tokens/tokens.json` defines every theme, and `scripts/build-tokens.ts` writes them out.
`tokens.css`, which `styles.css` includes, holds tidevann, the base theme, and the density levels. Thus
an app that picks no theme needs nothing more. Every other theme is a file of its own in
`packages/core/src/styles/themes/`, exported as `@winterop-com/sokkel-ui/themes/<name>.css`. `themes.css`
imports them all.

A theme file holds the light and dark tokens of the theme, each written once for two scopes:
`html[data-theme]` for the whole app, and `[data-theme-scope]` for one element, such as the swatch of a
theme picker. Every scope first takes the whole set of tidevann from `tokens.css`, at no specificity.
Thus the theme of the page never shows through a scope of another theme.

An app imports the files of the themes that it offers and sets one on `<html data-theme>`. Thus its CSS
holds no theme that it never shows. Storybook imports `themes.css`, so its toolbar offers every theme.

Density is a level that an app sets on `<html data-density>`: regular (the default) or compact.
`[data-density-scope]` sets it for one element, as when a story shows both levels side by side. Each
level is a set of `--density-*` tokens in `tokens.json`:

- the insets and gaps of the page;
- the head and padding of a panel;
- a row;
- the spacing of the inspector and of the chat;
- the height of a control at each size: `--density-control-xs`, `--density-control-sm`,
  `--density-control` and `--density-control-lg`. These are 1.5, 1.75, 2 and 2.25rem in regular. Compact
  takes each one step smaller, 1.25 to 2rem.

Every control reads the height of its size:

- `Button` (its icon squares also), `Input`, the select triggers, `Toggle`, `Segmented`, the tabs list
  and the menubar;
- the input group and the frames that the fields build on it: the typed fields, `SearchField`,
  `SecretField`, `AsyncSelect`, `TreeSelect`, `InlineEdit` and a one-line `CodeEditor`;
- the issue mark and count, `FilterChip` and a control-sized `Chip`;
- the lines that hold them: `Toolbar`, the palette button of `TopBar`, and the head of a field group.

Thus a button beside a field beside a select is level at each density. Below `md` a control keeps its
minimum size for touch. An `xs` button keeps its drawn size there and gets a larger touch target instead.

The design contract names more tokens for every renderer, beyond the colors and lengths. They are in
`tokens.json` also (`$contract` lists them). Each has a utility that the components use, and not a
literal:

- Keyboard focus is a `--focus-ring-width` outline, `--focus-ring-offset` outside the part
  (`outline-focus outline-offset-focus`, or `ring-focus`).
- The ring of a refused value with focus is `--invalid-ring` (critical at 20 percent, 40 in dark),
  `--invalid-ring-width` wide (`ring-invalid ring-invalid-ring`).
- A part that cannot be used is drawn at `--disabled-opacity` (`opacity-disabled`).
- Motion is `--motion-fast` (popups and dialogs) or `--motion-base` (the rail, the drawer, a sheet) on
  `--motion-ease` (`duration-fast`, `duration-base`, `ease-motion`). None of it moves with reduced
  motion.
- The drawer, dialogs, popups and toasts are on `--layer-drawer`, `--layer-dialog`, `--layer-popover` and
  `--layer-toast`, in that order (`z-drawer`, `z-dialog`, `z-popover`, `z-toast`). Thus a popup opened in
  a dialog shows over it.
- The breakpoints `md` and `lg` are `breakpoint-md` and `breakpoint-lg` (768 and 1024). `MOBILE_QUERY`
  reads them too.
- An elevation is written as its layers, each an x, y, blur and spread in px and a color. The build
  writes these as a box-shadow. `--elevation-dialog` is `--elevation-pop` until a theme sets its own.

`src/rules.test.ts` fails a hand-set focus ring, disabled opacity, `z-40` or `z-50`, or a 100 or 200 ms
duration.

The overlays share one look for each kind:

- **Popups.** A popup is the list of a select, a menu and its submenus, the account menu, the list of a
  combobox, or a popover. Every popup uses `POPUP` from `lib/popup`. This is the popover ground and ink,
  `radius-surface`, a 1px `border-strong` edge and `elevation-pop`. A popup has no shadow or look of its
  own.
- **Lists of choices.** Every list of choices (a select, a menu, the palette, the search of the top bar)
  highlights its row in `accent`. The icon, label and quiet words of that row are in `accent-foreground`.
  The highlight stops at the first and last rows, and Home and End go to them. A one-line select or menu
  row is `density.control` tall.
- **Tooltip.** There is one tooltip, the inverted one. It waits 500 ms under the pointer, from the
  primitive's own default, and shows at once on keyboard focus. With `tap`, a tap by touch or pen, which
  has no hover, also shows it. It then stays for `tip-hold` (4 seconds, a token) or until the next press
  anywhere. The reason of a shut button shows in this way on a touch screen.
- **Dialogs.** From `md` (768) a dialog is a box on `elevation-dialog` with a `border-strong` edge. Below
  `md` it is a full-screen sheet with neither, and the settings dialog is a list of sections to go into.
  A `ConfirmDialog` stays a box.
- **Backdrop.** No backdrop blurs what is under it, so every renderer draws the same one.

Work under way keeps its overlay open. A palette whose command runs, or a dialog whose confirm is busy,
ignores Escape, a press outside and its close. This holds until the work has run `busy-release` (5
seconds, a token, and `busyRelease` on the part). Then Stop waiting, Escape and the close release the
overlay, and nothing shows the answer of the work.

The overlay stops no work itself, so it tells the app that it released the work. The palette gives the
`onSelect` of a command a `signal`, and aborts it then. The busy confirm of a dialog calls
`onStopWaiting`. The app stops the work there if it can. It shows how the work ended in another place (a
toast), because the overlay has closed.

A theme can also give the parts of the frame a look of their own, beyond its colors. It does this through
tokens that the parts read (`$parts` in `tokens.json` lists them):

- the heading face;
- the ground, rule and ink of a section head, and the ink of a page title (each ink is `foreground`
  unless a theme sets one);
- the head of a table (ground, rule, ink, case) and its zebra;
- a wash over the ground of the editor and of a code block, and over their gutter;
- the thumb and track of the scroll area, which the browser's own scroll bars take where `--scrollbar`
  names them;
- the foot strip of the shell;
- the insets of the palette.

Each token defaults to what the part drew before, so a theme that sets none looks as tidevann does.

Corners go by role. Controls (buttons, fields, selects, toggles) round by `--control-radius`, and the
composers by twice it. Surfaces (cards, boxed sections, popovers, menus, dialogs, code blocks) round by
`--surface-radius`. Each is `var(--radius)` unless a theme derives another from it. Thus one theme has
sharp surfaces and round controls, and another the reverse.

These themes use the tokens above:

- **Ocean**: deep sea blues, and teal.
- **Indigo**: an indigo primary on cool neutrals.
- **Terminal**: green on black in the code face, and a light console by day.
- **Steel**: a steel-blue rail, bars and heads over the cool gray.

More themes are:

- **Ember** is the quiet one: warm white and neutral grays. It uses its ember color only where the app
  acts (buttons, links, focus, the chosen place), so its hovers and heads stay gray.
- **Phosphor** is a green glow on a black screen in the code face, with square corners and heads in its
  own green. By day it is dark green ink on a pale green paper.
- **Phosphor-bright** is brighter: bright green on pure black, with stronger lines.
- **Tray** has light cards on a gray tray with a forest green accent. Its rail and top bar are a pale
  blue by day and a deep blue strip by night.
- **Darkroom** is for a dark, red-lit room: red ink on near-black, low in glare, with nothing
  blue-bright. Its running and track colors are dimmed teals and greens that still tell the affiliations
  apart. A token test makes sure that the track colors of every theme differ. By day it is deep red on a
  dim warm paper.

The library also applies and keeps the look, never an app:

- `useAppearance` keeps the theme, scheme, density, corners, typeface and motion in `localStorage` and
  sets them on `<html>`.
- `useScheme` does the same for the scheme alone.
- `appearanceScript` sets the kept look before the page draws.

Some apps keep their settings in another place (the storage of an extension, the settings file of a
desktop shell). Such an app gives `setAppearanceStorage` its `read` and `write`, which may answer later.
Until they do, the page shows the last known look. A copy of that look stays in `localStorage` for the
script. A page that refuses inline script loads the same script as a file,
`@winterop-com/sokkel-ui/appearance.js`. The build of the core writes it from `appearanceScriptFile()`,
and it reads the defaults from the data attributes of the script element.

The toolbar of Storybook applies its globals through the same `applyAppearance`. The option lists that a
picker offers are in `lib/appearance`: `THEMES` (which `scripts/build-tokens.ts` makes from the tokens),
`CORNERS`, `TYPEFACES` and `FACES`.

Every app has the same frame:

- `Shell` with a `Rail` of its places.
- The command palette on ⌘K or Ctrl K, through `palette` on `Shell`. It is as wide as `paletteWidth`
  says.
- An `AccountMenu` in the foot of the rail, `local` until the app has sign-in.
- A `StatusLine` as the `foot` of the shell. It draws the foot strip itself, in the space that the shell
  gives it. The account is level with it, as one bar across the bottom edge of the window. Its facts are
  `StatusItem`s. `StatusServer` puts the server among them as `ServerMenu` shows it: the dot of the state
  and the name of the server. The words of the state show beside them only while something is wrong.

Light and dark are a setting. A person chooses the scheme only in Settings › Appearance
(`useThemeSettings`, `ThemePicker`) and in the command palette (`appearanceCommands`). The top bar never
has a toggle for it, and the account menu never has one. The Appearance entry of the account menu
(`onAppearance`) opens Settings at Appearance.

Every control of the frame shows the button's own focus look on keyboard focus, a ring outline two pixels
off. The menu button of the top bar looks like the sidebar button of the rail. The controls of the
frame are:

- the sidebar button, home link and entries of the rail, and the tile of a strip;
- the menu button, crumbs and palette button of the top bar;
- the panel toggle and the account.

The start of the window is the same in every app, in a browser and in a desktop window. First are the
window's own buttons, if there are any. Then comes the sidebar button, and then the name or the trail.
The button is at the same place in both states, and Mod+B presses it. It belongs to the rail. In a frame
without a rail, such as an editor, it belongs to the top bar (`sidebar` of `TopBar`). There it folds the
left pane of a `DockLayout` (`useDockLayout`, `toggleOutside`). A `nav` rail has no mark. The mark stays
in a strip, on the sign-in page and in `AppBar`.

The name of the rail goes home (`markHref`). The edge of a collapsed rail also expands it, when pulled
outward or with Enter, Space or the right arrow. During the pull, the rail follows the pointer, and it
keeps the width where it is let go.

`TopBar` holds a search field at its start (`search`, a `SearchField` or a `Search`, which `/` focuses).
The trail comes after it. At its end is the button of the palette, with the keys that open the palette.
On a phone that button replaces the field.

The trail ends at the current screen, or with `trailEnds="ancestor"` at the screen above. With
`trailEnds="ancestor"` every crumb is a link, and the last one is the way back on a phone. It is for an
app whose page heading names the screen.

On a phone the palette button is a square touch target. `palette={false}` leaves it out, as for a bar
drawn as a specimen on a page of a shell that has its own.

`ServerMenu` in the actions of the bar takes:

- the app's own states (`states`, such as degraded);
- a `quiet` face, which is a silent dot until something is wrong;
- the `checks` behind the state, in a tooltip. The head of the tooltip shows the name, `environment` and
  version. With `checkedAt` it also shows when the server was last asked. `recheck` asks again as the
  tooltip opens;
- `onPress`, to open the app's own pane in place of its menu.

The account menu takes a `detail`, such as a role, muted beside the name. The name keeps its space, and a
row narrower than 13rem shows the detail only in the head of the menu. The account menu has no scheme of
its own: its Appearance entry (`onAppearance`) opens Settings at Appearance, where a person chooses the
scheme. An app's own rows (`extra`) show their icons. Where no one is signed in, `onSignIn` replaces Sign
out, with an icon of its own. On a phone its rows are as tall as a touch target, and Keyboard shortcuts
is left out.

A new `contentKey` on `Shell` mounts the page again, as after the server has come back. The app needs no
wrapper of its own for this.

A work page can have list and detail panes of its own. While it is shown, it can narrow the rail to its
icons or hide it, with `useRailMode` (or `railMode` on `Shell`):

- The request of the latest screen wins. When no screen asks, the rail is as the app keeps it.
- The mark of a narrowed rail still widens it for the reader, and the account follows.
- A hidden rail opens as the drawer from the top bar at every width.

A screen can know its own head, such as a run page whose trail ends at the run. While it is mounted, it
draws the top bar with `ShellTop`. This replaces the `top` of `Shell`, and that of the latest screen
wins. The shell's own is back when no screen draws one.

A screen that knows only its trail states it with `useShellTrail(trail, { ends })`. The `TopBar` in the
`top` of `Shell` draws this trail in place of its own, and keeps its search, palette button and actions.
A `PageHeader` inside the shell states its `trail` in the same way and does not draw it (`trailInTop`,
the default there). Thus a page never draws a second trail. Outside a shell it draws the trail over its
title.

With `phoneNav="tabs"` a phone also shows the first places of the rail (`phoneTabs`) in a tab bar along
the foot of the window (`RailTabs`). The bar gets them from the rail's own groups. Its ground continues
under the home indicator. The whole rail stays in the drawer.

A screen can keep its head in view while the content scrolls. The head is its `PageHeader` and tabs, and
it goes in `ShellHead`. This stays above the scroller of the shell, in the inset of the page and over a
rule (`inset={false}` for a head that draws its own edges).

The content is still the one scroller that `useScrollMemory` follows. The bar of that scroller is
`--scrollbar-width` (10px) on a solid track. The track keeps its space whether or not the content scrolls
(`scroller-thin`). The head keeps the same space, so both end at one right edge.

`useMedia(query, initial)` and `useIsMobile()` (`MOBILE_QUERY`) answer as a part first draws in a
browser. Thus a phone never draws the wide layout first. `initial` is the server's answer.

Every link that the library draws is a `Link`. These are:

- the places of the rail and of a nav bar;
- the trail of the top bar and of a page header;
- a stat, a stat panel, a card, a profile and a channel;
- a link in text, a breadcrumb and a page number.

An app with a client router sets `LinkProvider` once at its root. Its `render` draws the router's link
from the props of the anchor. It spreads them, and `ref`, `className` and `onClick` are among them. Thus
every link moves without a reload. It is still a real anchor for a middle click, Cmd-click or "Copy link
address". `useLink` gives the same as a render function.

Only internal links go through `render` (`isInternalLink`). These stay plain anchors:

- a link that opens a new tab (`target` other than `_self`);
- a link that downloads (`download`);
- a link that names another origin (`https:` to another host, `//host`, `mailto:`, `tel:`).

Examples are `ApiLink`, an external `TextLink`, a Markdown link and the credits of a map. The `internal`
of the provider replaces that test. An app gives it when its renderer also takes those links. An app also
gives it to leave out paths on its own origin that its server answers and its router does not own. One
example is the documentation page of an API.

The jumps of a contents list stay in the page and never go to the router. With no provider every link is
a plain anchor, which a hash router follows as it is.

An app with no router of its own takes `useHashRoute` (`hooks/use-hash-route`). This gives the path and
params in the hash of the location: `#/tasks/today?state=open` is `['tasks', 'today']` and `{ state:
'open' }`. It follows them as they change. It also gives `href` for a link and `navigate` to go, where
`replace` takes the place of the current entry. `readHash`, `hashHref` and `navigate` are plain functions
in its `.shared` module.

A place can have a hierarchy to browse, such as the artists and albums of a music library. Such a place
puts the hierarchy in the rail itself with `body`. Thus the app keeps one left column, and not a second
beside the rail. The body is a tree and its search in place of the places, under a row back to them (All
places). The head, width, edge and foot are the same. These rules hold for the body:

- A place chosen from the places, or a new body, shows the body again.
- When the rail is collapsed, it draws the icons of the places, because a body has no icon form. When the
  rail expands, it shows the body as it was left.
- The drawer draws the body, and the palette still lists every place.

A screen adds what only it can do to the palette with `useCommands(groups, deps)` while it is mounted,
and removes it when it unmounts. The shell keeps the registry and lists those groups with its own by the
`rank` of each group. At equal rank, the groups of a screen come first. Groups of one title show as one.
An app that draws its own palette keeps a registry with `useCommandRegistry`.

A palette row with a `detail` or `artwork` is two lines tall, drawn as a search result is. The `artwork`
is the address of an image or a node, and is round for a person. The search results of the palette also
take `artwork`. The `meta` of a one-line row is a quiet summary in the code face at its end. On a phone
it folds under the label. `metaTone` sets it in a status ink, so a summary that says something is missing
reads critical.

A command whose `onSelect` answers a promise keeps the palette open, with its row busy, until the promise
settles. If it is fulfilled, the palette closes. If it is rejected, the palette stays and says why in a
`ProblemLine` under the rows. Thus a refusal shows where the choice was made.

The palette matches by letters in order unless its `filter` (`paletteFilter` on `Shell`) is `terms`, the
library's own. With `terms`, every typed word must be in the label, `keywords`, hint, code, second line
or group of a command. A label that starts with the query comes first. `keywords` on a command, and on a
rail entry through `placeCommands`, are matched and never drawn.

A command that cannot run now stays in the list as `disabled`. It is dimmed and passed over, with the
reason in the place of its hint. Thus an app never builds its groups around it. `appearanceCommands`
takes the settings and setter of `useAppearance`, or the parts of a look that an app keeps itself. Each
of those parts has its callback (`onSchemeChange`, `onThemeChange`, `onDensityChange`), so the palette
never overrules the app's own keys.

Keys go through one registry, which `Shell` keeps as it keeps the commands. A screen binds its keys with
`useShortcuts(bindings, deps)` while it is mounted. Outside a shell, the registry is the page's own.

- **Characters.** A binding names its key by the character that it types (`KeyboardEvent.key`). Thus `?`,
  `/` and `*` work on a Norwegian keyboard as on an American one.
    - A character that is not a letter is matched as itself, whatever Shift, Option or AltGr the layout
      took.
    - A letter is matched by its case, and `shift` says so.
    - A letter key that Option or a non-Latin layout turned into another character is matched by its
      place.
- **`mod`.** This is ⌘ on a Mac and Ctrl on other systems. The other one refuses the press. A binding
  with `alsoCtrl` is the exception: Ctrl on a Mac also answers it. For every other binding, Ctrl keeps its
  editing keys in a field.
    - The palette has `alsoCtrl`, so ⌘K and Ctrl K both open it there and close it again. The list's own
      Ctrl keys are off, so Ctrl K has one meaning.
- **Quiet keys.** Keys do nothing while a person types in a field. In the same way, a slider keeps its
  arrows and a button its Space. Keys also do nothing while a dialog, a sheet, a menu, an overlay or the
  shell's palette is open. A binding can ask for these cases (`inFields`, `inDialogs`).
- **`scope`.** A binding with `scope` answers only inside an element marked `data-shortcut-scope`, before
  the same key outside it.

A binding with `next` is a sequence, G then D (`key: 'g', next: 'd'`), for a two-key way to a place:

- The second key must come within a second.
- A sequence never answers in a field, whatever `inFields` says.
- Escape, any other key, or the end of the time drops a first key that waits.
- A single-key binding on the first key of a sequence still runs when it is clear that no second key
  comes. This is when the time ends, or at once when another key follows. That other key then acts as
  itself.

The registry does not refuse such a clash. If it did, a screen's key and a sequence bound in another
place would fail where they meet. Only a key that starts a sequence has the wait. Every other key runs at
once.

The binding of a later screen comes before that of an earlier one. The shell's own come last: the
palette's ⌘K or Ctrl K, which a second press closes, and `?`.

`ShortcutsDialog` lists every binding with a `label` under its `group`. `keyLabels` writes the keys as
the device writes them. A sequence shows as its two keys with "then" between (the word `sequence`, which
the app can give). After these come the groups that an app gives for keys that it answers itself. The
dialog knows each shortcut by its id and keys together:

- If an app's shortcut has the id of a bound one but other keys, it is listed beside it.
- If it has the same id and keys, it is listed once, in the app's words and group.

With `shortcuts` on `Shell`, the shell keeps the dialog. `?`, bound once, opens it, and so does the
account menu. `shortcutsOpen` with `onShortcutsOpenChange` holds it from outside, as for a palette row
built beside the shell.

The `keys` of a palette row take a sequence in the same way, with its second press in `next`. The second
press is drawn after the first with the palette's `sequence` word between, as the dialog draws it.
`bindingKeys(binding)` from `lib/keys` gives both from the binding that runs the command, with a chord as
one press. `useShell()` gives a screen inside the shell `openPalette` and `openShortcuts`.

The `/` of `SearchField` is also a binding, on the field's own input, so no mark on the box finds it. An
app that answers `/` itself turns `shortcut` off. It can mark the input with a `data-*` attribute through
`inputProps`, which passes on any `aria-*` or `data-*`. The `label` of the field names it (as "Search
jobs") where the placeholder stays Search. The page around it names what is searched.

An app can hold the palette from outside (`paletteOpen`, `onPaletteOpenChange`). If the app does not, the
palette opens where nothing is over the page. It also opens over the results of a `Search`, such as that
of the top bar. These close as it opens, and the palette takes the place of the search. Over any other
layer it stays closed.

`mayOpenPalette(over)` is asked first, with the layer on top, and decides in its place. That layer is a
dialog, a sheet, a menu, the results of a search, an overlay from `useOverlay`, or null. For example, the
answer is no over an app's own full-screen view. It is yes over an app's own search, which the app closes
as the palette opens.

`overSearch(over)`, from `Shell`, says if the layer is the results of a `Search`. Thus an app's own rule
never reads how the library marks them. On a touch screen the palette has a Close button.

The results of a `Search` open on typing, a press on the field or the down arrow, never on focus alone.
Thus they stay closed when the palette or the shortcuts dialog closes and gives the focus back to the
search.

Results belong to the query that they answer (`useSearch` tags each state with it):

- While the next answer comes, the results of an earlier query cannot be used, in `Search` and in the
  palette. Thus the list does not jump, and nothing from the old query opens as a result of the new one.
- The wait shows only when it has run `wait-shown` (300 ms, a token). Then the earlier results dim. If
  there are none, the list says that it is searching. An answer that comes sooner draws neither, so the
  list never flickers between keys. This is frequent where there is no pause in typing (`debounce: 0`).
- A failed search shows its failure (`words.failed`) over a Retry row, whatever was listed before. The
  palette never says that no command matches while its search shows its wait or has failed.
- Old results stay only while a person refines a query in one open list. When the field is emptied or the
  list closes, they go. Thus a query typed after that says that it is searching.

`routeKey` on `Shell` moves the focus out of the field from which a result was opened. The focus goes to
the first `h1` of the new page that a reader can see. It is an `h1` that is laid out, and is outside any
inert or `aria-hidden` part. It must not be one of the headings shown as the route changed, unless its
words changed. If the page still loads, the shell waits for it. The wait ends after 3 seconds, or when
the reader presses a key or the pointer.

`useOverlay(open, { onClose })` makes an app's own overlay behave as a dialog. The page outside it is
inert, and the focus moves in. Escape closes the overlay on top, and the focus goes back where it was.
The drawer of `Shell` and its panel over a narrow window use it.

`useScrollMemory(key, ref)` keeps the place of a scroller for each key for the session. It keeps it in
session storage, or in memory where that is refused. It puts it back on return. If no ref is given, the
scroller is the content of the shell.

A `DataTable` that scrolls itself keeps its place with `scrollKey` in the same way. It draws the rows in
view at that place. While the place is past the loaded rows (`hasMore`), it asks for more until they
reach it, also where a button loads them. `scrollerRef` gives the app its scroller.

`useReducedMotion()` says if motion is reduced, for motion that a script draws. It reads the look's own
`motion`, and else the system's, and follows both.

On a phone the drawer of the shell draws the rail expanded, with its account. Its rows are as tall as a
touch target (`--spacing-finger`) below `md`. This is so even where the app holds the rail `collapsed`.
These close the drawer:

- the end of its head;
- a row chosen in the account menu;
- a press on a link;
- a change of the app's `route` (the path or key of a location). Thus the palette and the app's own
  navigation leave it in the same way.

`drawerOpen` with `onDrawerOpenChange` holds it from outside.

A `banner` (a `Banner` that says that the server is not answering) is between the top bar and the
content, and scrolls with neither. The root of the shell pads the safe-area insets on all four sides, for
a home-screen web app and a notch. They are zero unless the app's page sets `viewport-fit=cover` in its
viewport meta.

The tabs of `SidePanel` are a tablist (Base UI's tabs, as `Tabs` uses). Its content is their tabpanel,
labelled by the shown tab. The arrows move between the tabs. The head of a panel with one tab is a title
that names it, because there is nothing to switch to. `soleTab="tab"` keeps a tablist of one for a panel
whose tabs come and go, so its header keeps its shape.

Below `lg` the shell draws the panel as a sheet from the right. With `panelStrip`, below `md` its tabs
are in a strip at the foot of the screen in place of the toggle. Each tab is as tall as a touch target,
with the tab's `icon` over its label. A tab raises the panel as a sheet from the strip, on that tab. The
open tab lowers it. The content of the sheet is the tabpanel of the tab in the strip.

Some desktop windows hide their native title bar (Electron's `hiddenInset`, Tauri's `Overlay`). In such a
window, `desktop` on `Shell` makes its top strip the title bar of the window. The strip is the head of
the rail, the top bar and the header of an open panel.

- Electron moves the window from the strip through `-webkit-app-region: drag`, and every control in it is
  opted out.
- WKWebView ignores that. Thus a press on the strip outside its controls calls the app's `onWindowDrag`
  (Tauri's `startDragging`), and a double click calls its `onWindowZoom`.
- `trafficLights` leaves space at the start of the strip for the buttons that macOS draws there
  (`--spacing-traffic-lights`, 80px, or the app's pixels). The space is in the head of the rail, or in
  the top bar where no rail shows. The sidebar button is just after the space in both states. Beside a
  collapsed rail, it is over the start of the top bar, which leaves room for it. In a shell without a top
  bar, the button and the name are in a row below the head.

`SignIn` and `AppBar` take the same `desktop`. The library imports no desktop shell. `isDesktopShell` in
`lib/desktop` reads which one a page runs in.

Every part that goes full screen goes through `lib/fullscreen`: the fullscreen view of the player,
`VideoPlayer`, a map, and a pane opened with `fullscreen`. It uses the browser's full screen, unless the
app gave the library that of its window as `desktop.setFullscreen`. This is Tauri's `setFullscreen`,
which WKWebView needs because it has no full screen for an element.

Then the window goes full screen through that call, and the element of the part covers it. The element is
in the top layer where the webview has one, and Escape leaves as in a browser. The app reports
`desktop.fullscreen` as it changes, so the element also closes when the window leaves in its own way.
`useFullscreen` follows both, so the space for the buttons of the window is correct in both.

## Code

Code is colored from the `code-*` tokens. These are keyword, operator, punctuation, string, regexp,
number, constant, comment, function, variable, type, property, tag, attribute, heading, link, inserted,
deleted and invalid. `code-bracket-1` to `-3` are for bracket pairs by depth. The base theme sets them in
light and dark. Every theme whose ground they would not suit sets them again. `steel` and `ember`, on the
base's cool gray and on a near white, keep those of the base.

Shiki highlights `Code` and the fences of `Markdown` through one theme whose every scope is a `code-*`
variable. The highlight style of CodeMirror in `CodeEditor` reads the same tokens. Thus code follows the
theme and scheme with no second pass. The highlighter knows the common languages and `jq` (a grammar of
the library's own). Each loads the first time that it is drawn. An app adds more with `registerLanguage`
from `lib/highlighter`.

One parser, `lib/ansi`, reads ANSI output. `AnsiText` and an `ansi` fence share it. The sixteen colors
are in the kind and status inks, and 256-color and 24-bit color are as they are.

`Markdown` embeds an app's own parts in a text where the text has `<!-- part:ID -->` (another word
through `partMarker`). They come through its `parts` map or function. Thus the text stays one document
with its headings and anchors.

One module, `lib/wiki-links`, reads notes that link to each other. `[[Note]]`, `[[Note|words]]` and
`[[Note#Heading]]` link to a note by its name, and `#tag` tags it. Neither is read inside code. The
`links` of `Markdown` draws them as links that the app follows:

- `onOpen` opens a link. A link to a note that `exists` denies is drawn faint.
- `label` gives the words that a link without its own shows, such as the title of a note for its path.
- `onTag` is for the tags.

`wikiLinksIn`, `tagsIn` and `mentionsOf` give an app the links of a note, its tags, and where a name is
written unlinked, for backlinks. The line of a backlink is drawn as Markdown in the row that opens its
note. `live={false}` draws every link as its words, and `highlight` marks the name where it is in the
line.

A note is read as a vault writes it:

- Its YAML frontmatter is left out (`frontmatter`, `splitFrontmatter`).
- HTML comments are never drawn.
- The title of a callout is the rest of its first line, and `-` or `+` folds it. The further callout
  markers are drawn as the nearest of the five kinds.
- `==words==` is highlighted.
- `![[...]]` is an embed: a note through `links.embed`, an image at the size after its bar, any other
  file as a link.
- `resolveUrl` points the address of an image or a link at the app's own server.
- `%%comments%%`, inline footnotes and block ids are not read. A single line break stays a space, as in
  CommonMark.

A text is read once into its tree (`lib/markdown-parse`), and then the tree is drawn. The tree is mdast,
with the nodes above as nodes of their own. It holds what the text says and never what the app allows.
What the app allows is applied when the tree is drawn.

`parseMarkdown` in `lib/markdown-tree` reads the same tree without React, and also reads the properties
in its frontmatter. Thus a server reads a note once for every renderer. The `tree` of `Markdown` draws it
as the text would draw. `markdown/` in sokkel-design holds the format and the fixtures that every reader
matches.

Any other link opens in a new tab unless `onLink` takes it. Thus the app's own routes and the times in
the notes of an episode stay in the page.

Text that other people wrote is held to what the app allows:

- `images={false}` draws an image as its alt text and address, and fetches nothing.
- `linkSchemes` lists the schemes that a live link may have (`relative` for a path, a query or a
  fragment). It draws any other link as its words.
- A `javascript:` link is never live.

`headingOffset` sets the headings of such a text under those of the page, and `inline` draws it as one
line of help. Raw HTML is shown as typed unless `allowHtml` is set, and only then rehype-raw and
rehype-sanitize load.

`DiffView` draws two versions of a text as one list of lines, by the longest run of lines that they
share. Its header counts the lines added and removed. It leaves out a side with none, and shows "No
changes" when the two are the same. It holds an app's `actions` after the counts.

Unchanged lines further than `context` (3) from a change fold into a row. The row shows how many lines it
holds, and a press opens them. Thus a long document opens on its changes. `foldDiff` is that fold as a
function, and `context={Infinity}` draws every line.

An apply plan sets a `DiffView` beside a `ConsequenceList`. These are the rows of what an action takes or
changes, under a heading that labels the list. Its other props go to its root.

## Translating

Every word that a part says is a prop with an English default, and every word has a stable message id.
Thus an app translates the library from one catalog. The words of a part are its `<NAME>_WORDS`, with
`<NAME>_PART` beside them (`lib/words`). `<NAME>_PART` holds:

- the id of the part, which is the name in camel case (`DATA_TABLE_WORDS` is `dataTable`);
- the names of the arguments of each phrase, in the order that the phrase takes them;
- the parts whose words it spreads. Those words keep the ids of those parts.

The id of a word is the id of the part and the key of the word (`dataTable.rows`). For a nested word it
is the path to it (`emojiPicker.groups.recent`, `emojiPicker.tones.0`).

A phrase is a word that takes arguments. Each phrase has its English as an ICU message in
`<NAME>_MESSAGES` beside the words (`rows: '{count, plural, one {# row} other {# rows}}'`). A phrase in a
group or a list of words is named in both by its path inside the words (`args: { 'alerts.failed': 'count'
}`). The types fail a part that leaves one out.

A test formats each message and its English function over sample arguments and compares them, so the two
always agree. It also checks that every `<NAME>_WORDS` has its part under the id that its name makes.
Some phrases format and do not say (a list joined, a value worked out, markup). Such a phrase has a null
message, and only `words` changes it.

`bun run messages` writes the catalog of each package, `messages/en.json`, from the parts. It has every
word by id, with a plain word quoted where ICU would read it differently. `--check` fails a catalog that
the parts no longer make. Each package also ships translations beside it, one catalog for each locale,
written by hand. They are Norwegian Bokmål (`messages/nb.json`) and Filipino (`messages/fil.json`), each
with the English from which it was made (`messages/nb.from.json`).

`--check` compares a translation with the English. These fail it:

- an id that the English does not have;
- an English id that the translation does not have;
- a message that does not parse;
- a message that takes other arguments than the English;
- a `plural` or `selectordinal` branch that its locale can never choose;
- a message whose English changed since it was translated.

A branch is `other`, `=N` or one of the locale's `Intl.PluralRules` categories for that kind. Thus `few`
fails in Norwegian, which has only `one` and `other` for counts and only `other` for ordinals. The
branches of the English are checked against the categories of English. Thus a word added or changed in
English gets its translations in the same change. `bun run messages --stamp nb <id>` records the English
from which each new translation was made.

A translation that a machine drafted counts as unverified until a person who speaks the language checks
it. `bun run messages --verify nb [id...]` records that check in `messages/nb.verified.json`. The record
holds, by id, the English and the translation as they were (`{ "from": ..., "text": ... }`). If no id is
named, it records every translated message.

An entry counts only while both still match, as Weblate and Crowdin drop an approval when either side
changes. An entry that no longer matches is a stale verification. `--check` warns of it and does not fail
on it. For each package and locale, `--status` prints how many messages are translated, stale (their
English changed since they were stamped) and verified. Only a speaker runs `--verify`. An agent never
marks a translation verified.

The tool behind `bun run messages` ships in the core as the bin `sokkel-messages`. An app runs it over
its own words, kept in the same shape (a `<NAME>_PART` and `<NAME>_MESSAGES` beside each `<NAME>_WORDS`):

- `sokkel-messages --parts 'src/**/*.{ts,tsx}' --out messages` writes `messages/en.json`. `--parts`
  repeats, and both flags default to those values.
- `--check`, `--stamp nb [id...]`, `--verify nb [id...]` and `--status` work as here.
- It runs with bun, which reads the TypeScript that it imports. Thus an app needs bun installed. The
  app's parts must be in modules that bun can import on their own (the `.shared` modules, with plain
  values).
- A part of an app can take a word unchanged from a library part that it names in `from`. Such a word
  stays under the library's id and out of the app's catalog.

An app gives a catalog to `LocaleProvider` with its `locale`. This is a shipped catalog, or one that the
app translated from `en.json` itself with any ICU tool. Every part asks for its words through
`useWords(PART, words)`. The part's own `words` come first, then the catalog's translation, then the
English.

The library's own ICU subset, `lib/message-format`, reads the catalog. It has:

- arguments;
- `plural` and `selectordinal` with `#`, `=n` and `offset`;
- `select`;
- `number`, `date` and `time` with their styles and the common skeletons. For a number these are
  `integer`, `percent`, `compact-short`, `compact-long`, `group-off` and `.##`. `sign-except-zero` (`+?`)
  and `sign-always` (`+!`) are for a change such as +3.

The subset loads with the provider, so an app without one pays only for the hook. Plurals follow
`Intl.PluralRules` in the locale. `useLocale()` gives the locale of the provider, or `en-US` without one.
Every number, date, list and sort that the parts write follows it. A part's own `locale` prop still wins.

## Typefaces

Plex Sans and Plex Mono are the default. Geist and Geist Mono are the one alternative that a theme sets,
through `--typeface-sans` and `--typeface-mono`. The x-height of its mono is at `--mono-x-height: 0.462`
and `--mono-x-height-small: 0.503`. This is the same share of Geist's x-height as the default has of
Plex's. Both pairs were picked after mono was sized to its sans.

Terminal text has a face of its own, `--typeface-terminal`. It is JetBrains Mono NL patched as a Nerd
Font Mono. It is subset to Latin, box drawing, and the Powerline and Octicons glyphs that a prompt or a
run state shows. It ships as files in the core (`src/styles/fonts/`) under the SIL OFL. `LogView` sets
its own `--typeface-mono` to it, so the size rule still applies. The typeface of a theme or of the look
does not change it.

Text is 15px (`text-sm`) on the page and in the components. Inputs are at 16px on a phone, so a field
with the focus does not zoom. Every size comes from a token:

- In the interface: `text-xs`, `text-sm`, `text-title`, `text-page`, `text-stat` and `text-display` (the
  title of a fullscreen view).
- For the text that ECharts draws: `--chart-text-size`, `--chart-text-size-small`, `--chart-stat-size`
  and `--chart-stat-size-small` (the figure of a gauge on a phone).

A component sets its text by role, never by a size and a weight of its own. Each role is a token in
`tokens.json` and a class of the same name. It gives the size, line height, weight and tracking, and a
`font-*` class still overrides these:

| Role                        | Class                       | Size / line             | Weight    |
| --------------------------- | --------------------------- | ----------------------- | --------- |
| Page title                  | `text-page-title`           | 24 / 32, tight tracking | 500       |
| Detail or dialog title      | `text-detail-title`         | 16 / 24                 | 600       |
| Section or card title       | `text-section-title`        | 15 / 22                 | 500       |
| Compact panel head          | `text-head`                 | 13 / 20                 | 600       |
| Table column or group head  | `text-column-head`          | 16 / 24                 | 500       |
| Body and controls (actions) | `text-body` (`text-action`) | 15 / 22                 | 400 (500) |
| Field label                 | `text-label`                | 15 / 20                 | 500       |
| Help and metadata           | `text-help`                 | 13 / 20                 | 400       |
| Badge and status            | `text-badge`                | 13 / 20                 | 500       |
| Main statistic              | `text-statistic`            | 32 / 36                 | 600       |
| Hero statistic              | `text-statistic-hero`       | 48 / 56                 | 600       |
| Fullscreen media title      | `text-media-title`          | 48 / 56                 | 600       |
| Brand name on a sign-in     | `text-brand-name`           | 48 / 56, tight tracking | 700       |
| Sign-in title               | `text-welcome-title`        | 32 / 36, tight tracking | 700       |
| Eyebrow over a title        | `text-eyebrow`              | 15 / 22, wide tracking  | 500       |

Code takes the size around it at 400, or 500 for emphasis, in mono adjusted by `font-size-adjust`. Every
size and role sets `--mono-adjust`, the body or the small share, and mono reads it. Thus a size given by
a variant counts too, and a sans face inside mono drops it. Plex Mono ships at 400, 500, 600 and 700, so
no weight is synthesized. Page and detail titles wrap. Card titles take `titleLines`, and show their
whole text on hover when they are cut.

## Primitives

This is the shadcn `base-nova` set on Base UI, restyled to the tokens: accordion, alert, alert-dialog,
aspect-ratio, attachment, avatar, badge, breadcrumb, bubble, button, button-group, calendar, card,
carousel, checkbox, code-block, collapsible, combobox, command, context-menu, dialog, direction, drawer,
dropdown-menu, empty, field, hover-card, input, input-group, input-otp, item, kbd, label, marker,
menubar, message, message-scroller, native-select, navigation-menu, pagination, popover, progress,
progress-ring, questionnaire, radio-group, resizable, scroll-area, select, separator, sheet, sidebar,
skeleton, slider, spinner, switch, table, tabs, textarea, toast, toggle, toggle-group, tooltip and trace.
Two more are the library's own, for sound: bar-visualizer and waveform.

Every part, primitive or pattern, names its props in one way, that of Base UI:

- A state that an app may hold is `x`, `defaultX` and `onXChange`. Thus a value is `value` and
  `onValueChange`, and a close is `open` and `onOpenChange`. A selection that a part keeps is `selected`
  and `onSelectedChange`.
- A press that picks one item is `onSelect(item)`.
- Sizes are on one scale, `2xs` to `2xl`, with `md` the ordinary size. A button drawn square for only an
  icon says `square`, and does not take a size of its own.

`AGENTS.md` gives the full rules, and `src/rules.test.ts` fails a part that does not follow them.

## Patterns

These are the patterns:

- **Frame and layout**: Shell, Rail, AppBar, SubNav, Page, PageHeader, PaneHeader, Toolbar, Section,
  Surface, the layout components (Stack, Row, Columns, Split, Fill) and SplitPane.
- **Fields, money and inspector rows**: Field, TextField, SelectField, DateField, TimeField,
  DateTimeField, NumberField, MoneyField, Money, InlineField, PropertyGroup, PropertyRow, VectorField,
  SliderField, CheckboxField, CheckboxList, ChoiceList, CodeField, SwitchField, SearchField, QuickAdd and
  FileField.
- **Lists, tables and short values**: FilterChip, FilterBar, SavedViews, FormBar, InlineEdit,
  SelectionBar, DataTable, StatusChip, Chip, PersonAvatar, PersonRow, MetaLine, DueText and
  AttachmentList.
- **Buttons and the rest**: IconButton, StarButton, SplitButton, DownloadButton, AccountMenu, SidePanel,
  DialogShell, ConfirmDialog, TreeSelect, AsyncSelect, CapabilityPicker, SignIn, RelativeTime, ApiLink,
  TagChips, DetailSheet and UptimeBar.

Every example arranges and builds its screens from these, never by hand. Thus a fix in one reaches them
all.

Each message has one part, chosen by what it says and how long it stays:

- `Banner`: a state of the whole screen or app that stays until it changes (the server is not answering,
  a read-only instance, a pending upgrade). It is a strip across the edge of the screen.
- `PageState`: how a read of the page's or a section's own data ended (loading, failed, empty). It is in
  the place of that data, with Retry.
- `Problem`: one thing that went wrong, said for a person, beside what it is about (a refused save, an
  import that failed). The raw message is folded away.
- `Callout`: what a reader should know about the content around it, not a failure.
- The `alert` primitive: the bare box under none of them. It is for a short message in the flow of a
  form, such as a refused sign-in in `SignIn`. Try one of the four above first.
- A toast (`primitives/toast`, `toast.add`): what an action just did. It goes away on its own. It is
  never a state that stays, which is a `Banner`, nor a failure that a person must act on, which is a
  `Problem`.

The library has one toast, `primitives/toast`, on Base UI's Toast, as every other overlay is on Base UI.
Thus it is in the same layers (`z-toast`), with the same tokens, focus ring and buttons. An app puts
`Toaster` around its root once and calls `toast.add` from anywhere. Its `place` puts the toasts at the
top when the bottom has controls that they must not cover.

`Banner` is the strip at the edge of a screen for a state that stays. `Callout` is a boxed note in the
content beside what it is about. It has five tones (neutral is one of them), with a hairline edge on all
sides and no colored rule. `Problem` says what went wrong for a person, with the raw message folded away.

`PageState` draws the states in which a read ends (loading, failed, empty, the content). The states of a
table are the exception: `DataTable` draws them itself (`loading`, `error`, `empty`). The heading of a
failure is what the server answered, and `onRetry` gives a way to read again.

`tone="warning"` is for a failed read of secondary data that the page can do without. It is drawn in the
warning tone and announced as a status, not as the failure of the page. Its heading is about a part of
the page (`partRefused`, "Part of this page could not be read"). The heading of the critical tone says
that the server refused the read of the page.

`headingLevel="h1"` makes the heading of a failure that of the page, where the state replaces a whole
page. An example is a detail page whose record failed to load. Thus `routeKey` has a heading to focus.

`Surface` sets content on the ground of a card, of a panel (`well`) or of the page (`inset`). It clips
nothing, so a focus ring at its edge shows whole. If it has no padding, its first and last children take
its corners.

A person types in `DateField`, `TimeField`, `DateTimeField` and `NumberField`. Each reads the typed text
by one format, and writes the value back in that format when the field loses the focus. If the text does
not read, the field shows this with the issue mark and keeps the value as it was.

Dates and times cross the API as ISO strings with no zone, never as `Date`s. These are `2026-11-09`,
`02:00` and `2026-11-09T02:00`, as HTML's `date`, `time` and `datetime-local` inputs hold them. Thus a
day never moves across a time zone, and the app names the zone in which a time is read (`zone`). A value
outside `min` and `max` is kept, and the field says so, with an action that puts in the bound.
`onIssueChange` tells a form what a field finds wrong, so the form can count it.

The display format is a prop, because these fields do not read the locale of `LocaleProvider`: `format`,
`clock`, and the `format` and `parse` of a number, with `localeNumber` for the marks of a locale. The
date fields pick from the calendar, loaded on first use. `SchemaForm` draws numbers with `NumberField`.
It keeps the browser's own date input, because the calendar would put the forms page past its budget.

Money is held as whole minor units of its currency (cents, øre, yen), never as a float of whole units.
One module, `lib/money`, writes it:

- `formatMoney` writes a sum in the locale, with the currency's own decimals (from `Intl`, or an
  `exponent` given). The symbol or code is where the locale puts it, and a negative sum has the minus
  sign (U+2212).
- `moneyNumber` writes and reads the sum of a field.
- `Money` draws a sum in tabular figures on one line, for a stat, the cell of a table or the aside of a
  row. Its `was` strikes through the sum that it replaces.
- `MoneyField` is `NumberField` in minor units, with the mark of its currency beside the number. It
  refuses a sum finer than one minor unit (`NumberField`'s `places`).
- `LineItems` lists lines of money with their total. A credit is in the good ink, and there is a rule
  before the total.
- `MoneyChoiceField` offers a few sums as one segmented choice. Other opens a `MoneyField` for any other
  sum.

The rows of an inspector are `PropertyRow`s in a `PropertyGroup`. The name of each property is in a label
column that the group sets to one width. This is `labelWidth`, a step of the spacing scale, as a CSS
variable that the rows read. Thus every control starts at the same line. `InlineField` instead sizes its
label to its words.

A number there drags. `NumberField` with `scrub` moves its value one `step` for each pixel as its label
is dragged sideways. With Shift it moves a tenth of a step. The value stays within its bounds
(`hooks/use-scrub`).

Drawn `bare` in a row, its handle is the label of the row. `VectorField` writes two, three or four
numbers in one row. Each is behind a tag in its axis color (the `axis-x` to `axis-w` tokens) that scrubs
it.

The typed fields that an inspector uses take `size` (`xs`, `sm`, `md`) for its dense rows. `SliderField`
`editable` puts a number box beside its slider.

`CronField` takes a five-field cron expression, reads it back in words and lists its next runs after
`from`. The expression is wall-clock time in `timeZone`, an IANA name, UTC by default. The runs are
counted and drawn in that zone, each with its offset outside UTC. The offsets of the zone are as
`Intl.DateTimeFormat` gives them, with no time-zone library.

Across a change of clocks it does what Vixie cron and cronie do:

- A time that the clock skips in spring runs once, at the instant when the clock jumps. Thus 02:00 and
  02:30 in Europe/Oslo on the last Sunday of March run at 03:00.
- A time that the clock passes twice in autumn runs once, at its first pass.

`nextRuns(expression, from, count, timeZone)` and `zonedTime` in `lib/cron` are the same reading for an
app's own use.

The server of an app can read the runs back. Such an app passes them as `runs`, in place of the field's
own. `runsPending` shows the field's own reading muted beside "Checking" while the app asks. `invalid` is
the server's refusal in its words, shown as the issue of the field with no runs listed. After an app
passes `runs` or `invalid`, the verdict of the server is that of the field.

The server can take an expression in a syntax that the field's own five-field reading does not know (`L`,
`#`, `W`, `?`). This expression is valid and shows the server's runs. The field's reading then only puts
it in words, and leaves the words line empty when it cannot.

The zone is named once, beside the label. An empty field shows no issue, no words and dashed runs, with
`placeholder` as an example in the input. `readOnly` draws a saved schedule: the expression in the code
face with its reading and runs, and no input. `describeCron(expression, words)` takes `CronWords`, one
phrase at a time with English defaults (`CRON_WORDS`). Thus an app reads schedules back in its own
language through `describe`.

`SecretField` takes a secret that a form sets and never reads back, such as the token of a connection.
With one already set (`sealed`), it shows this, masked, and when it was set (`setAt`). It stays as it is
unless Replace opens an empty input for a new one. Cancel or Escape seals it again. Its value is the new
secret or undefined, so a form leaves an unchanged secret out of what it sends. The label of the field
names Replace (`words.replaceLabel`, "Replace password"), so two sealed secrets are told apart.

`SchemaForm` draws a `writeOnly` property with `SecretField`, and passes its label on. The field is
sealed where the `sealed` of `useSchemaForm` names a secret as set. A required secret that is set asks
for nothing more.

`RepeatedGroup` is marked as a field is. It has a star after its name when `required`. The issue mark
beside its name is for what is wrong with the group as a whole. `SchemaForm` draws its lists of records
with it.

A records app is built from the same parts (Apps/Records):

- A `Rail` entry says what its place holds on a second line (`description`). The Go to rows of the
  palette repeat it.
- The `hint` of a palette row is words, and its `code` is an id in the code face.
- `Stat` as a `tile` is a count on a card of its own. The dot of a state is before its label and a note
  is under it. It leads to what it counts. `emphasis` edges the one that asks for work.
- `UptimeBar` is the record of a thing over the last days. It has one bar for each day, in the color of
  its state or by its uptime. In a box too narrow for all the days, the oldest are left out. The day
  under the pointer shows below with its note.
- `Badge` takes a `kind` color for a categorical value, such as the sort of form that a card is.
  `Segmented` options take a count and the dot of a state.
- `Section`, `PaneHeader` and `Field` take a `description`. That of a field is between its label and its
  control.
- The `tone` of a `Section` has two values. `graph` draws its body on the ground and dot grid of a graph
  canvas. It is for a fitted graph or any drawing with no ground of its own. `critical` marks it with a
  rule in the critical tone across its top and a warning mark before its title.
- The heading of a section labels it, and `headingId` sets the id of the heading. `bodyClassName` lays
  out the content of its body.

A star in its label marks a required `Field`. With `requiredMark="word"`, the word after the label and
outside it marks the field. Thus only the label names the control, which says that it is required with
`aria-required`. `fallback` says under the control what applies when the field is left empty.

`SchemaForm` takes both, `requiredMark` and `fallbacks`. With `fallbacks`, a schema `default` shows under
its field, and nothing shows for a `null` one. It shows only when a value is set, because an unset field
shows the default in its place.

An optional field that is unset and has a schema `default` shows the default, muted, as what applies.
This is "normal (default)" in the place of a select or an input, or the word beside a switch. The value
does not hold it. When a person chooses it, the value holds it. The first choice of the select ("Default
(normal)", `words.useDefault`) or an emptied box goes back to unset. `initialValue` writes only the
defaults that a field cannot show in this way: those of a required field, an object or a list.

An object of any keys can have values that are each one scalar (headers, query parameters, environment
variables). It is a table with a key and a value on each row (`schema/MapField`), with Add and Remove.
The label of the map names the boxes and the Remove of each row ("headers key 1", "Remove headers
Accept": `words.mapKey`, `mapValue`, `removeEntry`). The table refuses a key given twice and leaves it
out of the value.

A field can take several scalar types (`anyOf` of a string and an integer, as "16KB" or 16384). It is one
text box, read as the narrowest type that the text parses as (integer, number, boolean, then text) and
checked against the schema. `hold` keeps a field's own refusal of what was typed, and this stops the
submit as an issue does.

`fold` shows the required fields and those set when the form is first drawn. It puts the rest behind one
disclosure ("3 more fields", `words.more`), which opens by itself while one of them has an issue to show.
`useSchemaForm` keeps its own value from `initial`, or follows one held from outside (`value`,
`onValueChange`), as with a document edited in an editor beside it. `blocking` says if the value would be
refused, shown yet or not, so a verb can be shut quietly.

The `field` hook answers a control or its parts. The parts are the `control` that the issue mark is on, a
row `below` it, and a `note` beside the label (`Field`'s `note`). `words.secret` reaches each
`SecretField`. The words for each issue load with the checker (`schema/issue-words`). Before that, the
form reports only a number that does not read and a checker that cannot be fetched.

`ItemHeading` is the heading that `ItemCard` draws for one thing, on its own. It is the name, or else the
code. The code is drawn once in the code face, under the name (`stacked`) or beside it (`inline`). The
heading is in the size of a panel or a dialog. It takes a leading `glyph`, `chips` and a one-line
`description`. `PageHeader` decides its title and code by the same rule.

`DetailSheet` is the detail of one thing in a sheet from the right. Its chips and actions are on one line
under the title. Its body is the parts that the thing's own page draws. `SourceSheet` is one.

`StatusChip` knows the nine run states and the four states of a health check without a map. The four are
`ok` (good), `warn` (warning), `fail` and `error` (critical). An app names its own states (`draft`,
`review`, `published`) in a map, with their words and a color. The color is good, critical, warning,
info, neutral or that of a run state. The app gives the map to one chip as `statuses`, or sets it once
for the app with a `StatusProvider`. The provider adds to the run states and may reword or recolor them.

The `status` of `Dot` and the event `tone` of `Timeline` read the same map. `useStatus` gives the color
of the state to a part that takes a CSS color (the `dot` of `Stat` and `Segmented`). It gives the raw
token, never a `--color-*` name, which exists only when a class uses it. A state that no map knows shows
by its name and is drawn neutral.

A `Dot` alone is decoration:

- `label` names it as an image.
- `tip` explains it in a tooltip, which a keyboard reaches with `focusable`.
- `say` writes the word beside it where the state is news.
- `outline` draws it hollow in the ink of the tone, for a state not known.
- Its sizes are 6px, 8px (`md`, the status dot, which the `dot` of `StatusChip` also draws) and 10px
  (`lg`, the default).

`Chip` says any other short value. It is neutral, good, critical, warning or info in its own ink. It can
also be `outline`, a hairline edge with no wash, or `absent`, dashed.

`hue` gives it the color of a category instead. This is one of the five of the chart palette (1 to 5) or
a kind color by name (`blue`, `violet`, `green`, `pink`, `teal`, `jade`). Each is a wash with its ink,
edged faintly in the color as a kind badge is, and a block badge passes its `hue` on. A category has one
look, edged, and there is no `edged` option. Thus a chip that tells kinds apart reads the same as a kind
badge everywhere.

These props set the rest of a `Chip`:

- `mono` and `icon` set its face.
- `onSelect` makes it a button, and `href` a link through the `LinkProvider` (`external` opens a new tab
  with a mark, as `TextLink` does).
- `menu` makes it the trigger of a menu, which lines up at `menuAlign`.
- `onRemove` ends it in a named remove button.
- A chosen toggle (`selected`) is edged in its ink over a stronger wash.
- `size="md"` makes a chip that is alone as a control as tall as a control, and as tall as a touch target
  on a phone.

`StatusProvider` and `useStatus` are a module of their own, so a part that draws the color of a state
does not include the chip. `lib/status` holds the types of the map, the run states and each color as a
CSS color.

A button that cannot be pressed now says why. `reason` on `Button`, `IconButton` and `SplitButton`
disables it and shows the reason on hover and focus. A tap by touch or pen, which has no hover, also
shows it. The button stays in the tab order, so a keyboard reaches it. `SwitchField` takes `reason` too,
and shows it in a line under its label.

The whole row of a `SwitchField` is the label. A long label breaks within its space and its note wraps
under it, never under the switch.

A button whose press is under way takes `busy`. It shows a `Spinner` in place of its leading icon (the
icon of an icon-only button), or before a label with no icon. The label stays. The button is shut
(`aria-busy`, `aria-disabled`), but keeps its focus and its look.

These are the parts around a button:

- `IconButton`: its `tooltip` says a longer sentence than its name. `shortcut` draws the key that does
  the same as a `Kbd` in the tooltip. `destructive` tints it in the critical tone under the pointer, as
  `destructiveHover` does for any `Button`.
- `PointMenu` opens a menu at a point and not from a trigger, such as where a right click landed. Its
  rows are given as data, with an optional head in the code face.
- `SplitButton` joins the main action to a menu of other ways. `label` and `title` name its main half
  apart from a short face.
- `DownloadButton` goes from idle, through n of m (or a share, for bytes) on a `ProgressRing`, to kept.
  It has a cancel and, when the app can pause, a pause and a resume. The app keeps its state.

A menu is as wide as its longest row. It is never narrower than its trigger nor wider than the screen. A
menu that holds checks keeps their marks in a gutter at the start, and its plain rows start after that
gutter. On a phone, the rows of menus, commands and comboboxes, and tabs, are as tall as a touch target.
A bare trigger of a menu or tooltip gets a full touch target there and does not grow.

`RelativeTime` says a time as "3 minutes ago" through `Intl.RelativeTimeFormat`. The instant shows on
hover. The time ticks on its own clock unless the app passes `now`. `ApiLink` names the request behind a
screen as a chip that a person can copy.

`TagChips` shows its tags as mono chips, as many as fit the space that its row has left. The rest are a
+N, named by the tags that it replaces. In a `DataTable` cell it fits the space of its column
(`useTableCell`, a small module of its own, so the tags do not include the table). On a stacked card it
wraps and shows them all.

The `row` layout of `DescriptionList` sets its facts in one wrapping line. A `DescriptionListGroup` holds
lists split around a form or a heading on one term column. Each one-column side list is a subgrid of its
tracks.

`ListRow` takes a `tooltip` and `wrap`. `ListRows flush` sets its rows square at a panel's own inset with
hairlines between, or at the wider inset of a card with `inset="card"`.

A `dense` row is one shorter line, with its detail beside its title. A `mono` title is a code, and its
`icon` may hold a dot and a mark side by side. Below `md` the detail of a dense row goes under its title,
so a long code never hides it. A dense row that presses is as tall as a touch target there, which holds
both lines. `LoadingBar tone="current"` is a thin line, known or not, in the ink around it.

`SignIn` is the sign-in screen of every app. It has a brand pane beside a centered form:

- The brand pane is dark in every scheme, on `--brand-ground`. Art is over its upper part. The mark, the
  name and a few facts are at its foot.
- The form takes a username (or an email address, `identifier="email"`) and a password (or a token, or
  the app's own fields). It can also take a server address. An error is over the submit, and other ways
  in are under a rule.
- The seam between the panes drags, and the browser can keep its width. On a phone the brand pane is a
  bar over the form.
- The form rises into place as it opens, with the focus in its first empty field. The browser can keep
  the username after a sign-in succeeds.
- A try under way shuts the fields but does not take the focus from them. A refusal puts the focus back
  in the password.
- The fields are named and marked required, for the password manager of the browser. An icon is at the
  start of each field unless `icons` is off. `optional` lets the password, or every credential, be left
  empty for a server that needs none.

An app that finds its server itself says so in the place of the server field (`looking`). It then offers
a link to a different server (`found`) that brings the field back. With the values held from outside
(`values`, `onValuesChange`), the app asks a typed address while a person types it. `probe` says in the
brand pane what answered there: its version or no answer.

The library ships this art:

- `LevelBars` and `FlowLines`: a chart and a pipeline.
- `StreetRoute`: a route through the streets of a city.
- `Contours`: a still contour map of a few hills, with the ring under the summit lit, for a service about
  places.

A seed gives the art, in the primary and muted inks of the theme. It does not move with reduced motion.
An app may pass its own.

`SignUp` is the matching screen to make an account, on the same two panes. It takes the name of the
person, an email address and a new password, with its rule under it (`minLength`) and
`autocomplete="new-password"`. It has a link back to sign-in.

Each field is checked as it is, and its issue shows at its end after the field loses the focus. When the
form is sent with any issue, every issue shows at once. Thus `onSubmit` gets only values that pass. The
server's own refusals (`issues`, by field) show at once. The app's own `fields` come first, each with an
optional `check`.

`Setup` is the first screen of a new installation, built on `SignUp`. The installation's own fields are
under a heading, then the first account under another. It has no link to sign-in.

`NoAccess` is the full-window screen, outside the shell, for an account that is signed in but cannot use
the app. It shows the app's bar, then the reason, who is signed in, and Sign out. An `action` of the
app's is beside Sign out, such as a request for access.

DataTable is the one table, for five rows or fifty thousand. Only the rows in view are drawn, at the one
row height of the density, so 50k rows sort, scroll and select at once. Rows that grow to fit their cells
are an option for short listings. A table does these things:

- It sorts from its heads.
- It selects with a bulk bar, or picks one row for a list beside its detail.
- It hides columns, resizes them from the edges of their heads as panels resize, and pins its first
  column and its row menu.
- It draws an action on the row itself as an icon or with its label (`inline`). The action shows on
  hover, or always with `inlineActions`, on a stacked row also. A shut action says why it is shut
  (`reason`).
- It opens child rows of any depth, loaded when a branch first opens if the app wants this.
- The keyboard moves in it as one tab stop, and sorts from there too. Up from the first row enters the
  head row. There Left and Right choose a sortable head, Enter or Space turns its order, and Down goes
  back to the rows. Shift+F10 or the menu key opens the menu of the active row. A screen reader reads
  the active row as the keys move it, and `label` tells it what the table is.
- It pages in the browser or from a server, and loads more as its end comes near.
- It shows the same rows as a grid of cards (an album view) that keeps the selection, menus and sort.

A short listing drops the bar above its head and may have a foot line. Rows gather under group heads by a
field or a key made from the row (`groupBy`). Each head has its label, its count and the `aggregate` of a
column. A head folds its group, and rows sort within their group. The box of a head selects the group, in
the table, the list and the grid.

Below its stack width a row becomes a card of labeled lines. With `stackLayout="compact"` it becomes a
row of its leads (a done box) and its title, over one quiet line of the other columns. Its values are
then edited on a press and not drawn as fields. A stacked list keeps the box and menu of each row.

The stack width is that of the table's own box, never of the window. It is in pixels or a CSS length
(`stackBelow="64rem"` for an app whose listings go to cards under its own width). It is 576 pixels for a
table. For a list it is 480, that of a phone, or the width where its columns stop fitting. Thus a list in
a narrow panel on a wide screen keeps its rows.

With no rows the table shows `empty`, a sentence or a node such as an `Empty` with an action. This is
alone, without the column heads, unless a search or tools in the bar may have emptied the table.

While its rows load (`loading`) the table draws placeholder rows under its heads. They fill the view, or
are three after the last loaded row. When the rows stack, they are bars in the shape of its stacked cards
or listed rows. This is its one loading look.

This look was chosen over the spinner line of `PageState` because it keeps the shape of the table. The
bar, a search that a person types in, the heads and the frame are where the rows will be. Thus nothing
moves or unmounts as the rows come.

The table shows a failed read in the place of the rows, under the heads (`error`, with `status`,
`problems` and `onRetry`). It is drawn as an unframed `PageState`, with its words through those of the
table (`refused`, `missing`, `unreachable`, `retry`). The bar and the frame stay, and the count goes.
Placeholder rows replace it while `loading` reads again. A listing is never wrapped in `PageState` for
either.

A row opens into a `detail` of its own, such as its own nested `DataTable`. `hasDetail` says which rows
have one, so `detail` is built only for the open rows. `expandLabel` names the disclosure of a row, in
its tooltip also ("Show the tokens of ada").

`reveal` (`{ key, open }`, a new object each time, as `reveal` on `CodeEditor`) brings a row into view.
The branches above it open, its group unfolds and its page shows. The table scrolls to it, virtualized or
not, and makes it the active row with the focus on the table. `open` opens its own detail or children.
The search for its path loads with the deferred part.

`rowTone` dims a row (`muted`, an account switched off, a token revoked) or tints it in the tone of a
status (`critical`, `warning`). It uses tokens, so an app sets no color of its own.

A column of `width: 'content'` is as wide as its widest cell. It is no wider than its `maxWidth` and no
narrower than its `minWidth`. The other columns share what is left, and a dragged width wins. Its cells
are measured at their own width, however narrow the box is. They are measured again when fonts load or
the value of a cell is cut. Thus a code measured in a fallback face is never left cut.

The measured width counts toward the least width of the row. Thus a table stacks when its content columns
and the rest no longer fit. A list (`minWidth="auto"`) then stacks and does not scroll sideways.

Tables of one shape in separate sections line up inside a `DataTableGroup`. There each content column is
as wide as the widest of the tables in the group.

The content of a cell fills its track. A part of it in `TableCellFill` (or marked `data-measure="skip"`)
is left out of the measure of the column. Thus a description under a code does not add to the width. It
takes the width of the column, its `minWidth` or the widest of its group.

A cell reads its table through `useTableCell()`. This gives the width of the box, whether the rows are
stacked, and `columnWidth`. `columnWidth` is the space that its own column gives it. This is the track
inside its padding, or the value's part of a stacked line. When a cell reads it, one observer for the table measures
it from one drawn cell in each column. Thus the chips of the cell fold to that space.

The name of a stacked line is as wide as the widest of the table, at most 12rem. A name that is still cut
shows the whole of it on hover.

More rows load as the end comes near. With `loadMore="button"` they load from a Load more button that
says how many come next, for a list whose reader decides. A table that draws its rows whole
(`rowHeight="auto"`, details, a narrow list) finds its end by measuring. It watches what its scroller
holds and measures again before it asks. Thus it does not take rows from a loader that answers at once
for the end. A return to a kept place stops asking when the place is in reach.

A listing with a title and a count is a boxed `Section` with the count in its head, around a `DataTable`
with `framed={false}`. The head of the section is as tall as the head row of the list. `QuickAdd` is the
field at the top of a list that adds a row on Enter. It keeps the text, with a spinner, while the app's
promise runs. If the promise is refused, it keeps the text with the reason in its issue mark.

These rules hold for the columns:

- The column menu hides columns and moves them a place earlier or later. The first column stays first, as
  the title of each row. The order is held like the widths (`columnOrder`).
- The `head` of a column draws a node in its head (a lock, a second line).
- `align: 'center'` centers a box, and `fill` puts a color under the cell of a row, tinted or solid.
- `bar={false}` drops the bar from a table that only shows its rows.

With these, the scorecard (`ScoreTable`), the permission matrix, the file listing, a CSV preview and the
table of a chart legend are all `DataTable`s. Only `LogView` draws a table of its own, because it has the
lines of a log and not a listing. Its `onSource` makes the source of each line a button, so the name of a
step opens that step. A log with no lines shows `words.empty` or the app's `empty`.

A listing filters from a `FilterBar` in the bar of its table. Filter adds a filter from a menu of the
fields with a search over them. Each filter is a chip that shows its field, how it compares and its
value. The chip opens the operators of the field over its value:

- for text: is, is not and contains;
- for a set: any of and none of, with its values ticked from a list with a search;
- for a number: between, at least and at most;
- for a day: between, after and before.

Clear all removes the filters. A filter applies as it is changed. A filter that closes with nothing
filled in goes away.

Filters are data (`lib/filters`): a field, an operator and values as strings. Thus an app can keep and
send them as they are. The bar holds no rows. A listing filtered in the browser passes its rows through
`filterRows` with the same fields. A listing filtered on a server sends it `activeFilters`.

The menu of `FilterChip` has a search when there are more than eight values, with the ticked ones first.
It takes an `editor` in place of options.

`SavedViews` keeps the setups of a listing under names. A view holds the filters, the sort and the
columns (hidden, order, widths) as `ListViewState` (`lib/list-views`). The part lists the views to pick,
and saves the listing as a new view or into the chosen one. It also renames and deletes a view. It shows
when the listing differs from the chosen view (`viewChanges`), with Reset and Save beside it.

The app stores the views. The part takes them and its callbacks, and keeps nothing itself.

`AsyncSelect` takes several values with `multiple`. These are chips in the field, each with its remove
button. The search is typed after them, and the list stays open while a person picks values. A loader can
answer a page at a time (`{ items, next }`). It gets the next page as the list nears its end. `onCreate`
offers typed text that is the name of no option as a new one, at the end of the list.

`itemMark` sets a mark before the label of an option, such as the icon of its kind. With `itemDetail`
(its code in the code face), it is drawn in the list, the chosen value and a chip. If the part gets
`items` in place of `load`, it is the searchable select over a list that the app already has. Typing
narrows it at once, with no pause, no load and no searching line. `SelectField` stays the select with no
search. Its options can show their `detail` on a second line (`detailPlacement="below"`), and also when
chosen (`chosenDetail`).

The list of `AsyncSelect` is as wide as its longest row. It is at least as wide as the field, and at most
as wide as the window less a margin. These props change its rows:

- `monoMeta` sets the end of a row as a code, and `metaInValue` shows it beside the chosen value.
- `mono` sets labels that are codes in the code face, chips also.
- `disabled` and `readOnly` show the value with no list and no remove buttons.

Escape in its search closes the list and goes no further, whether or not anything matches. Thus a
dialog around it stays open.

A value is edited in place on one cycle. `InlineEdit` and the cells of `DataTable` share it (`lib/edit`,
pure and tested):

1. The editor opens on a press, Enter or F2. Escape drops what was typed.
2. The app's save runs while the editor keeps the value, with a spinner.
3. A refusal is the app's own message. It keeps what was typed, with a critical edge and the message in
   an `IssueMark`. Typing clears it, because a field that a server refused is no longer refused after a
   change.

A line of text, several lines or a choice from a list is edited on the library's own input, text area or
select. A number, a day or a time of day is edited on `NumberField`, `DateField` or `TimeField` drawn
`bare`. The refusals of these fields (text that they cannot read, a value outside the bounds) refuse the
save.

`InlineEdit` draws the value of a field boxed as its editor is, so nothing moves as it opens. It draws a
page title with only a rule under it, so the `title` of `PageHeader` edits in its place.

A table edits its cells only when it gets `editing` (`tableEditing` from `table-editing`). Thus a table
that edits nothing holds none of it. The `edit` of a column then makes its cells editable, and each saves
on its own through the `save` of the column:

- The arrows move a ringed active cell.
- A typed character opens the cell on that character, as a spreadsheet does.
- Enter saves and moves down. Tab saves and moves to the next editable cell.

The table keeps the drafts, saves and refusals of the cells by row key and column. Thus they stay through
scrolling, sorting and pages. They also stay for the rows that a virtualized table does not draw. When
rows stack as cards, the line of an editable column is a field.

An entry grid (Apps/Records) is a table with a number column for each category, and a total column. It
has a group for each part of the form. Its heads sum each column. It folds to one card for each question
on a narrow screen.

`DialogShell` is the frame of every dialog. A dialog with a confirm has Cancel beside it. Some dialogs
have nothing to confirm, only one thing to read, such as the log of a run. Such a dialog closes from the
corner and keeps only its `actions` (Copy, Download) in the footer, with no Cancel.
`closeOnOutsidePress={false}` keeps a press outside from closing a half-written form, while Cancel, the
close and Escape still close it. `dismissible={false}` is different: it stops all of them.

Opening a dialog gives the focus to the first field in the body, or to `initialFocus`, a ref to the
element to focus instead. `ConfirmDialog` takes the same two. A confirm that cannot be pressed now
(`why`) is the button's own `reason`. It stays focusable and says why on hover and on keyboard focus. A
busy confirm is a busy button. The name of the corner close is a word with the others
(`DIALOG_SHELL_WORDS`).

`SettingsDialog` holds the preferences of an app:

- Its sections are in a navigation, with a search over every setting. The search reads the title,
  description and `keywords` of a setting (`keywords` are never drawn) and the name of its section. Thus
  a search for a section keeps it whole.
- The rows of the chosen section are beside the navigation.
- Under both is a footer drawn as that of `DialogShell`, outside the scrolling. It says that changes are
  kept as they are made (or shows the app's own `footer`, such as when they last synced). It closes with
  Done.
- `onReset` adds Reset to defaults at the start of the footer, for the shown section or for every
  setting. It asks once more before it runs. A section with nothing to put back (an account, sample data)
  says `reset: false` and shows none.
- Below `md` (768), on a phone or a foldable, the dialog is a full-screen sheet. The footer is at its
  foot, clear of the home indicator, and its sections are a list to go into.

In the main window of an app, settings are this dialog, opened over the page that the person is on. For
settings in a window of their own, `SettingsPage` shows the same sections with no box and no backdrop.
`useOverlayRoute(route, 'settings')` gives the dialog a route of its own (`#/settings`),
and the page stays the one from which it was opened. The hook takes the app's route as its parts. It says
if the dialog is open and which page to draw under it. This is the last page before it, or `fallback` for
a link that opened the app on the dialog.

`close` goes back to that page. If the dialog was opened from it, it goes back in the history, so Back
afterwards does not open the dialog again. If not, the page takes the place of the current entry. The
hook goes back through the history and the hash unless the app gives it the `back` and `replace` of its
router. Thus it needs no router of its own.

`WizardView` lays the steps of `WizardDialog` out on a page. The two share their moves (`wizardMoves`).
The steps are down the side, each with its description (`StepIndicator`'s `vertical`). With
`layout="top"`, and always below `lg`, they are along the top. The body of the step is under the title of
the page. Cancel, Back and Next, or the finish, are in a `FormBar`, and a shut Next gives its reason.

On a phone each part lays itself out by the space that it has, so no example patches it.

- The bar of `DataTable` gives its `search` a line of its own. The tools wrap across the width under it,
  with the count and the sort after them.
- The stacked cards of `DataTable` set each column by its `stack`. This is a line, named or not, or a
  primary value over several lines under the title. It can also be a secondary fact on the last line of
  the card, or a lead before the title. A press on a lead opens the row unless it is on a control in it.
- Some cards have a primary value that may take more than one line, or a free title. Such a card is as
  tall as its values, so a short value leaves no blank space under it. These cards are windowed by their
  measured heights, and the view does not move as the cards above it are measured.
- `searchBy` gives a table or a list a search of its own, for a page that keeps no query. Its field is in
  the bar, and the rows are cut to what is typed.
- A `ConfirmDialog` stays sized to its content (`phone="fit"` on `DialogShell`), while a form covers the
  screen. The verbs of a dialog are in a row at the right while they fit. When they do not, each is on a
  full-width line, with the confirm on top.
- `MessageComposer` keeps the formatting groups that it has space for and puts the rest behind More.
  Write and Preview become one Preview button.
- `EventPopover` keeps `--density-overlay-inset` from the edges of the window and spans the window
  between them.
- `WeekGrid` shows only the title of a block in a lane too narrow for the times, over as many lines as
  the block is tall.
- Gauges are two to a row of a `DashboardGrid`, on shorter bodies with figures at
  `--chart-stat-size-small`.
- A `MermaidDiagram` is drawn whole, made smaller to fit its box. Its expand button shows it at size.

`SplitPane` sets two panes across or down, with a rule between them that drags. The share of the first
pane stays within `minShare` and `maxShare`, and the second gets what is left. The part keeps its own
share from `defaultShare`, and stores it by `id`. `share` with `onShareChange` holds it from outside. If
it is narrower than `narrowBelow`, measured on itself, it stacks its panes or shows the one that `narrow`
names. A phone shows a list, or the message opened from it, in this way.

`useSplitPane` tells a pane that it is alone. `only` shows one pane alone at any width and keeps the
other mounted, as when a reader turns it off.

`FoldingRail` is the side that a tool keeps beside its main content. It is a rail with a head that
resizes from its inner edge and folds to a strip with its name written down it. In a narrow container it
is under the content. `ExampleList` fills one with runnable examples under headings, in tabs for each
language. The presets of `ApiPlayground` are one.

`SplitPane` splits the list of Mail and its reading pane, the query workbench and the history of a chat.
It also splits the `pane` variant of `EditPreview`, an editor and its live preview edge to edge in a pane
of the app's. `id` keeps the share, and `view` shows both or either alone. When narrow, a switch shows
one at a time. The options of a panel beside its live preview do this on a phone.

`DocumentTabs` is the strip of documents open in a work area over such a pane. Each document has a tab
with its icon, its name cut with an ellipsis, and a close button (a dot while unsaved). The shown tab is
joined to the content. A middle click closes a tab, and the arrows move along the strip. The strip
scrolls sideways if there is no room, and `end` stays at its end.

`WindowedPane` gives any pane an expand button that opens the same content near full screen. The window
has a margin, a title and a close button, and Escape closes it. The pane keeps its height in place until
the content comes back.

- `keepPane` instead keeps the pane as it is while the window draws a copy of its own. If the two differ,
  the content is given as a function of where it is drawn. Thus two editors over one `SharedDocument`
  edit it live in the pane and the window.
- `aside` sets a part beside the content in the window only, such as a reference beside an editor. It is
  resizable, and under the content in a narrow window.
- `button="sticky"` keeps the expand button at the top of a long pane as it scrolls.
- `button="none"` leaves the button to the content, which sets `WindowedPaneButton` in a toolbar of its
  own. Its `size` takes that of `IconButton`, `sm` to match the tools of a `Section` head.
- `frame="inset"` sets the pane inset on the page with the inset tone of `Surface`.

`MermaidDiagram`, an expandable `DashboardPanel` and `ChartFrame` open through `WindowedPane`, so there
is one way to open a pane near full screen. `fullscreen` on the pane, the frame and the dashboard panels
also puts the page in full screen while the window is open. A map's own full screen control instead puts
the map itself in full screen, and keeps the same canvas and camera.

`useStored` keeps a value in `localStorage` as JSON under an app prefix (`setStoredPrefix`), or in memory
when storage is refused. It refuses a kept value that its `check` does not pass. It follows the same key
in other hooks and other tabs. `useAppearance` keeps the look through the same store.

A fact that several screens share is in a `createStore` outside React (kept under a key when given one).
`useStore` reads it. `useStoreValue` reads one fact of it, so a store that changes often draws again only
what reads the changed fact.

`useUploads` runs the app's `upload(file, { signal, onProgress })` for each file that it accepts by type,
size and count. It says why it refuses the rest. It cancels through the signal, and drops what an
uploader that ignores the signal answers later. It gives `AttachmentList`, `Composer` and `UploadTray`
their files.

`ConversationHistory`, the list beside a chat, is a `DataTable` list grouped under Pinned, Today and
Earlier. It has rename in place, pin, and delete after a question. `UsageLine` shows, under the answer of
a model, what it cost and how fast it came. This is the tokens in and out, the time to the first token,
the rate and the whole time. While the answer streams, it shows the count so far.

`AnswerColumn` is the answer of one model among several sent the same prompt. It shows the model over a
fact about it, the state as a chip, and its thinking folded as `AssistantReply` folds it. The answer
streams with the caret of `Markdown`, and the usage line is pinned under it. Stop, Run again, Copy and
Remove are in its head.

`FileField` takes files in a form, in a `Field` as the other inputs are. It has:

- a zone on which files are dropped (the drag is that of `DropZone`, from `use-file-drop`), with a button
  that opens the picker;
- the limits under it (the types in `accept`, `maxSize`, `maxFiles`);
- each refused file with the reason ("too large: 12 MB, at most 10 MB"). `checkFiles`, which `useUploads`
  shares, sorts the files;
- the accepted files, which `AttachmentList` lists. An image has its picture, and a file that the app
  says is going up (`progress`) has its ring.

With `maxFiles` of 1, a chosen file replaces the one that the field holds.

A drop anywhere on a page reaches a field through a page-wide `DropZone`. The `DropZone` gets the limits
of the field (`accept`, `maxSize`, `maxFiles`, and `held`, the files that the field holds). It sorts the
drop through the same `checkFiles` and calls `onFiles(files, refused)`. The app adds the files to the
`value` of the field and gives the refused ones to its `refused`. `onRefusedChange` is for the field's
own picks and dismissals. Thus the field shows each refused file with the reason, as if it were dropped
on the field:

```tsx
const LIMITS = { accept: '.csv,.yaml', maxSize: 10_000_000, maxFiles: 5 }

<DropZone {...LIMITS} held={files.length} onFiles={(taken, out) => { setFiles([...files, ...taken]); setRefused(out) }}>
    <FileField id="orders" label="Orders" {...LIMITS} value={files} onValueChange={setFiles} refused={refused} onRefusedChange={setRefused} />
</DropZone>
```

`useUnsavedChanges` guards a page. While it is `dirty`, closing the tab or reloading asks through the
browser's own warning. The library has no router that blocks (`useHashRoute` only follows the hash). Thus
the app's blocker awaits `confirmLeave()`. This asks through `ConfirmDialog` (the hook's `dialog`, drawn
once in the page) and answers if the page may be left. `useUnsavedGuard` does the same for the form of a
dialog.

The `items` of `Toolbar` give way as it narrows, measured on the toolbar itself. The items that it has no
space for move, in order, into a More menu at their end. A toggle is checked there. An item takes:

- `reason`, which shuts it but leaves it reachable (`aria-disabled`, with the reason in its tooltip and
  under its entry in More);
- `destructive`, for the critical tint;
- `face`, a shorter face than its `label`, which stays its name;
- `more`, which makes it a split button whose related ways follow its own entry in More as a group.

The `items` of `PageHeader` are the same. They are outline buttons before its `actions`, the primary one,
which stays. The title takes the width that it needs and the actions the rest. Thus they fold into More
beside the title of a phone and do not wrap under it. `actionsFill` gives that space to an app's own
measuring part.

Its `aside` is a picture before the title block, such as the mark of a project or an avatar. Its `lead`
starts the actions with a part that is not a verb, such as the status chip of a run. It never folds.

`ImageLightbox` moves between its `images` by the arrow keys, the buttons at its sides and a swipe, and
shows "3 of 12". It zooms by the wheel, a pinch and its buttons about the pointer. The zoom goes from the
fit to four times the fit or twice the image's own pixels. A zoomed image moves by a drag without a gap
at an edge. A double press goes between the fit and 100%.

Both composers take `mentions`. An `@` suggests people at the caret, from the app's list or its search. A
person types it, or the mention button of `MessageComposer` puts it in. The arrow keys and Enter or Tab
put one in as `@handle`, and Escape closes them. `onMentionedChange` gets the ids that the text mentions.
`mentionsIn` in `lib/mentions` reads them from a text that the app has.

Both composers have rounder corners than a control, by `radius-composer` (twice `--control-radius`), with
round send and attach buttons. `layout="inline"` on `Composer` puts it on one line: a pill with a round
attach button, the text, the tools and a round Send. It opens into the stacked box when the text needs a
second line, or when files, dictation or a failure show.

Tree and TreeSelect pick from a hierarchy of any depth and size:

- A single choice can be made outside the tree, such as a place picked on a map beside it. The tree then
  opens down to it and scrolls to it.
- A node marked `hasChildren` loads its level through the app's `loadChildren` when it first opens. A
  loading row shows meanwhile, and a row to try again shows when the load fails.
- The app's `search` looks through the whole hierarchy, loaded or not, and lists each match with its
  path. When a person chooses one, the tree opens down to it.
- TreeSelect names its choice by its path. The path comes from `trails` when the level of the choice has
  not loaded yet.
- Past a few hundred visible rows, a tree draws only those in view of its nearest scrolling box. Thus
  fifty thousand open rows scroll as smoothly as fifty.

These props are for a file tree:

- A node shows an `icon` (an open branch its `openIcon`).
- `openOnChoose` opens a closed branch as it is chosen.
- `actions` gives each row the menu that the rows of a table have, from a button at its end or a
  right-click.
- `onMove(id, into, index)` lets a person drag a row into a branch or beside any row, and so change the
  order of its level. A closed branch opens as a row is held over it. The keyboard moves a row with Alt
  and the arrows.
- Nothing goes into itself (`canMoveTo`). `moveTreeNode` applies a move to a tree that the app holds
  whole.

PersonAvatar draws a person as their picture, or as their initials on their color. A picture replaces the
initials only when it has loaded (Base UI's avatar tracks it). Until then, and always when it fails, the
initials stay in the same box. Thus nothing moves and a broken image never shows.

The parts that show people take the picture as an address. These are PersonRow, ChatMessage,
ChannelHeader, ChannelList, BoardCard, PeopleFilter and AccountMenu. The stories draw Tidevann's people
as SVG portraits, mixed with initials as a real team is.

A team chat is built from these parts:

- the `strip` of Rail (labeled icons with counts or an unread dot at the corner of the icon);
- ChannelList and ChannelHeader;
- Conversation and ThreadView (the columns of a conversation and of a thread), and ConversationStart;
- ChatMessage with ChatDay, and MessageComposer.

An app's own navigation strip is the library's `Rail`, with no hand-drawn badge. An entry with `onSelect`
in place of `href` is a press, not a place. It is a button with the face and tooltip of the entry,
pressed while `active`, and it changes no address.

Thus a strip works as the ribbon of an editor that switches the column beside it. `placeCommands` runs it
from the palette. Beside a shown place, a pressed entry has the accent on its icon alone. Thus a rail of
places with a press or two marks both.

The strip of an editor can have presses that fold a sidebar (Pages, Search, Tags beside Home). Such a
strip takes `ribbon`. The presses show the selection, with the active one on the wash, and no place is
marked. Thus nothing is marked while the sidebar is folded. The shown place keeps `aria-current`, which a
screen reader reads apart from `aria-pressed`.

The sidebar is a `SubNav` that the app holds with `open` and `onOpenChange`. Its edge folds it, when
dragged well past the narrowest (below half of `minSize`) or moved a step past it with the left arrow. A
screen reader reads this. The press brings the sidebar back at its last width.

Reactions are emoji. `ReactionBar` is the short list: round buttons with the emoji large, and a more
button that opens `EmojiPicker`, the full list. `EmojiPicker` has a search over names and keywords. Its
grid is grouped by kind, with Recent first and a tab for each group along the bottom. The arrow keys move
through it.

The full list has the English names and keywords only. `bun run emoji-data` writes it from
`emojibase-data`, and the core package holds it. It loads the first time that a picker opens, so no page
pays for it until then. It keeps only the emoji that the fonts of the page draw. The recent emoji and the
skin tone are kept for each person through `useStored`.

`ChatMessage` and `CommentThread` open the bar from their react buttons (`onReaction`). They draw the
reactions that they get, with their counts (`ReactionChips`). `toggleReaction` gives or takes back one in
the app's list. The emoji button of `MessageComposer` opens the picker and puts the emoji at the caret
(`emojiPicker`).

`CallBar` is the controls of a call. It is round, and floats over the picture of the call or is docked at
its foot. It has:

- the microphone and the camera, each with a chevron that opens the app's devices under their headings
  (the chosen one checked);
- a button to share the screen;
- reactions, a toggle that shows the `ReactionBar` over the bar;
- a button to raise a hand;
- more (the app's rows, such as captions);
- Leave, in the critical tone.

A muted microphone and a camera turned off have the critical tone, as a chip in it does. What is on
(sharing, a raised hand, open reactions) is drawn pressed, as a chosen reaction is.

The bar measures its space and not the window. Under 36rem the share and hand buttons go into more. Under
26rem the device lists follow as submenus, so the bar never widens the page. The arrows move between its
buttons. `shortcuts` binds ⌘D and ⌘E through `useShortcuts`, and the shortcuts dialog lists them.

CodeEditor is the one code editor, on CodeMirror 6. It has these languages by name, and each loads the
first time that an editor shows it:

- JSON, YAML, SQL, shell and Jinja;
- jq, a stream language written from the jq manual;
- markdown, a stream language of its own, with `[[links]]` between notes and `#tags`.

It takes any other language as a CodeMirror `LanguageSupport` or a stream parser (`defineLanguage`).
`languageForMediaType` reads the `contentMediaType` of a schema as one of them.

These props are for writing notes:

- `links` completes a `[[link]]` from the names that an app gives as it is typed, and puts in the closing
  brackets with the name.
- `onFollowLink` follows a link clicked with Mod held. While the key is held, the links are underlined
  under a hand.
- `size="lg"` sets long writing a step over the body.
- `activeLine="always"` keeps the line of the caret shaded while the focus is in another place, as a
  reader may choose.

An app can add:

- words to complete (a list or a function of the word, each with a detail, docs and a kind);
- docs on hover;
- ranged marks drawn as lint (an underline, a gutter dot, the message on hover);
- `onRun` on Mod-Enter, and any other `keys`.

The editor has a themed find bar, a fold gutter, bracket colors by depth and indent guides. The last
three turn off past a megabyte.

With a JSON Schema (2020-12), the same ajv rules as in SchemaForm check JSON and YAML. Each issue is
placed on the key or value that it is about. The property names and enum values of the schema complete as
they are typed:

- A key already written is left out, and a required key comes first.
- `allOf` parts are followed, and each `if` is decided against the document. Thus the `then` of a key
  offers only the branch that applies.
- A key with a default is put in with the default selected.
- A key whose object requires keys is put in whole as a snippet. Each required key has its default or a
  field for its value, and Tab goes from one field to the next.

A failed `anyOf` or `oneOf`, at any depth, reports only the branch that fits the document. This is the
branch whose `const` properties (a `kind`) match it, or else the one with the fewest errors. An `if`
whose `then` said what is wrong adds nothing of its own. Thus one wrong field in one document of two is
one problem, and not every key of the other document.

An app adds its own string formats with `registerSchemaFormats` (`schema/formats`), for forms and
editors. A format is a pattern, a test, or `true` for any string, alone or as `{ test, say }`. `say` is
the phrase that its issue reads. The issue holds it as `phrase`, so an app's words can still translate
it. A format that no one registered is not checked, and logs nothing.

A document can name its own schema, by a top-level `$schema` or a `# yaml-language-server: $schema=`
line. The app finds it by address with `resolveSchema`, and the editor fetches nothing. A schema document
in the 2020-12 dialect is checked against the meta-schema of that dialect, which ajv holds.
`JSON_SCHEMA_2020_12` (`json-schema`) is that meta-schema as one object, with its vocabularies merged and
its references kept inside it. An app that edits a JSON Schema passes it as `schema`. It then gets the
checks, and the keywords completed at the top and in every subschema.

The type and description of a key show on hover and beside its completion. A `$ref` is followed for its
type. A definition with no type reads `any`, never its `$defs` key.

These props connect the editor to the parts around it:

- `reveal` selects a range and scrolls it into view. In JSON and YAML it can instead select the value at
  a `path` with its key.
- `onProblems` gets every problem that the editor shows, by line and column, as they change. These are
  the findings of the schema and the marks with a message. A finding of the schema has the path of the
  value that it is about. This is for a problems list beside the editor, whose rows go to each problem
  through `reveal`.
- `onDocument` gets the document read into a value, for a view drawn from it, such as the graph of a
  pipeline.

The Editors section of Storybook shows whole editor apps built from these parts. They are a pipeline, a
schema with a value tried against it, a query console, a run log and a shared buffer. `variant="pane"`
fills a pane edge to edge, and the Query app shows it in panes.

Two editors edit one document as the views of Monaco share a model. `doc` takes a `SharedDocument`
(`useSharedDocument`) in place of `value`. It holds the text and one undo history in a CodeMirror state
that no view draws. It gives each edit to every other editor, and each editor keeps its own caret and
selection. A new editor opens at the caret that the last one left. Thus a pane opened again in its
`WindowedPane` window continues where it was (Patterns/Layout/Windowed pane).

`useControlledDocument(value, onChange)` holds a shared document by a controlled value. A `value` that
differs from the text replaces it and does not call `onChange`. An edit in any of its editors calls
`onChange` once.

The library uses CodeMirror and not Monaco. This was considered on 2026-11-09 against an app that edited
pipelines in Monaco. It was settled on 2026-11-10, when that app chose to move its editors onto
`CodeEditor`. That gives:

- one editor for both, so a fix is made once;
- schema completion, and JSON Schema 2020-12 checks that follow `$ref`, `$dynamicRef`, `allOf` and
  `if`/`then`;
- `deferred` values;
- shared documents across a pane and its window;
- a look that follows the tokens.

Both editors are MIT. These are the reasons for CodeMirror:

- **Modules.** CodeMirror is plain ES modules. Monaco runs its languages in web workers. The bundler of
  each app has to set these up, and the security policy of a page has to allow them (`worker-src blob:`).
- **Style.** CodeMirror is styled with CSS, so the `code-*` tokens and a change of scheme reach it as
  they reach everything else. Monaco takes literal colors and one theme for every editor on the page.
- **State.** CodeMirror keeps no global state. Monaco holds one model for each address and one YAML
  schema setup for each page, so two editors with different schemas would conflict.
- **Prose.** CodeMirror edits prose with the browser's own spellcheck, which the notes editor needs.
- **Size.** CodeMirror is small: about 134 KB gzipped with JSON, YAML, completion, lint, search and
  folding. The editor of Monaco alone is about 1 MB before its workers.

To edit code on a phone or a folded foldable is not a goal, so neither editor is chosen for it. What
Monaco has more than CodeMirror is the language services of VS Code. When the editor needs one, it comes
through `@codemirror/lsp-client` and a language server in a worker, never a second editor.

## Drag and drop

dnd-kit is the one engine to drag things between places in a page:

- to put a list, a grid, the rows of a table or the panels of a dashboard in order;
- to move cards between the columns of a board;
- to move the rows of a tree;
- to drop a row of one part onto a target of another.

The library uses its stable line (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`), about 17
kB gzipped. Only the modules that drag import it, so a page that drags nothing never loads it. These
parts load their drag layers the first time that they are drawn with the props that need them:

- `Tree` and `DataTable` (`tree-drag`, `table-reorder`): `onMove`, `onDrop`, `onReorder` or a `dragKind`;
- `ChannelList` (`channel-order`): a section with `onMove`;
- the week and month views (`calendar-drag`): `onEventMove`;
- `DragSource`: a `drag`.

The budget of the forms page holds the rest to that. Some parts are drawn by a page with no engine, such
as the rail or the repeated group of a form. Such a part drags only inside a scope that the app draws
around it (`RailDrops`, `RepeatedDrag`). The scope gives it the drag parts through a context, so the part
itself never imports the engine.

Some drags do not use dnd-kit. A file dragged in from the desktop stays on the browser's own drag events
(`use-file-drop`), and React Flow keeps its own node dragging. The resize handles, the seam of a split
and the panning of a lightbox are pointer drags of their own, not drops.

`DragDrop` is the library's layer over the engine, set once for every part:

- **Mouse or pen.** A drag starts when the pointer moves a few pixels.
- **Touch.** A drag starts when the finger holds still for a moment, so a swipe still scrolls.
- **Keyboard.** Space or Enter on the grip of a thing picks it up. The arrows move it to the nearest
  place in that direction, and Space or Enter drops it.

The arrows move the middle of the thing from place to place (`carriedTo`). Up and down keep to the places
in line with it, as in the rows of a list. Left and right take the places in line first, and then the
nearest in that direction. That can be a column beside it or a place in the rail.

The thing stops a pixel past the middle of the place that it reaches. Thus a row moved down lands after
the row that it reaches, and a row moved up lands before it. The place under its middle is where it is,
as the place under the pointer is for a mouse.

These rules hold for every drag:

- Escape puts the thing back.
- The page and any box under the pointer scroll at their edges.
- A copy of the thing follows the pointer in a lifted card. If the thing draws no copy, the card shows
  its label.
- The release that ends a drag is never also a press on what is under it.
- A screen reader reads every step in `words`, with a place in a list as "3 of 7".

A thing and a target have `DragData`: a `kind`, a `label` and the app's own `value`. A target takes its
own kind unless its `accepts` says otherwise. The smallest target under the pointer wins, so a row is
found before the list around it.

Each part that drags draws a `DragDrop` around itself. One `DragDrop` that an app draws around several
parts makes them one. Each part gets every drag through `useDragDrop` and acts on its own:

- The rows of a list have a `kind`. If the `accepts` of a tree takes that kind, the rows drop into its
  folders through the `onDrop` of the tree.
- Inside a `RailDrops` drawn around the shell, the `drop` of a rail entry makes its row a target. Such
  things land there (a song onto a playlist).
- Inside it, the `onReorder` of a group lets its entries drag into another order (dashboards, playlists).
  Alt and the arrows move one from the keyboard. A rail outside a `RailDrops` never loads the engine.

An app can tell a tree the order that it keeps with `order`. The order has a `band`, such as folders
before notes. It has `sorted` for a level that the app sorts by name. Then the tree counts every place in
that order, and offers no place that the order would undo.

`nodeOf` makes a row dragged from a list beside the tree the move of the tree's own node.

Some things go to another part and are not put in order. Such a thing says `compact` in its data. Then a
small card with its label follows at the pointer, in place of a copy of its own size. Thus the target
stays in sight.

`DragSource` lets a person drag any one thing to targets elsewhere on the page, with `DragSourceGrip` for
its keyboard grip. The parts that hold such things take a `drag` with it:

- a `MessageRow` onto a folder;
- the files of an `AttachmentList` and a `ChatMessage` onto a conversation;
- the tiles of a `FileGrid` and the rows of a `FileList` (`dragKind`) onto the folders of a tree;
- a `MediaCard` onto a playlist.

Each drags as a whole by a mouse or a held finger, and shows its grip on hover or focus. It drags only
inside a `DragDrop` that the app draws around it and its targets. A `ChannelList` entry with a `drop`
takes such things inside a `RailDrops`, as a rail entry does. A section with `onMove` is in the reader's
order. Its entries are dragged as a whole, and Alt and the arrows move them.

`SortableList` and `SortableGrid` are the sortable parts built on it. `SortableGroup`, `SortableItem` and
`SortableGrip` are for a part that draws its own items, as `ReorderableTrackList` does. An item is
dragged by its grip or as a whole, and the rest move aside to show where it lands. The arrow keys on a
focused grip move the item one place, and the focus follows. `onMove(from, to)` says where it went.
`moveItem` and `insertItem` in `lib/reorder` apply the move and do not load the engine.

`DraggableTrackList` lets a person drag the rows of a track list to targets elsewhere on the page. It has
no order of its own. A row drags as a whole, and its grip moves it from the keyboard.

The cards of a board drag between its columns, with a line where they land and a grip for the keyboard.
With `onColumnMove` its columns move too, by their heads and the grip in each head. A line between the
columns shows where. A `locked` card, zone or column neither moves nor takes a card, and no column moves
across a locked one. `canDrop` refuses any other place, so no line shows where a card cannot go.

The week and month views move an event to another day and time with `onEventMove`, snapped to
`snapMinutes`. An outline or a wash shows where it lands. `onEventResize` resizes the event by its lower
edge or its right end (a pointer drag of its own, as a resize handle is). Alt with the arrows moves the
focused event, and with Shift its end.

`onReorder` on `DataTable` draws a grip at the start of each row, also on a stacked card and the items of
a stacked list. Alt and the arrows move the active row. The rows are then drawn as given. With only a
`dragKind`, the same grips drag its rows to targets elsewhere, sorted or not. A `RepeatedGroup` inside a
`RepeatedDrag` draws a grip on each row. The grip drags the row, and the arrows move it (`onMove(from,
to)`).

`DashboardArrange` draws a dashboard whose panels a person arranges while `arranging`:

- The head of each panel has a grip, a width and a remove (`PanelTools`, which the library's panels
  draw). With `onConfigure` it also has a button that opens the options of the panel.
- A line shows where a dragged panel lands.
- A widget dragged from a palette onto the grid adds one.
- The app gets the layout back as an order of `{ id, span }` to keep.

`DashboardEdit` puts this behind an Edit button, the one word that every dashboard uses.
`useDashboardEdit` keeps the changes in a draft. Done keeps the draft, Cancel discards it and Reset fills
it with the default. `DashboardEditActions` draws Edit, Reset, Cancel and Done in the page header. The
menu actions of a panel that a person takes while editing, a copy or a removal, go into the same draft.

On a phone the rail is the drawer of the shell, closed while the page is used. Thus a thing dragged on
the page has no rail row to land on there. A held drag does not open the drawer, for three reasons:

- It is a modal sheet over the page.
- Its left edge is where the system's back swipe is.
- Its rows would be measured as targets while they slide in.

Every drop onto the rail has a menu path beside it (Add to playlist, Add to queue, Move to). This is the
way that a phone reader takes.

## Maps at scale

Each map layer is one GeoJSON source with hover and selection as feature state. Thus thousands of areas
or points draw and answer the cursor with no work for each feature in React.

`BoundaryLayer` simplifies heavy geometry once as it arrives (`simplify`). It names its areas (`label`)
in a symbol layer that maplibre declutters, with the larger areas placed first. Names need a basemap with
fonts.

`PointLayer` gathers points into counted clusters and draws a point as a circle, a square or a diamond
(`shape`). The map fits whatever its layers draw. With `draggable` a reader moves its points by hand, by
pointer, touch or the arrow keys. This goes through maplibre's own events (no drawing library on top),
and `onPositionChange` gives the app the place where each was set down.

A thing drawn as several features, in one layer or several, names itself in each by `group`. The map
selects it as one. A press on any part selects the id of the thing, and every part takes the look of the
selection.

`MapArea` draws an area by hand on the same events, a box corner to corner or a circle from its center.
Its handles adjust the area. They are buttons over the map, so touch and the keyboard reach them as a
pointer does. `MapSearch` sends what is typed to the app's own geocoder through the core's `Search`, and
flies to the chosen place. It is beside `MapGoTo`, which takes coordinates.

`GeoJsonLayer` draws any GeoJSON by its geometry: polygons as fills inside outlines, lines as lines and
points as circles. It draws a geometry collection part by part as one feature. It uses one color, or that
of a scale by a property. `geoJsonEntry` keys it in a `MapLegend`, which draws the swatch of a line as a
stroke.

A map beside a hierarchy shares one selection with the tree (Apps/Sites). This follows an adopting app's
own page of a tree, a map and a detail card. The selected feature is in `--map-selection`. The features
under it are in `--map-highlight` through the `highlighted` ids of the layers, and the rest are plain.
The `entries` of a `MapLegend` key them from `AREA_EMPHASIS` in the colors that the layers paint.

`bounds` frames the selection. The map eases to new bounds even after the reader has moved it.

`controls` picks the map's own buttons (zoom, fit, full screen, and a toggle to the globe).
`MapLayerToggle` is among them, to show or hide one layer. `MapNote` is a short instruction in a corner.
An app that offers no basemap gets the ground alone and no network, and the map draws only a basemap that
the app offers. Layers leave out features whose geometry cannot be read. The map says how many in a note
under it, after the app's own `notes`.

`CountryLayer` fills the countries of the world by a value for each country code (`NOR`, `BRA`), drawn as
`BoundaryLayer` draws areas. The geometry is the app's own or that which the maps package holds. The
latter is Natural Earth's 1:110m countries (public domain, about 53 kB gzipped, Antarctica left out).
`loadWorld` in `world` fetches it the first time that a layer or a basemap draws it, so no page holds it
at start.

The same geometry draws `WORLD_BASEMAP`: the countries as land with their borders, in the token colors
and with no tile server. The map draws its `fallbackBasemap` while the chosen basemap cannot be had
(offline, or its style or every tile fails). Thus with `WORLD_BASEMAP` a map still shows the world
without the network. The `export` control, or `handle` for an app's own menu, saves the map as drawn as a
PNG. The credits of the basemap are in its corner, as a chart frame exports.

A `streetMap` in a basemap is a quiet ground of streets with one look, made of shares of the foreground on
the card (`streetStyle` in `street-map`). It is drawn from vector tiles in the OpenMapTiles schema, or from the
app's own `streets`. Its names use the font of the page, which the engine draws itself, so it needs no font
server. `QUIET_BASEMAP` has the tiles of OpenFreeMap. A basemap with the `tone` `dark` is always dark.

The camera moves as a person expects:

- **`momentum`.** When a person lets go of a drag, the map continues at the speed that it had and slows
  to a stop.
- **`flyToSelected`.** The map flies to the feature that a selection made outside the map names, such as
  a row picked in a list beside it. It eases a short way. It flies a long way, and zooms out over the
  ground between. A feature already in view is left where it is.
- **`pitchWithZoom`.** The map leans toward the horizon when it is zoomed in, and is level from afar.
- **`projection`.** This control rolls the flat map up into the globe and back out of it. The camera
  draws back until the whole globe is in view, and then returns to the zoom that it had. This is also so
  when the roll is turned round half way. A move by the reader ends the roll at once. What the layers
  write over the map is hidden while it rolls.

The globe glows round its rim, and the sun lights it on one side. Behind it are stars that drift as it
turns and fade as it grows. Under `prefers-reduced-motion` the camera jumps where it would fly, and the
map changes shape at once. What a layer writes in the overlay is measured in the frame that the map drew.
Thus names stay on their points through a flight, and a place on the far side of a globe is written
nowhere.

`PointLayer` with `glow` draws its points as lights. With `label` it writes their names beside them. As
many names show as fit, the largest first. The one under the cursor and the selected one always show.

The stories that watch a coast draw it on the dark street map, so its shores, roads and place names move
under the tracks. The suites serve its style, tiles, fonts and sprites from `e2e/tiles`.
`e2e/record-tiles.ts` records these. It opens each story at every size at which the suites draw it and,
for the areas that it names, one step closer in. Thus a story opens on recorded ground, and frames what
it shows so that it needs no more tiles than necessary.

## Tracks on a map

A map that watches moving things (vessels, aircraft, vehicles, sensors, satellites) draws them with
`TrackLayer`. It has one symbol for each kind, drawn in code as a signed distance field, so one image
takes any color. The symbol is turned to the heading of the track. It is painted in the token of its
affiliation, over a soft glow in the same color. The tokens are `--track-friend`, `--track-hostile`,
`--track-neutral`, `--track-unknown` and `--track-pending`, and a theme may change them.

A label is written beside its track in the overlay of the map, because a basemap without fonts writes no
text. A label that would cover another label or another track is left out. That of the selected track is
never left out. `cluster` uses maplibre's own clustering.

The tracks move. A track that reports a `speed` and a `heading` is moved on between reports (`motion`).
The layer keeps its course and moves it along its heading every animation frame, for at most `coast` (a
minute). It settles the track onto the next report over `blend` (a second). A track drawn ahead of its
report waits for its course to reach it, and does not move back. A track without a `speed` and a
`heading` glides to its new position over `transition`.

Both are calculated along great circles, so a track goes over a pole and not past it. A report across the
antimeridian is taken up beside where the track was drawn, and its longitude continues past 180. Thus
trails and their heads stay whole lines. Labels are written in the copy of the world at which the camera
looks (`nearLongitude`). A track that leaves takes its feature state with it.

The layer tells its sources only of what moved, with `updateData`. The layer waits until the fastest
track has moved a quarter of a pixel on the canvas. Then each track that moved a twentieth of a pixel
goes in one change for each source. Thus a map zoomed far out is told a few times a second. A frame of
two thousand tracks costs the layer a few tenths of a millisecond of its own. The selection, kept as
feature state, stays on.

A trail is one line through the past positions of the track, and it fades along its length. A gradient
along the line takes one color for each layer, so each affiliation and each of the first eight bands has
one layer. The head of the trail is a second, plain line from the newest position of the trail to where
the track is drawn. The head moves with the track. The trail changes only when a report extends it, and
less often than that with many trails. The reason is that maplibre draws a gradient line again pixel by
pixel whenever its tile is rebuilt.

The light is paint, never data. The halo of the selected track grows and shrinks, and the ripple of a new
track spreads. Both are feature state. The pulse of a hostile track is two constant paint properties, each stepped at most thirty times a
second. Thus none of them rebuilds a tile.

The symbols scale gently with the zoom, and the glow and the
pulse dim as the number of tracks grows. `effects` turns each off.

With reduced motion (`useReducedMotion`) nothing animates, and a report is drawn at once where it says.
The frames stop when nothing moves, when the page is hidden and when the map is off the screen.

A map of moving tracks still comes to rest. The layer tells the map of the next moves only when the map
has drawn the last ones. Thus the map is never told more than it draws. When the map has not rested for a
quarter of a second, the layer waits for it to rest before it goes on. The rest is maplibre's `idle`, and
one frame more. The layer does not wait if the camera is moving or the map cannot rest within six frames.

When a paint property is set, the style is changed for the frame in which it is drawn. Such a frame is
not at rest. Thus the pulse is stepped only with a clean frame between two steps. Because of this,
`data-map-idle` holds again and again, however long the tracks move. What waits on it (the `settled` of
the browser suites, an export) finds the map drawn. What a report changes is still told at once.

The map keeps the selection, as for every layer. A track may have a `band` (an altitude band, a speed
band). A layer that gets `bands` paints a track in the color of the band that it names, in place of that
of its affiliation. Its trail is also in that color, as a flight map colored by altitude needs. The band
colors are the app's, from tokens.

The `onViewChange` of a map tells the app where the map looks (center, zoom and bounds). It does this
when the map is drawn and each time that it comes to rest. This is for an app that reads a feed for the
area in view.

The tools around such a map are parts in its corners. Each takes only what it needs from the context of
the map:

- `MapRuler` takes the clicks of the map while it is on, through `takeClicks`.
- `MapCoordinates` has its scale bar.
- `MapGoTo`.
- `MapFollow` holds the camera through `holdCamera`, so the map stops fitting its layers. When it ends,
  it lets go of the camera, and the map eases back to its frame.
- `MapCompass` is for a map made with `rotate`.
- `MapMiddle` gives the position below a cross in the middle of the map, for a user without a pointer.

Their arithmetic is in `geodesy`, on a sphere of the earth's mean radius. This is within half a percent
of the ellipsoid at the distances that a console measures. What a tracking domain adds beyond drawing
(symbol sets, grid references, feed formats) belongs in a domain add-on, never here.

The panels around such a map need no engine, so they are the core's. They serve a fleet, an incident
board or deliveries as much as a harbor watch:

- `TrackGlyph` draws a track as the map does, from the same outlines (`lib/tracks`) in the same tokens.
- `Freshness` says how long ago a reading came ("Live", "3 s ago"). It is quieter when the reading is
  stale, and in the warning tone when it is lost. Every mark is on one shared clock (`useClock`, which
  `RelativeTime` also reads), so a list of a thousand runs one timer.
- `TrackCard` is one track in a dense form. Its affiliation is a chip, which is a menu where the
  affiliation can be changed.
- `TrackRoster` is not a list of its own. It is a `DataTable` list whose rows are unframed track cards,
  grouped under the affiliations with their counts. It is searched, filtered from a `FilterBar`, and
  sorted from the menu of the bar. A table without column heads offers that menu as its grid does. A
  track picked on the map comes into view through `reveal` and does not take the focus.
- `TaskCard` is the state of a task, its elapsed time, the line between who does it and to what, and its
  actions.
- `PlaybackTimeline` looks back in time over an activity strip in plain SVG. It is on the same axis that
  `RunTimeline` draws (`lib/time-axis` and its private ticks and lines). Thus there is one way to draw a
  time axis.

`DetectionOverlay` draws tracks seen on video, in the `picture` of `VideoPlayer`. It is a layer over the
area in which the video is drawn, inside any bars. Its contents read the video through `useVideoPicture`,
and its time frame by frame through `useVideoTime` (`media/video-picture`). The app runs the finder,
whatever it is, and gives each detection as samples (`lib/detections`). A sample has the id, label,
affiliation and boxes of its track, in shares of the picture at video times. The overlay never looks at
the picture.

A box glides between samples that are no further apart than `gap`, and stays for `hold` after the last.
It may trail its path. It has the track color of its affiliation, so a detection reads as its track does
on a map. Its looks are the whole box, corner brackets that hide less of what is inside, and a marker for
a crowd. The selected box is heavier and the rest are weaker.

`VideoFollow`, in the `overlay` of the player, keeps the view on one detection as `MapFollow` keeps a map
on one track. The player comes in on the part of the picture around it (`room` times its size, never
closer than a fifth of the picture). It does this through the view that the picture context offers
(`useVideoView`). The view is eased and moves with the detection, and the picture layer moves with the
picture. While the finder has lost the detection, the view stays where it was last seen, and the banner
says so.

`CameraWall` lays cameras side by side as a watch room shows them, with as many columns as fit. Each feed
is in a tile of the shape of the video. The tile shows its name, its state (live, recording, offline,
connecting) and how many things the finder sees in it. A critical ring marks one that needs a look. The
focused camera comes first, two tiles across and two down where there is space. A tile plays its `src`
muted, or draws the app's `picture`, such as a player with a `DetectionOverlay`.

`DetectionTimeline` is a playback bar marked with where things were seen. The spans that need a look are
on a lane of their own in the critical color. Then there is a lane for each label, with each span in the
track color of its affiliation. A playhead and the time of the video are along the foot. A press on a
span seeks to its start, and a press on a lane to that moment. `detectionSpans` (`lib/detections`) makes
the spans of detections, split where the finder lost one for longer than the gap.

`DetectionGallery` shows each sighting as a tile:

- The tile is a square crop of its frame around what was found. The browser takes it from the frame and
  the box that the app gives (`cropAround` and `cropBackground` in `lib/detections`). Thus the app needs
  no crops of its own.
- How sure the finder was is over its corner. Under it are what it is, where and when.
- A short preview plays while the pointer rests on it, and it may have an alert ring.
- With `onSelect` a tile is a button, such as to seek the player to the moment.

`PictureZones` draws over a picture the parts of it that a finder watches, in shares of the picture as
the boxes are. Regions are tinted shapes and tripwires are dashed lines, in a tone (primary, warning,
critical). Each is named at its first point.

A press picks a zone. The corners of the picked zone are handles that a viewer drags or moves with the
arrow keys. `draw` adds a zone point by point, finished with Enter or a double press. In the `picture` of
a player the zones move with the view.

`CameraControl` turns and zooms a camera as its own controls do:

- A pad of eight directions is around a home button. Each direction acts for as long as it is held
  (`onMove` with the direction, then `null`). The arrow keys do the same while the pad has the focus.
- A zoom in and a zoom out are held in the same way.
- The places that the camera keeps are presets.

The library sends nothing to a camera. The app does this.

`ColorField` is a color that a person types or picks. It takes six or three hex digits after `#`, or
`rgb(r, g, b)`, and keeps the color as `#rrggbb` (`lib/color-value` reads and converts). A swatch of it
at the end of the frame opens a `ColorPicker`. This has an area of saturation and brightness in the hue
(arrow keys move its mark), a hue strip, and the app's swatches. The hue stays while the color is gray,
so a drag through gray keeps it.

With `alpha` the color is `#rrggbbaa`. The field then writes the hex with an alpha percent beside it, its
swatch is over a checkerboard, and the picker adds an alpha strip.

`TagsField` holds several short values as chips in one frame. Enter or a comma adds what is typed, and
Backspace in an empty input removes the last. Each chip removes itself. The suggestions that contain the
text are offered under it, as a listbox through which the arrow keys move. A tag that is already in, or
one past `max`, is not added. The field says why with its issue mark.

The `meter` primitive (Base UI's Meter) shows how much of something there is on a known scale. `Progress`
is beside it, for work under way. With `low` and `high` its bar is good, in the warning tone or critical
(`meterTone`). `optimum="high"` turns this round for a scale whose full end is good. Its value is said as
a whole percent unless the app writes it.

`Rating` is a rating in stars. With `onValueChange` it is a radio group along which the arrow keys move,
lit up to the star under the pointer. A press on the given stars takes it back to none. Without
`onValueChange` it shows a rating, filled to the fraction that an average has, and a screen reader reads
it as one image.

`Tour` shows a page one step at a time. Each step is a card beside the element that its selector finds.
The scrim dims the page except that element, which has a primary outline. The page does not move under
the dim.

The card says where the tour is, and moves back and on. Skip tour, the last step's Done or Escape ends
it. A step with no target is in the middle. The app remembers whether the tour has been seen.

`NotificationInbox` is what the app has told the viewer, behind a bell that counts the unread (`Count`).
A popover lists the notices in the order that the app gives, each with the mark of its tone, title, line
and time. The unread are on a wash with a dot. A press gives a notice to the app to open and mark read.
Mark all as read clears the count, and an empty inbox says so.

## Graphs

The graphs have their own package, `@winterop-com/sokkel-ui-graph`, so an app that draws no graph
installs neither React Flow nor elk. It holds:

- GraphCanvas: React Flow in the tokens, with fit, zoom buttons, and a stage or a fitted frame.
- GraphNode: the node box. Its status is a run state or one that the app names in the status map.
- The layout: a rank layout at once, and then elk, which loads lazily and answers after.
- useGraphLayout and useNodeGraph.
- The views: PipelineGraph, RunGraph, DependencyGraph (a lineage of datasets and jobs) and StateMachine
  (labeled transitions, initial and final markers, the current state).

A canvas that gets `editing`, and PipelineGraph with it, becomes an editor. It has ports to connect,
Delete to remove, boxes to drag, a menu on right-click and a connection dropped on empty ground. It
reports each to the app, which owns the graph. Views only select by default. An editor also:

- refuses a connection, with the reason said on the canvas;
- adds a step from the add button at the output of a node or the middle of an edge;
- takes blocks dragged in from a palette;
- chooses several nodes with Shift.

Any canvas, editable or not, takes `nodeMenu` and `paneMenu`. These are the rows of the menu that a right
click on a box or the ground opens, drawn as a `PointMenu`. The parts of an editor are BlockPalette,
BlockPicker, GraphOverlay, GraphNotice, GraphToolbar and useGraphHistory. The Pipeline editor stories
show each way to build a pipeline.

NetworkGraph draws linked things with no direction to read, such as notes. Each is a dot in the color of
its group, larger the more links it has, with its name under it. Straight lines are between them. elk's
stress algorithm (`layoutNetwork`) does the layout, after a spiral holds the first frame. When the
pointer is over a dot, its neighbors light up and the rest fade. `current` rings the one where the reader
is.

`layout="force"` instead keeps it live on d3-force. Linked dots pull together, and all push apart. A
dragged dot pulls its neighbors after it, and the rest settle again when it is let go. The drag is
`onNodeDrag` on `GraphCanvas`, which lets a person drag the nodes of a canvas that is no editor.

The library has one force engine, d3-force. It is about 7 kB gzipped, and loads the first time that a
live network is drawn. It starts from a spiral and jiggles from a seeded source, so a network settles in
the same way each time.

Most of the settling runs before the first drawing. The rest is drawn as it goes, or all at once with
reduced motion.

For every other view the layout stays with elk, because it has no live simulation in which to drag a
node.

Every view takes how elk lays it out, besides its direction:

- `routing` is `orthogonal` steps with rounded corners by default, or `polyline` or `splines`. Each is
  drawn as elk routed it, and in the same manner before elk answers.
- `spacing` is `compact`, `normal` or `roomy`, the gaps in `GRAPH_SPACING`.

A node box is as wide as its words in the node's own fonts, between `minNodeWidth` (96) and
`maxNodeWidth` (280). Past the widest, its words are cut with an ellipsis and show whole when the pointer
is over them. elk gets the measured widths.

MiniGraph draws a pipeline or a run small, for a list row, a card or a preview. It has a box for each
step in the color of its state. The layout is by elk, as for the full graph, and is scaled to its box. It
is a still SVG with no React Flow under it.

React Flow is the engine for an interactive graph, and a mini graph has nothing to press, pan or zoom. A
canvas with its own store and observers for each row would make a list of fifty rows heavy. Thus a mini
graph is drawn as a sparkline is. Placements are kept by shape, so many rows of one pipeline ask elk
once.

## Periods

`lib/periods.ts` and `PeriodPicker` stay in the core, although their ids follow the format of one
platform (`2026W45`, `202611B`, `2026S2`). Weeks, bi-months, quarters and half-years are plain calendar
periods by which any app reports, and a compact sortable id for each is generic. Because they are in the
core, no app needs a domain add-on for a period picker. A domain's own period rules (its financial years,
its offsets in an expression language) belong in its add-on.

## Plugins

Domain packages extend the core through plugins. A domain add-on holds the parts of one domain and
exports a plugin. This is a `SokkelPlugin` from `@winterop-com/sokkel-ui/lib/plugins`: a name and what it
contributes. An app installs its plugins once as it starts, before it draws, with
`registerPlugins([...])`. The parts of the core then know those contributions by name.

There is one way to install, a plain call and not a provider. The reason is that the parts read a
registry that the module holds, as `CodeEditor` already did for its languages. The only kind of
contribution so far is a `CodeEditor` language (`languages`). It has a name, a stream parser or
`LanguageSupport`, and the media types that `languageForMediaType` reads as it. The language names are
typed through `PluginLanguageNames`, to which the package of the plugin adds its names. A new kind (a
block kind, a chip kind, a schema format) is added to the interface when a domain package needs one,
never before.

The first domain package, `@winterop-com/sokkel-ui-fhir`, gives the editor FHIRPath and CQL as stream
parsers. These are the expression and query languages of the HL7 health-data standards. The parsers read
keywords, strings, date and time literals, functions, members after a dot, `%` variables and comments
across lines.

The second, `@winterop-com/sokkel-ui-dhis2`, serves the DHIS2 platform, and is UI only. It never calls a
server, checks no server version and depends on no DHIS2 client library. Its plugin `dhis2` gives the
editor the two expression languages of the platform, one grammar read in two ways:

- `dhis2-expression` (`text/x-dhis2-expression`) is for indicators, validation rules and predictors. It
  has data items in braces (`#{dataElement.categoryOptionCombo.attributeOptionCombo}` and its `*`
  wildcards, `I{}`, `R{}`, `D{}`, `A{}`, `C{}`, `N{}`, `OUG{}`). It also has `[days]` and functions such
  as `if`, `orgUnit.group`, `sum` and `.periodOffset(-1)`.
- `dhis2-rule` (`text/x-dhis2-rule`) is for program rules and program indicators. It adds program rule
  variables whose names hold spaces, `V{}` program variables, `PS_EVENTDATE:` and the `d2:` functions.

The functions and variables that a server knows change between versions. Thus the names are data that the
languages take, those of the latest server by default (`DHIS2_FUNCTIONS`, `DHIS2_VARIABLES`). An app
passes what its server has through `dhis2Plugin({ functions, variables })`. A name that was not given is
read as a plain name and not as an error. Thus an older or newer server never breaks the editor. The
grammars follow the platform's ANTLR expression grammar and its manual, and the tests read real
expressions that a demo server holds.

Its `checks` module gives the health checks of a DHIS2 server as data, in the shape that the `checks` of
the tracking add-on judges. They are written out again, because no add-on imports another. They check:

- whether the base URL answers;
- which version runs. This is `/api/system/info` for a signed-in user, with the revision and the build
  time, and `/api/loginConfig` for anyone, on 2.41 and later;
- whether the app's credentials sign in (`/api/me`).

Each API request is marked as that of a script. Thus a server that does not let it in answers 401 and not
its sign-in page. `DHIS2_DEMO` names the public demo server for a list of servers to add, and holds no
credentials.

The third, `@winterop-com/sokkel-ui-tracking`, serves map tracking consoles. It covers things that move
(vessels, aircraft, satellites, vehicles), things that happen at a place and a time, network flows and
the health of servers. It is data only and UI only. It draws nothing and contributes nothing to a core
part, so it has no plugin. It never calls a server and ships no database.

Everything that moves becomes one plain, serializable `Track`. This has an id, a position, heading, speed
and altitude in SI units, an affiliation, a kind, a label, a trail and plain properties. Thus a map
layer, a list and a filter take any feed in the same way. These modules read the feeds:

- `adsb` reads the JSON of readsb and the APIs built on it, and OpenSky's state vectors.
- `ais` decodes AIS NMEA sentences, checksums, fragments and six-bit payloads. It reads the positions of
  class A and B and their static data into a registry by MMSI.
- `network` gathers connection records by remote host and by process, with byte rates over a window. It
  places a public address only through the app's own `locate`.
- `orbits` reads satellites from OMM elements, in JSON or CSV, and places them at any time with SGP4. It
  uses satellite.js, the one dependency of the package. One fetch of elements serves for days, and every
  reader of one clock agrees on where a satellite is. It gives each satellite as a track over the point
  under it. It gives the ground track as lines split at the antimeridian, and the footprint as a circle.
- `events` reads what happens into one `Incident`. This has an id, a position, when it holds, a kind, a
  severity on CAP's scale and a label. For a warning it also has the area that it covers. It reads
  earthquakes from the USGS summary feeds, disasters from GDACS and weather warnings from MET Norway's
  MetAlerts. The areas of the warnings become zones for a map.
- `checks` holds server health checks as data. A check is a plain object that names a path, what its
  answer must be and how to judge its latency. The app performs the request, and `evaluateCheck` says up,
  degraded or down with the reason. A status monitor holds the status steady over a run of observations,
  so an alert is raised when it changes. The monitor also gives uptime and latency over a window.
- `geo` holds the great-circle functions, and UTM and MGRS on WGS84, with the exceptions of the grid over
  Norway and Svalbard.
- `affiliation` holds the words that an app translates and the order in which a list groups tracks. It
  also holds the names of the color tokens in which a theme paints each affiliation.

The README of the package lists what a page can fetch from each public source, and which sources need the
app's own server.

Its `simulate` module gives a console something to read where there is no live feed: an example, a story,
a test. It has flights on a timetable between real cities, and a coast whose vessels, aircraft and radars
come and go. It also has the network connections of a machine. Each is calculated from a seed and a
simulated moment. It is written in the shape of its real feed (a readsb answer, AIS sentences, connection
records). Thus they go through the same readers as a live feed, and a moment played back is the picture
that it was live.

`createSimClock` is the clock at which they are read. Its moment plays at a multiple of real time in
whole ticks, pauses and seeks. The tracking examples read the module in place of a simulation of their
own, and their Apps stories read the same one. Thus a story moves as its example does, and opens on the
same frame every time.

## Terminals

The terminals have their own package, `@winterop-com/sokkel-ui-terminal`, on xterm.js, so an app that
shows no terminal does not install it.

`TerminalView` is a real terminal on the terminal ground, in the colors of the theme and the terminal
face (`--typeface-terminal`). It follows the theme and scheme as they change. It fills its box (or a
fixed number of rows) and reports its size in cells. It sends keystrokes and paste through `onData`, and
takes output through the `write` of its handle. It has full emulation for programs that move the cursor
or take the whole screen, a scrollback, selection and copy. The app keeps the connection to the program.

`Terminal` shows commands and what they wrote on the same engine, read-only, with a title bar, copy and
clear. While output streams in, it writes only what was added.

The terminal ground is dark in both schemes. Every theme gives it an accent in its own hue
(`--terminal-accent`, the ANSI blue and the selection). The ground of the title bar, `--terminal-bar`, is
mixed from the terminal ground and accent of the theme. On a phone the dark brand pane of SignIn is on
the same bar.

## Media

The music and video app parts have a package of their own, `@winterop-com/sokkel-ui-media`, so an app
that plays nothing does not include them. The package holds:

- `MediaBar` with its layouts, parts and `MediaFullscreen`;
- `TrackList`, `ChapterList`, `Lyrics`, `Transcript`, and the sleep timer (`SleepTimerMenu`,
  `useSleepTimer`);
- `MediaCard`, and `Artwork` with its seeded covers (`cover-seed`);
- the arithmetic of chapters, of a timeline over several files and of the growth of the bar;
- the queue (`queue`, `useQueue`) and LRC lyrics (`lrc`);
- `useMediaSession` with its helpers in `media-session`, and a position read on every animation frame
  (`useFramePosition`);
- `VideoStatsOverlay`, `UpNext`, and `ChannelRow`, `MediaActions` and `WatchLayout` for a watch page;
- `hlsSource` in `hls-source`.

The package imports the core by name. Its one engine, hls.js, is an optional peer that it loads only when
a stream plays. What a core part plays through stays in the core, under
`@winterop-com/sokkel-ui/media/*`:

- `AudioPlayer` and `VideoPlayer`, which attachments, chat messages, the composer and a spoken answer
  use;
- the controls that they share (`MediaControls`, `MediaSlider`), the times (`time`) and one sound at a
  time (`one-sound`);
- `SoundVisualizer` with what it reads sound through (`sound`, `sound-source`, `sound-delay`). The
  `bar-visualizer` primitive draws with it.

VideoPlayer, MediaBar, MediaCard and TrackList are for video and music. The `AudioScrubber` primitive
draws the waveform of a recording under its position. AudioPlayer plays a recording in one line from the
same controls (a clip or voice note in a message, an answer read aloud).

VideoPlayer plays a URL in `src`, or a `source` (`VideoSource` in `media/video-source`). A `source` is an
object whose `attach(video, report)` gives the element its media and returns what takes it away. It has
an optional `canPlay(video)`, and an `id` that says when it is a new source. Thus an add-on feeds the
element, and the core never knows the engine.

`hlsSource(url, options)` in the media package is such a source, for an HTTP live stream. These play it
natively:

- Apple's WebKit: Safari, the WKWebView that a desktop shell draws on macOS, and every browser on an
  iPhone or iPad;
- a browser that plays HLS but has no Media Source Extensions.

In all other cases the stream plays through hls.js, which a dynamic import loads the first time that a
stream plays. With `native: false` it always plays through hls.js.

Chromium says that it plays HLS too, but hls.js plays it there. Both were tried headless in Chromium 156
against an event playlist that ffmpeg was writing. Chromium's own player had these problems:

- It failed the live stream when it was played after loading paused. This was a demuxer error, which the
  player takes for media that it cannot play.
- It kept no seekable window. Thus a try could only rejoin at the live edge and play the last segments
  over.
- It told no bandwidth or rendition.

hls.js played the stream, picked a stall up where it was and told its stats.

Apple's own player was tried in the same way in WebKit. It played the stream, its `startAt` and its
stalls as hls.js does, with one difference. A try at the edge of a live stream lands at the start of the
segment in which it was. It also seeks no further than the window that it says it has. The player handles
this (below). The user agent identifies Apple's WebKit (`isAppleWebKit`), because that of a WKWebView
names no Safari.

hls.js is an optional peer dependency of the media package. Thus only an app that plays streams installs
it, and it never enters the core. Every HTTP live stream is drawn by hls.js. The player gives `attach`
the place where playback starts (`startAt`, or where a try resumes). Loading starts there
(`startPosition`), so the first fragment fetched is the one played.

The source recovers from a fatal network error by loading again. It recovers from a fatal media error by
recovering the decoder, and swaps the audio codec from the second time. It does each `recoveries` times,
and counts from zero when a fragment is buffered. Then it leaves the next try to the player. Every error
goes on to `onError`.

A live stream can list a segment that its server answers as missing (a 4xx, as for one listed before it
is written). By itself, hls.js would skip it, and the playhead would jump past it. The source instead
makes hls.js fetch it again as it backs off (`retriesMissing`). It does this through `shouldRetry` of the
fragment policy, unless the app gives its own or `skipMissing`. Thus the player waits on the segment as
on any stall, and its own tries take over. It plays on from where it was when the segment is there.

When hls.js has no fetches left, the source gives up for the player's next try and does not skip.

This was tried headless in Chromium against an event playlist whose ninth segment was missing for 16
seconds. Before, hls.js jumped from 15.98 to 18.39. After, it waited at 15.98 and played the segment.

The `stats(video)` of a source tells what its engine knows:

- the bandwidth estimate of hls.js;
- the rendition that plays and its bitrate (weighed from the loaded fragments when a lone media playlist
  declares none);
- the buffer ahead;
- whether the stream is live.

The Storybook serves a stream cut from the clip (`src/stories/media/fixtures/stream`, about 90 kB) as a
static folder. A fake hls.js in the tests drives the recoveries.

The player starts at `startAt`, for resuming. It takes this when the media has its length. It tells the
app:

- where it is, through `onTime`;
- whether it plays, through `onPlayingChange`. This is called once for each change, however it was asked.
  It is never called as the player unmounts or while a try loads the media again. Thus an app can stop a
  server that encodes ahead on a pause;
- the end, through `onEnded`.

It reads the playhead once a second while playing. A playhead that does not move for longer than
`stallAfter` is a stall. It waits for data, or for a seek that does not land. An encoder that fell behind
or stopped causes this, and so does a segment that is not there.

When there is a stall, or a network or decoding error, the player loads the media again:

- It loads it where it was. At a live stream it loads it at the live edge if the window has moved past
  that point or if it can seek nowhere.
- It does this `retries` times. It waits a second before the first try and twice as long before each
  next.
- Meanwhile it shows "Trying again" over the picture, until the playhead plays on again. This is not when
  the media loads, because a try at a stall loads it and still waits for data. For a video that was
  paused, it is when the media loads.

A try that starts before the point where it was is moved on to that point. Apple's own HLS lands a try at
the edge of a live stream at the start of the segment in which it was. It also clamps a seek to a window
that ends segments before that point. Thus the player holds that try paused under "Trying again". It
loads it again where it was when the stream has grown, or treats it as a stall after `stallAfter`. Thus
no segment plays twice.

This was tried against an event playlist that ffmpeg was still writing. The player picked the stream up
again when the encoder wrote on.

When the tries are spent, the player says that the video could not be played, with Retry. It says this at
once for media that the browser cannot play. `onError` gets each error, with `fatal` false while the
player tries and true when it gives up.

A browser pauses a page that is hidden. When the page shows again, a video that was playing plays on. If
its buffer stalled while the page was hidden, the player moves it a very small amount to wake it. The
player does not do this if a pause was asked through the handle meanwhile.

`keys={false}` leaves every key to the app, whose shortcuts drive the player through the handle on `ref`.
The handle has `play`, `pause`, `toggle`, `seekTo` (held until the media can take it), `seekBy`,
`setVolume`, `toggleMute`, `toggleFullscreen`, `retry` and `stats`. It also has what the player plays,
where and how loud. `onFullscreenChange` says when the picture fills the screen. `crossOrigin` is the
`crossorigin` of the video element. With it, captions served from another origin load, and the media is
then fetched with CORS too.

The app may also keep what the viewer picks beside the captions:

- `defaultRate` starts each new media at the speed that the app holds. `onRateChange` tells this speed as
  the viewer picks one from the speed menu. Thus the next video plays at it.
- `qualities` puts a menu of renditions (Auto, 720p) after the speed. Its button shows the chosen one.
  The app plays the one picked through `onQualityChange`, as a new source started where it was.
- `soundTracks` puts a menu of sound tracks after the captions. The app plays the one picked through
  `onSoundTrackChange`.
- `actions` draws the app's own buttons among the controls, before full screen, such as theater mode.
  They are `TransportButton`s over the picture.

Over the picture an app draws in two places, both kept in full screen. `overlay` is in the top corner,
such as the stats, and scrolls when it is taller than the picture. `cover` is over the whole of it,
dimmed behind, such as what plays next as a video ends. They are two slots, and not one with a placement,
for two reasons:

- Both can show at once (the stats stay over a cover).
- A cover takes the player over. The controls of the player are hidden and cannot be reached (their focus
  goes to the player). There is no play button over the picture, and none of the player's own keys work
  while the cover shows. Thus the buttons of the cover are what the viewer does next.

`UpNext` in the media package is the cover that every video app with a queue needs. It shows the next
title, a line under it, and its artwork when the player is wide enough. A countdown calls `onPlay` at
zero (held by `paused`, absent when the app's autoplay is off). It also has Play now and Cancel. Its
words are props.

Under the picture, a watch page names where the video comes from and what the viewer does with it.
`ChannelRow` is the channel on `ProfileRow`. Its picture and name open its page (`href`), and its
followers are written short (48.2K). Follow turns to Following with a check. `size="lg"` heads the
channel's own page.

`MediaActions` is the viewer's row. Like and dislike are joined, with the like count. Then come the app's
actions (Share, Save, Download), each a plain button, a toggle or the app's own node such as a
`DownloadButton`. They move from the last into More as the row runs out of space, measured on itself as
the tools of `Toolbar` are. `menu` entries are always in More.

When the channel row gets them as its `actions`, they are at the end of the line beside the channel if
there is room. If there is no room, they are on a line of their own under it.

`WatchLayout` holds a watch page together: the player, what is under it and an aside beside both (what
plays next). On a wide page the aside runs down beside the rest. On a narrow page it stacks last. The
layout measures this on itself. `theater` spans the player across the column of the aside, as tall as the
window lets it be, and the aside starts under it. The player keeps its place in the page, so a video
plays on as the viewer turns theater mode on and off.

Captions are words on the picture, outlined with no box, in `--caption-*` tokens. Their size follows the
width of the player (`--caption-size`, never under `--caption-size-min`). The captions button opens the
tracks and Off. It also opens these, each a submenu:

- the size of the text (50 to 200 percent);
- its ink (white, yellow, green, cyan, magenta);
- its background (none, see-through or solid);
- its edge (an outline, a drop shadow or none).

The app's `captionDefaults` apply until the viewer chooses, such as half the usual size. What the viewer
chooses is kept in `localStorage` through `useStored` under `CAPTIONS_KEY`. The app can instead give a
store as `captionStore` (a `createStore`, or its own over a settings file). The chosen track is kept too,
by its language, so that of the next video is also chosen. Each field is kept separately, so only a bad
one falls back. `media/captions` holds the options and the shapes.

The menus of the player stay in it while it fills the screen. In other cases they may reach past a small
player.

`useVideoStats(ref)` reads the `stats` of the handle once a second while enabled. These are the size of
the picture, the bitrate of the rendition, the bandwidth, the buffer ahead and the frames dropped of
those shown (`getVideoPlaybackQuality`). Each is null where nothing can tell. `VideoStatsOverlay` in the
media package draws a reading in a few lines. The app shows and hides it through the `overlay` of the
player, which keeps it over the picture in full screen.

What the app knows in addition to the player goes in it too, so the app needs no overlay of its own.
`headline` is the verdict in a sentence ("Playing smoothly", "Buffering often"). It is in the place of
the title, in the ink of its `tone`. `rows` are the app's own facts under those of the player. Examples
are the encoding speed of the server, its encoder and load, the segments ready and the other streams.
Both show before the first reading too.

Titles over a picture go in the same `overlay`, which spans the player so that a part can take any
corner. They are in the presentation package, because a talk or an explainer also uses them:

- `LowerThird` names who or what is on screen at the lower left. It has an accent bar down its start
  edge, a kicker letter-spaced in capitals and a large headline. It shows while the app's `open` holds or
  while the playhead is between `from` and `to`.
- `ChapterBadge` shows at the upper right where the video is among its chapters (3 / 10, the title, a
  segment for each chapter). It follows the playhead through `chapters`, or the app tells it `index` and
  `count`.

Both are on the terminal ground, in the accent of the theme or a tone, and their type becomes larger as
the player grows. The player publishes `--video-bottom-held`. This is the height that its own drawing
holds at its bottom. It is that of the controls while they show, and of two lines of captions while a
track is on. A lower third stays above it. Thus captions keep their line under it and do not move.

A talk and an explainer play one slide set. `Deck` lays its slides out on a 16:9 stage at one size (64 by
36 rem) and scales the stage to its container. Thus the type and spacing of a slide come from the scale,
and keep their share of the slide at any size. The stage is dark in every scheme of the page. It is a
theme scope of its own, so a chart on a slide reads the dark tokens.

A deck plays in two ways:

- A person drives it live. The keys are the arrows, Space, the page keys, Home and End, F for full
  screen, and P for the presenter view. That view has the next slide, the notes and the app's elapsed
  time. The steps of a slide show one by one.
- It plays timed, with `cues` (a slide and step at a second) and a `position`. The cue in force sets the
  slide and step, and the same keys ask `onSeek` for the second of the next cue. Thus a narration in an
  `AudioPlayer` (`DeckPlayer`), a `VideoPlayer` or the app's own clock all drive it in the same way.

The deck owns no media element, and `useMediaPosition` reads one. Captions are drawn in the caption
styling and the viewer's settings that the video player keeps. The stage sets `--video-bottom-held` while
they show. Thus a `ChapterBadge`, and a `LowerThird` on a `PictureSlide` or in the `overlay` of the deck,
share the stage with them. They share a player in the same way.

The layouts read the step through `useSlideStep`, and outside a deck they show everything. A chart goes
on a free `Slide` as children. The package never imports the charts package.

A person hears one sound at a time. A player claims the sound as its sound starts, and the player that
had it is paused. This goes through `claimSound` and `useOneSound` in `media/one-sound`. AudioPlayer,
VideoPlayer and MediaBar claim it unless they get `exclusive={false}`. MediaBar pauses through its
`onPlayingChange`.

A muted player takes no sound, so a muted preview never stops the music. An app's own element also joins
when it claims the sound.

`SpeakButton` reads a text aloud with audio that the app fetches on demand. Its `load` is called on the
first press with an abort signal, and answers with an address or a `Blob`. This is kept while the button
is mounted, so the next press plays at once. The button goes from idle through loading (a press stops the
fetch) to playing (a press stops it).

If the audio failed, the button says so and fetches again on the next press. It claims the one sound as
the players do. The `speak` of `AssistantReply` puts it in the footer after Copy.

Dictation has no engine of the library's own. `useDictation` has two ways:

- It records the microphone with `MediaRecorder` and gives the recording to the app's `transcribe(audio,
  { signal })`.
- Where the app opts in with `recognition`, it uses the browser's own speech recognition. Some browsers
  run this on the servers of their maker.

If it gets both, it uses that of the browser where there is one. The `dictation` of `Composer` takes the
same options and draws them, with a microphone before Send. While it records, a row shows a pulsing mark,
the time and a cancel. It also shows the level of the voice (`BarVisualizer`, loaded with the first
recording) or the words so far. Then it shows Transcribing, and puts the text in at the caret.

Escape cancels. A failure shows whole on a line of its own over the row and wraps at any width. Send
waits meanwhile. `microphone` replaces `getUserMedia`, and `defaultState` draws a state still. Thus a
story never touches the microphone.

`Artwork` is the cover of a record. It is its picture when loaded, or one drawn in the hues of the theme
(a motif over a gradient between two). A stable seed, such as the id of the record, chooses the drawing.
Thus the records on a shelf without pictures are not all alike. A record has the same cover in the grid,
the list and the player.

MediaCard draws it from `placeholderSeed` (the title by default) when it has no `cover`. MediaBar draws
it from its `placeholderSeed` when it has no `artwork`.

The options of MediaBar serve a long listen, a book or a podcast:

- `skip` (or `onSkip`) adds buttons that jump back and forward by an interval written on their glyphs, 15
  seconds by default.
- `onRateChange` adds a speed menu written as "1.25x", from `rates` (`MEDIA_RATES`, 0.5x to 2x). This is
  the one speed menu, which `VideoPlayer` shares.
- `chapters` is the second at which each chapter starts. It makes previous and next chapter steps that
  say so, and they seek between the starts when the app gives no handler.
- `timeline="chapter"` measures the scrubber and its times within the chapter that plays.
- `live` is for a stream with no length, such as a radio station. A Live mark is where the position would
  be, and seeking, skipping and the speed are off.

`useMediaSession` tells the operating system what plays (title, artist, album, artwork), whether it plays,
and where along its length at its speed. It answers the media keys and lock screen of the system through the
app's handlers. Artwork is an address, pictures at several sizes, or a picture drawn on a canvas
(`MediaSessionDrawing`). Such a picture is drawn when the system is told what plays, at the sizes for
which systems ask (`MEDIA_ARTWORK_SIZES`, 96 to 512 pixels). The system gets it as JPEG data addresses.

`coverArtwork` in `Artwork` makes such a picture of a drawn cover. It uses the same shapes that the SVG
draws (`coverShapes`, `drawCover`), in the colors that the theme gives its tokens.

`useMediaSession` tells the position again only when it differs from where the system runs it. It removes
everything on unmount, and does nothing where the browser has no media session.

A queue keeps its list and the order in which it plays apart (`queue`, pure and tested):

- Shuffle is an order of its own, drawn from a seed or given whole, with the item that plays first. Thus
  when it is turned off, the queue continues from the place of that item in the list.
- Repeat is off, all or one.
- Next and previous follow the order and the repeat. A press of next moves on even while one item
  repeats, and goes round from the last. Thus the listener is never held in the loop. The end of that
  item plays it again.
- Previous goes round from the first item only while the whole queue repeats. If one item repeats or
  none, it has nowhere to go. `useQueue` answers this by starting the first item over.
- To add, remove or move an item keeps the current item current. A move changes the play order, as a view
  of what comes next draws it.

`useQueue` holds a queue in state and tells the player what to do. The player plays another item, plays
the same one again, starts this one over, or stops.

A book or a long work over several files is one timeline (`timeline`). The listener scrubs and picks
chapters on the whole while an element plays one file. `fileAt` and `timelinePosition` turn a position on
the whole into a file and an offset, and back. A boundary belongs to the file that it starts.
`chaptersAcrossFiles` moves the chapters of each file onto the whole, so a chapter may run from one file
into the next.

`ChapterList` lists the chapters with their starts and lengths, marks the one that plays, and seeks to
the start of a chapter on a press. `TrackList` draws it, and it works with the `chapters`
(`chapterStarts`) and `timeline` of MediaBar. It follows as `TrackList` does. The current row stays in
view in the box that scrolls the list, or in the page. It goes to the middle on the first draw, and on a
change only when it is out of view. While the reader scrolls, and for four seconds after, it stays where
the reader put it (`useFollow`, with the arithmetic in `follow`).

`progress` on TrackList shows how far the playing row has played: the time left in place of its length,
or a line along its foot. An album over several discs gives each track its `disc`. The list then heads
each disc where its tracks begin ("Disc 1", "Disc 2", from `words.disc`). A list on one disc draws no
head.

`ReorderableTrackList` is the list that a listener orders: a playlist, or what a queue plays next. It is
a module of its own, so a page that only lists tracks does not include it. Each row ends in a grip that
drags it. The rest move aside and the box scrolls at its edges, and Escape puts the row back. The arrows
move the row of a focused grip one place. The list calls `onMove(from, to)` and draws the order that it
gets.

The `href` of a track list makes each row a link to its own page, such as that of an episode. Its number
or cover is then the button that plays it. A list longer than `TRACK_WINDOW_FROM` (or any with
`windowed`) draws only some rows, each at its place. These are the rows in view of the box that scrolls
it, and a dozen on each side. It keeps the current and the focused row drawn. Thus a library of thousands
scrolls as an album does.

`parseLyrics` in `lrc` reads lyrics. It reads the timed lines of LRC, several stamps on one line, the
`offset` tag and the metadata tags, and drops word stamps. Plain text, or LRC stamped all at zero, reads
as untimed.

`Lyrics` fills its box. Timed lines follow the position, with the sung line inked in the middle and the
rest faint. A press on a line seeks to it, and the pause for a reader who scrolls is the same. Untimed
lyrics read as a page in verses.

The `lyrics` of MediaBar gives the fullscreen view a lyrics button in its corner, which shows them in the
place of the visualizer.

`Transcript` is for what is said and not sung: a podcast, an interview or a talk. Its lines have their
start and their speaker, and read at the size of the page. Each is under its time, and the speaker is
written where the voice changes. It fills its box and follows the position as `Lyrics` does. The said
line is inked in the middle and the rest are quiet, and a press seeks to its start. It goes in the
`lyrics` of MediaBar for the fullscreen view in the same way.

The sleep timer of a long listen is `SleepTimerMenu`, a moon for the `extra` of the bar. It offers
minutes, the end of the chapter and the end of the episode, with the time left beside it while minutes
count. `useSleepTimer` keeps it:

- Minutes count only while playing.
- The timer of a chapter ends as playback passes into the next chapter. It follows a seek into another
  chapter.
- The timer of the end of the episode ends through `ended`, which tells the app not to go on to the next.

The bar draws the `position` that the app gives it. A media element reports this about four times a
second on `timeupdate`. The bar can also get the playing element in `media`. It can get `getPosition` for
a clock that is not that of one element (a timeline over several files).

With either, the scrubber and its times read the position on every animation frame while it plays, so
they move smoothly. Only they draw again each frame. The rest of the bar uses the app's `position`, which
still counts the chapters.

A paused bar holds the last frame read until the reported position moves. `useFramePosition` is the same
clock for an app's own readout.

`face` puts the app's own now-playing display, such as the readout of a deck, in place of the words and
the scrubber. It does this in the one line and in `rows`, beside the cover and before the transport. The
face then says what plays and how far. In `rows` it takes the whole block beside the cover that both rows
had, stretched to its height. The transport and the volume stay where they are without it. `panel`,
`stage` and the fullscreen view keep their own.

The bar starts at `defaultSize`, and shows its larger form if this is tall enough. `rowsHeightFor` gives
the height at which `rows` draws a cover of a given size, 182 pixels for 158. `size` with `onSizeChange`
restores a height that the app kept. `fullscreenActions`, such as a star for what plays, end the line
under its title in the fullscreen view. Thus they never take the space of the title.

MediaBar resizes from its top edge. Up to about 96 pixels every layout is the one-line bar. Above that
the bar grows by its `layout`, continuously and with no jump:

- `rows` (the default) has the cover across two rows. What plays, the transport and the volume are over a
  full-width waveform that grows from 18 to 96 pixels.
- `panel` is the large now-playing panel.
- `stage` is a centered stage.

The heights where things change and the sizes between them are pure arithmetic in `bar-growth.ts`. The
visualizer rises faintly behind the words from about 96 pixels, on top of the waveform.

A corner button, or an app's own key through `fullscreen`, opens MediaFullscreen. This is a now-playing
view arranged after the layout, with the visualizer at full strength and a picker of its kind. It goes
full screen through `lib/fullscreen`, or else covers the window. It is a dark room in every theme:
`.dark` around an element scoped to the theme of the document with `data-theme-scope`.

Its title is never cut. In `rows` the words take the space of the head up to the transport and the volume
at its end. In every layout the title wraps onto as many lines as it needs. It is a size smaller when it
would run past two lines (three on a phone). Hidden copies at each size measure this.

`visualizerOptions` puts the app's own looks in the picker in place of the library's kinds, for an app
whose settings offer other styles. The picker reports the chosen id through `onVisualizerOptionChange`.
The app maps it onto the props of its `SoundVisualizer`, and the view draws the visualizer as given.

SoundVisualizer is the one live picture of sound. It reads a playing media element or a live stream, such
as that of a microphone, through Web Audio. It draws it on a canvas as a spectrum, an area, a wave or a
ring. It fills its box in a color token, faint behind text when it is a backdrop.

It moves only while the source sounds and the box is in view. When it is paused, hidden or unmounted, it
does not move and no frame loop runs. A still frame of levels or samples draws without any audio.

Each element is wired to the one audio context of the page once, on its first play. Its sound goes
through that context from then on. Thus cross-origin media needs CORS. A source that Web Audio cannot
read is never wired and draws at rest. An app that wires its element into its own audio graph passes an
`AnalyserNode` from it instead, with `playing`. The reason is that an element can be wired only once.

An analyser reads the sound before the output plays it. Thus `delay` holds the picture back by the
latency of the output (a Bluetooth output is 150 to 500 milliseconds behind). Each reading goes into a
short ring stamped with its time, and the drawn one is as old as the delay. `delay="auto"` reads the
latency that the browser reports for the audio context, and `delayOffset` adds a hand-set correction on
top. SoundVisualizer also draws the `bar-visualizer` primitive, the level bars of a voice input.

In place of its one `color`, the visualizer draws along a `ramp` from quiet to loud. This is one of two
things:

- a named ramp made of the tokens of the theme (`SOUND_RAMPS` in `media/sound`). These are `heat` (from
  the warning ink to the critical one), `cool`, `lagoon`, `ink` and `primary`;
- stops that an app gives, each a token by name or a CSS color. For example, `['warning', 'primary',
  'critical']` is a spectrum from amber through the primary of the theme to red.

The stops are read in the canvas's own scope, so a ramp follows the theme, the scheme and a
`data-theme-scope` around it. They are mixed in oklab into a few dozen colors once for each theme, never
for each frame.

`rampBy="height"` (the default) runs the ramp up the box from the baseline as one gradient. For a
centered drawing and a wave it runs out from the middle line, and for a ring out from its circle. Thus a
tall bar passes through every color. `rampBy="level"` draws each bar and spoke in the one color that its
level reaches. `mirror` draws the bars of a spectrum or the curve of an area on the floor, over a
reflection that fades toward the foot.

`effect` is `none`, `glow` or `trails`. The last two are drawn on the same canvas at little cost:

- A glow is the picture made smaller by halves and stretched back behind itself, so what is lit blooms in
  its own colors.
- Trails wipe only part of the last picture before they draw the next. The share is set for each sixtieth
  of a second, so a fast screen trails as long as a slow one. A quiet frame is drawn clean, so what rests
  is the floor. Trails also follow a `frame` that the app changes, as when it passes levels that it
  holds.

Both are off with reduced motion (`useReducedMotion`).

## Validation

A field with a problem gets a colored edge and a mark at the end of its input. At rest it has the edge
alone. It has a ring in the same tone only while the field has the focus. This is so in every control
that takes `aria-invalid` (`src/rules.test.ts` fails a ring drawn at rest). A press on the mark opens
what is wrong, what to do, and a fix when one is plain.

The dialog footer counts what stops the submit, beside the verb, and a press on the count opens the
first. Nothing is inserted between fields, so a form never changes height.

Issues show after a field with a value loses the focus, or after the form is submitted. They go at the
moment when the value is put right. A server's refusal is on its field until that field is changed.

The second round (2026-11-08) settled the rest:

- The count is one tinted control beside the verbs, in the bar of a page and the footer of a dialog. It
  has a figure for each kind: errors in the critical ink, warnings in the warning ink. A press on it
  lists the issues above it.
- A long form that scrolls gets a strip beside its scroll bar, with a mark at the place of each issue. A
  press on a mark goes there.
- The verbs of the bar wrap and do not run past its edge.

`IssueMark`, `IssueCount` and `IssueMarks` do this for any form (`DialogShell` takes `marks`). SchemaForm
is built on them, and checks values with ajv against JSON Schema 2020-12.

From the name of the mark a screen reader reads every issue, each after "Error: " or "Warning: ". An app
translates these words (`issueCritical`, `issueWarning`). Every field takes them in its `words` and gives
them to its mark. So do `SchemaForm`, `RepeatedGroup`, `QuickAdd`, `InlineEdit` and the editable cells of
a table.

The activity list is for what happens outside a form. It holds what happened while a person was away, the
newest first, with the unread drawn stronger. Each item has its own way to act. `ActivityList`,
`ActivityButton` and `ActivityMenu` do this (Patterns/Feedback/Activity).

`docs/roadmap.md` gives what comes next.
