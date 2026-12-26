# Rules for agents

Read these three files before you start work:

- `docs/plan.md` says what the library holds and why.
- `docs/roadmap.md` says what comes next.
- `docs/charts.md` says how charts are drawn and which kinds there are.

These rules hold for every agent and every change. If a request seems to conflict with a rule, stop and
ask before you act.

## Language

- Write all text in ASD-STE100 Simplified Technical English. This covers docs, tutorials, comments,
  commit messages, pull requests, new app words and artifacts. The primary rules are:
    - Write a maximum of 20 words in an instruction and 25 words in other sentences. Write a maximum of
      six sentences in a paragraph.
    - Give one instruction in each sentence, in the imperative. Put a condition first.
    - Use the active voice and simple tenses. Use no contractions and no figures of speech.
    - Use common, short words. Use one word for one meaning, and the same word for the same thing.
    - Use a list for steps and for many items. Keep the articles.
    - Do not change code, identifiers, commands, quotations, product names and technical terms.

## The library knows no app

- Never write the name of a product or app that uses this library. Only the library's own name may
  appear. This covers files, story data, comments, docs, theme and story names, scripts, commit messages,
  PR titles and bodies, and the description of the repository.
- There is one exception. A domain add-on may be named for the open platform or standard that it serves
  (`fhir`, `dhis2`). That package, its stories and its docs may use the platform's own names and
  languages. Never name an app built on that platform, there or anywhere.
- Never use an app's domain words or data either: no app's entities, codes, hosts or vocabulary. Every
  example belongs to one fictional app, Tidevann ("tidewater"), drawn with its mark from
  `src/stories/fixtures/TidevannMark.tsx`. Every example uses the neutral workspace of Tidevann:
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
- Name a theme for how it looks (paper, contrast, steel), never for where it came from. The one exception
  is `tidevann`, the base theme, named for the examples app that uses it.
- Before you commit, search the change for app and product names and remove every hit.

## Building components

- Apps install these packages and never copy from them. If an app needs a component to be different, add
  an option here. Never make a local edit in the app.
- There are eleven packages in `packages/`. `core` (`@winterop-com/sokkel-ui`) holds the tokens, the
  themes and everything without an engine of its own. The others are three kinds of add-on to the core:
    - **Engine add-ons**, one per engine:
        - `charts` (ECharts): `Chart`, its kinds and the chart panels of the dashboard.
        - `maps` (maplibre).
        - `graph` (React Flow and elk).
        - `terminal` (xterm.js): `Terminal` and `TerminalView`.
        - `scene` (three.js): `SceneCanvas` and the bars over it.
    - **App-parts add-ons**, with no engine and no domain. Each holds the parts of one kind of app:
        - `media`: the music and video app parts (`MediaBar` and its fullscreen view, `TrackList`,
          `MediaCard`, `Artwork`, `useMediaSession`).
        - `presentation` (`@winterop-com/sokkel-ui-presentation`): the presentation parts (`Deck`, its
          slide layouts, and the titles over a picture, `LowerThird` and `ChapterBadge`).
    - **Domain add-ons**, one per domain. Each holds the parts of that domain:
        - `fhir` (`@winterop-com/sokkel-ui-fhir`): the languages of the health-data standards, FHIRPath
          and CQL, for the code editor.
        - `dhis2` (`@winterop-com/sokkel-ui-dhis2`): DHIS2's expression languages for the code editor.
          It is UI only and never calls a server. It takes what a server version offers (its function
          and variable names) as data from the app.
        - `tracking` (`@winterop-com/sokkel-ui-tracking`): tracks for map tracking consoles (flights, AIS
          and network connections) with their geodesy and grid references. It is UI only and never calls
          a server. The app supplies the data and the geolocation lookup.
- A domain add-on connects to the core as a plugin. An app installs it once with `registerPlugins` from
  `@winterop-com/sokkel-ui/lib/plugins`. When a domain needs a new kind of contribution, add that kind to
  this module, never before.
