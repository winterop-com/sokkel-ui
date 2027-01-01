# Roadmap

This file gives what is shipped, what comes next, and what is decided but not built. `docs/plan.md` says
what the library holds and the reasons for its parts. This file says where the library goes. When an item
ships, move it to `plan.md`.

## Where it stands

- **0.49.1** is the latest release (2027-01-01), a patch on the 0.49 train. In a desktop window, the rail starts 264 wide
  and not 240, so that the name of the app has room after the window's buttons. Contract 0.49.1.
- **0.49.0** (2027-01-01) started the 0.49 train. Each app has one sidebar button at the start
  of its window, and no logo there. A count over an icon of a collapsed rail is gray, and in the critical color only if
  the app asks for it. Breaking: `collapseWith` of `Rail` is gone. Contract 0.49.0.
- **0.48.0** (2027-01-01) started the 0.48 train. The packages are the same as in 0.47.3.
  The train gives the native renderer a new version of its text fields. Contract 0.48.0.
- **0.47.3** (2027-01-01) is a patch on the 0.47 train. The keyboard focus stays near a control
  that goes away, and the palette takes the first letters. Contract 0.47.2.
- **0.47.2** (2026-12-31) is a patch on the 0.47 train. A video player steps to the previous and
  the next video, and a key closes a document tab. Contract 0.47.2.
- **0.47.1** (2026-12-30) is a patch on the 0.47 train. The current page keeps its place in
  a very narrow trail, and the command palette is ready before it first opens. Contract 0.47.1.
- **0.47.0** (2026-12-30) starts the 0.47 train. The roles and names for a screen
  reader are corrected, and some of them changed. `VideoPlayer` has a menu of sound tracks, and `Toaster` has a
  place. Contract 0.47.0.
- **0.46.14** (2026-12-29), a patch on the 0.46 train. A code block stays in the
  centered reading column, and a row of `Tree` keeps its `meta` in view. Contract 0.46.1.
- **0.46.13** (2026-12-29), a patch on the 0.46 train. IBM Plex comes from Fontsource 6,
  with its own arrows and signs. Contract 0.46.1.
- **0.46.12** (2026-12-29), a patch on the 0.46 train. A button on a map stays solid under
  the pointer. Contract 0.46.1.
- **0.46.11** (2026-12-29), a patch on the 0.46 train. A screen reader hears that
  `MapMiddle` set a place, and it reads the app's own name for the map. Contract 0.46.1.
- **0.46.10** (2026-12-29), a patch on the 0.46 train. `MapMiddle` sets a place on a
  map without a pointer, and a basemap can be a quiet street map in the colors of the theme. Contract
  0.46.1.
- **0.46.9** (2026-12-28), a patch on the 0.46 train. `QrCode` draws a text as a QR
  code, a settings section can have titled parts, and the rail brings its active entry into view. Contract
  0.46.1.
- **0.46.8** (2026-12-27), a patch on the 0.46 train. The size of a file has the
  decimal mark of the app's locale, `PromptDialog` has `destructive`, and a figure in a panel's head stands
  apart from the subtitle. Contract 0.46.1.
- **0.46.7** (2026-12-26), a patch on the 0.46 train. A key opens the menu of a table
  row, and a screen reader reads the active row. The number editors read and write a number as the locale
  does. Contract 0.46.1.
- **0.46.6** (2026-12-26), a patch on the 0.46 train. `SettingsPage`, `SettingCard`
  and `KeyCaps` are new. `CommandPalette` can fill the window of a launcher. Enter sends a text area.
  What `Rail` holds does not move as it folds. Contract 0.46.1.
- **0.46.5** (2026-12-23), a patch on the 0.46 train. Charts and `TimeSeriesPanel` show a figure as a dot
  when there is none before or after it. Contract 0.46.1.
- **0.46.4** (2026-12-23), a patch on the 0.46 train. `Rail` has no classic scroll bars in a collapsed
  rail or a strip. `NoAccess` gives a full-width action the width of the card. Dates and times read the
  same in every browser. The code highlighter colors the first lines of a language in full in Safari.
  Contract 0.46.1.
- **0.46.3** (2026-12-22), a patch on the 0.46 train. `ProgressCell` is a bar and its count, for the
  progress column of a table. The YAML schema checks of `CodeEditor` read plain numbers, booleans and
  nulls again with `@codemirror/lang-yaml` 6.1.4. Contract 0.46.1.
- **0.46.2** (2026-12-21), a patch on the 0.46 train. `MarkdownLinks.label` gives the words that a
  `[[link]]` without a label of its own shows, such as the title of a note for its path. Contract 0.46.0.
- **0.46.1** (2026-12-20), a patch on the 0.46 train. `primitives/popover` loads Base UI's popover after
  the page is drawn, as the menus already do. Thus the start bundles in the apps of the size budget are
  2.5 to 7.6 kB gzipped smaller, and their start budgets are lower. The API does not change. Contract
  0.46.0.
- **0.46.0** (2026-12-19), on the 0.46 train with the contract and the other renderers.
    - `Rail` takes `ribbon` for the strip of an editor whose presses switch a sidebar.
    - `SubNav` takes `open`, `defaultOpen` and `onOpenChange`, and folds when its edge is dragged below
      half its `minSize`.
    - `ResizeHandle` takes `onFold`.
    - The optional peers accept KaTeX 0.19 and Mermaid 13.
    - Fixed: the help mark of `SwitchField`, the ink of `ReferenceField` and the focus ring of
      `SceneCanvas`.
    - Contract 0.46.0, where every part is stable.
- **0.45.0** (2026-12-19), on the 0.45 train with the contract and the other renderers. `TimeRangePicker`
  keeps a custom range and its presets within `min`, `max` and `maxDays`. Charts take `minStep`, and the
  panels tick at whole figures under `decimals={0}`. The light status inks of the tray theme have 4.5:1
  on the wash of a status chip. `DescriptionList` keeps a term beside its value on the list's 20-tall
  line. Contract 0.45.0.
- **0.44.0** (2026-12-18), on the 0.44 train with the contract and the other renderers.
    - `Rail` lists an app's own things (sentence titles, open icons, entry menus and the wash alone).
    - The stacked cards of `DataTable` take `end` and align their names and values.
    - `Deck` opens the presenter's view in a window of its own.
    - `Kiosk` keeps its foot in sight.
    - `Shell` with no foot draws no strip, and keeps its page mounted as the foot comes and goes.
    - `Markdown` drops a style with its rules.
    - Contract 0.44.0.
- **0.43.0** (2026-12-17), the first of one release train with the contract and the other renderers.
    - A typed field whose text does not read gives null and does not keep its last value (the reason for
      the minor).
    - `FileField` takes a photo on a touch screen and shows a server's refusal in the app's words.
    - `FilePreview` shows a PDF.
    - `SignUp` shows its issues under each field.
    - `Segmented` sizes options to their labels.
    - `StatusTile` lets its detail wrap.
    - An empty table draws no bar that holds only the columns button.
    - Contract 0.43.0.
- **0.42.1** (2026-12-16): the presentation package (`@winterop-com/sokkel-ui-presentation`).
    - It has `Deck` and `DeckPlayer`, the slide layouts, and `LowerThird` and `ChapterBadge` over a
      video.
    - The chapter helpers are in the core's `lib/chapters`.
    - `ChoiceList` takes `readOnly`.
    - The message format reads the sign skeletons.
    - `sokkel-messages` checks plural branches and records verified translations.
    - The value of a `Stat` stays on one line and becomes smaller by its own width.
    - Contract 0.42.1.
- **0.42.0** (2026-12-15): words that an app translates in the library's shape.
    - A phrase nested in a group or a list of a part's words is translated, with its arguments named by
      path.
    - A part that holds one must name it (the reason for the minor).
    - `sokkel-messages` runs the catalog tool over an app's own words.
    - `phoneNav="tabs"` on `Shell` shows the first places of the rail as the tab bar of a phone.
    - The `stackLabel` of `DataTable` takes a function that says the whole fact of a stacked card.
    - Contract 0.42.0.
- **0.41.7** (2026-12-15): screens and parts that an app asked for.
    - Sign-in: `SignUp`, `Setup` and `NoAccess` beside `SignIn` (which takes `identifier="email"`), and
      `Contours` sign-in art.
    - Money in minor units: `lib/money`, `Money`, `MoneyField`, `MoneyChoiceField`, `LineItems`.
    - Fields: `OneTimeCodeField`, `PhoneNumber`, `CodeReadout` and `Countdown`. The entry fields take
      `reason` and `issuePlacement="below"`. `DateTimeField` and `DateField` take instants on the wall
      clock of a zone.
    - Maps: `MapArea`, `MapSearch`, `MapNote` and `MapLayerToggle`, draggable and shaped points, and
      grouped features.
    - Layout: `ShellPanel`, `after` on `WizardView`, and `phone="scroll"` on `KpiRow`.
    - Contract 0.41.7.
- **0.41.6** (2026-12-14): `href` on `Button`, a real link drawn as a button. The action of
  `ActivityList` and the page links of `Pagination` use it. `width` on `WizardView` is for a step that
  needs the space. `registry.json` holds the parts and hooks in the shadcn registry schema. Contract
  0.41.6.
- **0.41.5** (2026-12-14): wall screens.
    - `scale="room"` on `Kiosk` sizes the type to the screen.
    - `useWakeLock` keeps the screen awake, and `useAutoReload` takes a new build.
    - `DepartureBoard` and `ActivityList` `fit` their rows to their height (`useFitRows`).
    - Departures take `tone` and `statusWord`.
    - `StatusWall` takes `fill` and `columns`, and `MapView` takes `labelScale`.
    - The typed chart panels show a failed read.
    - The action of an activity can be a link.
    - `AlertTicker` moves on under reduced motion.
    - Contract 0.41.5.
