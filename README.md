<img src="docs/assets/mark.svg" width="64" height="64" alt="">

# sokkel-ui

[![CI](https://github.com/winterop-com/sokkel-ui/actions/workflows/ci.yaml/badge.svg)](https://github.com/winterop-com/sokkel-ui/actions/workflows/ci.yaml)
[![Browse the Storybook](https://img.shields.io/badge/storybook-browse-ff4785?logo=storybook&logoColor=white)](https://winterop-com.github.io/sokkel-ui/)
![License: proprietary](https://img.shields.io/badge/license-proprietary-lightgrey)

A shared React component library. It has one set of tokens and themes, Base UI primitives, and the
patterns that apps are built from. Storybook stories show and test them. Apps install the library as a
package and never copy from it. Thus one fix here reaches every app at its next version.

The Storybook is published at **https://winterop-com.github.io/sokkel-ui/**. The examples are published
beside it, at **https://winterop-com.github.io/sokkel-ui/examples/**. They are Tidevann's apps, built on
the packages as any app is (see [`examples/`](examples/README.md)).

## For agents

An agent that works in an app that uses the library starts at [`llms.txt`](llms.txt). That file gives
the packages, how to install and import them, and the rules that an app follows.

- **Before you build a UI part**, look it up in [`docs/components.md`](docs/components.md). That file
  lists every exported component with its import path, what it is and a story that shows it.
- **If your tool reads a shadcn registry**, find the same parts and the hooks at
  [`r/registry.json`](https://winterop-com.github.io/sokkel-ui/r/registry.json) (one item at
  `r/<name>.json`). `bun run registry` generates it as [`registry.json`](registry.json). Each item names
  the package at the current version and the import path, and has no code to copy.
- **If a complex part is reusable**, and not only for one screen, it belongs in the library. Make it a
  component or an option on one.
- **If a feature or an option is missing, or you find a bug**, report it at
  https://github.com/winterop-com/sokkel-ui/issues. Never work around it in the app.

## What is in it

- **Primitives:** the full shadcn `base-nova` set on Base UI, with its style changed to the tokens. It
  has buttons, inputs, selects, menus with submenus, dialogs, sheets, tables, tabs, chat messages and
  more.
- **Frame:** Shell, Rail, TopBar, NavBar, SidePanel, Dock, StatusLine, CommandPalette and
  AccountMenu. The rail, side panel, inspector, channel list and dock resize by default.
- **Content:** Section, PageHeader, SplitPane, DataTable, FilterBar, SavedViews, DescriptionList,
  Stat, Timeline, Tree and TreeSelect, Field, InlineEdit, Segmented, AsyncSelect, CodeEditor,
  LogView, JsonTree, DiffView and TableOfContents.
    - DataTable is the one table, from a short listing to 50k rows or a tree loaded on demand. Its
      columns resize by default.
    - A listing filters from a FilterBar in its bar. It keeps its setups as SavedViews, which the app
      stores.
    - With `tableEditing`, the cells of a table edit in place in the same way as InlineEdit.
- **Files:** FileList, FileGrid and FileTile, FilePreview, UploadTray and DropZone.
- **Chat:** Markdown, Code, MermaidDiagram, ToolCalls, ConfirmCard, Composer and audio
  waveforms.
- **Maps:** MapView on maplibre, with boundary, point, grid and GeoJSON layers, legends, popups,
  basemaps, a layer panel and a period slider.
- **Graphs:** PipelineGraph, RunGraph, DependencyGraph and StateMachine on React Flow, with a layout
  from elk. The canvas, node box, layout and hook that they are built from are also here.
- **Apps:** compositions of whole apps in Storybook, which show how the parts fit together.

## Tokens and themes

- `packages/core/tokens/tokens.json` is the only place where a token is defined. `bun run tokens` writes
  the CSS from it, in `packages/core/src/styles/`:
    - `tokens.css`, with tidevann, the base theme, and the density levels;
    - one file for each other theme, in `themes/`;
    - `themes.css`, which imports them all.
- `bun scripts/build-tokens.ts --check` fails when the CSS and the JSON do not agree.
- Themes are named for how they look. The one exception is `tidevann`, the base theme, named for the
  examples app that uses it. Tidevann defines every token and needs no `data-theme`.
- The other themes are amber, paper, contrast, tokyo, vinyl, cassette, neon, ocean, indigo, terminal,
  steel, ember, phosphor, phosphor-bright, tray and darkroom. Each overrides only what it changes. That
  can be any token: colors, typefaces, radius or density.
- An app sets its theme on `<html data-theme>` and dark mode with `.dark`. `data-theme-scope` draws one
  element in a theme of its own. A theme other than tidevann has an effect only after the app imports
  its file.
- Every corner derives from `--radius` (4.5px by default), which a theme or an app sets. A theme may
  give controls and surfaces different corners (`--control-radius`, `--surface-radius`), each from
  `--radius`.
- A theme may also give the parts of the frame their own look. These parts are section and page heads,
  the head and zebra of a table, the ground and gutter of the editor, the scroll bars, the foot of the
  shell and the insets of the palette. `$parts` in `tokens.json` lists each of those tokens and what it
  changes.
- `bun run design-system` writes the look of the library as a Design System artifact for decks and
  mockups, into `dist/design-system/project/`. It holds the tokens, fonts, a brand book and a live
  preview of every part of the core. The command builds it from the repository each time.
  `bun scripts/design-system/check.ts` mounts every preview in a browser, light and dark.

## Storybook

`bun run storybook` serves the stories on port 6106. The toolbar sets the scheme, the theme, the
density, the corner radius and the typeface. You can examine a theme from an app there before you add it
to the tokens: `bun scripts/import-candidates.ts` lists it in the theme menu as a candidate.

CI renders every story at the narrow widths, from a folded foldable to a tablet. It fails a story that
throws or scrolls sideways. Screenshot comparison is off while the looks still change. The tools stay
(`make screenshots-ci`, `scripts/baselines.sh`) for when it returns near 1.0.

## Roadmap

`docs/roadmap.md` gives the state of the library, the next release, and what is decided but not built.

## Using it

The library is eleven packages on GitHub Packages, released together at one version. They are the core,
the engine add-ons, the app-parts add-ons (media and presentation) and the domain add-ons. Each domain
add-on holds the parts of one domain.

| Package                                | Holds                                                                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `@winterop-com/sokkel-ui`              | the tokens and themes, the primitives and every pattern below                                                           |
| `@winterop-com/sokkel-ui-charts`       | `Chart` and its kinds on ECharts, and the dashboard's chart panels                                                      |
| `@winterop-com/sokkel-ui-maps`         | `MapView` on maplibre, with its layers, legends, popups and basemaps                                                    |
| `@winterop-com/sokkel-ui-graph`        | the graphs and the graph editor on React Flow, laid out by elk                                                          |
| `@winterop-com/sokkel-ui-terminal`     | `TerminalView`, an interactive terminal, and `Terminal`, on xterm.js                                                    |
| `@winterop-com/sokkel-ui-scene`        | `SceneCanvas`, a 3D viewport on three.js, with `TransformTools`, `TransformSpace`, `AxisGizmo` and `ViewportOverlay`    |
| `@winterop-com/sokkel-ui-media`        | `MediaBar` and its fullscreen view, `TrackList`, `MediaCard`, `Artwork`, `useMediaSession`                              |
| `@winterop-com/sokkel-ui-presentation` | `Deck` and its slide layouts for a talk or an explainer, and `LowerThird` and `ChapterBadge`, the titles over a picture |
| `@winterop-com/sokkel-ui-fhir`         | a domain add-on: FHIRPath and CQL, the health-data standards' languages, for `CodeEditor`                               |
| `@winterop-com/sokkel-ui-dhis2`        | a domain add-on: DHIS2's expression languages, for `CodeEditor`, and a server's health checks                           |
| `@winterop-com/sokkel-ui-tracking`     | a domain add-on: tracks from flight, AIS, orbit and network data, incidents, health checks, geodesy and MGRS            |

Every app installs the core package. Add the other packages that the app needs:

- If the app draws charts, maps, graphs, terminals or 3D scenes, add that package. It brings its engine
  with it.
- If it is a music or video app, add the media package. The players that chat uses, `AudioPlayer` and
  `VideoPlayer`, stay in the core.
- If the app presents, add the presentation package.
- If the app works in one domain, add the package of that domain.

In the `.npmrc` of the app, point the scope at the registry, with a token that can read packages. Pin
one version for all the packages:

```
@winterop-com:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```
bun add @winterop-com/sokkel-ui@0.46.14
bun add @winterop-com/sokkel-ui-charts@0.46.14   # only for charts and chart panels
bun add @winterop-com/sokkel-ui-maps@0.46.14     # only for maps
bun add @winterop-com/sokkel-ui-graph@0.46.14    # only for graphs
bun add @winterop-com/sokkel-ui-terminal@0.46.14 # only for terminals
bun add @winterop-com/sokkel-ui-scene@0.46.14    # only for 3D scenes
bun add @winterop-com/sokkel-ui-media@0.46.14    # only for the music and video parts
bun add @winterop-com/sokkel-ui-presentation@0.46.14 # only for slide decks and the titles over a video
bun add @winterop-com/sokkel-ui-fhir@0.46.14     # only for FHIRPath and CQL in the code editor
bun add @winterop-com/sokkel-ui-dhis2@0.46.14    # only for DHIS2's expression languages in the code editor, and a DHIS2 server's checks
bun add @winterop-com/sokkel-ui-tracking@0.46.14 # only for tracks, incidents and server checks on a tracking console
```

The components have their style from Tailwind classes. Every app runs Tailwind CSS 4.3.5 or later (the
peer range is `^4.3.5`) and installs it itself, because the packages do not bring it. Every package that
draws components has a `styles.css` of Tailwind source, not finished CSS. The domain add-ons (`fhir`,
`dhis2`, `tracking`) draw none and have none.

The `styles.css` of the core carries Tailwind, the fonts, the tokens and base styles, and points
Tailwind at the components of the core. That of an add-on points Tailwind only at its own components.
Thus the CSS of the app carries the classes of the packages that it imports, and no others. The stories
are not in any package, and none of their classes reach an app.

A Vite app installs Tailwind and its plugin, and adds `tailwindcss()` from `@tailwindcss/vite` to its
plugins:

```
bun add -d tailwindcss @tailwindcss/vite
```

It then imports the `styles.css` of the core. After it, it imports the `styles.css` of each add-on that
it uses, if the add-on has one. All the imports are in one stylesheet, so Tailwind reads them together.
Import that stylesheet once, from the entry:

```css
/* app.css */
@import '@winterop-com/sokkel-ui/styles.css';
@import '@winterop-com/sokkel-ui-charts/styles.css';
@import '@winterop-com/sokkel-ui-maps/styles.css';
```

```ts
import './app.css'
```

The themes are in the core package. `styles.css` carries tidevann, the base theme. Every other theme is
a file of its own, so an app carries only the themes that it offers. The app imports the file of each
theme after `styles.css`. It sets the theme on `<html data-theme>`, with `.dark` for dark mode:

```css
@import '@winterop-com/sokkel-ui/styles.css';
@import '@winterop-com/sokkel-ui/themes/paper.css';
```

```ts
document.documentElement.dataset.theme = 'paper'
```

If the settings of an app offer every theme, import `@winterop-com/sokkel-ui/themes.css`, which holds
them all. `ThemePicker` draws its swatches from the same files, and `ThemeCards` its cards. Thus each
shows a theme only after the app imports the file of that theme.

### Importing

Each module has its own import path, so an app gets only what it uses:
`@winterop-com/sokkel-ui/DataTable`, `@winterop-com/sokkel-ui/primitives/button`,
`@winterop-com/sokkel-ui/hooks/use-appearance`, `@winterop-com/sokkel-ui/lib/appearance`,
`@winterop-com/sokkel-ui-charts/Chart`. The `exports` map of each package lists every path that it
offers and nothing else. A module that the map does not list is private to the library, and an app
cannot import it.

Every component exports the type of its props as `<Component>Props` from the same path, such as
`DataTableProps` from `@winterop-com/sokkel-ui/DataTable`. The same path also exports a type that those
props name.

### Translating

Every word that a part says is a prop with an English default (`words`). Every word also has a message
id. Thus an app can translate the whole library from one catalog, and not part by part. Wrap the app
once in `LocaleProvider` (`@winterop-com/sokkel-ui/LocaleProvider`):

```tsx
import en from '@winterop-com/sokkel-ui/messages/en.json'
import { LocaleProvider } from '@winterop-com/sokkel-ui/LocaleProvider'

import nb from './messages/nb.json'

export function Root() {
    return (
        <LocaleProvider locale="nb-NO" messages={{ ...en, ...nb }}>
            <App />
        </LocaleProvider>
    )
}
```

- **Ids** are `<part>.<word>`: the name of the part's words constant in camel case, and the key of the
  word. Thus `DATA_TABLE_WORDS.rows` is `dataTable.rows`, and `CALL_BAR_WORDS.leave` is `callBar.leave`.
    - A nested word adds its path (`emojiPicker.groups.recent`), and a word in a list adds its place
      (`emojiPicker.tones.0`).
    - Words that a part takes from another part (`DATE_FIELD_WORDS` spreads `FIELD_WORDS`) keep the ids
      of that part (`field.required`). Thus each is translated once.
- **Catalogs.** Each package carries its English catalog, `messages/en.json`. Examples are
  `@winterop-com/sokkel-ui/messages/en.json` and `@winterop-com/sokkel-ui-charts/messages/en.json`, and
  every add-on with words has one. `bun run messages` writes them from the words of the parts.
    - Each value is an ICU MessageFormat string, so any ICU tool or translation service can read and
      write it.
    - A phrase that counts is a plural (`{count, plural, one {# row} other {# rows}}`), and a phrase
      that chooses is a select. Numbers and dates are `{count, number}` and `{at, date, ::MMMd}`.
    - Plural categories follow the locale (`few` and `many` where it has them).
- **Precedence.** A part's own `words` override the catalog, word by word. The catalog overrides the
  English default. A word that the catalog does not hold stays English. If you spread `en.json` under a
  translation, as above, every number and date without a translation also gets the format of the locale.
- **Locale.** Numbers, dates, lists, sorting and plurals follow `locale` everywhere, also in charts and
  maps. `locale` is a BCP 47 tag, `en-US` without a provider. `useLocale()` reads it. A part's own
  `locale` prop still overrides it.

An app without a provider loads only the hook that asks for one. The catalog reader loads with
`LocaleProvider`.

### Only the classes an app uses

`styles.css` points Tailwind at every module of the core, except the primitives that no part draws. Thus
the CSS of an app carries the classes of components that it never imports. The forms page in `size/`
ships about 49 kB of CSS gzipped on it.

`styles.css` names the primitives that no part draws with `@source not`: `primitives/item`,
`primitives/toggle-group`, `primitives/sidebar` and others. `primitives/toast` stays in. If the app
itself imports one of these primitives, import its list after `styles.css`:
`@import '@winterop-com/sokkel-ui/sources/primitives/item.css'`.

The Vite plugin of the core gives an app the smaller stylesheet, with no list to maintain. Put
`sokkelStyles()` before `tailwindcss()`. Continue to import `styles.css`, from the stylesheet or the
code:

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { sokkelStyles } from '@winterop-com/sokkel-ui/vite'

export default { plugins: [react(), sokkelStyles(), tailwindcss()] }
```

The plugin reads every module of the library that the code of the app imports. It looks in these places:

- the code under Vite's root (or the `dirs` that you give it), and every file that a relative import
  there reaches;
- every installed package that itself depends on the library, such as an app's own shared package.

It then replaces the `styles.css` of the core with `styles-base.css` and the lists of sources of those
modules. It drops the `styles.css` of the add-ons, because the lists of the modules bring their lists.
In the dev server, it writes the stylesheet again when you add or remove an import.

The forms page built this way, `size/forms-lean`, ships about 25 kB of CSS gzipped. The dashboard, map
and music pages in `size/` ship about 49, 60 and 50 kB on `styles.css`. The size check does not build
these three with the plugin. `size/budget.json` holds each CSS size plus 0.2 kB. An app on `styles.css`
without the plugin gets every class except those of the primitives that no part draws.

You can also do this by hand. If an app wants only its own classes, it imports `styles-base.css`
instead, which is `styles.css` pointed at no module. After it, the app imports the list of sources of
each module that it imports. The list is `sources/<module>.css`, under the name by which the app imports
the module. A list holds an `@source` for the module and for every module that it draws on, at any
depth. Thus the app names only what it imports itself:

```css
/* app.css: a page with a form and a dialog, and nothing else of the core */
@import '@winterop-com/sokkel-ui/styles-base.css';
@import '@winterop-com/sokkel-ui/sources/Shell.css';
@import '@winterop-com/sokkel-ui/sources/Rail.css';
@import '@winterop-com/sokkel-ui/sources/TopBar.css';
@import '@winterop-com/sokkel-ui/sources/TextField.css';
@import '@winterop-com/sokkel-ui/sources/DialogShell.css';
@import '@winterop-com/sokkel-ui/sources/primitives/button.css';
@import '@winterop-com/sokkel-ui/themes/paper.css';
```

The app adds one line for each module that it imports, from any package:

- `import { Rail } from '@winterop-com/sokkel-ui/Rail'` is
  `@import '@winterop-com/sokkel-ui/sources/Rail.css'`.
- `import { Chart } from '@winterop-com/sokkel-ui-charts/Chart'` is
  `@import '@winterop-com/sokkel-ui-charts/sources/Chart.css'`.

The list of an add-on brings the lists of the core modules that it uses. When you do this by hand, it
replaces the `styles.css` of the add-on. If the app starts to import a module, add its line, or its
classes are missing. The plugin writes these same lines.

### An app's own Tailwind entry

An app that brings its own Tailwind entry imports `@winterop-com/sokkel-ui/tokens.css` instead. This
file holds the tokens, tidevann, the base theme, and the density levels. The app also imports:

- the files of the themes that it offers;
- `motion.css` (the motion setting);
- `typography.css` (mono sized to the text around it);
- the `styles.css` of the add-ons, after all of these.

### Maps in Vite's dev server

The maps package loads maplibre's worker through Vite's `?worker&url` import. The dependency prebundling
of the dev server cannot load this import. Thus a Vite app that draws maps fails in its dev server until
it adds the plugin of the package to its plugins. The plugin is `mapsVite` from
`@winterop-com/sokkel-ui-maps/vite`. The build needs nothing from it.

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { mapsVite } from '@winterop-com/sokkel-ui-maps/vite'
import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [react(), tailwindcss(), mapsVite()],
})
```

### The frame every app has

Every app has the same frame, so a person who moves between apps finds everything in the same place. The
frame has four parts, and an app has all four from its first screen:

- **`Shell` with a `Rail`** of the places of the app, on the left.
- **The command palette**, which is always there. The `palette` of `Shell` takes its groups. The palette
  opens on ⌘K (Ctrl K off a Mac), and from the search of `TopBar` in the top right corner, which shows
  the key. `placeCommands` makes its "Go to" group from the groups of the rail. `appearanceCommands`
  makes its scheme, density and theme commands. Thus an app gets commands for its places and look with
  no extra work.
- **An `AccountMenu`** in the foot of the rail, which is always there, also before the app has sign-in.
  Without sign-in it is `local`. It then has the name of the local user or "Local", a neutral avatar,
  settings and appearance, and no sign-out. Thus the frame looks the same in every app.
- **A `StatusLine` as the `foot` of `Shell`**, the strip along the bottom edge of the window. It shows
  the state of the connection or the server, the active model or project, background work and the
  version. With it, the `AccountMenu` is in the bottom-left corner, level with the strip. Thus the
  account and the status look like one bar across the window. An app without a foot looks unfinished.

`useAppearance` keeps the look. Call it in the root of the app:

- It reads the theme, scheme, density, text size, corners, typeface and motion from `localStorage`.
- It follows the scheme of the system until the user chooses one.
- It sets them on `<html>` (`data-theme`, `.dark`, `data-density`, `data-text-size`, `data-motion`,
  `--radius` and the typeface variables).

`ThemePicker` takes the settings and setter of `useAppearance`. It also takes the option lists `THEMES`
(every theme in the tokens), `CORNERS` and `TYPEFACES` from `lib/appearance`. Every call follows the
same kept look, so a settings page calls `useAppearance()` again with the same defaults. If a settings
page gives the theme and the scheme a row each, use the two parts that the picker is made of. These are
`ThemeCards` (each theme a card drawn in its own tokens) and `SchemeChoice` (system, light and dark).
`useThemeSettings` takes the props of the picker and returns its choices as the rows of a settings
section.

```tsx
import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { useAppearance } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { navigate, useHashRoute } from '@winterop-com/sokkel-ui/hooks/use-hash-route'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { CORNERS, THEMES, TYPEFACES } from '@winterop-com/sokkel-ui/lib/appearance'
import { appearanceCommands, placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Palette, Play, Settings } from 'lucide-react'
import { useState } from 'react'

const PLACES: RailGroup[] = [
    { id: 'work', entries: [{ id: 'runs', label: 'Runs', icon: Play, href: '#/runs' }] },
    { id: 'system', title: 'System', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#/settings' }] },
]

export function App() {
    const { settings, setSettings } = useAppearance()
    // Settings are a dialog on `#/settings`, over the page from which the person opened them.
    const overlay = useOverlayRoute(useHashRoute().path, 'settings')
    return (
        <Shell
            route={overlay.route.join('/')}
            palette={[...placeCommands(PLACES, (href) => navigate(href.slice(1))), ...appearanceCommands(settings, setSettings)]}
            rail={
                <Rail
                    mark={<Mark />}
                    name="Tidevann"
                    groups={PLACES}
                    foot={
                        <AccountMenu
                            name="Local"
                            local
                            onSettings={() => navigate('/settings')}
                            onAppearance={() => navigate('/settings/appearance')}
                        />
                    }
                />
            }
            top={<TopBar trail={[{ label: 'Runs' }]} />}
            foot={
                <StatusLine note="Connected to api.example.org">
                    <StatusItem label="project">harbor</StatusItem>
                    <StatusItem>1.4.0</StatusItem>
                </StatusLine>
            }
        >
            <Pages route={overlay.route} />
            {overlay.open && <AppSettings onClose={overlay.close} />}
        </Shell>
    )
}

/** Settings, over the page. Its Appearance section has the same kept look, one row for each choice. */
function AppSettings({ onClose }: { onClose: () => void }) {
    const { settings, setSettings } = useAppearance()
    const [search, setSearch] = useState('')
    const rows = useThemeSettings({
        value: settings,
        onValueChange: setSettings,
        themes: THEMES,
        corners: CORNERS,
        typefaces: TYPEFACES,
        system: true,
    })
    const groups: SettingsGroup[] = [{ id: 'app', sections: [{ id: 'appearance', label: 'Appearance', icon: Palette, settings: rows }] }]
    return (
        <SettingsDialog
            open
            onOpenChange={(open) => !open && onClose()}
            groups={groups}
            active="appearance"
            onActiveChange={() => {}}
            search={search}
            onSearchChange={setSearch}
        />
    )
}
```

The example keeps three rules of the frame:

- Settings are a `SettingsDialog` over the page, on `#/settings` through `useOverlayRoute`. They are
  never a routed page.
- Settings have a visible entry in the last group of the rail. `placeCommands` also lists it in the
  palette.
- The person chooses light and dark only in Settings and in the palette (`appearanceCommands`). The
  Appearance entry of the account menu opens Settings. Never put a scheme toggle in the top bar or in
  the account menu.

`useHashRoute` is the route of an app that has no router. An app with a client router gives
`useOverlayRoute` the parts of its route, and its own `back` and `replace`. `Mark` and `Pages` are the
mark of the app and its pages.

An app with only a light and dark switch needs only `useScheme()`. It returns `{ scheme, resolved,
setScheme }`: light, dark or system, kept and set as `.dark`. The app can also use `SchemeToggle`, the
light and dark switch connected to it. Put the switch in the settings of the app, not in the top bar.
`useAppearance(defaults)` takes the look in which an app starts until the person chooses, such as `{
theme: 'paper' }`. Give `SchemeToggle` the same scheme as its `fallback`.

`appearanceScript()` writes the kept look on `<html>` before the page draws. Thus the page never shows
the wrong scheme while it loads. A Vite app puts the script at the top of `<head>`:

```ts
// vite.config.ts
import { appearanceScript } from '@winterop-com/sokkel-ui/lib/appearance'

const appearance = {
    name: 'appearance',
    transformIndexHtml: () => [{ tag: 'script', children: appearanceScript(), injectTo: 'head-prepend' as const }],
}
// plugins: [react(), tailwindcss(), appearance]
```

An app rendered on a server puts `<script dangerouslySetInnerHTML={{ __html: appearanceScript() }} />`
first in its `<head>`. Give it the same defaults as `useAppearance`, and it starts in the same look.

Some pages refuse inline script, such as the pages of a browser extension or a page under a strict
Content Security Policy. Such a page loads the same script from a file. The core package ships it built
as `@winterop-com/sokkel-ui/appearance.js`. It is made from `appearanceScriptFile()`, the one script that
`appearanceScript()` also writes.

It is a classic script. Put it first in `<head>`, without `async`, `defer` or `type="module"`. It takes
the defaults of `useAppearance` from its own data attributes (`data-theme`, `data-scheme`,
`data-density`, `data-text-size`, `data-corners`, `data-typeface`, `data-motion`). An extension copies
the file beside its pages. A Vite app can let the bundler give it a URL:

```html
<script src="appearance.js" data-theme="paper"></script>
```

```ts
import appearance from '@winterop-com/sokkel-ui/appearance.js?url'
// transformIndexHtml: () => [{ tag: 'script', attrs: { src: appearance }, injectTo: 'head-prepend' }]
```

The look is kept in `localStorage`, unless the app keeps it in another place. To do that, call
`setAppearanceStorage` in `lib/appearance` once before the app draws. It takes
`{ read(key), write(key, value) }` and an optional `subscribe(change)`. `subscribe` is for changes made
in another window, such as an extension's `chrome.storage` or the settings file of a desktop shell.

`read` may return a promise. Until the promise resolves, the page has the last known look, or the
defaults. When it resolves, the page changes to the kept look immediately. The last known look is a copy
in `localStorage`, which the script reads. Thus the next page still starts in it.

```ts
import { setAppearanceStorage } from '@winterop-com/sokkel-ui/lib/appearance'

setAppearanceStorage({
    read: async (key) => (await chrome.storage.local.get(key))[key],
    write: (key, value) => chrome.storage.local.set({ [key]: value }),
    subscribe: (change) => {
        const heard = (changes: Record<string, { newValue?: string }>) => {
            for (const [key, { newValue }] of Object.entries(changes)) change(key, newValue ?? null)
        }
        chrome.storage.local.onChanged.addListener(heard)
        return () => chrome.storage.local.onChanged.removeListener(heard)
    },
})
```

Import components by path: `@winterop-com/sokkel-ui/DialogShell`,
`@winterop-com/sokkel-ui/primitives/button`, `@winterop-com/sokkel-ui/dashboard/StatPanel`,
`@winterop-com/sokkel-ui-charts/Chart`, `@winterop-com/sokkel-ui-charts/dashboard/BarPanel`,
`@winterop-com/sokkel-ui-maps/MapView`, `@winterop-com/sokkel-ui-graph/PipelineGraph`,
`@winterop-com/sokkel-ui-terminal/TerminalView` or `@winterop-com/sokkel-ui-media/MediaBar`.

A domain add-on connects to the core as a plugin. The app installs it once as the app starts, before it
draws. The health-data add-on gives `CodeEditor` its languages by name and by media type
(`text/fhirpath` and `application/fhirpath`; `text/cql`, `text/cql-expression` and
`application/cql`):

```tsx
import { registerPlugins } from '@winterop-com/sokkel-ui/lib/plugins'
import { fhir } from '@winterop-com/sokkel-ui-fhir/plugin'

registerPlugins([fhir])

<CodeEditor label="Expression" language="fhirpath" value={expression} onValueChange={setExpression} />
<CodeEditor label="Library" language={languageForMediaType('text/cql')} value={library} onValueChange={setLibrary} />
```

The DHIS2 add-on gives `CodeEditor` two languages:

- `dhis2-expression` (`text/x-dhis2-expression`), the language of indicators, validation rules and
  predictors;
- `dhis2-rule` (`text/x-dhis2-rule`), the language of program rules and program indicators.

It never calls a server. The functions and program variables that a server version knows are data.
`dhis2` knows those of the latest server (`DHIS2_FUNCTIONS`, `DHIS2_VARIABLES` in
`@winterop-com/sokkel-ui-dhis2/names`). `dhis2Plugin` takes the names that the data layer of an app says
its server has. If the editor does not have a name, it reads it as a plain name, never as an error:

```tsx
import { dhis2, dhis2Plugin } from '@winterop-com/sokkel-ui-dhis2/plugin'
import { DHIS2_FUNCTIONS, DHIS2_VARIABLES } from '@winterop-com/sokkel-ui-dhis2/names'

registerPlugins([dhis2])
// or, for a server without some of the latest names:
registerPlugins([dhis2Plugin({ functions: DHIS2_FUNCTIONS.filter((name) => name !== 'd2:inUserGroup'), variables: DHIS2_VARIABLES })])

<CodeEditor label="Numerator" language="dhis2-expression" value={numerator} onValueChange={setNumerator} />
<CodeEditor label="Condition" language={languageForMediaType('text/x-dhis2-rule')} value={condition} onValueChange={setCondition} />
```

The add-on also gives the health checks of a DHIS2 server as data
(`@winterop-com/sokkel-ui-dhis2/checks`). `evaluateCheck` in the tracking add-on judges them:

- `dhis2Checks()` asks if the base URL answers, and asks `/api/loginConfig` which version runs.
- `dhis2Checks({ credentials: true })` reads the version, the revision and the build time from
  `/api/system/info`, and the signed-in user from `/api/me`.

The app does the requests, with the credentials that it holds. `DHIS2_KIND` is DHIS2 in a list of kinds
of server. `DHIS2_DEMO` is the public demo server, without credentials, for a list of servers to add.

The tracking add-on needs no plugin: it is data only, for a map tracking console. It never calls a
server and ships no database. It reads the data that the app fetched into tracks of one plain shape
(`Track` in `@winterop-com/sokkel-ui-tracking/track`):

- `adsb` reads aircraft from the JSON of readsb and OpenSky.
- `ais` reads vessels from AIS sentences.
- `orbits` reads satellites from OMM elements, and places them at any time with SGP4.
- `network` reads remote hosts from network connection records. The app supplies where an address is.

It has more modules:

- `events` reads what happens at a place and a time into incidents: earthquakes from the USGS, disasters
  from GDACS and weather warnings from MET Norway. The areas of the warnings become zones.
- `checks` judges the answers of server health checks, each check a plain object. It holds a status
  steady, so an alert is raised when the status changes.
- `geo` gives great-circle distance and bearing, and UTM and MGRS references.
- `affiliation` gives the words, the order and the color token names.

The README of the package lists what a page can fetch from each public source, and which sources need a
server of the app's own.

```ts
import { parseFlights } from '@winterop-com/sokkel-ui-tracking/adsb'
import { createAisDecoder } from '@winterop-com/sokkel-ui-tracking/ais'
import { evaluateCheck, HTTP_KIND } from '@winterop-com/sokkel-ui-tracking/checks'
import { parseUsgsQuakes } from '@winterop-com/sokkel-ui-tracking/events'
import { toMgrs } from '@winterop-com/sokkel-ui-tracking/geo'
import { parseOmm, satelliteTracks } from '@winterop-com/sokkel-ui-tracking/orbits'

const aircraft = parseFlights(await (await fetch(url)).json())
const decoder = createAisDecoder()
socket.onmessage = (event) => update(decoder.push(event.data))
toMgrs([10.7522, 59.9139]) // '32V NM 97979 43118'
const satellites = satelliteTracks(parseOmm(elements), Date.now())
const quakes = parseUsgsQuakes(feed)
const result = evaluateCheck(HTTP_KIND.checks()[0], { at, status: 200, latency: 84 })
```

The core's own dependencies are what the frame of every app draws with: Base UI, lucide, the class
helpers and the IBM Plex fonts. dnd-kit, the drag and drop engine, is also one, and only the parts that
drag load it. The core package also ships the English emoji list, in a chunk of its own. `EmojiPicker`
loads the list the first time a picker opens.

Every other library is an optional peer dependency. An app installs it if the app uses a part that needs
it. Where possible, a part loads such a library on first use. Thus a page that never draws the part
fetches none of it. But the bundler of the app still resolves the import when it builds, so the app must
install the library:

| The app uses                                                                                                                                       | It also installs                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Markdown`, `AssistantReply`, `AnswerColumn`, `MessageComposer`                                                                                    | `react-markdown`, `unified`, `remark-parse`, `remark-gfm`, `rehype-raw`, `rehype-sanitize`, `shiki`, `mermaid`, `katex`, `remark-math` and `rehype-katex`                                                                                                                                                        |
| `PlainMarkdown`                                                                                                                                    | `react-markdown`, `unified`, `remark-parse`, `remark-gfm`, `rehype-raw`, `rehype-sanitize` and `shiki` (no `mermaid` or `katex`)                                                                                                                                                                                 |
| `lib/markdown-tree`                                                                                                                                | `unified`, `remark-parse`, `remark-gfm`, `remark-math` and `yaml`                                                                                                                                                                                                                                                |
| `Code`, `ToolCall`, `SourceSheet`, `FilePreview`, `ConfirmCard`, `schema/IOCard`, `ApiPlayground`, `hooks/use-highlighted-code`, `lib/highlighter` | `shiki`                                                                                                                                                                                                                                                                                                          |
| `MermaidDiagram`                                                                                                                                   | `mermaid`                                                                                                                                                                                                                                                                                                        |
| `schema/SchemaForm`, `schema/validate`                                                                                                             | `ajv` and `ajv-formats`                                                                                                                                                                                                                                                                                          |
| `CodeEditor`, `ApiPlayground`, `code/jq`                                                                                                           | `@codemirror/autocomplete`, `@codemirror/commands`, `@codemirror/lang-json`, `@codemirror/lang-sql`, `@codemirror/lang-yaml`, `@codemirror/language`, `@codemirror/legacy-modes`, `@codemirror/lint`, `@codemirror/search`, `@codemirror/state`, `@codemirror/view`, `@lezer/highlight`, `ajv` and `ajv-formats` |
| `DateField`, `DateTimeField`, `InlineEdit`, `table-editing`, `dashboard/TimeRange`, `primitives/calendar`, `calendar/RepeatField`                  | `react-day-picker`                                                                                                                                                                                                                                                                                               |
| `calendar/*`, `board/BoardCard`, `DueText`                                                                                                         | `date-fns`                                                                                                                                                                                                                                                                                                       |
| `primitives/carousel`                                                                                                                              | `embla-carousel-react`                                                                                                                                                                                                                                                                                           |
| `OneTimeCodeField`, `primitives/input-otp`                                                                                                         | `input-otp`                                                                                                                                                                                                                                                                                                      |
| `primitives/resizable`                                                                                                                             | `react-resizable-panels`                                                                                                                                                                                                                                                                                         |
| `primitives/questionnaire`, `primitives/message-scroller`                                                                                          | `@shadcn/react`                                                                                                                                                                                                                                                                                                  |
| Geist as a theme's typeface                                                                                                                        | `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`                                                                                                                                                                                                                                               |
| `hlsSource` (media package)                                                                                                                        | `hls.js`                                                                                                                                                                                                                                                                                                         |

KaTeX is 0.18.2 or later, 0.19 included, and Mermaid is 12.3 or later, 13 included. `rehype-katex` and
`remark-math` still ask for KaTeX 0.16. Thus an app gets a second, older copy that draws the formulas,
while the newer stylesheet gives them their style. To use one copy for both, add one line to the
`package.json` of the app. The line names the KaTeX that the app installs:

```json
"overrides": { "katex": "^0.19.1" }
```

Schema checks use ajv to compile each schema to a function, and ajv uses `new Function`. These checks are
`schema/SchemaForm`, `schema/validate` and a `CodeEditor` with a `schema`. Thus a page served with a
Content Security Policy needs `'unsafe-eval'` in its `script-src`. Without it, no schema compiles, and
no value passes the check. A development build says this once per page, as a warning in the console.

## Working on it

The repository is a Bun workspace. The packages are in `packages/core`, `packages/charts`,
`packages/maps`, `packages/graph`, `packages/terminal`, `packages/scene`, `packages/media`,
`packages/presentation`, `packages/fhir`, `packages/dhis2` and `packages/tracking`. The stories in
`src/stories/` import them by their names, as an app does.

- `bun run build` builds all the packages.
- `bun run test` runs the tests of every package and the library rules.
- `bun run size` compares the apps in `size/` with their budgets.

## License

Proprietary: published for reference only, all rights reserved. See `LICENSE`. See
`THIRD_PARTY_NOTICES.md` for the code carried under other licenses.