- These limits hold for every kind of add-on:
    - An add-on imports the core by its name (`@winterop-com/sokkel-ui/...`), never by a path.
    - The core never imports an add-on, and no add-on imports another.
    - Put a part that needs no engine and belongs to no domain in the core. The exceptions are the music
      and video app parts and the presentation parts.
    - What a core part plays through stays in the core: `AudioPlayer`, `VideoPlayer`, the controls and
      `SoundVisualizer`. What both app-parts packages read also stays there: the chapter helpers in
      `lib/chapters`.
    - `src/rules.test.ts` checks these limits. Add the name of a new domain package to `DOMAIN_ADDONS`
      in `scripts/components-index.ts`, and that of a new app-parts package to `APP_PART_ADDONS`.
- A part with a spec in `design/` (the pinned copy of sokkel-design) matches that spec.
  `src/parts.test.ts` checks its words, options, sizes, paints and keys. To change what a spec covers,
  make a sokkel-design PR first. Then run `bun run design --ref <ref>` to move the pin. Never edit
  `design/` by hand.
- The design contract in sokkel-design (`../sokkel-design`) is never behind the library. If you change a
  token, or anything that the spec of a part covers, update sokkel-design in the same round:
    1. In sokkel-design, update the spec and its changelog.
    2. There, move its pin on sokkel-ui (`bun scripts/resolve.ts --ref <commit>`) and run its checks.
       The commit must be on main of sokkel-ui, so merge a change of tokens or words here first.
    3. Merge this before the sokkel-ui release that ships the change.
    4. Then run `bun run design --ref <its commit>` here.
- A minor release follows the release train (Work and git). A patch release here needs no contract
  release.
- What lands in sokkel-ui is the new standard. Specify a part that you add or change here in
  sokkel-design in the same round, as it landed: its words, options, sizes, paints and keys. Never leave
  this for later, and never mark it as a draft.
    - A part that is new in a round may land `preview`. Specify it in full in the same way, but its sizes
      and paints may still change. Thus `parts.test` checks its words, options and keys, and not its
      sizes, paints and layout. The other renderers may wait before they port it.
    - The part becomes `stable` when its looks settle.
    - Preview is never a reason to leave out any of the spec.
- The spec of a map layer gives what the layer means: what a reader sees and what an app sets (periods,
  trails, tokens, which states move). It never gives the drawing constants (the edge of a shader, the
  steps of an arc, the blur of a glow). Those stay in the code.
- `bun run design --tokens` fails when `tokens.json` is not the one from which the pinned contract was
  resolved. CI warns on this, and the release stops.
- `packages/core/tokens/tokens.json` is the only place where a token is defined. After you edit it, run
  `bun run tokens`. This generates `tokens.css`, `themes.css` and the theme files in `themes/`, all under
  `packages/core/src/styles/`. Never edit these files by hand.
- `bun run components` generates `docs/components.md` from the packages and the stories. Never edit it by
  hand. Run the command after you add, rename or document a component.
- `bun run registry` generates `registry.json` in the same way. It holds the same parts and the hooks in
  the shadcn registry schema. Run it after `bun run components`. Also run it in the release PR, because
  its items name the version.
- Put a new module in the `exports` map of its package, with `types` and `import`. If it is private, put
  it in `PRIVATE` in `scripts/components-index.ts` with the reason. `src/rules.test.ts` fails a module
  that is in neither.
- A component exports the type of its props as `<Component>Props`. If those props name a type from a
  private module, export that type beside it.
- Every corner derives from `--radius`. Every color, typeface and size comes from a token, so a theme can
  change it.
- A panel resizes by default, and holds its own size from `defaultSize`. `size` with a size handler holds
  the size from outside, and `resizable={false}` turns resizing off. No example holds a size only to turn
  resizing on.
- There is one table: DataTable draws every listing and table, short or long, flat or a tree. Its columns
  resize by default, as panels do, and `resizable={false}` turns that off.
- There is one engine per job. Never add a second.
    - ECharts draws every chart, and maplibre every map.
    - React Flow draws every interactive graph, and keeps its own node dragging.
    - xterm.js draws every terminal, and three.js every 3D scene.
    - hls.js plays every HTTP live stream.
    - Mermaid draws every diagram written as text, and KaTeX every formula.
    - dnd-kit does every drag and drop between places in a page (reorder, move, drop onto). A file
      dragged in from the desktop stays on the browser's own events (`use-file-drop`).
    - Sparklines are plain SVG.