- **0.41.4** (2026-12-13): a headline figure in the head of a panel (`figure` on `DashboardPanel` and the
  chart panels). Also new are `firstRow` on `HeatmapPanel`, `StreetRoute` sign-in art, and `direction` on
  `Stat` and `StatPanel`. The arrows of these two now read the minus sign U+2212. Fixed: the narrow head
  of `StatPanel` and the plural of `Rating`. Contract 0.41.4.
- **0.41.3** (2026-12-12): the words of every package in Norwegian Bokmål and Filipino
  (`messages/nb.json`, `messages/fil.json`). `bun run messages --check` compares them with the English.
  Contract 0.41.3.
- **0.41.2** (2026-12-11): `useHashRoute`, the hash route for an app with no router
  (`hooks/use-hash-route`). Contract 0.41.2.
- **0.41.1** (2026-12-11): row actions, and a server in the status line. `DataTable` draws an action on
  the row with its label (`inline: 'label'`). `inlineActions="always"` keeps the actions of the row
  shown, on a stacked row also. The `reason` of a `DataAction` says why it is shut. `StatusServer` shows
  the server among the facts of the status line as `ServerMenu` does. Contract 0.41.1.
- **0.41.0** (2026-12-11): the toast, the board and contrast. The contract specifies the toast and the
  board (stable), and parts.test checks them. `Board` lays out its own columns (breaking: drop your own
  row inside it), with `lanes`, `BoardHeads` and `align`. Every text color pair reads at 4.5:1 in every
  theme, and the exception list of the contract is empty. Contract 0.41.0.
- **0.40.1** (2026-12-09): fixes only. `VideoPlayer` keeps a Play pressed before its media comes, and its
  controls no longer overlap on phones. `PropertyRow` centers a one-line control on its label on phones.
  Contract 0.40.1.
- **0.40.0** (2026-12-09): the scene editor round.
    - New parts for inspectors: `PropertyGroup`, `PropertyRow`, `VectorField`, `ComponentSection`,
      `ReferenceField`, `SwatchPicker`.
    - New parts for projects and consoles: `AssetGrid`, `LogView` levels, filter and folding, and Tree
      ranges, rename and row toggles.
    - The workspace frame: `PaneTabs`, and `DockLayout` with a full-width bottom pane.
    - The inline layout of `SchemaForm`.
    - The three.js scene add-on (`@winterop-com/sokkel-ui-scene`), with `examples/scene-editor`.
    - Breaking: six new `FileKind` values, `RailMode` `none`, and `SidePanel` tabs drawn as `PaneTabs`.
    - Contract 0.40.0.
- **0.39.0** (2026-12-08): one naming across the parts.
    - Breaking: `onValueChange`, `onSelect`, `onOpenChange`, `selected`, and one size scale with `md` and
      a square `Button`.
    - The sonner toast, `Loaders` and `ThemeToggle` are removed into `Toast`, `Loading` and
      `SchemeToggle`.
    - Catalog messages are there for the words of the primitives and for phrases that formatted, written
      in the app's locale.
    - `TextField` takes `busy`, and a rail strip can have no labels.
    - Every client module is marked for React Server Components.
    - Contract 0.39.0.
- **0.38.12** (2026-12-04): no change to the packages. Contract 0.38.12, in which sixteen colors go by
  the source token of each paint (c24). Faint tints are plain at rest. States and text marks are in
  reverse video. Every color token is mapped, and words are legible on a light terminal.
- **0.38.11** (2026-12-03): a new page's own focus, such as `Markdown` opened at a `line`, keeps it over
  the heading of the route. Contract 0.38.11.
- **0.38.10** (2026-12-03): `Markdown` opens a text at a line of its source. A tree row that is cut shows
  its tooltip anywhere that the mouse rests on it. Contract 0.38.10, in which sixteen colors leave out a
  reverse wash under state marks and any ground over the map.
- **0.38.9** (2026-12-02): Tab moves on from a one-line code editor, as from a field. Contract 0.38.9.
- **0.38.8** (2026-12-02): keyboard focus rings are back on Segmented and a dozen more controls. A code
  editor says how to leave it. A screen reader reads the whole of a cut label in a tree. Contents entries
  wrap. Contract 0.38.8, with the leave word of the code editor.
- **0.38.7** (2026-12-02): contract 0.38.7, in which the entry icon of the rail is a piece of its own and
  its pressed ink is a field. No change to the packages.
- **0.38.6** (2026-12-02): a pressed entry of a rail has the accent on its icon alone, apart from the
  shown place. This is so in every form of the rail. Contract 0.38.6, with the pressed state of the rail.
- **0.38.5** (2026-12-02): contract 0.38.5, the terminal's answers. It has one legibility rule for
  sixteen colors, and an app's own color there. It has the transit parts in cells (the least widths of a
  line badge, the departure board and the service notice), with three new glyphs.
- **0.38.4** (2026-12-02): under fuzzy matching the groups of the command palette go by their best match,
  as under terms and a score. Contract 0.38.4, which also keeps a dark part dark in a sixteen-color
  terminal and leaves inks on its black as they are.
- **0.38.3** (2026-12-01): the end of a repeat field is in catalog words of its own. Enter on a series
  scope choice confirms a change, never a delete. Contract 0.38.3, with the terminal's answers for
  0.38.2. These are sixteen-color terminal grounds, inset rings in cells and the grounds of a call tile
  by color. They are also the reader's own mention, and cells for the new parts.
- **0.38.2** (2026-12-01): what the calendar, mail, chat and casework examples found missing. Each
  example uses its own.
    - Calendar: to make an event from an empty slot, working hours and a second zone in `WeekGrid`, and
      replies in `EventDetails`. `RepeatField`, `SeriesScopeDialog` and `Agenda` are in preview.
    - Mail: the compact density of `MessageRow`, opening and downloading from `AttachmentList`, the
      compact attach of `FileField` and contact suggestions in `AddressInput`.
    - Chat: held files in `MessageComposer`, and typing in `ThreadView`. `ChatMessage` has its author,
      reveal, editing and lightbox, and `Markdown` has mentions. `CallTile` has its color and speaking
      ring, and `ProfileRow` has presence.
    - Casework: drawing a box in `ImageAnnotations`, the columns and marks of `FileList`, and `Rail` that
      unfolds a parent reached later. Tabs scroll on a phone. `NetworkGraph` has labeled and directed
      links, and the World basemap has finer coasts.
    - The bar room and scroll keys of the call stage.
    - Contract 0.38.2, where a part may have the dark scheme.
- **0.38.1** (2026-12-01): `CallStage`, the tiles of a call on its dark ground with the bar at its foot.
    - A narrow week-grid lane shows whole words.
    - A toolbar title keeps its width.
    - The caret is correct after a picked mention.
    - The icon of a filter chip has its size.
    - A status line drops a fact whole.
    - The calendar, mail, chat and casework examples are new.
    - Contract 0.38.1.
- **0.38.0** (2026-11-30): the transit parts (`LineBadge`, `DepartureBoard`, `ServiceNotice`) and the
  departures example. A camera tile has facts and an asleep state (breaking: `CameraState` gains
  `asleep`). `VideoPlayer` takes `live`, opt-in. The player of a tile is without its own controls.
  Contract 0.38.0.
- **0.37.7** (2026-11-30): the camera watch example uses the video parts together. A tour step without a
  target shows its card. Contract 0.37.7.
- **0.37.6** (2026-11-30): the tags field says "Up to 1 tag" at one. The remove button of the chip is
  resolved in the ink of each tone, for a renderer that cannot blend. Contract 0.37.6.
- **0.37.5** (2026-11-29): every part in preview is stable, and `parts.test` checks its sizes and paints.
  The focus rings of the new parts take the width of the focus ring. Contract 0.37.5.
- **0.37.4** (2026-11-28): the middle cut of a tree keeps the last words of a label whose whole end does
  not fit. Markdown keeps code in a table cell whole. With `measureAlign="center"` it centers its reading
  column and lets a table grow past it. Contract 0.37.4.
- **0.37.3** (2026-11-28): the shell focuses the heading of a new page and does not scroll to it. Thus a
  page that `useScrollMemory` restores on Back keeps its place. Contract 0.37.3.
- **0.37.2** (2026-11-28): thirteen new parts in preview.
    - For tracks on video: `DetectionOverlay`, `VideoFollow`, `CameraWall`, `DetectionTimeline`,
      `DetectionGallery`, `PictureZones`, `CameraControl`.
    - For the gaps against other libraries: `ColorField`, `TagsField`, the meter, `Rating`, `Tour`,
      `NotificationInbox`.
    - Also a rail entry that is a press, and `paletteWidth` on `Shell`. Contract 0.37.2.
- **0.37.1** (2026-11-27): 0.37.0 as it was meant to ship. 0.37.0 stopped at its size check and published
  nothing. The fade of the tree row is one mask rule. Contract 0.37.1.
- **0.37.0** (2026-11-26, not published): `\[...\]` inside a sentence is escaped brackets (breaking;
  `inlineBracketMath` keeps math for chat replies). A cut tree label shows a tooltip on hover and focus,
  and the actions button of a row is over its end. TagChips tags can be links. The scroll box of the rail
  no longer lets the shell slide. Contract 0.37.0.
