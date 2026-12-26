# Roadmap

What is shipped, what comes next, and what is decided but not yet built. `docs/plan.md` says what
the library holds and the choices behind its parts; this file says where it is going. Move an item
to `plan.md` when it ships.

## Where it stands

- **0.46.6** is the latest release (2026-12-26), a patch on the 0.46 train: `SettingsPage`,
  `SettingCard` and `KeyCaps` are new, `CommandPalette` can fill a launcher's window, a text area is
  sent by Enter, and what `Rail` holds stands still as it folds. Contract 0.46.1.
- **0.46.5** (2026-12-23), a patch on the 0.46 train: charts and
  `TimeSeriesPanel` show a figure with none before or after it as a dot. Contract 0.46.1.
- **0.46.4** (2026-12-23), a patch on the 0.46 train: `Rail` has no classic
  scroll bars in a collapsed rail or a strip, `NoAccess` gives a full-width action the card's width,
  dates and times read the same in every browser, and the code highlighter colors a language's first
  lines in full in Safari. Contract 0.46.1.
- **0.46.3** (2026-12-22), a patch on the 0.46 train: `ProgressCell`, a bar
  and its count for a table's progress column, and `CodeEditor`'s YAML schema checks read plain
  numbers, booleans and nulls again with `@codemirror/lang-yaml` 6.1.4. Contract 0.46.1.
- **0.46.2** (2026-12-21), a patch on the 0.46 train: `MarkdownLinks.label`
  gives the words a `[[link]]` without a label of its own shows, such as a note's title for its
  path. Contract 0.46.0.
- **0.46.1** (2026-12-20), a patch on the 0.46 train: `primitives/popover`
  loads Base UI's popover after the page is drawn, as the menus already do, so the start bundles in
  the size budget's apps are 2.5 to 7.6 kB gzipped smaller and their start budgets come down. No
  change to the API. Contract 0.46.0.
- **0.46.0** (2026-12-19), on the 0.46 train with the contract and the other
  renderers: `Rail` takes `ribbon` for an editor's strip whose presses switch a sidebar, `SubNav`
  takes `open`, `defaultOpen` and `onOpenChange` and folds when its edge is dragged below half its
  `minSize`, `ResizeHandle` takes `onFold`, the optional peers accept KaTeX 0.19 and Mermaid 13, and
  `SwitchField`'s help mark, `ReferenceField`'s ink and `SceneCanvas`'s focus ring are fixed.
  Contract 0.46.0, where every part is stable.
- **0.45.0** (2026-12-19), on the 0.45 train with the contract and the other
  renderers: `TimeRangePicker` holds a custom range and its presets to `min`, `max` and `maxDays`,
  charts take `minStep` and the panels tick at whole figures under `decimals={0}`, the tray theme's
  light status inks hold 4.5:1 on a status chip's wash, and `DescriptionList` keeps a term beside
  its value on the list's 20-tall line. Contract 0.45.0.
- **0.44.0** (2026-12-18), on the 0.44 train with the contract and the other
  renderers: `Rail` lists an app's own things (sentence titles, open icons, entry menus and the wash
  alone), `DataTable`'s stacked cards take `end` and align their names and values, `Deck` opens the
  presenter's view in a window of its own, `Kiosk` holds its foot in sight, and `Shell` with no foot
  draws no strip and keeps its page mounted as the foot comes and goes. `Markdown` drops a style
  with its rules. Contract 0.44.0.
- **0.43.0** (2026-12-17), the first of one release train with the contract
  and the other renderers: a typed field whose text does not read gives null rather than keep its
  last value (the reason for the minor). `FileField` takes a photo on a touch screen and says a
  server's refusal in the app's words, `FilePreview` shows a PDF, `SignUp` says its issues under
  each field, `Segmented` sizes options to their labels and `StatusTile` lets its detail wrap. An
  empty table draws no bar holding only the columns button. Contract 0.43.0.
- **0.42.1** (2026-12-16): the presentation package
  (`@winterop-com/sokkel-ui-presentation`), with `Deck` and `DeckPlayer`, the slide layouts, and
  `LowerThird` and `ChapterBadge` over a video; the chapter helpers in the core's `lib/chapters`.
  `ChoiceList` takes `readOnly`, the message format reads the sign skeletons, and
  `sokkel-messages` checks plural branches and records verified translations. A `Stat`'s value
  stays on one line, stepping down by its own width. Contract 0.42.1.
- **0.42.0** (2026-12-15): words an app translates in the library's shape.
  A phrase nested in a group or a list of a part's words is translated, its arguments named by path
  (a part that holds one must name it, the reason for the minor); `sokkel-messages` runs the
  catalog tool over an app's own words. `Shell`'s `phoneNav="tabs"` stands the rail's first places
  as a phone's tab bar, and `DataTable`'s `stackLabel` takes a function that says a stacked card's
  whole fact. Contract 0.42.0.
- **0.41.7** (2026-12-15): screens and parts an app asked for. `SignUp`,
  `Setup` and `NoAccess` beside `SignIn` (which takes `identifier="email"`), `Contours` sign-in art;
  money in minor units (`lib/money`, `Money`, `MoneyField`, `MoneyChoiceField`, `LineItems`);
  `OneTimeCodeField`, `PhoneNumber`, `CodeReadout` and `Countdown`; `reason` and
  `issuePlacement="below"` on the entry fields; instants on a zone's wall clock in `DateTimeField`
  and `DateField`; `MapArea`, `MapSearch`, `MapNote`, `MapLayerToggle`, draggable and shaped points
  and grouped features on the map; `ShellPanel`, `WizardView`'s `after`, `KpiRow`'s
  `phone="scroll"`. Contract 0.41.7.
- **0.41.6** (2026-12-14): `Button`'s `href`, a real link drawn as a button
  (`ActivityList`'s action and `Pagination`'s page links use it), `WizardView`'s `width` for a step
  that needs the room, and `registry.json`, the parts and hooks in the shadcn registry schema.
  Contract 0.41.6.
- **0.41.5** (2026-12-14): wall screens. `Kiosk`'s `scale="room"` sizes the
  type to the screen, `useWakeLock` keeps it awake and `useAutoReload` takes a new build;
  `DepartureBoard` and `ActivityList` `fit` their rows to their height (`useFitRows`), departures
  take `tone` and `statusWord`, `StatusWall` takes `fill` and `columns`, `MapView` takes
  `labelScale`, the typed chart panels show a failed read, and an activity's action can be a link;
  `AlertTicker` moves on under reduced motion. Contract 0.41.5.
- **0.41.4** (2026-12-13): a headline figure in a panel's head (`figure` on
  `DashboardPanel` and the chart panels), `HeatmapPanel`'s `firstRow`, `StreetRoute` sign-in art,
  and `direction` on `Stat` and `StatPanel`, whose arrows now read the minus sign U+2212; fixed:
  `StatPanel`'s narrow head and `Rating`'s plural. Contract 0.41.4.
- **0.41.3** (2026-12-12): every package's words in Norwegian Bokmål and Filipino
  (`messages/nb.json`, `messages/fil.json`), held to the English by `bun run messages --check`.
  Contract 0.41.3.
- **0.41.2** (2026-12-11): `useHashRoute`, the hash route for an app with no router
  (`hooks/use-hash-route`). Contract 0.41.2.
