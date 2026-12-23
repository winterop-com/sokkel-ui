# Rules for agents

`docs/plan.md` says what the library holds and why; `docs/roadmap.md` says what comes next;
`docs/charts.md` says how charts are drawn and which kinds there are. Read all three before starting
work.

These rules hold for every agent and every change. When a request seems to conflict with one, stop
and ask before acting.

## The library knows no app

- Never write the name of a product or app that uses this library. Only the library's own name
  may appear. That covers files, story data, comments, docs, theme and story names, scripts,
  commit messages, PR titles and bodies, and the repository's description.
- One carve-out: a domain add-on may be named for the open platform or standard it serves (`fhir`,
  `dhis2`), and that package, its stories and its docs may use the platform's own names and
  languages. An app built on that platform is still never named, there or anywhere.
- No app's domain words or data either: no app's entities, codes, hosts or vocabulary. Every
  example belongs to one fictional app, Tidevann ("tidewater"), drawn with its mark from
  `src/stories/fixtures/TidevannMark.tsx`, and uses its neutral workspace:
    - jobs such as nightly-export, sync-inventory, rebuild-index, send-digest and import-orders;
    - run states succeeded, failed, running, queued, cancelled and skipped, and the library's
      further states pending, waiting and completed_with_errors (and sending and sent for messages);
    - steps fetch, transform, validate, upload and notify;
    - people ada, grace, linus and margaret;
    - the app Tidevann, with the projects harbor, juniper and larkspur;
    - services api, worker and scheduler;
    - places by plain geography: continents, countries, cities, regions, sites;
    - hosts on example.org;
    - in tracking examples, tracks, vessels, aircraft, sensors, zones and network connections.
- Themes are named for how they look (paper, contrast, steel), never for where they came from,
  except `tidevann`, the base theme, named for the examples app that wears it.
- Before committing, search the change for app and product names and remove every hit.

## Building components

- Apps install these packages and never copy from them. A component an app needs to differ gets an
  option here, never a local edit in the app.
- Eleven packages in `packages/`: `core` (`@winterop-com/sokkel-ui`, everything without an engine
  of its own, the tokens and the themes) and three kinds of add-on on it.
    - Engine add-ons, one per engine: `charts` (ECharts: `Chart`, its kinds and the dashboard's
      chart panels), `maps` (maplibre), `graph` (React Flow and elk), `terminal` (xterm.js:
      `Terminal` and `TerminalView`) and `scene` (three.js: `SceneCanvas` and the bars over it).
    - App-parts add-ons, with no engine and no domain, each the parts of one kind of app: `media`,
      the music and video app parts (`MediaBar` and its fullscreen view, `TrackList`, `MediaCard`,
      `Artwork`, `useMediaSession`), and `presentation` (`@winterop-com/sokkel-ui-presentation`), the
      presentation parts (`Deck`, its slide layouts, and the titles over a picture, `LowerThird` and
      `ChapterBadge`).
    - Domain add-ons, one per domain, each holding that domain's parts: `fhir`
      (`@winterop-com/sokkel-ui-fhir`), the health-data standards' languages, FHIRPath and CQL, for
      the code editor; `dhis2` (`@winterop-com/sokkel-ui-dhis2`), DHIS2's expression languages
      for the code editor, UI only: it never calls a server, and takes what a server version offers
      (its function and variable names) as data from the app; and `tracking`
      (`@winterop-com/sokkel-ui-tracking`), tracks for map tracking consoles (flights, AIS and network
      connections) with their geodesy and grid references, UI only: it never calls a server, and the
      app supplies the data and the geolocation lookup. A domain add-on plugs into the core as a plugin an app installs once with
      `registerPlugins` from `@winterop-com/sokkel-ui/lib/plugins`; a new kind of contribution goes
      into that module when a domain needs one, never before.
      The same lines hold for every kind: an add-on imports the core by its name
      (`@winterop-com/sokkel-ui/...`), never by a path; the core never imports an add-on, and no add-on
      imports another. A part that needs no engine and belongs to no domain goes in the core, save the
      music and video app parts and the presentation parts; what a core part plays through (`AudioPlayer`, `VideoPlayer`, the
      controls and `SoundVisualizer`) stays in the core, and so does what both app-parts packages read
      (the chapter helpers in `lib/chapters`). `src/rules.test.ts` holds those lines, and a new
      domain package is one more name in `DOMAIN_ADDONS` in `scripts/components-index.ts` (an
      app-parts package one more in `APP_PART_ADDONS`).
- A part with a spec in `design/` (the pinned copy of sokkel-design) matches it: `src/parts.test.ts`
  checks its words, options, sizes, paints and keys. Changing what a spec covers is a sokkel-design
  PR first, then `bun run design --ref <ref>` to move the pin; `design/` is never edited by hand.