- **0.36.0** (2026-11-26): the graph package runs on React Flow 13 (breaking for an app that imports it
  too). In a desktop window the mark and name of the rail are under the buttons of the window. It has
  tailwind-merge 3.7.1, and satellite.js stays on 6. Contract 0.36.0.
- **0.35.0** (2026-11-24): `styles.css` leaves out the primitives that no part draws (breaking). The pane
  variant of `EditPreview` shows one pane at a time behind a switch on a phone. A color given as a value
  takes the raw token, never a `--color-*` name, and a rule checks this. CI starts the shell of every
  example once and keeps a still. Contract 0.35.0.
- **0.34.9** (2026-11-24): GraphCanvas keeps a dropped box where it was let go until the app moves it.
  The examples build only what changed, and `make apps` bundles the Tauri shells. Contract 0.34.9.
- **0.34.8** (2026-11-23): the markdown reader reads display math in quotes, and leaves the dollars of
  raw HTML. It reads long unclosed lines in linear time, and reads combining marks in words. Contract
  0.34.8.
- **0.34.7** (2026-11-23): Tree `cut="middle"` puts the ellipsis immediately before the tail, with no
  gap. Contract 0.34.7.
- **0.34.6** (2026-11-23): Tree `cut="middle"` cuts at the end in a row too narrow to keep the whole tail
  beside a letter of the head. Contract 0.34.6.
- **0.34.5** (2026-11-23): Tree `cut="middle"` in a narrow row keeps the head in view, and the whole tail
  while the row has space for it. It never overflows. Contract 0.34.5.
- **0.34.4** (2026-11-22): Tree `cut="middle"` keeps the last words of a label, never splits one, and
  cuts every long label in the same way. Contract 0.34.4.
- **0.34.3** (2026-11-22): the cut label of a Tree row gives its whole text on hover. Tree `cut="middle"`
  keeps the tail of a label in view. Contract 0.34.3.
- **0.34.2** (2026-11-22): Rail `collapseWith="mark"`, the mark as the one toggle in both states.
  Contract 0.34.2.
- **0.34.1** (2026-11-22): text is one weight step lighter (medium 450, semibold 500, bold 600). A text
  size kept under its 0.33 name is now read under its new name. The figure of AccountMenu is centered.
  Contract 0.34.1, with the weight scale in the resolved tokens.
- **0.34.0** (2026-11-22): the text sizes are small, normal, large and larger (body 13 to 16 px), with
  normal the default. Contract 0.34.0, with each role at every text size.
- **0.33.6** (2026-11-22): small (14px body text) is the default text size, with smaller, small, regular
  and large in Settings. Also new are empty tree folders, Mermaid plots in the chart colors, and hidden
  `%%` comments. A map over a dark basemap has the dark scheme. Contract 0.33.6.
- **0.33.5** (2026-11-21): an escaped `\[[`, `\![[` and `\#` in markdown read as their words. Zone and
  boundary hatches are drawn once. Contract 0.33.5, with a preview status for parts new in their round,
  and map layers specified by meaning.
- **0.33.4** (2026-11-21): `MarkdownLinks.href`, so a note link has a real address and opens in a new
  tab. A Mermaid diagram is drawn whole at any width. Contract 0.33.4.
- **0.33.3** (2026-11-21): the tracking add-on (`@winterop-com/sokkel-ui-tracking`: AIS, ADS-B, orbits,
  incidents, checks, sources and simulated feeds).
    - `TrackLayer` has motion and the satellite kind.
    - Also new are `geodesy`, and the camera, rotation, dark street map and globe of the map.
    - `StatusWall`, `AlertTicker`, `Kiosk`, `useClock` and `lib/time-axis` are new.
    - So are the harbor, flights, network and control site examples.
    - Contract 0.33.3.
- **0.33.2** (2026-11-20): `CallTile`.
    - The reactions of the call bar open in its own surface, with its menus clear of it and rounded.
    - Nothing in a call tile or a video player is selectable.
    - `PersonAvatar` has size `2xl`.
    - `cn` knows the corner names.
    - Contract 0.33.2.
- **0.33.1** (2026-11-20): `parseMarkdown` keeps positions on links, embeds, tags and highlights. The
  markdown of the code editor reads a long line of unclosed marks in linear time. `standInOpens` is new,
  and the chip part is in the contract. The tests in parts.test check keys, clicks and states by
  behavior. Contract 0.33.1.
- **0.33.0** (2026-11-20): `Markdown` reads notes as vaults write them (frontmatter, callout titles and
  folding, `==highlights==`, embeds, `resolveUrl`).
    - The markdown tree (`tree`, `parseMarkdown`, `frontmatterOf`) has its contract and fixtures.
    - Rust is in the highlighter.
    - The code editor colors vault syntax.
    - Apps list `unified` and `remark-parse` (breaking).
    - Contract 0.33.0.

- **0.32.2** (2026-11-19): `PromptDialog` and the `candlestick` chart kind are new. `CodeEditor` takes
  `yamlVersion`. A click on an edge in an editable graph takes the choice alone. The ajv import loads in
  Node. Contract 0.32.2.
- **0.32.1** (2026-11-18): a sortable content column keeps space for its sort arrow, so sorting never
  wraps its head. Contract 0.32.1.
- **0.32.0** (2026-11-18): `themeSettings` is `useThemeSettings` (breaking). Table heads wrap to two
  lines in a tight table. A moved graph view keeps the chosen box after it wraps again. Contract 0.32.0.
- **0.31.2** (2026-11-18): a graph that is only too tall for its canvas fits down to `tallFit` on its
  first fit. Contract 0.31.2. 0.31.1 came before it. In it, the lean stylesheet has every theme variable
  that the library's code reads, and the contract's leading tokens.
- **0.31.0** (2026-11-18): translation from one catalog (`LocaleProvider`, message ids, ICU catalogs,
  plurals, the locale in every formatter). It has health states. Light and dark are only in Settings and
  the palette. Capital table heads are at the size of the cells. Eleven parts are specified in
  sokkel-design, with message ids on every spec. The contract is at 0.31.0.
- **0.30.1** (2026-11-17): the column heads of a table are one text step above their cells. The map data
  of the examples is from Natural Earth. The contract of sokkel-design is at 0.30.1.
- **0.30.0** (2026-11-17):
    - `CallBar`, `Letter`, `DetailPane` and `BoardItemPanel`.
    - A table's own search and windowed growing cards, and `TrackList` links and windowing.
    - A live force graph, ranges with times, country fills and an offline basemap.
    - The palette's own list (cmdk is gone), and the Vite plugin for the lean stylesheet.
    - Three themes: phosphor, phosphor-bright, tray.
    - The WebKit, HLS and code-scanning fixes.
    - The contract of sokkel-design at 0.30.0, with charts and the code editor.
- **0.29.3** (2026-11-17): softer composers on `radius-composer` with round buttons, and the inline
  layout of `Composer`. `RunTimeline` chooses a lane anywhere in its track. The emoji and reaction keys
  stop at their ends. Every part added this week is specified in sokkel-design. The contract is at
  0.29.3, with its site at winterop-com.github.io/sokkel-design.
- **0.29.2** (2026-11-17): `ClipTimeline` (the multi-track timeline of a video editor, which takes drops
  from a media bin) with the Cut example. `EmojiPicker` and `ReactionBar` are new, with reactions in the
  chat parts and examples. A drag follows the real pointer. An arranged dashboard keeps the least height
  of each panel. The contract of sokkel-design is at 0.29.2.
- **0.29.1** (2026-11-17): `RunTimeline`, jobs and their runs along one time axis. A person drags the
  upcoming runs of the chosen job to shift them.