- **0.41.1** (2026-12-11): row actions and a server in the status line.
  `DataTable` draws an action on the row with its label (`inline: 'label'`), keeps the row's actions
  shown with `inlineActions="always"` (a stacked row's too), and a `DataAction`'s `reason` says why
  it is shut; `StatusServer` says the server among the status line's facts as `ServerMenu` does.
  Contract 0.41.1.
- **0.41.0** (2026-12-11): the toast, the board and contrast. The toast and
  the board are specified in the contract (stable) and checked by parts.test; `Board` lays out its
  own columns (breaking: drop your own row inside it), with `lanes`, `BoardHeads` and `align`; every
  text color pair reads at 4.5:1 in every theme, the contract's exception list emptied. Contract
  0.41.0.
- **0.40.1** (2026-12-09): fixes only. `VideoPlayer` keeps a Play pressed
  before its media comes, and its controls no longer overlap on phones; `PropertyRow` centers a
  one-line control on its label on phones. Contract 0.40.1.
- **0.40.0** (2026-12-09): the scene editor round. New parts for inspectors
  (`PropertyGroup`, `PropertyRow`, `VectorField`, `ComponentSection`, `ReferenceField`,
  `SwatchPicker`), projects and consoles (`AssetGrid`, `LogView` levels, filter and folding, Tree
  ranges, rename and row toggles), the workspace frame (`PaneTabs`, `DockLayout` with a full-width
  bottom pane), `SchemaForm`'s inline layout, and the three.js scene add-on
  (`@winterop-com/sokkel-ui-scene`) with `examples/scene-editor`. Breaking: six new `FileKind`
  values, `RailMode` `none`, and `SidePanel` tabs drawn as `PaneTabs`. Contract 0.40.0.
- **0.39.0** (2026-12-08): one naming across the parts (breaking: `onValueChange`,
  `onSelect`, `onOpenChange`, `selected`, and one size scale with `md` and a square `Button`); the
  sonner toast, `Loaders` and `ThemeToggle` removed into `Toast`, `Loading` and `SchemeToggle`;
  catalog messages for the primitives' words and for phrases that formatted, written in the app's
  locale; `TextField`'s `busy`; a rail strip without labels; every client module marked for React
  Server Components; contract 0.39.0.
- **0.38.12** (2026-12-04): no change to the packages; contract 0.38.12, with
  sixteen colors going by each paint's source token (c24): faint tints plain at rest, reverse video
  for states and text marks, every color token mapped, and words legible on a light terminal.
- **0.38.11** (2026-12-03): a new page's own focus, such as `Markdown`
  opened at a `line`, keeps it over the route's heading; contract 0.38.11.
- **0.38.10** (2026-12-03): `Markdown` opens a text at a line of its source,
  and a tree row cut short gives its tooltip anywhere the mouse rests on it; contract 0.38.10, with
  sixteen colors leaving out a reverse wash under state marks and any ground over the map.
- **0.38.9** (2026-12-02): Tab moves on from a one-line code editor, as from a field; contract
  0.38.9.
- **0.38.8** (2026-12-02): keyboard focus rings back on Segmented and a dozen
  more controls, a code editor that says how to leave it, a tree's cut label read whole to a screen
  reader, and contents entries that wrap; contract 0.38.8, the code editor's leave word.
- **0.38.7** (2026-12-02): contract 0.38.7, the rail's entry icon a piece of
  its own, its pressed ink a field; no change to the packages.
- **0.38.6** (2026-12-02): a rail's pressed entry wears the accent on its
  icon alone, apart from the place shown, in every form of the rail; contract 0.38.6, the rail's
  pressed state.
- **0.38.5** (2026-12-02): contract 0.38.5, the terminal's answers: one
  legibility rule for sixteen colors, an app's own color there, and the transit parts in cells (a
  line badge's least widths, the departure board and the service notice), with three new glyphs.
- **0.38.4** (2026-12-02): under fuzzy matching the command palette's groups
  go by their best match, as under terms and a score; contract 0.38.4, which also keeps a dark part
  dark in a sixteen-color terminal and leaves inks on its black as they are.
- **0.38.3** (2026-12-01): a repeat field's end in catalog words of its
  own, and Enter on a series scope choice confirms a change, never a delete; contract 0.38.3, with
  the terminal's answers for 0.38.2 (sixteen-color terminal grounds, inset rings in cells, a call
  tile's grounds by color, the reader's own mention, and cells for the new parts).
- **0.38.2** (2026-12-01): what the calendar, mail, chat and casework
  examples found missing, each worn by its example: making an event from an empty slot, working
  hours and a second zone in `WeekGrid`, replies in `EventDetails`, and `RepeatField`,
  `SeriesScopeDialog` and `Agenda` in preview; `MessageRow`'s compact density, opening and
  downloading from `AttachmentList`, `FileField`'s compact attach and contact suggestions in
  `AddressInput`; held files in `MessageComposer`, typing in `ThreadView`, `ChatMessage`'s author,
  reveal, editing and lightbox, mentions in `Markdown`, `CallTile`'s color and speaking ring and
  `ProfileRow`'s presence; drawing a box in `ImageAnnotations`, `FileList`'s columns and marks,
  `Rail` unfolding a parent reached later, tabs that scroll on a phone, labeled and directed links in
  `NetworkGraph`, and finer coasts in the World basemap; the call stage's bar room and scroll keys;
  contract 0.38.2, where a part may wear the dark scheme.
- **0.38.1** (2026-12-01): `CallStage`, a call's tiles on its dark ground with
  the bar at its foot; whole words in a narrow week-grid lane, a toolbar title that keeps its width,
  the caret after a picked mention, a filter chip's icon sized, and a status line that drops a fact
  whole; the calendar, mail, chat and casework examples; contract 0.38.1.
- **0.38.0** (2026-11-30): the transit parts (`LineBadge`, `DepartureBoard`,
  `ServiceNotice`) and the departures example; a camera tile's facts and its asleep state (breaking:
  `CameraState` gains `asleep`); `VideoPlayer`'s `live`, opt-in; a tile's player without its own
  controls; contract 0.38.0.
- **0.37.7** (2026-11-30): the camera watch example wears the video parts
  together, and a tour step without a target shows its card; contract 0.37.7.
- **0.37.6** (2026-11-30): the tags field says "Up to 1 tag" at one; the
  chip's remove button is resolved in each tone's ink for a renderer that cannot blend; contract
  0.37.6.
- **0.37.5** (2026-11-29): every part in preview is stable, its sizes and
  paints checked by `parts.test`; the new parts' focus rings take the focus ring's width; contract
  0.37.5.
- **0.37.4** (2026-11-28): a tree's middle cut keeps the last words of a
  label whose whole end does not fit; markdown keeps code in a table cell whole, and with
  `measureAlign="center"` centers its reading column and lets a table grow past it; contract 0.37.4.
- **0.37.3** (2026-11-28): the shell focuses a new page's heading without
  scrolling to it, so a page `useScrollMemory` restores on Back keeps its place; contract 0.37.3.
- **0.37.2** (2026-11-28): thirteen new parts in preview, for tracks on
  video (`DetectionOverlay`, `VideoFollow`, `CameraWall`, `DetectionTimeline`, `DetectionGallery`,
  `PictureZones`, `CameraControl`) and the gaps against other libraries (`ColorField`,
  `TagsField`, the meter, `Rating`, `Tour`, `NotificationInbox`); a rail entry that is a press,
  and `Shell`'s `paletteWidth`; contract 0.37.2.
- **0.37.1** (2026-11-27): 0.37.0 as it was meant to ship, which stopped at
  its size check and published nothing; the tree row's fade is one mask rule; contract 0.37.1.
- **0.37.0** (2026-11-26, not published): `\[...\]` inside a sentence is escaped brackets
  (breaking; `inlineBracketMath` keeps math for chat replies); a cut tree label shows a tooltip on
  hover and focus, and a row's actions button stands over its end; TagChips tags can be links; the
  rail's scroll box no longer lets the shell slide; contract 0.37.0.
- **0.36.0** (2026-11-26): the graph package runs on React Flow 13
  (breaking for an app that imports it too); in a desktop window the rail's mark and name stand
  under the window's buttons; tailwind-merge 3.7.1; satellite.js held on 6; contract 0.36.0.
- **0.35.0** (2026-11-24): `styles.css` leaves out the primitives no part
  draws (breaking); `EditPreview`'s pane variant shows one pane at a time behind a switch on a
  phone; a color given as a value takes the raw token, never a `--color-*` name, and a rule holds
  it; CI starts every example's shell once and keeps a still; contract 0.35.0.
- **0.34.9** (2026-11-24): GraphCanvas keeps a dropped box where it was let
  go until the app moves it; the examples build only what changed and `make apps` bundles the Tauri
  shells; contract 0.34.9.
- **0.34.8** (2026-11-23): the markdown reader reads display math in quotes,
  leaves raw HTML's dollars, reads long unclosed lines in linear time and reads combining marks in
  words; contract 0.34.8.
- **0.34.7** (2026-11-23): Tree `cut="middle"` puts the ellipsis right before
  the tail, with no gap; contract 0.34.7.
- **0.34.6** (2026-11-23): Tree `cut="middle"` cuts at the end in a row too
  narrow to keep the whole tail beside a letter of the head; contract 0.34.6.
- **0.34.5** (2026-11-23): Tree `cut="middle"` in a narrow row keeps the
  head in view and the whole tail while the row has room for it, and never overflows; contract 0.34.5.
- **0.34.4** (2026-11-22): Tree `cut="middle"` keeps a label's last words,
  never splitting one, and cuts every long label alike; contract 0.34.4.
- **0.34.3** (2026-11-22): a Tree row's cut label gives its whole text on
  hover, and Tree `cut="middle"` keeps a label's tail in view; contract 0.34.3.
- **0.34.2** (2026-11-22): Rail `collapseWith="mark"`, the mark as the one
  toggle in both states; contract 0.34.2.