- The design contract in sokkel-design (`../sokkel-design`) never falls behind the library. A change
  to a token, or to anything a part's spec covers, updates sokkel-design in the same round: the spec
  and its changelog there, and its pin on sokkel-ui (`bun scripts/resolve.ts --ref <commit>` there,
  with its checks), merged before the sokkel-ui release that ships the change; then
  `bun run design --ref <its commit>` here. A minor release follows the release train (Work and
  git); a patch release here needs no contract release.
  What lands in sokkel-ui is the new normal: a part added or changed here is specified there in the
  same round, as it landed (its words, options, sizes, paints and keys), never left for later and
  never marked as a draft. A part new in a round may land `preview`: specified in full the same way,
  but its sizes and paints may still move, so `parts.test` checks its words, options and keys and not
  its sizes, paints and layout, and the other renderers may wait before porting it. It becomes
  `stable` once its looks settle. Preview is never a reason to leave out any of the spec.
  A map layer's spec gives what it means (what a reader sees and an app sets: periods, trails,
  tokens, which states move), never its drawing constants (a shader's edge, an arc's steps, a glow's
  blur), which stay in the code.
  `bun run design --tokens` fails when `tokens.json` is not the one the pinned contract was resolved
  from: CI warns on it, and the release stops.
- `packages/core/tokens/tokens.json` is the only place a token is defined. Run `bun run tokens`
  after editing it; `tokens.css`, `themes.css` and the theme files in `themes/`, all under
  `packages/core/src/styles/`, are generated and never edited by hand.
- `docs/components.md` is generated by `bun run components` from the packages and the stories and
  never edited by hand; run it after adding, renaming or documenting a component. `registry.json`,
  the same parts and the hooks in the shadcn registry schema, is generated the same way by
  `bun run registry`; run it after `bun run components`, and in the release PR, as its items name
  the version.
- A new module goes in its package's `exports` map, with `types` and `import`, or in `PRIVATE` in
  `scripts/components-index.ts` with the reason it is private; `src/rules.test.ts` fails one in
  neither. A component exports the type of its props as `<Component>Props`, and a type those props
  name from a private module is exported beside it.
- Every corner derives from `--radius`. Every color, typeface and size comes from a token, so a
  theme can change it.
- A panel resizes by default, holding its own size from `defaultSize`; `size` with a size handler
  holds it from outside, and `resizable={false}` turns it off. No example holds a size only to
  turn resizing on.
- One table: DataTable draws every listing and table, short or long, flat or a tree. Its columns
  resize by default, as panels do; `resizable={false}` turns that off.
- One engine per job: ECharts draws every chart, maplibre every map, React Flow every interactive
  graph, xterm.js every terminal, three.js every 3D scene, hls.js every HTTP live stream, Mermaid every diagram written as
  text, KaTeX every formula, dnd-kit every drag and drop between places in a page (reorder, move,
  drop onto), and sparklines are plain SVG. A file dragged in from the desktop stays on the
  browser's own events (`use-file-drop`), and React Flow keeps its own node dragging. Never add a
  second.
- Charts are drawn with `Chart` and a kind (or `ChartGrid`, `ChartPanel` and the dashboard panels),
  never with an ECharts option built in a story. A chart the kinds cannot draw becomes a new kind or
  an option on one. `docs/charts.md` lists the kinds, the fields they read and how to add one.
- Fix the component, never the example. When a story looks or behaves wrong, the fix goes into
  the component that draws it (or a new component, or an option on one), so it reaches every
  example and every app at once. A class added to a story to patch a component's size, spacing,
  overflow or shape is a patch in the wrong place: it fixes one example and leaves the bug for the
  next. Components must hold up in any container they are given.
- An example never builds its own version of a part, layout included. When a story needs something
  no component has, the library gets the component or an option on one, and every example uses it.
  `src/rules.test.ts` fails a hand-set size or color anywhere, and in a story a selector reaching
  into a component, a raw table, a pill shape, a message under a field, or a component no story
  shows.
- A column head stands one text step above the cell text it heads, at medium weight in the
  foreground (or the head ink a theme sets), never weaker than its rows: body-size cells take
  `text-column-head`, one step up. A table's group heads take the same step.