- **0.29.0** (2026-11-17): the fixes of the 2026-11-16 review (#602 to #629). Some of them are:
    - Model replies show images only when asked.
    - KaTeX 0.18 and `tailwindcss` are peers.
    - Required booleans start false, and cron days follow cron's rule.
    - `Shell` catches a failed page.
    - A DataTable branch that fails to load offers Try again.
    - The contract of sokkel-design is at 0.29.0.
- **0.28.2** (2026-11-15): the edit line of a stacked card and popup search fields are as tall as a touch
  target below md. AsyncSelect shows Searching only when a read is slow. Parts that are always on one
  surface name their ink. The contract of sokkel-design is at 0.28.2.
- **0.28.1** (2026-11-14): the reason of a shut button shows on a tap. The palette search does not
  flicker. Field triggers are as tall as a touch target below md. The square touch targets of the top bar
  draw their focus outline inside. The contract of sokkel-design is at 0.28.1.
- **0.28.0** (2026-11-14): every open question of sokkel-design is decided and drawn.
    - One popup look and one tooltip, sheets below 768 with no blur, and one highlight for every list of
      choices.
    - A busy palette or dialog that stays open, and lets go after `busy-release` with a signal.
    - Table heads by keys, one focus look in the frame, and a status line that draws its strip.
    - No trail in a page header inside a Shell.
    - The tokens of the contract. The contract of sokkel-design is at the same version.
- **0.27.0** (2026-11-14): Select, DropdownMenu, Tooltip, Dialog, SettingsDialog and CommandPalette are
  checked against their sokkel-design specs. The blocked confirm of a dialog says why on focus. The name
  of its corner close is a word (`DIALOG_SHELL_WORDS.close`). Select rows and settings sections are as
  tall as a touch target on a phone. Tag chips no longer widen a stacked table.
- **0.26.1** (2026-11-14): a table of growing rows asks for more only near its end. The detail of a dense
  ListRow is on a second line on a phone. The palette takes `metaTone`.
- **0.26.0** (2026-11-13): sokkel-ui is checked against the sokkel-design specs (`design/`,
  `parts.test.ts`). There is one invalid look for every control. A pressable dense ListRow, the drawer
  button and a small Segmented are as tall as a touch target on a phone. DataTable takes `scrollKey` and
  has stacked placeholders. The palette has `meta` and awaited commands. Chart legends load for each
  kind.
- **0.25.0** (2026-11-13): drag in every Apps story and example.
    - Board columns move and lock, and calendar events move and resize. Messages, files, video cards and
      channels drag.
    - The rail can be reordered, grips lend rows, and RepeatedGroup and Tree have an order.
    - Control heights come from density tokens.
    - Issue words, `useOverlayRoute`, and a table's own loading and failed states.
    - A fitted line axis, `widest` on a select, and wide graph ranks cut into rows.
    - A size measure for the first chart.
- **0.24.1** (2026-11-13): the dashboard example, a home of live widgets that a person edits by drag
  behind an Edit button. Also new are `useDashboardEdit` and `DashboardEditActions`, and `onConfigure` on
  DashboardArrange. Every dashboard example says Edit.
- **0.24.0** (2026-11-13): dnd-kit is the drag and drop engine.
    - `DragDrop`, `SortableList`, `SortableGrid`, `RailDrops`, `DraggableTrackList`, and `onReorder` on
      DataTable.
    - Tree reorder, and drops from other parts. Board is on it, and `DashboardArrange` has a widget
      palette.
    - Every dashboard example arranges by drag, and the other examples order and move by drag.
    - Escape in AsyncSelect stops at its list. Charts load the builder of one kind and take
      `formatCategory`.
- **0.23.0** (2026-11-13):
    - `ShellHead`, `useShellTrail` and a thin shell scroller.
    - Media queries answer on the first render, stored values take `normalize`, and data refreshes on
      return.
    - `PointMenu`, and graph node and pane menus.
    - Primitives have rows sized for touch, popups as wide as their rows, and check gutters.
    - Chip links, control size, outline tone and edged hues. TagChips are chips that fit a table cell.
    - ListRow tooltip, wrap and flush, and `DescriptionListGroup`.
    - AsyncSelect over held `items`, two-line select options, a palette chooser, and Markdown `measure`.
    - Charts load ECharts for each kind, colors take an alpha, and bars and lines draw a quiet axis.
- **0.22.7** (2026-11-13): PageState `frame={false}` and `problems`, ConfirmDialog `status`, and
  `ProblemLine`.
- **0.22.6** (2026-11-13): DescriptionList `termWidth="auto"`, wide values in the side layout and
  `size="sm"`. Also new are `Group`, Chip `menu` and `selected`, TagChips `onSelect`, TextLink `quiet`
  and `ListRow`. Every field takes `words.required`. Select options have `icon` and `detail`. CronField
  takes `required`, and `FieldGroup` is new.
- **0.22.5** (2026-11-13): `DialogShell` `initialFocus="confirm"`, `width="full"`, `finalFocus` and
  `status`. The copy button of Code has a tooltip, and the size of a touch target on a phone. LogView
  drops the jump when its lines fit. `Dock` takes `bar`.
- **0.22.4** (2026-11-13): two new examples, FHIR Workbench and DHIS2 Workbench. `themeSettings` gives
  appearance choices as settings rows of their own. Also new are `CodeMark.path`, `CodeEditor
  variant="line"`, and completions with the text before the word. A plugin installed again reaches open
  editors.
- **0.22.3** (2026-11-13): `Code` `actions` beside copy, and a `header` row without a title.
  `PlainMarkdown` is for untrusted text (`images={false}`, `linkSchemes`, `inline`, `headingOffset`, an
  all-empty header row dropped). Raw-HTML support loads only when allowed.
- **0.22.2** (2026-11-13): `LogView` has a follow state (`onFollowChange`, a jump to the newest line),
  line `item` and `fields`, `sourceLink`, kept columns and slots. `Dock` has section props and a wrapping
  head. The rows of `Unfoldable` are as tall as a touch target on a phone and static while forced. It has
  slots and `wrapSummary`.
- **0.22.1** (2026-11-12): a second domain add-on, `@winterop-com/sokkel-ui-dhis2`. It has DHIS2's
  expression and program rule languages for CodeEditor, with their known names passed as data. A graph
  badge is measured with its drawn padding. `ServerMenu` takes `relative`. The hint of a split button is
  a tooltip. An unreadable time shows as given.
- **0.22.0** (2026-11-12): plugins (`@winterop-com/sokkel-ui/lib/plugins`, `registerPlugins`), through
  which domain add-ons extend the core. The first domain add-on is `@winterop-com/sokkel-ui-fhir`, with
  FHIRPath and CQL for CodeEditor. An unknown language name falls back to plain text.
- **0.21.2** (2026-11-12): `RelativeTime` takes an app's own conventions (`numeric`, `rounding`,
  `nowWithin`, `words.now`, `horizon`, `horizonDate`, `exact`, `focusable`). `relativeTime` and
  `exactTime` write the same in a sentence.
- **0.21.1** (2026-11-12): `LogView` takes `onSource` and an empty slot.
    - `Unfoldable` can be held from outside, and has a `summary` while shut, and static rows.
    - `AsyncSelect` takes `itemMark`, and `ShellTop` is for a screen's own top bar.
    - Split buttons have choices (`checked`) and a chevron hint.
    - Graph boxes are measured part by part.
    - Chips and block badges take a kind color as `hue`.
- **0.21.0** (2026-11-12): settings are only a dialog (`SettingsView` removed, breaking). Chart ticks
  follow the `format` of the chart. A stacked `SplitPane` flows on a phone. A `MapLegend` starts
  collapsed on a narrow map. Every example follows one rule for settings and trails, and tasks has a
  Settings dialog.
- **0.20.0** (2026-11-12):
    - Breaking: `cyclePath`/`wouldCycle` move to `@winterop-com/sokkel-ui-graph/cycles`.
    - Breaking: `GraphControlButton` takes `tooltip` instead of `title`.
    - Escape on a chosen graph node keeps the choice, and view buttons have hints.
    - The critical or warning tone of a badge gives its box that edge. `Chip` and block badges take a
      category `hue`.
    - `BlockPicker width` is new. The line gap of the count is measured as drawn. A fitted frame keeps a
      fixed ground.
- **0.19.16** (2026-11-12): the studio example edits a pipeline on its graph in step with its text
  (`SharedDocument.replace`, `canUndo`/`canRedo`, `useHistoryKeys`, `GraphControls.direction`,
  `GraphToolbar zoom={false}`). Cards fill their grid cell. The foot strip cuts its note first. A narrow
  media bar moves fullscreen. Dashboard variables are as tall as a touch target on a phone. The title of
  a chart keeps its width, and every example is improved.
- **0.19.15** (2026-11-12):
    - The cut of a graph fits across its space, down to one column, and fans can be cut.
    - Fitted frames and the wrap room use the real floor of the fit and the edge bends.
    - The count of a box takes a glyph, tooltip and place. Block badges take a tone, and the words of the
      block picker split.
    - `cyclePath`, `GraphViewButtons` and `GraphControlButton` are new.
    - `GraphOverlay` has screen, element and center anchors, and the controls have `nodeBox` and
      `toGraph`.
- **0.19.14** (2026-11-12): a graph wrapped to its canvas also considers the height of the canvas. It
  stays whole when a cut would only add height, and counts its edges in the cut.
- **0.19.13** (2026-11-12): a graph wraps only when elk's own layout is too wide, into rows that fit. A
  fit keeps edges in view, and may go under its least zoom for a drawing a little too tall (`tallFit`).
  `GRAPH_WHEEL_STEP_MS` comes from `layout`.
- **0.19.12** (2026-11-12): a filled graph takes the floor that it is given (`fillFloor`) and wraps to
  the width of its canvas (`wrapToCanvas`, held to `wrapWidth`). A layout menu takes the app's trigger or
  glyph and can close on a choice. The step of the wheel is exported (`GRAPH_WHEEL_STEP_MS`). Controls as
  tall as a touch target no longer push a phone calendar or nav bar past the width of a folded foldable.
- **0.19.11** (2026-11-12):
    - A graph fills a section (`frame="filled"`), and gives its zoom and fit to the head of a section
      (`onControls`).
    - It takes a `GraphLayoutMenu`, and holds its fit as told (`fitMinZoom`, `narrowFit`). It wraps a
      graph that is too wide into rows (`wrapWidth`).
    - The pulse of a handover ends on time in a live run, and the edge keyframes reach every app.
    - A pipeline step takes every box field, and a badge with its room kept.
    - The block picker says that it is loading, clears its search on Escape, and shows badges and
      descriptions.
    - An editor gets a menu on the ground (`onPaneMenu`), its own buttons beside the zoom
      (`extraControls`) and a narrower layout menu (`routings`).
- **0.19.10** (2026-11-12): `RunGraph` edges have the state in which their source settled, and move while
  data travels along them. The items of a fan-out show inside its box, boxes keep their size as a run
  goes on, and every state marks its box. A map whose engine fails to load says why and offers to try
  again. An empty paused word in `CronField` draws nothing.
- **0.19.9** (2026-11-12): graph layouts can run in an app's worker (`setElkEngine`, `elkInWorker`).
  `CronField` says that a schedule is paused. A mini graph keeps a floor. `FilePreview` limits its height
  and what it reads.