- **0.34.1** (2026-11-22): text one weight step lighter (medium 450, semibold
  500, bold 600), a text size kept under its 0.33 name read under its name now, AccountMenu's figure
  centered; contract 0.34.1, with the weight scale in the resolved tokens.
- **0.34.0** (2026-11-22): the text sizes are small, normal, large and larger
  (body 13 to 16 px), normal the default; contract 0.34.0, with each role at every text size.
- **0.33.6** (2026-11-22): small (14px body text) is the default text size,
  with smaller, small, regular and large in Settings; empty tree folders; Mermaid plots in the chart
  colors; hidden `%%` comments; a map over a dark basemap wears the dark scheme; contract 0.33.6.
- **0.33.5** (2026-11-21): an escaped `\[[`, `\![[` and `\#` in markdown read
  as their words; zone and boundary hatches drawn once; contract 0.33.5, with a preview status for
  parts new in their round and map layers specified by meaning.
- **0.33.4** (2026-11-21): `MarkdownLinks.href`, so a note link carries a real
  address and opens in a new tab; a Mermaid diagram is drawn whole at any width; contract 0.33.4.
- **0.33.3** (2026-11-21): the tracking add-on
  (`@winterop-com/sokkel-ui-tracking`: AIS, ADS-B, orbits, incidents, checks, sources and simulated
  feeds); `TrackLayer` with motion and the satellite kind, `geodesy`, the map's camera, rotation,
  dark street map and globe; `StatusWall`, `AlertTicker` and `Kiosk`; `useClock` and
  `lib/time-axis`; the harbor, flights, network and control site examples; contract 0.33.3.
- **0.33.2** (2026-11-20): `CallTile`; the call bar's reactions open in its own
  surface, its menus clear of it and rounded; nothing in a call tile or a video player is selectable;
  `PersonAvatar` size `2xl`; `cn` knows the corner names; contract 0.33.2.
- **0.33.1** (2026-11-20): `parseMarkdown` keeps positions on links, embeds,
  tags and highlights; the code editor's markdown reads a long line of unclosed marks in linear time;
  `standInOpens`; the chip part in the contract; parts.test checks keys, clicks and states by behavior;
  contract 0.33.1.
- **0.33.0** (2026-11-20): `Markdown` reads notes as vaults write them
  (frontmatter, callout titles and folding, `==highlights==`, embeds, `resolveUrl`); the markdown
  tree (`tree`, `parseMarkdown`, `frontmatterOf`) with its contract and fixtures; Rust in the
  highlighter; the code editor colors vault syntax; apps list `unified` and `remark-parse` (breaking);
  contract 0.33.0.
- **0.32.2** (2026-11-19): `PromptDialog`; the `candlestick` chart kind;
  `CodeEditor`'s `yamlVersion`; an edge click in an editable graph takes the choice alone; the ajv
  import loads in Node; contract 0.32.2.
- **0.32.1** (2026-11-18): a sortable content column keeps room for its sort
  arrow, so sorting never wraps its head; contract 0.32.1.
- **0.32.0** (2026-11-18): `themeSettings` is `useThemeSettings` (breaking);
  table heads wrap to two lines in a tight table; a moved graph view keeps the chosen box after a
  re-wrap; contract 0.32.0.
- **0.31.2** (2026-11-18): a graph only too tall for its canvas fits down to
  `tallFit` on its first fit; contract 0.31.2. 0.31.1 before it: the lean stylesheet carries every
  theme variable the library's code reads, and the contract's leading tokens.
- **0.31.0** (2026-11-18): translation from one catalog (`LocaleProvider`, message
  ids, ICU catalogs, plurals, the locale reaching every formatter), health states, light and dark only
  in Settings and the palette, capital table heads at the cells' size, and eleven parts specified in
  sokkel-design with message ids on every spec; the contract at 0.31.0.
- **0.30.1** (2026-11-17): a table's column heads one text step above their
  cells, and the examples' map data from Natural Earth; sokkel-design's contract at 0.30.1.
- **0.30.0** (2026-11-17): `CallBar`, `Letter`, `DetailPane`, `BoardItemPanel`,
  a table's own search and windowed growing cards, `TrackList` links and windowing, a live force
  graph, ranges with times, country fills and an offline basemap, the palette's own list (cmdk gone),
  the lean-stylesheet Vite plugin, three themes (phosphor, phosphor-bright, tray), and the WebKit,
  HLS and code-scanning fixes; sokkel-design's contract at 0.30.0 with charts and the code editor.
- **0.29.3** (2026-11-17): softer composers on `radius-composer` with round
  buttons and `Composer`'s inline layout, `RunTimeline` choosing a lane anywhere in its track, emoji
  and reaction keys that stop at their ends, and every part added this week specified in
  sokkel-design; the contract at 0.29.3, with its site at winterop-com.github.io/sokkel-design.
- **0.29.2** (2026-11-17): `ClipTimeline` (a video editor's multi-track
  timeline, taking drops from a media bin) with the Cut example, `EmojiPicker` and `ReactionBar` with
  reactions in the chat parts and examples, a drag that follows the real pointer, and an arranged
  dashboard keeping each panel's least height; sokkel-design's contract at 0.29.2.
- **0.29.1** (2026-11-17): `RunTimeline`, jobs and their runs along one
  time axis, the chosen job's upcoming runs dragged to shift them.
- **0.29.0** (2026-11-17): the 2026-11-16 review's fixes (#602 to #629),
  among them model replies show images only when asked, KaTeX 0.18 and `tailwindcss` as peers,
  required booleans start false, cron days follow cron's rule, `Shell` catches a failed page,
  and a DataTable branch that fails to load offers Try again; sokkel-design's contract at 0.29.0.
- **0.28.2** (2026-11-15): a stacked card's edit line and popup search
  fields a finger tall below md; AsyncSelect's Searching only once a read is slow; parts that
  always stand on one surface name their ink; sokkel-design's contract at 0.28.2.
- **0.28.1** (2026-11-14): a shut button's reason shows on a tap; no
  palette search flicker; finger-tall field triggers below md; the top bar's finger squares draw
  their focus outline inside; sokkel-design's contract at 0.28.1.
- **0.28.0** (2026-11-14): every sokkel-design open question decided and
  drawn: one popup look and one tooltip, sheets below 768 with no blur, one highlight for every list
  of choices, a busy palette or dialog that holds and lets go after `busy-release` with a signal;
  table heads by keys, one focus look in the frame, a status line that draws its strip, no trail in
  a page header inside a Shell; the contract's tokens; sokkel-design's contract at the same version.
- **0.27.0** (2026-11-14): Select, DropdownMenu, Tooltip, Dialog,
  SettingsDialog and CommandPalette checked against their sokkel-design specs; a dialog's blocked
  confirm says why on focus, its corner close's name a word (`DIALOG_SHELL_WORDS.close`); select
  rows and settings sections a finger tall on a phone; tag chips no longer widen a stacked table.
- **0.26.1** (2026-11-14): a table of growing rows asks for more only near its
  end; a dense ListRow's detail on a second line on a phone; palette `metaTone`.
- **0.26.0** (2026-11-13): sokkel-ui checked against the sokkel-design specs
  (`design/`, `parts.test.ts`); one invalid look for every control; a pressable dense ListRow, the
  drawer button and a small Segmented at finger height on a phone; DataTable `scrollKey` and
  stacked placeholders; palette `meta` and awaited commands; chart legends loaded per kind.
- **0.25.0** (2026-11-13): drag in every Apps story and example; Board
  columns move and lock, calendar events move and resize, messages, files, video cards and channels
  drag; rail reorder, rows lent by their grips, RepeatedGroup and Tree order; control heights from
  density tokens; issue words, `useOverlayRoute` and a table's own loading and failed states; a
  fitted line axis, a select's `widest`, wide graph ranks cut into rows; a size measure for the
  first chart.
- **0.24.1** (2026-11-13): the dashboard example, a home of live widgets
  edited by drag behind an Edit button; `useDashboardEdit` and `DashboardEditActions`;
  DashboardArrange `onConfigure`; every dashboard example says Edit.
- **0.24.0** (2026-11-13): dnd-kit is the drag and drop engine: `DragDrop`,
  `SortableList`, `SortableGrid`, DataTable `onReorder`, Tree reorder and drops from other parts,
  Board on it, `DashboardArrange` with a widget palette, `RailDrops`, `DraggableTrackList`; every
  dashboard example arranges by drag and the other examples order and move by drag. AsyncSelect's
  Escape stops at its list; charts load one kind's builder and take `formatCategory`.