- One naming, Base UI's, across every part. A state an app may hold takes three props: the state,
  `default<State>` for where it starts when the part holds it, and `on<State>Change(next)`, which
  hears every change, whoever made it. `src/rules.test.ts` fails a part that strays.
    - Value: what a field or control holds is `value`, `defaultValue` and `onValueChange(value)`. A
      part never names a callback of its own `onChange`; that name stays the DOM event's, on a part
      that passes an element's props through.
    - Selection: a press that picks one item is `onSelect(item)` (a menu entry, a card, a lane, a
      node, a suggestion), and the app marks the one it holds picked with `selected`; never `onPick`
      or `onChoose`. A part that keeps a selection of its own (rows, files, nodes or values chosen
      with boxes, Shift or a drag, or left to the part from a start) takes `selected`,
      `defaultSelected` and `onSelectedChange(selected)`; never `selection` or `onSelectionChange`.
      A part with two kinds of item names the kind: `onSelectEvent`, `onSelectDay`.
    - Dismissal: whatever a person can close (a dialog, a popover, a panel, a banner, a lightbox, a
      menu at a point) takes `open`, `defaultOpen` and `onOpenChange(open)`, called with `false` when
      it closes; never `onClose` or `onDismiss`. Taking one item away from many is `onRemove(id)`.
    - Size: one scale, `2xs`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, with `md` the part's ordinary
      size; never `default`, and a button drawn square for an icon alone says so with `square`, not
      with a size of its own (`size="sm" square`, never `icon-sm`).
- A module that calls a hook, makes a context, is a class component or hands a prop a function starts
  with `'use client'`, so the packages work in React Server Components. Such a module defines only
  components, hooks and contexts: its plain values (words, parts, variants, constants, helpers) go in
  `<module>.shared` beside it, which it re-exports, and a module without the directive imports them
  from there. `src/rules.test.ts` holds it.
- Words a component says are props with English defaults, so an app can translate them.
- Words follow their context. An action or a search in a page or section drops the noun the page
  already names: on Roles the button is "New" and the field "Search", not "New role" and "Search
  roles". The noun stays where nothing around it names the thing: a dialog's title, global
  navigation and the command palette, an icon-only button's label, and an action among siblings
  that make different things ("New folder" beside "Upload files").
- Comments say what the thing does, or the constraint the code cannot show. Rationale goes in the
  commit message.
- American English everywhere: color, behavior, center. No emojis anywhere.

## Stories

- Every component has stories, including compositions with real-shaped neutral data.
- A story's name is one to three words ("Open", "Layer panel"). What it shows goes in its doc
  comment.
- The order of a file's exports is the sidebar's order: export stories from the simplest to the
  fullest (closed, short, long, then special cases), and put a new story where it belongs in that
  order rather than at the end.
- A story renders the same every time without interaction: no dates from the clock, no
  randomness, overlays opened by `open` or `defaultOpen`, and no network except the recorded map
  tiles.
- Keep the local loop light. Before a commit run only the fast gates (fmt, lint, bun check, bun test),
  and take one quick look at the main new or changed story. Never run the browser suites
  locally; CI on GitHub runs them, and its failures say which stories to look at.
- Desktop is the main target; phones, foldables and tablets must still work. A story is written
  once, at full width, and the viewport toolbar shows it at the widths layouts are checked at: 344
  and 690 for a foldable folded and open, 360, 390 and 430 for phones, 768 and 1024 for tablets,
  1280, 1440 and 1920. `e2e/layout.spec.ts` fails a story whose page scrolls sideways at any of the
  narrow ones. No story exists only to show a narrower width.
- A story uses the room the component would have in an app. One that fills its container there (a
  terminal, code, an editor, a log, a table, a schema, a graph, a chart, a video, a track list)
  fills the canvas, and the height too when it scrolls. One with a natural width (an input, a menu,
  a button, a card, a dialog) keeps that width.
- CI compares no screenshots until the looks settle near 1.0. It renders every story at the narrow
  widths and fails one that throws or whose page scrolls sideways (`e2e/layout.spec.ts`). The
  screenshot tooling stays for when it comes back: `make screenshots-ci` retakes baselines on
  GitHub into the branch `baselines` (or `baselines-for/<branch>`), and `scripts/baselines.sh`
  fetches them. Never push baselines taken on a Mac.
- Every agent shares one GitHub API limit. Wait on a run with `gh run watch <id> --interval 60
  --exit-status`, one watch per run, never a loop that polls faster. A newer push to a branch cancels the run
  of the older one.

## Examples

- `examples/<name>/{web,electron,tauri}` holds working Tidevann apps on a simulated backend
  (`examples/shared`): every page, button, menu and setting does what it says, and a dashboard
  updates live. What cannot work is left out, never stubbed.