- Draw charts with `Chart` and a kind (or `ChartGrid`, `ChartPanel` and the dashboard panels). Never
  build an ECharts option in a story. If the kinds cannot draw a chart, add a new kind or an option on
  one. `docs/charts.md` lists the kinds, the fields that they read and how to add one.
- Fix the component, never the example. If a story looks or behaves wrong, make the fix in the component
  that draws it, in a new component, or as an option on one. Thus the fix reaches every example and every
  app at once. Never add a class to a story to correct the size, spacing, overflow or shape of a
  component. That fixes one example and leaves the bug for the next. Components must work correctly in
  any container.
- An example never builds its own version of a part, layout included. If a story needs something that no
  component has, add the component, or an option on one, to the library. Every example then uses it.
  `src/rules.test.ts` fails a hand-set size or color anywhere. In a story it also fails:
    - a selector that reaches into a component;
    - a raw table;
    - a pill shape;
    - a message under a field;
    - a component that no story shows.
- A column head is one text step above the cell text under it, at medium weight in the foreground (or the
  head ink that a theme sets). It is never weaker than its rows. For body-size cells, use
  `text-column-head`, one step up. The group heads of a table take the same step.
- Every part uses one naming, that of Base UI. A state that an app may hold takes three props: the state,
  `default<State>` and `on<State>Change(next)`. `default<State>` is where the state starts when the part
  holds it. `on<State>Change(next)` is called on every change, whoever made it. `src/rules.test.ts` fails
  a part that does not follow this naming.
    - **Value.** What a field or control holds is `value`, `defaultValue` and `onValueChange(value)`. A
      part never names a callback of its own `onChange`. That name stays the DOM event's, on a part that
      passes the props of an element through.
    - **Selection of one item.** A press that picks one item is `onSelect(item)`: a menu entry, a card, a
      lane, a node, a suggestion. The app marks the item that it holds picked with `selected`. Never use
      `onPick` or `onChoose`.
    - **A kept selection.** This is for a part that keeps a selection of its own: rows, files, nodes or
      values, chosen with boxes, Shift or a drag, or left to the part from a start. The part takes
      `selected`, `defaultSelected` and `onSelectedChange(selected)`. Never use `selection` or
      `onSelectionChange`.
    - **Two kinds of item.** A part with two kinds of item names the kind: `onSelectEvent`,
      `onSelectDay`.
    - **Dismissal.** Whatever a person can close takes `open`, `defaultOpen` and `onOpenChange(open)`: a
      dialog, a popover, a panel, a banner, a lightbox, a menu at a point. `onOpenChange` is called with
      `false` when it closes. Never use `onClose` or `onDismiss`. To take one item away from many is
      `onRemove(id)`.
    - **Size.** There is one scale: `2xs`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`. `md` is the ordinary size
      of the part. Never use `default`. A button drawn square for only an icon says so with `square`, not
      with a size of its own (`size="sm" square`, never `icon-sm`).
- Start a module with `'use client'` if it calls a hook, makes a context, is a class component or hands a
  prop a function. Thus the packages work in React Server Components.
    - Such a module defines only components, hooks and contexts.
    - Its plain values (words, parts, variants, constants, helpers) go in `<module>.shared` beside it, and
      the module exports them again. A module without the directive imports them from there.
    - `src/rules.test.ts` checks this.
- The words that a component says are props with English defaults, so an app can translate them.
- Words follow their context. An action or a search in a page or section leaves out the noun that the
  page already names. On Roles the button is "New" and the field "Search", not "New role" and "Search
  roles". Keep the noun where nothing near it names the thing:
    - the title of a dialog;
    - global navigation and the command palette;
    - the label of an icon-only button;
    - an action among siblings that make different things ("New folder" beside "Upload files").
- In a comment, say what the thing does, or the constraint that the code cannot show. Put the rationale in
  the commit message.
- Use American English everywhere: color, behavior, center. Never use emojis.

## Stories

- Every component has stories, including compositions with neutral data in a realistic shape.
- The name of a story is one to three words ("Open", "Layer panel"). Put what it shows in its doc comment.
- The order of the exports in a file is the order in the sidebar. Export stories from the simplest to the
  fullest (closed, short, long, then special cases). Put a new story where it belongs in that order, and
  not at the end.
- A story renders the same every time without interaction:
    - It takes no dates from the clock and uses no randomness.
    - It opens overlays with `open` or `defaultOpen`.
    - It uses no network except the recorded map tiles.
- Keep the local checks light. Before a commit, run only the fast gates (fmt, lint, bun check, bun test).
  Look quickly one time at the main new or changed story. Never run the browser suites locally. CI on
  GitHub runs them, and its failures say which stories to look at.
- Desktop is the main target. Phones, foldables and tablets must still work. Write a story once, at full
  width. The viewport toolbar shows it at the widths at which layouts are checked:
    - 344 and 690 for a foldable, folded and open;
    - 360, 390 and 430 for phones;
    - 768 and 1024 for tablets;
    - 1280, 1440 and 1920.
- `e2e/layout.spec.ts` fails a story whose page scrolls sideways at any of the narrow widths. No story
  exists only to show a narrower width.
- A story uses the room that the component would have in an app.
    - A component that fills its container in an app fills the canvas, and also the height when it
      scrolls. Examples are a terminal, code, an editor, a log, a table, a schema, a graph, a chart, a
      video and a track list.
    - A component with a natural width keeps that width. Examples are an input, a menu, a button, a card
      and a dialog.
- CI compares no screenshots until the looks settle near 1.0. It renders every story at the narrow widths,
  and fails one that throws or whose page scrolls sideways (`e2e/layout.spec.ts`).
- The screenshot tools stay for when the comparison comes back. `make screenshots-ci` takes the baselines
  again on GitHub, into the branch `baselines` (or `baselines-for/<branch>`). `scripts/baselines.sh`
  fetches them. Never push baselines taken on a Mac.
- All agents share one GitHub API limit. Wait on a run with
  `gh run watch <id> --interval 60 --exit-status`. Use one watch per run, and never a loop that polls
  faster. A newer push to a branch cancels the run of the older one.

## Examples

- `examples/<name>/{web,electron,tauri}` holds working Tidevann apps on a simulated backend
  (`examples/shared`). Every page, button, menu and setting does what it says, and a dashboard updates
  live. Leave out what cannot work, and never stub it.
- There are two exceptions to the simulated backend, and no more:
    - The flight watch (`examples/flights`) may offer an opt-in live public source (adsb.lol's API, read
      through its Electron shell). It is off by default.
    - The control site (`examples/control`) reads live public sources through its own proxy. They are on
      by default. They are the USGS earthquake feed, GDACS's disaster events, MET Norway's weather
      warnings, CelesTrak's orbit elements and wheretheiss.at's station position. The others are
      adsb.lol's flights, the Norwegian Coastal Administration's AIS stream, and the health of DHIS2's
      public demo server.
    - In both, a source shows its attribution while it is on. If the source fails, the example uses the
      simulation. No story and no test ever reaches a live source.
- An example installs the packages and imports only their public entry points, as any app does. If it needs
  a part that the library does not have, add the part to the library, never to the example.
- If you change the dependencies of a package, run `make lockfiles` and commit the lockfiles of the
  examples in the same change. `examples-web.yaml` fails a pull request in which these lockfiles are
  behind.
- If a library fix closes a gap that an example found, update that example in the same change, so it uses
  the fix. Take the gap off the roadmap.
- Every example has Settings, and only as a `SettingsDialog` over the page from which it was opened. It is
  on `#/settings` through the library's `useOverlayRoute` (`hooks/use-overlay-route`). Never use a routed
  page, and never put settings in the layout.