- **0.23.0** (2026-11-13): `ShellHead`, `useShellTrail` and a thin shell
  scroller; media queries answer on the first render; stored values take `normalize`; refresh on
  return; `PointMenu` and graph node and pane menus; primitives with finger-sized rows, popups as
  wide as their rows and check gutters; Chip links, control size, outline tone and edged hues;
  TagChips as chips fitting a table cell; ListRow tooltip, wrap and flush; `DescriptionListGroup`;
  AsyncSelect over held `items`; two-line select options; a palette chooser; Markdown `measure`;
  charts load ECharts per kind, colors take an alpha, and bars and lines draw a quiet axis.
- **0.22.7** (2026-11-13): PageState `frame={false}` and `problems`;
  ConfirmDialog `status`; `ProblemLine`.
- **0.22.6** (2026-11-13): DescriptionList `termWidth="auto"`, wide values
  in the side layout and `size="sm"`; `Group`; Chip `menu` and `selected`; TagChips `onSelect`;
  TextLink `quiet`; `ListRow`; every field takes `words.required`; select options with `icon` and
  `detail`; CronField `required`; `FieldGroup`.
- **0.22.5** (2026-11-13): `DialogShell` `initialFocus="confirm"`, `width="full"`,
  `finalFocus` and `status`; Code's copy button with a tooltip and finger size on a phone; LogView
  drops the jump once its lines fit; `Dock` `bar`.
- **0.22.4** (2026-11-13): two new examples, FHIR Workbench and DHIS2
  Workbench; `themeSettings`, appearance choices as settings rows of their own; `CodeMark.path`;
  `CodeEditor variant="line"`; completions with the text before the word; a plugin installed again
  reaches open editors.
- **0.22.3** (2026-11-13): `Code` `actions` beside copy and a `header` row
  without a title; `PlainMarkdown` for untrusted text (`images={false}`, `linkSchemes`, `inline`,
  `headingOffset`, an all-empty header row dropped) with raw-HTML support loaded only when allowed.
- **0.22.2** (2026-11-13): `LogView` follow state (`onFollowChange`,
  a jump to the newest line), line `item` and `fields`, `sourceLink`, kept columns and slots;
  `Dock` section props and a wrapping head; `Unfoldable` finger-tall rows on a phone, static while
  forced, slots and `wrapSummary`.
- **0.22.1** (2026-11-12): a second domain add-on,
  `@winterop-com/sokkel-ui-dhis2`, with DHIS2's expression and program rule languages for
  CodeEditor, their known names passed as data; a graph badge measured with its drawn padding;
  `ServerMenu` `relative`; a split button's hint as a tooltip; an unreadable time shown as given.
- **0.22.0** (2026-11-12): plugins (`@winterop-com/sokkel-ui/lib/plugins`,
  `registerPlugins`) through which domain add-ons extend the core, and the first domain add-on,
  `@winterop-com/sokkel-ui-fhir`, with FHIRPath and CQL for CodeEditor; an unknown language name
  falls back to plain text.
- **0.21.2** (2026-11-12): `RelativeTime` carries an app's own
  conventions (`numeric`, `rounding`, `nowWithin`, `words.now`, `horizon`, `horizonDate`, `exact`,
  `focusable`), and `relativeTime` and `exactTime` spell the same in a sentence.
- **0.21.1** (2026-11-12): `LogView` `onSource` and an empty slot;
  `Unfoldable` held from outside, a `summary` while shut, and static rows; `AsyncSelect`
  `itemMark`; `ShellTop` for a screen's own top bar; split button choices (`checked`) and a chevron
  hint; graph boxes measured part by part; chips and block badges take a kind color as `hue`.
- **0.21.0** (2026-11-12): settings are only a dialog (`SettingsView`
  removed, breaking); chart ticks follow the chart's `format`; a stacked `SplitPane` flows on a
  phone; a `MapLegend` starts collapsed on a narrow map; every example follows one rule for
  settings and trails, and tasks has a Settings dialog.
- **0.20.0** (2026-11-12): an Escape on a chosen graph node keeps the
  choice; `cyclePath`/`wouldCycle` move to `@winterop-com/sokkel-ui-graph/cycles` (breaking);
  `GraphControlButton` takes `tooltip` instead of `title` (breaking); view button hints; a badge's
  critical or warning tone gives its box that edge; `Chip` and block badges take a category `hue`;
  `BlockPicker width`; the count's line gap measured as drawn; a fitted frame keeps a fixed ground.
- **0.19.16** (2026-11-12): the studio example edits a pipeline on its
  graph in step with its text (`SharedDocument.replace`, `canUndo`/`canRedo`, `useHistoryKeys`,
  `GraphControls.direction`, `GraphToolbar zoom={false}`); cards fill their grid cell, the foot
  strip cuts its note first, a narrow media bar moves fullscreen, dashboard variables stand a finger
  tall on a phone, a chart's title keeps its width; every example touched up.
- **0.19.15** (2026-11-12): a graph's cut fits across its room, down to
  one column, and fans can be cut; fitted frames and the wrap room use the fit's real floor and
  edge bends; a box's count takes a glyph, tooltip and place; block badges take a tone; the block
  picker's words split; `cyclePath`; `GraphViewButtons` and `GraphControlButton`; screen, element
  and center anchors for `GraphOverlay`; `nodeBox` and `toGraph` on the controls.
- **0.19.14** (2026-11-12): a graph wrapped to its canvas weighs the
  canvas's height too, stays whole when a cut would only add height, and counts its edges in the
  cut.
- **0.19.13** (2026-11-12): a graph wraps only when elk's own layout is too
  wide, into rows that fit; a fit keeps edges in view and may go under its least zoom for a drawing
  a little too tall (`tallFit`); `GRAPH_WHEEL_STEP_MS` comes from `layout`.
- **0.19.12** (2026-11-12): a filled graph takes the floor it is given
  (`fillFloor`) and wraps to its canvas's width (`wrapToCanvas`, held to `wrapWidth`), a layout menu
  takes the app's trigger or glyph and can close on a choice, the wheel's step is exported
  (`GRAPH_WHEEL_STEP_MS`), and controls a finger tall no longer push a phone calendar or nav bar
  past a folded foldable's width.
- **0.19.11** (2026-11-12): a graph fills a section (`frame="filled"`), hands
  its zoom and fit to a section's head (`onControls`), takes a `GraphLayoutMenu`, holds its fit as
  told (`fitMinZoom`, `narrowFit`) and wraps a graph too wide into rows (`wrapWidth`); a
  handover's pulse ends on time in a live run, and the edge keyframes reach every app; a pipeline
  step takes every box field and a badge with its room kept, the block picker says it is loading,
  clears its search on Escape and shows badges and descriptions, and an editor gets a menu on the
  ground (`onPaneMenu`), its own buttons beside the zoom (`extraControls`) and a narrower layout
  menu (`routings`).
- **0.19.10** (2026-11-12): `RunGraph` edges carry the state their source
  settled in and move while data travels them, a fan-out's items show inside its box, boxes keep
  their size as a run goes on, and every state marks its box; a map whose engine fails to load says
  why and offers to try again, and an empty paused word in `CronField` draws nothing.
- **0.19.9** (2026-11-12): graph layouts can run in an app's worker
  (`setElkEngine`, `elkInWorker`), `CronField` says a schedule is paused, a mini graph keeps a
  floor, and `FilePreview` caps its height and what it reads.
- **0.19.8** (2026-11-12): `MiniGraph` draws at a natural scale from the start
  of its box, marks sources and fan-outs, can leave out implied edges and says a hint on hover; a
  boxed `Section` no longer collapses in a scrolling column.
- **0.19.7** (2026-11-11): `FilterChip` keeps pick order on request, and an input
  group's buttons fill it on a phone.
- **0.19.6** (2026-11-11): charts share one theme look and draw sooner (a dashboard
  switch in WebKit from 2.8 s to 0.12 s), and a time series keeps every point where its labels repeat.
- **0.19.5** (2026-11-11): controls a finger tall on a phone, a table's scroll bar
  under its head, `ListingBar`, and no count beside an empty table.
- **0.18.3** (2026-11-11): route focus waits for the new page's visible heading,
  `PageState` takes `headingLevel`, and a cleared search keeps no results.
- **0.18.2** (2026-11-11): `CronField` reads its runs in a time zone and takes
  runs read back by the app.
- **0.18.1** (2026-11-11): `Field` styles its note, the fold button takes a
  finger's height on a phone, and the `sequence` word is optional.
- **0.18.0** (2026-11-11): search results tied to their query, with failures and
  Retry in `Search` and the palette; `DataTable` `reveal`; `Shell` `routeKey` moving focus to the new
  page's heading.
- **0.17.4** (2026-11-11): dashboard panels pass the data view through, its
  label columns fit their labels, and `dataColumns` is public.