- **0.19.8** (2026-11-12): `MiniGraph` draws at a natural scale from the start of its box, and marks
  sources and fan-outs. It can leave out implied edges, and shows a hint on hover. A boxed `Section` no
  longer collapses in a scrolling column.
- **0.19.7** (2026-11-11): `FilterChip` keeps pick order on request, and the buttons of an input group
  fill it on a phone.
- **0.19.6** (2026-11-11): charts share one theme look and draw sooner (a dashboard switch in WebKit from
  2.8 s to 0.12 s). A time series keeps every point where its labels repeat.
- **0.19.5** (2026-11-11): controls are as tall as a touch target on a phone. The scroll bar of a table
  is under its head. `ListingBar` is new, and there is no count beside an empty table.
- **0.18.3** (2026-11-11): route focus waits for the visible heading of the new page, `PageState` takes
  `headingLevel`, and a cleared search keeps no results.
- **0.18.2** (2026-11-11): `CronField` reads its runs in a time zone and takes runs that the app reads
  back.
- **0.18.1** (2026-11-11): `Field` styles its note, the fold button is as tall as a touch target on a
  phone, and the `sequence` word is optional.
- **0.18.0** (2026-11-11): search results are tied to their query, with failures and Retry in `Search`
  and the palette. `DataTable` takes `reveal`. `routeKey` on `Shell` moves the focus to the heading of
  the new page.

- **0.17.4** (2026-11-11): dashboard panels pass the data view through, its label columns fit their
  labels, and `dataColumns` is public.
- **0.17.3** (2026-11-11): the map names its rows, and a select goes back to its default. Palette rows
  draw key sequences. `PageState` has warning words. `Search` opens on a press, not on focus.
- **0.17.2** (2026-11-11): `SchemaForm` says an unset default once. The long label and note of a
  `SwitchField` wrap clear of its switch.
- **0.17.1** (2026-11-11): the data view of a chart takes `dataFields`, orders the bands of a fan by
  quantile and pins its first column.
- **0.17.0** (2026-11-11): `SchemaForm` folds, and follows a value held from outside
  (`value`/`onChange`). It says when it would block, takes field parts with a note, and passes secret
  words. `CheckboxField` draws a plain checkbox button.
- **0.16.1** (2026-11-11): key sequences (`next`), the palette over an open search, and `PageState`
  `tone`.
- **0.16.0** (2026-11-11): `SchemaForm` draws maps of scalars as key/value rows and scalar unions as one
  box. It shows an unset default and does not write it. The field names the Replace of a sealed secret.
- **0.15.12** (2026-11-11): `ChartFrame` shows the rows of its chart as a table in a data view.
- **0.15.11** (2026-11-11): a plain `DataTable` leaves the checkbox and its measuring watches out of the
  start bundle (budgets lowered). Also new are `Button` `busy`, `PageState` `onRetry`, and a `DropZone`
  that gives its refusals to `FileField`.
- **0.15.10** (2026-11-11): the code of a stacked `ItemHeading` wraps at its own breaks and is not cut.
- **0.15.9** (2026-11-11): a `DataTable` content column measures again when what a cell holds changes.
- **0.15.8** (2026-11-11): `DataTable` cells fill their track (`TableCellFill`) and read the space of
  their column (`columnWidth`). Stacked lines do not clip. `stackTitle="free"` is new.
- **0.15.7** (2026-11-11): `useTableCell`, `DataTableGroup` and stacked labels that fit. The history line
  of the fan is bridged into its forecast. `SelectField` is new.
- **0.15.6** (2026-11-11): `DataTable` content columns are measured after fonts load, at their full
  width, with a `minWidth` floor. They count toward stacking.
- **0.15.5** (2026-11-10): the `fan` chart kind for forecasts against the truth, and `marks` down line,
  area and step charts.
- **0.15.4** (2026-11-10): `DataTable` has row labels and tones, content-sized columns, a Load more
  button and `hasDetail`. A stack width can be a length, and an empty list has no heads.
- **0.15.3** (2026-11-10): `ThemeCards` and `SchemeChoice`, the theme and the scheme as separate settings
  rows.
- **0.15.2** (2026-11-10): a settings section takes `lead` and `foot`, and the settings search is named
  apart from its placeholder.
- **0.15.1** (2026-11-10): a palette button sized for touch on a phone, and `TopBar` `palette={false}`.
  The detail of `AccountMenu` gives way to the name, and the tooltip of `ServerMenu` has a head.
- **0.15.0** (2026-11-10): `SignIn` focuses its first empty field, and keeps its fields focusable while
  busy (`aria-disabled`, not `disabled`). It names its fields and keeps the width of the seam
  (`widthKey`). It remembers a username only after a good sign-in.
- **0.14.5** (2026-11-10): `SidePanel` tabs are a tablist. `panelStrip` on `Shell` puts the tabs of the
  panel at the foot of a phone's screen, and they raise it as a sheet.
- **0.14.4** (2026-11-10): frame fixes: collapsed rail names, the first row of the palette, Ctrl+K on a
  Mac, 44px drawer rows, an app's shortcuts kept. Also new are `TopBar` `trailEnds`, `AccountMenu`
  `detail`, and `ServerMenu` states, `quiet`, `checks` and `onPress`.
- **0.14.3** (2026-11-10): `StatusProvider` takes `dot` and `fallback`. `StatusChip` marks its state and
  passes props through.
- **0.14.2** (2026-11-10): a typeless `$ref` reads "any". `WindowedPaneButton` takes a size. Also new are
  `useControlledDocument`, and phrases for an app's formats.
- **0.14.1** (2026-11-10): a bare `Dot` lines up with one that has a word, and a status definition takes
  `live`.
- **0.14.0** (2026-11-10): `WindowedPane` keeps its pane, and takes an aside, a sticky button and an
  inset frame. `ItemHeading`, `Chip`, `Surface`, `StatusChip` and `Dot` have fixes from their first use.
  The review of the editor gave these:
    - a read-only caret line and a one-tone gutter;
    - empty values marked at their key, and a format over a raw pattern;
    - deprecated keys and choice labels.
- **0.13.2** (2026-11-10): an Editors section of whole editor apps in Storybook, and the studio example.
  `CodeEditor` takes `onDocument`, `reveal` by path, and a path on each problem.
- **0.13.1** (2026-11-10): what the move of a pipeline app off Monaco needed. Schema checks report only
  the branch that fits. Apps register formats (`registerSchemaFormats`). Also new are
  `JSON_SCHEMA_2020_12`, `onProblems` and `activeLine` on `CodeEditor`, and an opaque gutter.
- **0.13.0** (2026-11-10): the last of a pipeline app's own parts.
    - `Dot` takes a label, a tooltip, a word and a hollow tone (its `md` is now 8px).
    - `StatusChip` takes a `dot`. `Chip`, `Callout` and `ItemHeading` are new.
    - `Surface` has the tones `well` and `inset` without clipping.
    - `Section` has the tones `graph` and `critical`, with `headingId` and `bodyClassName`.
    - `Field` takes a `requiredMark="word"` and a `fallback`.
- **0.12.8** (2026-11-10): a header with folding actions keeps one line on a wide screen. Toolbar items
  take `variant` and `moreLabel`.
- **0.12.7** (2026-11-10): a long `PageHeader` title alone wraps beside its actions in a wide header
  again.
- **0.12.6** (2026-11-10): a short `PageHeader` title keeps its actions on a phone, and a code title
  truncates. `Toolbar` takes `nowrap`. There are three small fixes.
- **0.12.5** (2026-11-10): schema completion follows any local reference. Thus a JSON Schema edited
  against a meta-schema completes inside `properties` and `items`.
- **0.12.4** (2026-11-10): `Toolbar` and `PageHeader` take a `primary` item and `wordsOnly`.
- **0.12.3** (2026-11-10): the chevron of a shut `SplitButton`, a dialog drawn open that focuses its
  first field, and no hover wash on a shut button.
- **0.12.2** (2026-11-10): `InlineCode` takes `muted`, `bare` and `size`. Toolbar items take `reason`,
  `destructive`, a short `face` and related `more` ways. `PageHeader` takes a `lead`.
- **0.12.1** (2026-11-10): `CopyButton` takes a `variant`. `SecretReveal` takes `autoFocus` and a name
  for its value.
- **0.12.0** (2026-11-10): the design-system leaves of a pipeline app.
    - `PageHeader` takes `aside` and folding `items`, and `SearchField` a `label` and `disabled`.
    - `TextLink` has variants, a button form and marked external links. `InlineCode` is new.
    - `DialogShell` takes a footer without a confirm, `closeOnOutsidePress` and `initialFocus`.
    - `IconButton` takes `tooltip`, `shortcut` and `destructive`, and `SplitButton` a `label`.
    - `SwitchField` takes a `reason` and a whole-row label.
    - `useCopy` no longer throws without a clipboard.
    - The `InlineCode` type of Markdown is now `MarkdownInlineCode`.
- **0.11.4** (2026-11-10): every theme has its own brand. Transitions are held off during a change of
  look. The themes that an app offers are honored before paint.
- **0.11.3** (2026-11-09): `Table` takes `containerClassName`.
- **0.11.2** (2026-11-09): the `sources/*.css` of a module lists its classes inline, so an app on
  `styles-base.css` holds only what it imports.
- **0.11.1** (2026-11-09): `Link` gives every link a tab index, so links stay in the Tab order in WebKit.
- **0.11.0** (2026-11-09): 0.10.19 under the minor version for which its breaking changes call. From here
  a breaking change before 1.0 moves the minor version.