- Two exceptions to the simulated backend, and no more. The flight watch (`examples/flights`) may
  offer an opt-in live public source (adsb.lol's API, read through its Electron shell). It is off by
  default. The control site (`examples/control`) reads live public sources through its own proxy:
  the USGS earthquake feed, GDACS's disaster events, MET Norway's weather warnings, CelesTrak's orbit
  elements, wheretheiss.at's station position, adsb.lol's flights, the Norwegian Coastal
  Administration's AIS stream, and the health of DHIS2's public demo server. They are on by default.
  In both, a source shows its attribution while it is on and falls back to the simulation when it
  fails. No story and no test ever reaches one.
- An example installs the packages and imports only their public entry points, as any app does. A
  part it needs that the library lacks goes into the library, never into the example.
- A change to a package's dependencies runs `make lockfiles` and commits the examples' lockfiles in
  the same change; `examples-web.yaml` fails a pull request whose examples' lockfiles are behind.
- A library fix for a gap an example found updates that example in the same change, so it uses the
  fix, and takes the gap off the roadmap.
- Every example has Settings, and only as a `SettingsDialog` over the page it was opened from, on
  `#/settings` through the library's `useOverlayRoute` (`hooks/use-overlay-route`): never a routed
  page, never settings embedded in the layout.
- Settings has a visible entry of its own in the rail, beside the account menu's: an entry
  `href: '#/settings'` in the last group, which `placeCommands` also lists in the palette. A frame
  with no rail puts it in the top bar.
- An example draws the status line only when it reports live state the user needs (an editor's
  saving, a stream, a connection or a sync, a run in progress, a wall's freshness). One that would
  only say "All changes saved" where no editor or draft waits to be saved, or repeat counts the rail
  and the page already show, is left out, and the shell gets no `foot`.
- Light and dark are chosen only in Settings › Appearance and the command palette
  (`appearanceCommands`): the account menu's Appearance entry opens Settings at Appearance, and
  there is never a scheme toggle in the top bar or the account menu.
- A settings dialog keeps the dialog's own footer words, and its Reset to defaults resets the shown
  section; a section with nothing to put back says `reset: false`.
- The trail lives in the top bar only, on every page; the page header shows the title and its
  actions, never a second trail.

## Design

- Show a design as a rendered story and look at the rendering before showing it. Never use ASCII
  mockups.
- When the owner is unsure, render the options side by side in one story and let the owner pick.
- A second opinion from Codex is allowed:
  `codex exec --skip-git-repo-check -s read-only "<prompt>" < /dev/null`.

## Work and git

- Work on a branch with a draft PR. Stage named paths, never everything.
- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`), with no attribution lines.
- Never wait on CI. A PR is merged as soon as the fast gates pass locally; neither its own CI run nor
  main's is waited for, and a failure on main is fixed forward.
- A release is the exception: tag only when main's `ci` is green on the release commit. The layout
  e2e shards (Playwright over the built Storybook) run only there, not in the local gates or in
  `release.yaml`, and 0.43.0 shipped while they were red on a real failure.
- A change that breaks or adds something an app uses notes it in `docs/unreleased.md`, in the same
  PR. A release copies that file into its notes and empties it.
- A word added or reworded in English is translated in the same change, in every catalog the
  packages ship (`messages/nb.json`, `messages/fil.json`), and `bun run messages --stamp <locale>
  <id>` records the English it was made from. `bun run messages --check` fails a missing
  translation and one whose English changed since.
- Message ids (`<part>.<word>`, from each `*_WORDS` name) are public: apps and the other renderers
  translate by them, and a lost id falls back to English silently. Renaming or removing a word, or a
  `*_WORDS` constant, names each old id in `docs/unreleased.md` under Breaking (with its new id);
  `bun run message-ids --check` fails otherwise. A release PR runs `bun run message-ids --record`.
- Before 1.0 a release with a breaking change moves the minor version (0.11.0 to 0.12.0); one
  without moves the patch. A change that can fail an app's type check is breaking even when nothing
  changes at runtime: a member added to an exported union that apps may key a `Record` by or switch
  over exhaustively, a prop or parameter made required, a type narrowed. Note it in
  `docs/unreleased.md` under Breaking, not only under Added.
- One release train: sokkel-design and every renderer (sokkel-ui, sokkel-tui, sokkel-egui) share
  the minor version. sokkel-design tags `x.y.0` first, then sokkel-ui releases `x.y.0` against it
  the same day, its `design/` pinned at that contract. Patch versions are each repository's own: a
  sokkel-ui patch release no longer forces a contract patch. A breaking change here moves the whole
  train to the next minor, the contract first. sokkel-rs (`sokkel-api`) keeps its own versions.
- No tags and no releases unless the owner asks for one. A release is a PR that moves the version
  in every `packages/*/package.json` to the same one; once it is merged, the tag `vX.Y.Z` on that
  commit runs `.github/workflows/release.yaml`, which checks the tag against each package's version,
  runs the gates, builds, and publishes every package to GitHub Packages. Then a GitHub release
  with the notes.
- Ask before any outward or hard-to-undo action: publishing, changing repository settings,
  rewriting history, force-pushing, deleting.
- Agents working in parallel each write scratch files in a folder of their own, and never touch
  another agent's files.

## License

- The license is proprietary, as `LICENSE` says. Code carried under another license is listed in
  `THIRD_PARTY_NOTICES.md` in the same change that adds it.