- **0.17.3** (2026-11-11): map rows named by their map, a select back to its
  default, palette rows drawing key sequences, `PageState` warning words, and `Search` opening on a
  press, not on focus.
- **0.17.2** (2026-11-11): `SchemaForm` says an unset default once, and a
  `SwitchField`'s long label and note wrap clear of its switch.
- **0.17.1** (2026-11-11): a chart's data view takes `dataFields`, orders a fan's
  bands by quantile and pins its first column.
- **0.17.0** (2026-11-11): `SchemaForm` folds, follows a value held from outside
  (`value`/`onChange`), says when it would block, takes field parts with a note, and passes secret
  words; `CheckboxField` draws a plain checkbox button.
- **0.16.1** (2026-11-11): key sequences (`next`), the palette over an open
  search, and `PageState` `tone`.
- **0.16.0** (2026-11-11): `SchemaForm` draws maps of scalars as key/value rows
  and scalar unions as one box, shows an unset default without writing it, and names a sealed
  secret's Replace by its field.
- **0.15.12** (2026-11-11): `ChartFrame` shows its chart's rows as a table in a
  data view.
- **0.15.11** (2026-11-11): a plain `DataTable` leaves the checkbox and its
  measuring watches out of the start bundle (budgets lowered), `Button` `busy`, `PageState` `onRetry`,
  and a `DropZone` that hands its refusals to `FileField`.
- **0.15.10** (2026-11-11): a stacked `ItemHeading`'s code wraps at its own
  breaks rather than being cut.
- **0.15.9** (2026-11-11): a `DataTable` content column measures again when what
  a cell holds changes.
- **0.15.8** (2026-11-11): `DataTable` cells fill their track (`TableCellFill`),
  read their column's room (`columnWidth`), stacked lines that do not clip, and `stackTitle="free"`.
- **0.15.7** (2026-11-11): `useTableCell`, `DataTableGroup` and stacked labels
  that fit; the fan's history line bridged into its forecast; `SelectField`.
- **0.15.6** (2026-11-11): `DataTable` content columns measured after fonts load,
  counted toward stacking, measured at their full width, with a `minWidth` floor.
- **0.15.5** (2026-11-10): the `fan` chart kind for forecasts against the truth,
  and `marks` down line, area and step charts.
- **0.15.4** (2026-11-10): `DataTable` row labels and tones, content-sized
  columns, a Load more button, `hasDetail`, a stack width as a length, and an empty list without heads.
- **0.15.3** (2026-11-10): `ThemeCards` and `SchemeChoice`, the theme and the
  scheme as separate settings rows.
- **0.15.2** (2026-11-10): a settings section takes `lead` and `foot`, and the
  settings search is named apart from its placeholder.
- **0.15.1** (2026-11-10): a finger-sized palette button on a phone, `TopBar`
  `palette={false}`, `AccountMenu`'s detail giving way to the name, and a head on `ServerMenu`'s tooltip.
- **0.15.0** (2026-11-10): `SignIn` focuses its first empty field, keeps its
  fields focusable while busy (`aria-disabled`, not `disabled`), names its fields, keeps the seam's
  width (`widthKey`) and remembers a username only after a good sign-in.
- **0.14.5** (2026-11-10): `SidePanel` tabs as a tablist, and `Shell`'s
  `panelStrip`, the panel's tabs at the foot of a phone's screen raising it as a sheet.
- **0.14.4** (2026-11-10): frame fixes (collapsed rail names, the palette's first
  row, Ctrl+K on a Mac, 44px drawer rows, an app's shortcuts kept) and `TopBar` `trailEnds`, `ServerMenu`
  states, `quiet`, `checks` and `onPress`, `AccountMenu` `detail`.
- **0.14.3** (2026-11-10): `StatusProvider` takes `dot` and `fallback`, and
  `StatusChip` marks its state and passes props through.
- **0.14.2** (2026-11-10): a typeless `$ref` reads "any", `WindowedPaneButton`
  takes a size, `useControlledDocument`, and phrases for an app's formats.
- **0.14.1** (2026-11-10): a bare `Dot` lines up with a worded one, and a status
  definition takes `live`.
- **0.14.0** (2026-11-10): `WindowedPane` keeps its pane, takes an aside, a sticky
  button and an inset frame; fixes to `ItemHeading`, `Chip`, `Surface`, `StatusChip` and `Dot` from
  their first use; and the editor's review: a read-only caret line, a one-tone gutter, empty values
  marked at their key, a format over a raw pattern, deprecated keys and choice labels.
- **0.13.2** (2026-11-10): an Editors section of whole editor apps in Storybook,
  the studio example, and `CodeEditor`'s `onDocument`, `reveal` by path and a path on each problem.
- **0.13.1** (2026-11-10): what a pipeline app's move off Monaco needed. Schema
  checks report only the branch that fits, apps register formats (`registerSchemaFormats`),
  `JSON_SCHEMA_2020_12`, `CodeEditor`'s `onProblems` and `activeLine`, and an opaque gutter.
- **0.13.0** (2026-11-10): the last of a pipeline app's own parts. `Dot` takes a
  label, a tooltip, a word and a hollow tone (its `md` is now 8px), `StatusChip` a `dot`, a new `Chip`,
  `Callout`, `ItemHeading`, `Surface` tones `well` and `inset` without clipping, `Section` tones `graph`
  and `critical` with `headingId` and `bodyClassName`, and `Field` a `requiredMark="word"` and a
  `fallback`.
- **0.12.8** (2026-11-10): a header with folding actions keeps one line on a
  wide screen; toolbar items take `variant` and `moreLabel`.
- **0.12.7** (2026-11-10): a long `PageHeader` title alone wraps beside its
  actions in a wide header again.
- **0.12.6** (2026-11-10): a short `PageHeader` title keeps its actions on a
  phone, a code title truncates, `Toolbar` takes `nowrap`, and three small fixes.
- **0.12.5** (2026-11-10): schema completion follows any local reference, so a
  JSON Schema edited against a meta-schema completes inside `properties` and `items`.
- **0.12.4** (2026-11-10): `Toolbar` and `PageHeader` take a `primary` item and
  `wordsOnly`.
- **0.12.3** (2026-11-10): a shut `SplitButton`'s chevron, a dialog drawn open
  focusing its first field, and no hover wash on a shut button.
- **0.12.2** (2026-11-10): `InlineCode` takes `muted`, `bare` and `size`; toolbar
  items take `reason`, `destructive`, a short `face` and related `more` ways; `PageHeader` takes a `lead`.
- **0.12.1** (2026-11-10): `CopyButton` takes a `variant`, `SecretReveal`
  `autoFocus` and a name for its value.
- **0.12.0** (2026-11-10): a pipeline app's design-system leaves. `PageHeader`
  takes `aside` and folding `items`, `SearchField` a `label` and `disabled`, `TextLink` variants, a
  button form and marked external links, `InlineCode`, `DialogShell` a footer without a confirm,
  `closeOnOutsidePress` and `initialFocus`, `IconButton` `tooltip`, `shortcut` and `destructive`,
  `SplitButton` a `label`, `SwitchField` a `reason` and a whole-row label, and `useCopy` no longer
  throws without a clipboard. Markdown's `InlineCode` type is now `MarkdownInlineCode`.
- **0.11.4** (2026-11-10): every theme its own brand, a change of look with
  transitions held off, and an app's offered themes honored before paint.
- **0.11.3** (2026-11-09): `Table` takes `containerClassName`.
- **0.11.2** (2026-11-09): a module's `sources/*.css` lists its classes inline,
  so an app on `styles-base.css` carries only what it imports.
- **0.11.1** (2026-11-09): `Link` gives every link a tab index, so links stay in
  the Tab order in WebKit.
- **0.11.0** (2026-11-09): 0.10.19 under the minor version its breaking
  changes call for. From here a breaking change before 1.0 moves the minor version.
- **0.10.19** (2026-11-09): the rest of a pipeline app's gaps. One app-wide
  `LinkProvider` for every internal link (`renderLink` is gone), `JsonTree` caps long lists, shared
  `CodeEditor` documents, `SecretField`, `RepeatedGroup` required and issues, graph `routing` and
  `spacing` with node width bounds and `MiniGraph`. Every table now draws through `DataTable`, every
  dashboard panel through `Chart` and a kind, and schema checks warn in development that they need
  `'unsafe-eval'`.
- **0.10.18** (2026-11-09): the records app's gap map closed, and the first
  gaps from a pipeline app's move: schema completion that follows `allOf` and decides `if`/`then`,
  `deferred` values left unchecked, `PlainMarkdown`, merged completions. Sheets resize (their `size`
  presets are gone), `DataTable` gets a row `detail` and column `band`s, two themes (`steel`,
  `ember`), `FoldingRail`, `ExampleList`, and the rest of `ApiPlayground`.
- **0.10.17** (2026-11-09): fixes from a Codex review of the day's work,
  and an editable table that marks its active and edited cell with a line under it (`cellFocus`).
  `useUnsavedChanges` keeps the history as it was and asks once; `SchemaForm` carries refusals and
  nested keys with their items and asks the app's `field` for every field; `CodeEditor` takes `id`
  and `onBlur`; a `StatPanel` link takes a press anywhere on the tile.
- **0.10.16** (2026-11-09): the review's last fixes. A `StatPanel` centers
  its value and says what its change compares against (`compared`); a graph on a narrow canvas fits
  its width; a `DataTable`'s bar has room around its search. The examples open their settings as a
  dialog over the page and keep light and dark there, not in the top bar.
- **0.10.15** (2026-11-09): round 6 of the review and a fix to 0.10.14.
  `DashboardGrid` is its own container again, so an app's `className` places it; `SchemaForm`
  lists keep each item's identity and move items, and take an app's own control through `field`;
  `useAttachmentField`, `useSubmit`, `RepeatedGroup` and `useRepeated` are new; a map loads its
  engine as it nears the screen.
- **0.10.14** (2026-11-09): rounds 3 to 5 of the review. Charts read at
  12 px and fit radar names and tick steps to their width; run, pipeline and dependency graphs
  read top to bottom in a box under 560 px; a narrow `VideoPlayer` keeps speed and quality in a
  More menu; `DashboardGrid` lays out by its own width; dashboard panels say when their query
  failed (Retry) or their figures are stale; `StatPanel` drills down with `href` or `onSelect`.
- **0.10.13** (2026-11-09): the first two rounds of the review. A read-only
  `SchemaForm` group locks its items; `Banner` wraps on a phone; `ApiPlayground`'s Send, `Inspector`,
  `CodeBlockContent wrap` and a toolbar's title keep to their room; a `TableOfContents` entry draws
  its section's state; and `useUnsavedChanges` guards hash routes (`hashRoutes`). The examples ask
  before dropping a draft, offer only the themes they load, and reset what they say.
- **0.10.12** (2026-11-09): `CodeEditor` carries SQL, shell and Jinja,
  each loaded on first use (an app using it installs `@codemirror/lang-sql` and
  `@codemirror/legacy-modes`), reveals a range, finds the schema a document names through
  `resolveSchema`, checks a schema document against the 2020-12 dialect, completes from a schema
  without the keys already written and with defaults, and shows a key's description on hover.
- **0.10.11** (2026-11-09): `hlsSource` plays through hls.js in Chromium and
  Electron, and natively only in Apple's WebKit, since Chromium's own HLS fails a live stream played
  after loading paused; a video whose tries are spent holds still under the failure, and playing it
  again clears it.
- **0.10.10** (2026-11-09): the sign-in brand pane sits one step below the page
  in dark instead of reading as a black slab.
- **0.10.9** (2026-11-09): a media slider mounted while hidden draws its
  level, so `VideoPlayer`'s volume no longer shows an empty bar on a wide player.
- **0.10.8** (2026-11-09): twelve example apps in `examples/`, published
  beside Storybook, and what they asked of the library: video parts for a watch page, podcast
  parts, a file tree, document tabs, linked notes, a network graph, period and server parts for a
  records app, panel menus, an uptime bar, a usage line and answer columns, a rail with a body,
  about 3 kB of CSS and 5 to 11 kB of start JavaScript cut from every page, and fifteen small fixes.
- **0.10.7** (2026-11-08): the review's missing parts (`DateField`,
  `TimeField`, `DateTimeField`, `NumberField`, `InlineEdit` and editable `DataTable` cells through
  `tableEditing`, `FilterBar`, `SavedViews`, several values in `AsyncSelect`, `FileField`,
  `useUnsavedChanges`, `Toolbar` overflow, a lightbox gallery with zoom, mentions in both
  composers); caption settings, stats and stall recovery in `VideoPlayer`; settings found by
  keywords; `SignIn`'s server line, probe and optional credentials; the base theme named
  `tidevann`.