- **0.10.19** (2026-11-09): the rest of the gaps of a pipeline app.
    - One app-wide `LinkProvider` for every internal link (`renderLink` is gone).
    - `JsonTree` limits long lists. `CodeEditor` documents can be shared.
    - `SecretField`, and `RepeatedGroup` required and issues.
    - Graph `routing` and `spacing` with node width bounds, and `MiniGraph`.
    - Every table now draws through `DataTable`, and every dashboard panel through `Chart` and a kind.
    - Schema checks warn in development that they need `'unsafe-eval'`.
- **0.10.18** (2026-11-09): the gap map of the records app is closed, and so are the first gaps from the
  move of a pipeline app.
    - Schema completion follows `allOf` and decides `if`/`then`. `deferred` values are left unchecked,
      and completions are merged.
    - Sheets resize (their `size` presets are gone).
    - `DataTable` gets a row `detail` and column `band`s.
    - Two themes (`steel`, `ember`), `PlainMarkdown`, `FoldingRail`, `ExampleList`, and the rest of
      `ApiPlayground`.
- **0.10.17** (2026-11-09): fixes from a Codex review of the day's work.
    - An editable table marks its active and edited cell with a line under it (`cellFocus`).
    - `useUnsavedChanges` keeps the history as it was and asks once.
    - `SchemaForm` moves refusals and nested keys with their items, and asks the app's `field` for every
      field.
    - `CodeEditor` takes `id` and `onBlur`.
    - A `StatPanel` link takes a press anywhere on the tile.
- **0.10.16** (2026-11-09): the last fixes of the review. A `StatPanel` centers its value and says with
  what its change compares (`compared`). A graph on a narrow canvas fits its width. The bar of a
  `DataTable` has space around its search. The examples open their settings as a dialog over the page.
  They keep light and dark there, not in the top bar.
- **0.10.15** (2026-11-09): round 6 of the review and a fix to 0.10.14. `DashboardGrid` is its own
  container again, so an app's `className` places it. `SchemaForm` lists keep the identity of each item,
  move items, and take an app's own control through `field`. `useAttachmentField`, `useSubmit`,
  `RepeatedGroup` and `useRepeated` are new. A map loads its engine as it comes near the screen.
- **0.10.14** (2026-11-09): rounds 3 to 5 of the review.
    - Charts read at 12 px, and fit radar names and tick steps to their width.
    - Run, pipeline and dependency graphs read top to bottom in a box under 560 px.
    - A narrow `VideoPlayer` keeps speed and quality in a More menu.
    - `DashboardGrid` does its layout by its own width.
    - Dashboard panels say when their query failed (Retry) or their figures are stale.
    - `StatPanel` drills down with `href` or `onSelect`.
- **0.10.13** (2026-11-09): the first two rounds of the review.
    - A read-only `SchemaForm` group locks its items, and `Banner` wraps on a phone.
    - The Send of `ApiPlayground`, `Inspector`, `CodeBlockContent wrap` and the title of a toolbar stay
      in their space.
    - A `TableOfContents` entry draws the state of its section.
    - `useUnsavedChanges` guards hash routes (`hashRoutes`).
    - The examples ask before they drop a draft, offer only the themes that they load, and reset what
      they say.
- **0.10.12** (2026-11-09): `CodeEditor` has SQL, shell and Jinja, each loaded on first use. An app that
  uses it installs `@codemirror/lang-sql` and `@codemirror/legacy-modes`. The editor also:
    - reveals a range;
    - finds the schema that a document names, through `resolveSchema`;
    - checks a schema document against the 2020-12 dialect;
    - completes from a schema without the keys already written, and with defaults;
    - shows the description of a key on hover.
- **0.10.11** (2026-11-09): `hlsSource` plays through hls.js in Chromium and Electron, and natively only
  in Apple's WebKit. The reason is that Chromium's own HLS fails a live stream played after loading
  paused. A video whose tries are spent does not move under the failure, and playing it again clears the
  failure.
- **0.10.10** (2026-11-09): the sign-in brand pane is one step below the page in dark, and no longer
  reads as a black slab.
- **0.10.9** (2026-11-09): a media slider mounted while hidden draws its level. Thus the volume of
  `VideoPlayer` no longer shows an empty bar on a wide player.
- **0.10.8** (2026-11-09): twelve example apps in `examples/`, published beside Storybook, and what they
  asked of the library:
    - video parts for a watch page, podcast parts, a file tree and document tabs;
    - linked notes, a network graph, and period and server parts for a records app;
    - panel menus, an uptime bar, a usage line and answer columns, and a rail with a body;
    - about 3 kB of CSS and 5 to 11 kB of start JavaScript cut from every page;
    - fifteen small fixes.
- **0.10.7** (2026-11-08): the missing parts of the review.
    - `DateField`, `TimeField`, `DateTimeField`, `NumberField` and `FileField`.
    - `InlineEdit`, and editable `DataTable` cells through `tableEditing`.
    - `FilterBar`, `SavedViews`, and several values in `AsyncSelect`.
    - `useUnsavedChanges`, `Toolbar` overflow, a lightbox gallery with zoom, and mentions in both
      composers.
    - Caption settings, stats and stall recovery in `VideoPlayer`.
    - Settings found by keywords, and the server line, probe and optional credentials of `SignIn`.
    - The base theme is named `tidevann`.
- **0.10.6** (2026-11-08), the last of the rounds for which the apps' own screens asked.
    - `SplitPane` (two panes across or down, remembered by `id`) and `GeoJsonLayer`.
    - Tokens that a theme sets for headers, tables, the editor, scroll bars, the page foot and the
      palette. Corners go by role.
    - An app's own states for `StatusChip` (`StatusProvider`), and the themes `ocean`, `indigo` and
      `terminal`.
    - `SettingsView` and `WizardView` as pages, `SpeakButton`, and dictation in `Composer`.
    - Full screen through a desktop shell, and a rail that a work page narrows or hides.
    - Appearance kept in an app's own storage, with its before-paint script as a file.
- **0.10.5** (2026-11-08): the full-screen player never cuts its title, and its picker takes visualizer
  options that an app defines. A face fills the rows bar. `SettingsDialog` ends in a footer with Done and
  an optional reset.
- **0.10.4** (2026-11-08):
    - Explicit exports in every package, and a `<Component>Props` type from every component.
    - Smaller start bundles. The heavy dependencies load on first use and are optional peers. `EChart` is
      private.
    - Round 5 of the frame. It has a search field beside the palette, `useShell`, `contentKey` and the
      rail mark as a home link. It also has a collapsed rail dragged open, the scheme rows and sign-in of
      the account menu, and a palette `filter` and `keywords`.
    - `SoundVisualizer` ramps, mirror, glow and trails.
    - `MediaBar` `face`, a frame clock and fullscreen actions, and `TrackList` discs.
- **0.10.3** (2026-11-08):
    - A sixth package, `@winterop-com/sokkel-ui-media`, with the music and video app parts (the players
      that chat uses stay in the core).
    - Queues, chapters across files, LRC lyrics and a following track list.
    - `VideoPlayer` resumes, reports, retries and is driven from outside. `hlsSource` is for HTTP live
      streams.
    - A shortcut registry matched by the typed character, `useOverlay`, `useScrollMemory` and
      `useReducedMotion`.
    - The drawer, palette state, safe-area insets and banner of the Shell.
    - `styles-base.css` with source lists for each module, leaner theme files, and terminal tokens for
      each theme.
- **0.10.2** (2026-11-08): media for a music and audiobook player.
    - `MediaBar` speed, skip, chapters and live mode, and `useMediaSession`.
    - One sound at a time, and seeded cover placeholders through `Artwork`.
    - A delay on `SoundVisualizer`, and `DownloadButton` that removes a kept copy.
    - The sign-in art can be configured, and Storybook opens on the apps.
- **0.10.1** (2026-11-08):
    - The frame for desktop shells (a drag strip, space for the buttons of the window), and `useCommands`
      with two-line palette rows.
    - Map selection with what is under it, a selection legend, chosen controls, a globe and notes under
      the map. No basemap is fetched unless the app offers it. There is a sites page.
    - `ChartFrame` expands through `WindowedPane`.
    - Rail descriptions, stat tiles, kind badges, counts on `Segmented` options, descriptions on sections
      and fields, and `DetailSheet`.
    - Phone layouts for tables, dialogs, the composer, the calendar, gauges and diagrams.
- **0.10.0** (2026-11-08), built from the apps: each app's own screens laid beside the library.
    - `SignIn`.
    - The code editor with languages, jq, completion, hover, ranged marks, keys, search, folding and JSON
      Schema checks. Every theme has code colors.
    - `Markdown` parts, `AnsiText`, `WindowedPane`, `useStored`, `useUploads`, `DataTable` row groups and
      `ConversationHistory`.
    - `SplitButton`, `RelativeTime`, `ApiLink`, `DownloadButton` and `TagChips`.
    - `ChipBar`, `ProfileRow`, `CommentThread`, `EditPreview`, `ShowMore` and `EventDetails`.
    - One table of type roles, and one API shape for words, panel sizes, popovers and choices (the
      release notes list the renamed props).
    - 0.10.x has what follows from it.
- **0.9.3** (2026-11-08): the validation round.
    - `IssueCount` with a figure for each kind, `IssueMarks` along the scroll area of a long form, and
      `FormBar` verbs that wrap (Patterns/Validation).
    - A cancel button for an uploading file in `AttachmentList` only with `onCancel`.
    - Mono in `text-2xs` at the small share.