- Settings has a visible entry of its own in the rail, in addition to that of the account menu. It is an
  entry `href: '#/settings'` in the last group, which `placeCommands` also lists in the palette. A frame
  with no rail puts it in the top bar.
- An example draws the status line only when it reports live state that the user needs. Examples are the
  saving of an editor, a stream, a connection or a sync, a run in progress, and the freshness of a wall.
  Leave the status line out, and give the shell no `foot`, if it would only:
    - say "All changes saved" where no editor or draft waits to be saved; or
    - repeat counts that the rail and the page already show.
- The user chooses light and dark only in Settings › Appearance and the command palette
  (`appearanceCommands`). The Appearance entry of the account menu opens Settings at Appearance. Never put
  a scheme toggle in the top bar or the account menu.
- A settings dialog keeps the dialog's own footer words. Its Reset to defaults resets the section that is
  shown. A section with nothing to put back says `reset: false`.
- The trail is only in the top bar, on every page. The page header shows the title and its actions, never
  a second trail.

## Design

- Show a design as a rendered story, and look at the rendering before you show it. Never use ASCII
  mockups.
- When the owner is unsure, render the options side by side in one story and let the owner choose.
- A second opinion from Codex is allowed:
  `codex exec --skip-git-repo-check -s read-only "<prompt>" < /dev/null`.