- **0.10.6** (2026-11-08), the last of the rounds the apps' own screens
  asked for: `SplitPane` (two panes across or down, remembered by `id`), `GeoJsonLayer`, tokens a
  theme sets for headers, tables, the editor, scroll bars, the page foot and the palette, corners by
  role, an app's own states for `StatusChip` (`StatusProvider`), the themes `ocean`, `indigo` and
  `terminal`; `SettingsView` and `WizardView` as pages, `SpeakButton` and dictation in `Composer`;
  full screen through a desktop shell, a rail a work page narrows or hides, and appearance kept in
  an app's own storage with its before-paint script as a file.
- **0.10.5** (2026-11-08): the full-screen player never cuts its title
  short, app-defined visualizer options in its picker, a face filling the rows bar, and
  `SettingsDialog` ending in a footer with Done and an optional reset.
- **0.10.4** (2026-11-08): explicit exports in every package and a
  `<Component>Props` type from every component; smaller start bundles, the heavy dependencies loaded
  on first use and made optional peers; `EChart` private; the frame's round 5 (a search field beside
  the palette, `useShell`, `contentKey`, the rail mark as a home link, a collapsed rail dragged open,
  the account menu's scheme rows and sign-in, a palette `filter` and `keywords`); `SoundVisualizer`
  ramps, mirror, glow and trails; `MediaBar` `face`, a frame clock and fullscreen actions;
  `TrackList` discs.
- **0.10.3** (2026-11-08): a sixth package, `@winterop-com/sokkel-ui-media`,
  with the music and video app parts (the players chat uses stay in the core); queues, chapters
  across files, LRC lyrics and a following track list; `VideoPlayer` resuming, reporting, retrying
  and driven from outside, and `hlsSource` for HTTP live streams; a shortcut registry matched by
  the typed character, `useOverlay`, `useScrollMemory` and `useReducedMotion`; the Shell's drawer,
  palette state, safe-area insets and banner; `styles-base.css` with per-module source lists and
  leaner theme files; terminal tokens per theme.
- **0.10.2** (2026-11-08): media for a music and audiobook player (`MediaBar`
  speed, skip, chapters and live mode; `useMediaSession`; one sound at a time; seeded cover
  placeholders through `Artwork`; a delay on `SoundVisualizer`), `DownloadButton` removing a kept
  copy, the sign-in art configurable, and Storybook opening on the apps.