- **0.9.2** (2026-11-08): a fifth package, `@winterop-com/sokkel-ui-terminal`. It has an interactive
  `TerminalView` on xterm.js, and the read-only `Terminal` moved onto it.
    - `Search` with grouped results, and a results page with facets.
    - Trees that load lazily, search the whole hierarchy and scroll at scale.
    - Maps over thousands of areas with labels, and a terminal face for `LogView`.
    - The second app gaps (empty children wait, uploads in `AttachmentList`).
- **0.9.1** (2026-11-08): the gaps that the first app found.
    - Math in `Markdown`, and reasoning, waiting, uploads and audio in chat.
    - `useAppearance` and `useScheme`, and the palette on Cmd/Ctrl+K owned by `Shell`.
    - A status foot level with the account, and theme-tinted surfaces.
    - `Segmented` options, `Highlight`, `BarList` and `ImageAnnotations`.
- **0.9.0** (2026-11-07): four packages, ready for adoption. The core `@winterop-com/sokkel-ui` holds
  everything without a heavy engine. `-charts`, `-maps` and `-graph` hold ECharts, maplibre and React
  Flow, each with its own styles. The player gets three layouts that grow without a jump and a fullscreen
  now-playing view. With `llms.txt` and the generated `docs/components.md`, an app's agents find a part
  before they build one.
- These releases came before 0.9.0:
    - 0.8.0 brought the music player, the sound visualizer and a file for each theme.
    - 0.7.1 brought charts drawn from rows.
    - 0.7.0 brought every example on shared components.
    - 0.5.0 was the first release under the new name.
- The library was renamed from winterop-ui to sokkel-ui after 0.4.0. The repository is
  `winterop-com/sokkel-ui`, and the package is `@winterop-com/sokkel-ui`. The Storybook is
  https://winterop-com.github.io/sokkel-ui/. The releases 0.2.0 to 0.4.0 are republished under the new
  name, and the old `@winterop-com/ui` package is deleted.
- The first two apps have adopted it (see Adoption under Next). A PR merges as soon as the local gates
  pass, and main's CI catches the rest. A release does not wait for main's CI either, because
  `release.yaml` runs the gates itself before it publishes.

## Example apps

- **The examples.** There are twenty-eight apps in `examples/<name>/{web,electron,tauri}`. Each is a
  Tidevann product built only on the public exports of the packages, with a fake backend kept for each
  app (`tidevann-shared`). `examples/README.md` says what each holds. Each passed a scripted
  click-through of every page and control. These commands build and run them:
    - `make examples` builds them all.
    - `make <name>-web|-dev|-electron|-tauri` runs one, and builds only what changed since the last run.
    - `make apps` bundles every Tauri shell into `dist/apps/`.
    - Pages publishes the web apps at `/sokkel-ui/examples/` beside Storybook.
- **CI starts each shell once (2026-11-24).** The examples workflow starts all 56 shells (28 Electron, 28
  Tauri) on Linux under Xvfb with no network. It keeps a still of each window (`scripts/shell-stills.ts`,
  the `shell-stills` artifact). A shell that exits, shows no window or draws nothing fails the run. The
  pointer waits outside the window, so no hover popup shows as a black box in a still. A Tauri still
  shows no map, because WebKitGTK draws no WebGL with compositing off, which a virtual display needs.

## Next

- **Scene editor.** The scene editor gaps (2026-12-08) give what a 3D scene editor needs before it can be
  a Tidevann example. Of 30 needs, 8 are in the library, 11 need an option on a part and 11 need a new
  part. Three rounds close them:
    - Round 1 has landed: the inspector, project and console parts. These are `PropertyRow`,
      `VectorField`, scrubbing numbers, an editable slider, a color with alpha, `ComponentSection`,
      `ReferenceField`, `SwatchPicker` and `AssetGrid`. They are also Tree and LogView options, and the
      inline layout and widgets of `SchemaForm`. The Inspector and Project and console stories are built
      from them.
    - Round 2 has landed: the workspace frame (`PaneTabs`, `DockLayout`, the center of the top bar, a
      shell with no rail).
    - Round 3 has landed: the `scene` engine add-on on three.js (`SceneCanvas`, `ViewportOverlay`,
      `AxisGizmo`, `TransformTools`, `TransformSpace`). `examples/scene-editor` landed with it, and uses
      every part of the three rounds.

    The other examples took the parts up where they fit (2026-12-14):
    - The editor of cut docks its panes with the timeline across the bottom, and keeps its clip inspector
      in property rows.
    - The step settings of studio are an inline schema form. Its problems and run log are in pane tabs,
      and so are the problems of the schema editor. The log of a run is a `LogView` shown by level and
      searched. There, the step of a line picks that step on the graph of the run.
    - The camera watch edits a zone in property rows.
    - The forms with a sentence under each field (the metrics panel editor, the chart builder, the
      options of a widget) stay forms.

- **Presentation.** The presentation package (`@winterop-com/sokkel-ui-presentation`) is the second
  app-parts package beside media. It serves a talk and an explainer video from one slide set. One way is
  a live deck that a person drives (keys, full screen, steps revealed one by one, speaker notes, a
  presenter view). The other is timed playback, with each slide and step at a moment in a narration, and
  captions under it. These have landed:
    - The titles over a picture, `LowerThird` and `ChapterBadge`. They moved from media before any
      release shipped them there.
    - The chapter helpers that both packages read. They moved to the core's `lib/chapters`.
    - `Deck` with its timed playback (`DeckPlayer`) and the slide layouts (title, steps, statement,
      comparison, quote, picture with a lower third, and a free slide).

    Both of its next steps landed on 2026-12-18:
    - The specs of the twelve parts in sokkel-design left preview, and `parts.test` checks their sizes,
      paints and layout. The check found that the specs had read `font-bold` and `font-semibold` as 700
      and 600, where the weight tokens draw 600 and 500. Thus the specs now give those weights.
    - The speaker has a window of their own. `presenterWindow` on `Deck` opens the presenter view beside
      that of the audience. The same deck is in both windows, and the keys work in each. The view stays
      in the page when the browser blocks the window.

    From 2026-12-18, sokkel-egui (now archived) opened the presenter view in a second viewport (its PR
    131, `Deck::presenter_window`). The view stayed in the deck where egui opened no second window, as on
    the web. As planned, sokkel-tui keeps the presenter view in the deck, because it has one screen.

- **The rail as an app's own list of things.** In a chat or notes app, the sidebar is the rail with the
  app's things in it. A few places are at the top. Then come groups such as pinned items and projects.
  Each project is a folder whose items fold out under it. This was asked on 2026-12-17. The four options
  that the rail did not have landed in sokkel-ui on 2026-12-18, specified in sokkel-design's
  `parts/rail`:
    - `titleStyle: 'sentence'` on a group: a title as written, at the size of the label, beside the small
      upper-case one.
    - `openIcon` on an entry: a folder that opens, drawn in place of its chevron.
    - `actions`: the menu of an entry, as the row actions of `Tree` are. It opens from a more button on
      hover or keyboard focus, and by a right-click.
    - `activeStyle="wash"`: the active entry on its wash alone, without the bar at its start.

    The Chat sidebar of the Rail stories shows them together. On the same day, sokkel-egui and sokkel-tui
    built all four from the spec (sokkel-egui's PR 108, sokkel-tui's PR 116). Both have since built the
    `ribbon` of the rail too. The one drift left is the edges of the rail that fade where more waits
    (`scrollFade`).

- **The renderers, side by side.** sokkel-design names these renderers: sokkel-ui (React),
  sokkel-gpui (GPUI) and sokkel-tui (ratatui, started 2026-11-17). sokkel-egui (egui) is archived since
  2026-12-26, and sokkel-gpui is the native renderer. The spec of each part says how much of it each
  renderer has drawn, in a field that a script reads. The field is `renderers.<name>.state`: missing,
  partial or built, with the commit at which it was checked. Thus a renderer can check its own coverage.
- **The reviews of 2026-11-09.** These were a visual review of the published catalog and a review of the
  twelve example apps on the web. Every round of fixes from them shipped in 0.10.13 to 0.10.16.
    - **WebKit and Firefox (2026-11-17).** The review compared both with Chromium, all headless. It
      opened every story at 390 and 1440, dark and light. It opened the pages of every example linked
      from its first page, and Settings, at 1440 (both schemes) and 390. It looked for errors, CSP
      violations and sideways scroll, and took a screenshot of each.
        - There was one real difference, now fixed: WebKit drew no first frame of a paused video under
          `preload="metadata"`. Both engines make and play the WebCodecs clips of the video example.
        - The rest was the same in all three. The graphs and `AsyncSelect` give the ResizeObserver loop
          notice (WebKit reports it as an uncaught error, Chromium only to `window.onerror`). KaTeX's
          MathML for `t_{\max}` is an `msub` with three children, which Firefox logs. The drawn formula
          is KaTeX's HTML.
        - `make layout-engines` runs the layout check in both. CI runs Chromium only.
    - **macOS windows (2026-11-24).** All 42 shells (21 Tauri bundles from `make apps`, 21 Electron
      shells) opened on a Mac. The window buttons are in the top strip of the page beside the mark, every
      first page draws, and the maps have their land. Beside the window buttons the rail head had space
      for about 12 characters of the product name. Thus "DHIS2 Workbench" and "FHIR Workbench" ended in
      an ellipsis. Since 2026-11-26 the mark and name are in a row under the buttons, at the full width
      of the rail.
    - **Not covered yet:** real touch devices.