## Work and git

- Work on a branch with a draft PR. Stage named paths, never everything.
- Use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`), with no attribution lines.
- Never wait on CI. Merge a PR as soon as the fast gates pass locally. Do not wait for its own CI run or
  for that of main. Fix a failure on main forward.
- A release is the exception: tag only when main's `ci` is green on the release commit. The layout e2e
  shards (Playwright over the built Storybook) run only there, not in the local gates or in
  `release.yaml`. Version 0.43.0 shipped while they were red on a real failure.
- If a change breaks or adds something that an app uses, note it in `docs/unreleased.md` in the same PR. A
  release copies that file into its notes and empties it.
- If you add or change an English word, translate it in the same change, in every catalog that the
  packages ship (`messages/nb.json`, `messages/fil.json`). `bun run messages --stamp <locale> <id>`
  records the English from which the translation was made. `bun run messages --check` fails a missing
  translation and one whose English changed since.
- Message ids (`<part>.<word>`, from each `*_WORDS` name) are public. Apps and the other renderers
  translate by them, and a lost id falls back to English silently.
    - If you rename or remove a word, or a `*_WORDS` constant, name each old id in `docs/unreleased.md`
      under Breaking (with its new id). If you do not, `bun run message-ids --check` fails.
    - In a release PR, run `bun run message-ids --record`.
- Before 1.0, a release with a breaking change moves the minor version (0.11.0 to 0.12.0). A release
  without one moves the patch.
- A change that can fail the type check of an app is breaking, even when nothing changes at runtime. Note
  it in `docs/unreleased.md` under Breaking, not only under Added. Such changes are:
    - a member added to an exported union that apps may key a `Record` by or switch over exhaustively;
    - a prop or parameter made required;
    - a type narrowed.
- There is one release train: sokkel-design and every renderer (sokkel-ui, sokkel-tui, sokkel-gpui) share
  the minor version. sokkel-egui is archived and has no more releases.
    - sokkel-design tags `x.y.0` first. Then sokkel-ui releases `x.y.0` against it the same day, with its
      `design/` pinned at that contract.
    - Patch versions are each repository's own. A sokkel-ui patch release no longer forces a contract
      patch.
    - A breaking change here moves the whole train to the next minor, the contract first.
    - sokkel-rs (`sokkel-api`) keeps its own versions.
- Make no tags and no releases unless the owner asks for one. A release has these steps:
    1. Make a PR that moves the version in every `packages/*/package.json` to the same one.
    2. After the merge, put the tag `vX.Y.Z` on that commit. The tag runs
       `.github/workflows/release.yaml`. The workflow checks the tag against the version of each package,
       runs the gates, builds, and publishes every package to GitHub Packages.
    3. Then make a GitHub release with the notes.
- Ask before any action that is outward or hard to undo: publishing, changing repository settings,
  rewriting history, force-pushing, deleting.
- When agents work in parallel, each writes scratch files in a folder of its own. Never touch the files of
  another agent.

## License

- The license is proprietary, as `LICENSE` says. If you add code carried under another license, list it in
  `THIRD_PARTY_NOTICES.md` in the same change.