- **0.10.1** (2026-11-08): the frame for desktop shells (a drag strip, room
  for the window's buttons) and `useCommands` with two-line palette rows; map selection with what
  lies under it, a selection legend, chosen controls, a globe, notes under the map, no basemap
  fetched unless offered, and a sites page; `ChartFrame` expanding through `WindowedPane`; rail
  descriptions, stat tiles, kind badges, counts on `Segmented` options, descriptions on sections
  and fields, and `DetailSheet`; phone layouts for tables, dialogs, the composer, the calendar,
  gauges and diagrams.
- **0.10.0** (2026-11-08), built from the apps: each app's own screens laid
  beside the library. `SignIn`; the code editor with languages, jq, completion, hover, ranged marks,
  keys, search, folding and JSON Schema checks; code colors for every theme; `Markdown` parts;
  `AnsiText`; `WindowedPane`, `useStored`, `useUploads`, `DataTable` row groups and
  `ConversationHistory`; `SplitButton`, `RelativeTime`, `ApiLink`, `DownloadButton`, `TagChips`;
  `ChipBar`, `ProfileRow`, `CommentThread`, `EditPreview`, `ShowMore`, `EventDetails`; one table of
  type roles; one API shape for words, panel sizes, popovers and choices (renamed props listed in
  the release notes). 0.10.x carries what follows from it.
- **0.9.3** (2026-11-08): the validation round (`IssueCount` with a figure
  per kind, `IssueMarks` along a long form's scroll area, `FormBar` verbs that wrap), Patterns/Validation,
  a cancel button only with `onCancel` for an uploading file in `AttachmentList`, and mono in
  `text-2xs` at the small share.
- **0.9.2** (2026-11-08): a fifth package, `@winterop-com/sokkel-ui-terminal`,
  with an interactive `TerminalView` on xterm.js and the read-only `Terminal` moved onto it; `Search`
  with grouped results and a results page with facets; trees that load lazily, search the whole
  hierarchy and scroll at scale; maps over thousands of areas with labels; a terminal face for
  `LogView`; and the second app gaps (empty children wait, uploads in `AttachmentList`).
- **0.9.1** (2026-11-08): the gaps the first app found. Math in `Markdown`,
  reasoning, waiting, uploads and audio in chat, `useAppearance` and `useScheme`, the palette on
  Cmd/Ctrl+K owned by `Shell`, a status foot level with the account, theme-tinted surfaces, and
  `Segmented` options, `Highlight`, `BarList` and `ImageAnnotations`.
- **0.9.0** (2026-11-07): four packages, ready for adoption. The core
  `@winterop-com/sokkel-ui` holds everything without a heavy engine; `-charts`, `-maps` and
  `-graph` carry ECharts, maplibre and React Flow, each with its own styles. The player gains three
  layouts that grow without a jump and a fullscreen now-playing view. `llms.txt` and the generated
  `docs/components.md` let an app's agents find a part before building one. 0.8.0 brought the music
  player, the sound visualizer and a file per theme; 0.7.1 charts drawn from rows; 0.7.0 every
  example on shared components. 0.5.0 was the first release under the new name.
- The library was renamed from winterop-ui to sokkel-ui after 0.4.0: the repository is
  `winterop-com/sokkel-ui`, the package `@winterop-com/sokkel-ui`, the Storybook
  https://winterop-com.github.io/sokkel-ui/. 0.2.0 to 0.4.0 are republished under the new name, and
  the old `@winterop-com/ui` package is deleted.
- The first two apps have adopted it (see Adoption under Next). A PR merges as soon as the local
  gates pass and main's CI catches the rest; a release does not wait for main's CI either, as
  `release.yaml` runs the gates itself before it publishes.

## Example apps

- **The examples.** Twenty-seven apps in `examples/<name>/{web,electron,tauri}`, each a Tidevann
  product built only on the packages' public exports, with a fake backend kept per app
  (`tidevann-shared`); `examples/README.md` says what each holds. Each passed a scripted
  click-through of every page and control. `make examples` builds them all, `make <name>-web|-dev|-electron|-tauri`
  runs one, building only what changed since the last run, `make apps` bundles every Tauri shell
  into `dist/apps/`, and Pages publishes the web apps at `/sokkel-ui/examples/` beside Storybook.
- **CI starts each shell once (2026-11-24).** The examples workflow starts all 54 shells (27
  Electron, 27 Tauri) on Linux under Xvfb with no network, and keeps a still of each window
  (`scripts/shell-stills.ts`, the `shell-stills` artifact); a shell that exits, shows no window or
  draws nothing fails the run. The pointer waits outside the window, so no hover popup shows as a
  black box in a still. A Tauri still shows no map: WebKitGTK draws no WebGL with compositing off,
  which a virtual display needs.

## Next

- **Scene editor.** The scene editor gaps (2026-12-08) set out what a 3D scene editor needs before
  it can be a Tidevann example: of 30 needs, 8 the library has, 11 need an option on a part and 11
  need a new part. Three rounds close them. Round 1 has landed: the inspector, project and
  console parts (`PropertyRow`, `VectorField`, scrubbing numbers, an editable slider, a color with
  alpha, `ComponentSection`, `ReferenceField`, `SwatchPicker`, `AssetGrid`, Tree and LogView
  options, and `SchemaForm`'s inline layout and widgets), with the Inspector and Project and console
  stories built from them. Round 2 has landed: the workspace frame (`PaneTabs`, `DockLayout`, the
  top bar's center, a shell with no rail). Round 3 has landed: the `scene` engine add-on on
  three.js (`SceneCanvas`, `ViewportOverlay`, `AxisGizmo`, `TransformTools`, `TransformSpace`) and
  `examples/scene-editor`, which uses every part of the three rounds. The other examples took them
  up where they fit (2026-12-14): cut's editor docks its panes with the timeline across the bottom
  and keeps its clip inspector in property rows; studio's step settings are an inline schema form,
  its problems and run log stand in pane tabs, the schema editor's problems too, and a run's log is
  a `LogView` shown by level and searched, where a line's step picks that step on the run's graph;
  and the camera watch edits a zone in property rows. The forms with a sentence under each field (the metrics
  panel editor, the chart builder, a widget's options) stay forms.
- **Presentation.** The presentation package (`@winterop-com/sokkel-ui-presentation`), the second
  app-parts package beside media, serves a talk and an explainer video from one slide set: a live
  deck someone drives (keys, full screen, steps revealed one by one, speaker notes, a presenter
  view) and timed playback, each slide and step at a moment in a narration with captions under it.
  It has landed with the titles over a picture, `LowerThird` and `ChapterBadge`, moved from media
  before any release shipped them there, and the chapter helpers both packages read moved to the
  core's `lib/chapters`, and `Deck` has landed with its timed playback (`DeckPlayer`) and the slide
  layouts (title, steps, statement, comparison, quote, picture with a lower third, and a free slide).
  Both of its next steps landed on 2026-12-18. The twelve parts' specs in sokkel-design left
  preview, their sizes, paints and layout checked by `parts.test`; the check found the specs had
  read `font-bold` and `font-semibold` as 700 and 600, where the weight tokens draw 600 and 500, so
  the specs now give those weights. And the speaker has a window of their own: `Deck`'s
  `presenterWindow` opens the presenter view beside the audience's, the same deck in both windows
  with the keys working in either, and the view stays in the page when the browser blocks the
  window. sokkel-egui has opened it in a second viewport since 2026-12-18 (its PR 131,
  `Deck::presenter_window`, the view staying in the deck where egui opens no second window, as on
  the web), and sokkel-tui, with one screen, keeps the presenter view in the deck, as planned.
- **The rail as an app's own list of things.** A chat or notes app's sidebar is the rail with the
  app's things in it: a few places at the top, then groups such as pinned items and projects, each
  project a folder whose items fold out under it. Asked 2026-12-17, the four options it lacked
  landed in sokkel-ui on 2026-12-18, specified in sokkel-design's `parts/rail`: a group's
  `titleStyle: 'sentence'`, a title as written at the label's size beside the small upper-case one;
  an entry's `openIcon`, a folder that opens, drawn in place of its chevron; `actions`, an entry's
  menu from a more button on hover or keyboard focus and by a right-click, as `Tree`'s row actions
  are; and `activeStyle="wash"`, the active entry on its wash alone, without the bar at its start
  (the Rail stories' Chat sidebar shows them together). sokkel-egui and sokkel-tui built all four
  from the spec the same day (sokkel-egui's PR 108, sokkel-tui's PR 116). Both have since built
  the rail's `ribbon` too; its edges fading where more waits (`scrollFade`) is the one drift left.
- **The renderers, side by side.** sokkel-design names three renderers: sokkel-ui (React),
  sokkel-egui (egui) and sokkel-tui (ratatui, started 2026-11-17). Each part's spec says how far
  each renderer has drawn it, in a field a script reads (`renderers.<name>.state`: missing, partial
  or built, with the commit it was checked at), so a renderer can check its own coverage.
- **The reviews of 2026-11-09.** A visual review of the published catalog and a review of the
  twelve example apps on the web; every round of fixes from them shipped in 0.10.13 to 0.10.16.
    - **WebKit and Firefox (2026-11-17):** every story at 390 and 1440, dark and light, and every
      example's pages linked from its first page plus Settings at 1440 (both schemes) and 390, all
      headless, against Chromium: errors, CSP violations, sideways scroll and a screenshot each.
      One real difference, fixed: WebKit drew no first frame of a paused video under
      `preload="metadata"`. Both engines make and play the video example's WebCodecs clips. The rest
      was the same in all three: the ResizeObserver loop notice from the graphs and `AsyncSelect`
      (WebKit reports it as an uncaught error, Chromium only to `window.onerror`), and KaTeX's
      MathML for `t_{\max}` (an `msub` with three children, which Firefox logs; the drawn formula is
      KaTeX's HTML). `make layout-engines` runs the layout check in both; CI runs Chromium only.
    - **macOS windows (2026-11-24):** all 42 shells (21 Tauri bundles from `make apps`, 21
      Electron shells) opened on a Mac: the window buttons sit in the page's top strip beside the
      mark, every first page draws, and the maps have their land. Beside the window buttons the
      rail head had room for about 12 characters of the product name, so "DHIS2 Workbench" and
      "FHIR Workbench" ended in an ellipsis; since 2026-11-26 the mark and name stand in a row under
      the buttons, at the rail's full width.
    - **Not covered yet:** real touch devices.

- **What the four new examples found (2026-11-30).** Calendar, mail, chat and casework (an
  analyst's workbench) were built on the parts as they are; each gap below is left out of its app
  rather than built there. Fixed the same day: a week grid's narrow-lane titles, a toolbar title at
  phone width, the caret after a picked mention, a filter chip's icon, the status line at 390, and
  the call stage (`CallStage`). Every calendar gap was closed on 2026-12-01: making an event from an
  empty slot in `WeekGrid` and `MonthGrid`, working-hours shading, a second time zone, a reply on
  `EventDetails` people, a repeat rule (`RepeatField`), the this-or-all question
  (`SeriesScopeDialog`) and an agenda over several days (`Agenda`); the people multi-select is
  `AsyncSelect` with `multiple` over `items`, each person's picture as its mark. Still open:
    - Mail: `MessageRow` as a drop target, waiting for a flow that drops onto a conversation: the
      example's drags all land on the rail, which `RailDrops` serves.
    - Chat: nothing left. Fixed on 2026-12-01: `MessageComposer` holding the files picked, pasted
      or dropped until Send hands them over (`attach`), `ThreadView` typing, `ChatMessage`'s author
      press (`onAuthor`), `reveal`, edit in place (`editing`) and `lightbox`, mentions drawn by
      `Markdown` (`mentions`), `CallTile` color and speaking, and `ProfileRow` presence.
    - Casework: nothing left. Fixed on 2026-12-01: drawing a box in `ImageAnnotations` (`onDraw`),
      `FileList` columns, `hide` and row `marks`, `Rail` unfolding a parent reached after it mounts,
      tabs that scroll on a phone (`TabsList`), labeled and directed links in `NetworkGraph`, and
      the World basemap's finer coasts at a region's zoom (`loadWorldDetail`).
- **Tracks on video, and the parts other libraries have.** Found missing on 2026-11-28 against
  shadcn/ui, Base UI and Mantine, and against what video tracking consoles show, and all in the
  same day, each its own PR and spec, and stable since 0.37.5: `DetectionOverlay`, `VideoFollow`, `CameraWall`,
  `DetectionTimeline`, `DetectionGallery`, `PictureZones`, `CameraControl`, `ColorField`,
  `TagsField`, the meter, `Rating`, `Tour` and `NotificationInbox`. The camera watch
  (`examples/cameras`, 2026-11-30) wears the video parts together, with the inbox, the tags field
  and the tour; it found the tour's step without a target drawn nowhere, fixed in the same change.
- **Size budgets guide, they are not a wall.** `size/budget.json` holds each test app's start, lazy
  and CSS sizes a little over what they measure: as of 0.41.6 the dashboard starts at 212.0 kB of
  214.8, forms at 204.0 of 204.1, the map at 174.4 of 174.6, and every CSS budget sits 0.2 kB over
  its size. `release.yaml` runs `bun run size`, so a budget a change fills stops the release (0.41.5
  stopped there once). A change trims what it adds itself; when it is worth its size, its PR raises
  the budget it needs with the reason, to the measured size plus 0.2 kB, rather than reworking
  unrelated parts to fit. `ChartFrame`'s data view no longer costs the dashboard's start
  anything worth a loader: built without it, the start is 214.0 kB against 214.1 (2026-11-24).
- **Smaller start bundles, where it stands.** Every library only some parts need is an optional
  peer, and the heavy ones, Base UI's menu among them, load on first use. The palette's list is the
  library's own (cmdk without its dialog and Radix), `DataTable` loads its pager select and row
  menus when a table draws one, `sokkelStyles()` writes an app's `@source` list from its imports,
  and `styles.css` leaves out the primitives no part draws (about 9 kB of CSS gzipped, 2026-11-24).
  Tried and dropped on 2026-11-24, with the numbers in #829:
    - Lazy time fields for `TimeRangePicker` cost the dashboard about 0.9 kB of start: Base UI's
      scroll lock, backdrop and composite stay in a start chunk of their own, since Rolldown 1.2
      will not fold modules shared by the entry and two dynamic entries. Loading the calendar and
      the time fields as one module saves 0.56 kB of start but adds 4.7 kB to a picker without
      times on first hover. Look again when the bundler changes.
    - A stand-in for `SelectionBar`: the whole bar is 188 bytes of the dashboard start, and a
      stand-in that looks the same on first paint with a selection held is the same code.
- **satellite.js 7, on hold.** The tracking package stays on 6. Version 7's main entry re-exports
  its WASM bulk propagator, whose multi-thread build starts a worker with top-level await, so a Vite
  app on the default worker format (`iife`) fails to build, Storybook and the flights example
  included (#806). What 7 fixes barely touches the orbits drawn here (a height on the Earth's axis,
  epochs below a millisecond). Move once satellite.js keeps the WASM out of its main entry or offers
  an entry without it, or once every app's Vite config sets `worker.format: 'es'` on purpose.
  Dependabot skips its majors until then.
- **Adoption.** Apps adopt the library one pattern per PR, each pinning a published version. The
  app adds a check in the same PR that refuses its own hand-rolled version of that pattern, so it
  cannot come back. A part an app needs to differ becomes an option here, never a local edit. The
  first two apps have adopted it, and since 0.10.6 every gap the apps' own screens showed has a
  part, so the rest can start: forms and sign-in first, then the editor, then media and the frame.
- **Tauri on Chromium (discovery).** Tauri runs on each platform's own webview: WebKit on
  macOS and Linux. Once Tauri supports an embedded Chromium runtime, add that build beside the
  system-webview shell, so the library is checked in both. As of 2026-11-08 it does, in alpha only:
  Tauri 3 splits the runtime out, and `tauri-runtime-cef` (Chromium Embedded Framework, Linux,
  macOS and Windows) ships beside `tauri-runtime-wry` on the `v3` branch, at
  [3.0.0-alpha.7](https://github.com/tauri-apps/tauri/releases/tag/tauri-runtime-cef-v3.0.0-alpha.7)
  since 2026-11-06, with open CEF bugs (Linux keyboard focus, idle CPU, fullscreen sizing) and no
  blog post yet; stable Tauri is 2.12 on the system webview. Next: once Tauri 3 reaches beta, add
  an `examples/tauri-cef` shell on `tauri-runtime-cef` beside the examples' Tauri shells, built by the
  examples workflow; until then, nothing to build.

## 1.0

Settle before 1.0:

- **A changelog.** `CHANGELOG.md` with each release's breaking changes, from 1.0 on.
- **Open source.** The library is open source from 1.0: an open license in `LICENSE` and every
  `package.json`, published where anyone can install it without a token (the npm registry, or
  public GitHub Packages with that said plainly), a contributing guide built from `AGENTS.md`, and
  a last sweep of the code, the stories, the fixtures and the history for anything private or any
  app's name.

Should:

- **Locale, done but right-to-left (2026-12-07).** Every word a part says has a message id: the
  primitives' fixed strings (Close, the spinner, pagination, the carousel, the breadcrumb, the
  sidebar), the English props defaulted outside `words`, the schema form's issues and the schema
  view's rules; the phrases that formatted rather than said take their values worked out and have
  messages, their dates through the locale, and the shares the parts write as a percent (a meter,
  a progress bar, a bar list, a detection's confidence) through the locale too. Left in English on purpose: `typeLabel` (a schema's
  type in JSON Schema's own names, in the code face), the jq functions' notes (the language's
  reference), key caps (Esc, Ctrl), emoji names (the emoji data's), diagnostics an app logs (a
  video's stall, a source's failure), and the phrases that only write a value in the locale, with
  no word to translate (`filterBar.number` and `date`, `fileField.either`, `cron.sentence`, and
  `schemaForm.say`, which says through `schemaIssue.*`). Still to do: right-to-left (logical sides,
  below).
- **`'use client'`, done (2026-12-08).** Every module that calls a hook, makes a context, is a class
  component or hands a prop a function starts with the directive (409), and the build fails one that
  loses it. Their plain values (about 1,070 exports from 298 modules: words, parts, messages,
  variants, constants and helpers) live in `<module>.shared` beside them, which the client module
  re-exports, so client import paths are unchanged and a server reads them from the `.shared` path.
  `src/rules.test.ts` holds it.
- **Logical sides** (start and end, not left and right) and a right-to-left story, if wanted.

## Later

- **Screenshot comparison back in CI.** Off since 0.9.3 while the looks still move; the
  baselines branch, the screenshots workflow and `scripts/baselines.sh` stay. Turn it back on near
  1.0, and add the render check in WebKit and Firefox for the platforms Chromium does not cover
  (the layout check already runs in both with `make layout-engines`, outside CI).

## Not planned

- Accessibility audits, axe gates in CI and contrast scoring.
- Checking or tuning the desktop shells on Windows.
- A second engine for a job that already has one: ECharts draws every chart, maplibre every map,
  React Flow every interactive graph, xterm.js every terminal, three.js every 3D scene, hls.js every HTTP live stream, Mermaid every diagram written as text, KaTeX every formula,
  dnd-kit every drag and drop.
  Sparklines are plain SVG.
- Copy-in distribution. Apps install the package; nothing is vendored.