- **What the four new examples found (2026-11-30).** Calendar, mail, chat and casework (the workbench of
  an analyst) were built on the parts as they are. Each gap below is left out of its app and not built
  there.
    - Fixed on the same day: the narrow-lane titles of a week grid, a toolbar title at phone width, and
      the caret after a picked mention. The icon of a filter chip, the status line at 390 and the call
      stage (`CallStage`) were fixed too.
    - Every calendar gap was closed on 2026-12-01. These were an event made from an empty slot in
      `WeekGrid` and `MonthGrid`, working-hours shading, a second time zone and a reply on `EventDetails`
      people. They were also a repeat rule (`RepeatField`), the this-or-all question
      (`SeriesScopeDialog`) and an agenda over several days (`Agenda`). The people multi-select is
      `AsyncSelect` with `multiple` over `items`, with the picture of each person as its mark.

    Still open:
    - Mail: `MessageRow` as a drop target. It waits for a flow that drops onto a conversation. The drags
      of the example all land on the rail, which `RailDrops` serves.
    - Chat: nothing left. These were fixed on 2026-12-01:
        - `MessageComposer` holds the files picked, pasted or dropped until Send gives them to the app
          (`attach`).
        - `ThreadView` has typing. `ChatMessage` has a press on its author (`onAuthor`), `reveal`, edit
          in place (`editing`) and `lightbox`.
        - `Markdown` draws mentions (`mentions`). `CallTile` has color and speaking, and `ProfileRow` has
          presence.
    - Casework: nothing left. These were fixed on 2026-12-01:
        - A person draws a box in `ImageAnnotations` (`onDraw`). `FileList` has columns, `hide` and row
          `marks`.
        - `Rail` unfolds a parent reached after it mounts, and tabs scroll on a phone (`TabsList`).
        - `NetworkGraph` has labeled and directed links. The World basemap has finer coasts at the zoom
          of a region (`loadWorldDetail`).

- **Tracks on video, and the parts other libraries have.** These were found missing on 2026-11-28,
  against shadcn/ui, Base UI and Mantine, and against what video tracking consoles show. All were built
  on the same day, each with its own PR and spec, and are stable since 0.37.5.
    - For video: `DetectionOverlay`, `VideoFollow`, `CameraWall`, `DetectionTimeline`,
      `DetectionGallery`, `PictureZones` and `CameraControl`.
    - Also: `ColorField`, `TagsField`, the meter, `Rating`, `Tour` and `NotificationInbox`.

    The camera watch (`examples/cameras`, 2026-11-30) uses the video parts together, with the inbox, the
    tags field and the tour. It found that the step of the tour without a target was drawn nowhere. The
    same change fixed this.

- **Size budgets guide, they are not a wall.** `size/budget.json` holds the start, lazy and CSS sizes of
  each test app, a little over what they measure. The start budgets are now 213.2 kB for the dashboard,
  205.4 for forms and 172.1 for the map (2026-12-26). Every CSS budget is 0.2 kB over its size. In the
  release, `release.yaml` runs `bun run size`, so a budget that a change fills stops the release (0.41.5
  stopped there once).

    A change makes what it adds itself smaller. If a change is worth its size, its PR raises the budget
    that it needs, with the reason. The new budget is the measured size plus 0.2 kB. The PR does not
    rework unrelated parts to fit. The data view of `ChartFrame` no longer costs the start of the
    dashboard anything worth a loader. Without it, the start is 214.0 kB against 214.1 (2026-11-24).

- **Smaller start bundles, where it stands.** Every library that only some parts need is an optional
  peer. The heavy ones, Base UI's menu among them, load on first use. The list of the palette is the
  library's own (cmdk without its dialog and Radix). `DataTable` loads its pager select and row menus
  when a table draws one. `sokkelStyles()` writes an app's `@source` list from its imports. `styles.css`
  leaves out the primitives that no part draws (about 9 kB of CSS gzipped, 2026-11-24).

    These were tried and dropped on 2026-11-24, with the numbers in #829:
    - Lazy time fields for `TimeRangePicker` cost the dashboard about 0.9 kB of start. Base UI's scroll
      lock, backdrop and composite stay in a start chunk of their own. The reason is that Rolldown 1.2
      does not fold modules that the entry and two dynamic entries share. To load the calendar and the
      time fields as one module saves 0.56 kB of start. But it adds 4.7 kB to a picker without times on
      first hover. Look again when the bundler changes.
    - A stand-in for `SelectionBar`. The whole bar is 188 bytes of the dashboard start. A stand-in that
      looks the same on first paint with a selection held is the same code.

- **satellite.js 7, on hold.** The tracking package stays on 6. The main entry of version 7 re-exports
  its WASM bulk propagator. The multi-thread build of this starts a worker with top-level await. Thus a
  Vite app on the default worker format (`iife`) fails to build, Storybook and the flights example
  included (#806). What 7 fixes has almost no effect on the orbits drawn here (a height on the Earth's
  axis, epochs below a millisecond).

    Move to 7 when one of these is true:
    - satellite.js keeps the WASM out of its main entry, or offers an entry without it.
    - The Vite config of every app sets `worker.format: 'es'` on purpose.

    Dependabot skips its majors until then.

- **Adoption.** Apps adopt the library one pattern for each PR, and each PR pins a published version. In
  the same PR the app adds a check that refuses its own hand-rolled version of that pattern, so it cannot
  come back. If an app needs a part to be different, that becomes an option here, never a local edit. The
  first two apps have adopted the library. Since 0.10.6 every gap that the apps' own screens showed has a
  part, so the rest can start. Forms and sign-in are first, then the editor, then media and the frame.
- **Tauri on Chromium (discovery).** Tauri runs on the webview of each platform: WebKit on macOS and
  Linux. When Tauri supports an embedded Chromium runtime, add that build beside the system-webview
  shell, so the library is checked in both.

    As of 2026-11-08 Tauri supports it, in alpha only. Tauri 3 splits the runtime out.
    `tauri-runtime-cef` (Chromium Embedded Framework, Linux, macOS and Windows) ships beside
    `tauri-runtime-wry` on the `v3` branch. It is at
    [3.0.0-alpha.7](https://github.com/tauri-apps/tauri/releases/tag/tauri-runtime-cef-v3.0.0-alpha.7)
    since 2026-11-06. It has open CEF bugs (Linux keyboard focus, idle CPU, fullscreen sizing) and no
    blog post yet. Stable Tauri is 2.12 on the system webview.

    When Tauri 3 reaches beta, add an `examples/tauri-cef` shell on `tauri-runtime-cef` beside the
    examples' Tauri shells, built by the examples workflow. Until then, there is nothing to build.

## 1.0

Settle these before 1.0:

- **A changelog.** `CHANGELOG.md` with the breaking changes of each release, from 1.0 on.
- **Open source.** The library is open source from 1.0. This needs:
    - an open license in `LICENSE` and every `package.json`;
    - publication where anyone can install it without a token (the npm registry, or public GitHub
      Packages with that said plainly);
    - a contributing guide built from `AGENTS.md`;
    - a last search of the code, the stories, the fixtures and the history for anything private or the
      name of any app.

These should be done:

- **Locale, done but right-to-left (2026-12-07).** Every word that a part says has a message id. This
  covers:
    - the fixed strings of the primitives (Close, the spinner, pagination, the carousel, the breadcrumb,
      the sidebar);
    - the English props with a default outside `words`;
    - the issues of the schema form and the rules of the schema view;
    - the phrases that formatted and did not say. They take their values worked out and have messages,
      with their dates through the locale;
    - the shares that the parts write as a percent, also through the locale. These are a meter, a
      progress bar, a bar list and the confidence of a detection.

    These stay in English on purpose:
    - `typeLabel` (the type of a schema in JSON Schema's own names, in the code face);
    - the notes of the jq functions (the reference of the language);
    - key caps (Esc, Ctrl) and emoji names (those of the emoji data);
    - diagnostics that an app logs (the stall of a video, the failure of a source);
    - the phrases that only write a value in the locale, with no word to translate. These are
      `filterBar.number` and `date`, `fileField.either`, `cron.sentence`, and `schemaForm.say`, which
      says through `schemaIssue.*`.

    Still to do: right-to-left (logical sides, below).

- **`'use client'`, done (2026-12-08).** A module starts with the directive if it calls a hook, makes a
  context, is a class component or gives a prop a function (409 modules). The build fails one that loses
  it. Their plain values are in `<module>.shared` beside them. These are words, parts, messages,
  variants, constants and helpers, about 1,070 exports from 298 modules. The client module exports them
  again. Thus client import paths do not change, and a server reads them from the `.shared` path.
  `src/rules.test.ts` checks this.
- **Logical sides** (start and end, not left and right) and a right-to-left story, if wanted.

## Later

- **Screenshot comparison back in CI.** It is off since 0.9.3 while the looks still change. The baselines
  branch, the screenshots workflow and `scripts/baselines.sh` stay. Turn it back on near 1.0. Then add
  the render check in WebKit and Firefox for the platforms that Chromium does not cover. The layout check
  already runs in both with `make layout-engines`, outside CI.

## Not planned

- Accessibility audits, axe gates in CI and contrast scoring.
- To check or tune the desktop shells on Windows.
- A second engine for a job that already has one. The engines are:
    - ECharts for every chart, and maplibre for every map;
    - React Flow for every interactive graph, xterm.js for every terminal, and three.js for every 3D
      scene;
    - hls.js for every HTTP live stream;
    - Mermaid for every diagram written as text, and KaTeX for every formula;
    - dnd-kit for every drag and drop.

    Sparklines are plain SVG.

- Copy-in distribution. Apps install the package, and nothing is vendored.
