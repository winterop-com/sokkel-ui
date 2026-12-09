# Examples

Apps that consume the sokkel-ui packages exactly as an app does: they install them and import only
their public entry points (`@winterop-com/sokkel-ui/<Component>`,
`@winterop-com/sokkel-ui/primitives/<name>`, each package's `styles.css`). None copies a component or
reaches into a package's `src/`. Each is a Tidevann product, in a folder of its own:

```
examples/
  shared/        the fake backend, the window frame, the hash route, the Tidevann mark, and the
                 scenes and sounds the video clips are drawn and made from, with their WebM encoding
  tasks/         lists, a quick add and tasks edited in place, put in your own order by drag, and a
                 board whose cards move between To do, Doing and Done
  runs/          a jobs console: an overview arranged by drag, runs, a run's page, jobs, schedules and settings
  records/       a records app: forms filled in sections, responses and receipts, households and
                 their visits, places on a map, an API playground and metadata health; a form's
                 sections and questions dragged into the order every fill asks them, and the forms
                 to start a record from in the person's own order (GAPS.md maps the records app it
                 rehearses onto the library)
  metrics/       live dashboards over a simulated source, arranged by drag from a palette of panels
                 and listed in the order dragged, a panel editor with a live preview, and alerts
  status/        a live operations board arranged by drag: services in the order dragged, regions
                 and incidents changing as the page watches, on-call, and the public status page
                 with its subscribe form
  analytics/     a live sales dashboard arranged by drag from a palette of figures and panels:
                 revenue, customers, funnels and reports whose steps and panels drag into order, and goals
  notes/         a vault of linked notes: folders in the rail, markdown beside its preview in
                 tabs, [[links]] completed as typed, backlinks and mentions, tags, a quick
                 switcher, search, a graph of the links and a daily journal; notes and folders
                 dragged into folders and into an order of the reader's own
  dataviz/       a data visualizer: datasets imported, edited and filtered, a chart builder with a
                 live preview and suggested views, charts saved, downloaded and shared as links
                 that carry their data, and boards built by dragging charts on, filtered together
                 and presented
  models/        a local library of language models: the models on a disk and what they take, pulls from
                 simulated sources, a chat and a side-by-side comparison streamed by a simulated model,
                 and the runner that holds them in memory
  music/         a music player that really plays: songs made in the page by a small synthesizer,
                 albums, artists and the library's tree in the rail, favorites, playlists ordered by
                 drag, a song dragged onto a playlist in the rail, simulated downloads, endless
                 radio, the queue, the full screen with its visualizer and timed words, crossfade
                 and the media keys
  video/         a video site that really plays: clips drawn and encoded in the page (WebCodecs into
                 WebM, kept in IndexedDB), a watch page with the channel, likes, saving, sharing,
                 downloads, comments and up next, theater mode and stats, channels, subscriptions,
                 a library with history and playlists, search, and player settings that stick
  studio/        an editor for pipelines, schemas and queries: a workspace of files in the rail's
                 tree, put in order by drag and opened in tabs; pipelines checked and completed against their schema as typed,
                 their problems listed, their steps edited as text, on a graph or both with one undo,
                 and run with the log marked where they failed; JSON Schemas edited against the 2020-12 meta-schema beside a value tried
                 against them; SQL over the runs; any editor popped out into a window
  podcast/       podcasts that really play: episodes spoken in the page with a transcript that
                 follows, chapters, speed, a sleep timer, the queue (an episode dragged onto it,
                 Starred or Downloads in the rail), New as an inbox, downloads, Discover, stats
                 and settings
  fhir/          a FHIR workbench over the fhir add-on: a server's resources edited as JSON, checked
                 as typed and again by the server, its findings marked on their values, saved as
                 versions and compared; FHIRPath evaluated live by the FHIRPath engine; CQL libraries
                 kept in versions and published; FHIR search by the server's parameters, with
                 searches saved and put in order by drag
  dhis2/         a metadata and expression workbench on a simulated DHIS2-shaped server, showing the
                 dhis2 add-on: indicators, validation rules and program rules written in its two
                 expression languages, offered, checked and named as typed, run on the server's
                 data values (a chart over the year, violations listed, a form whose fields react
                 to the rules), its data elements and organization units, and a server version
                 that hands the plugin another list of names
  dashboard/     a home of live dashboards (Overview, Operations, Team and any made) of many kinds of
                 widget: stats, charts, a gauge, runs, activity, a log, a map, a note, a to-do list,
                 what is coming up, uptime and on call; Edit moves, resizes, configures, removes and
                 adds them from a palette by drag, Cancel throws the edits away and Reset puts the
                 dashboard back; dashboards made, renamed, duplicated, deleted and ordered by drag
  cut/           a linear video editor: projects of clips cut from a media bin drawn in the page,
                 a preview drawn straight from the scenes with play, scrub, frame steps and J/K/L,
                 titles written over the picture and sound mixed under it, split, delete and ripple
                 delete, an inspector for the chosen clip, undo and redo over every edit, saved as it
                 is made, and an export drawn and encoded to WebM in the page
  flights/      a flight watch: aircraft over southern Norway and the North Sea from a simulated
                 feed in readsb's shape (or, opt-in in the Electron app, live from adsb.lol), on a
                 map painted by altitude or affiliation with trails, follow, the ruler, go to and
                 the compass; a table searched by callsign or address and filtered by altitude and
                 phase; and the last hour played back on a timeline
  harbor/        a harbor watch: vessels written as AIS sentences and decoded by the tracking
                 add-on, aircraft read from readsb-shaped answers, round harbor, juniper and
                 larkspur; the roster beside a map of zones, radar cover, task lines and tools
                 (ruler, go to, MGRS, follow, compass), the picked track's card and facts, playback
                 over six hours; tasks to investigate, follow and report, zones shown, hidden and
                 edited, a log of contacts heard, stale, lost and judged, and darkroom for night watch
  network/       a network watch: every connection in and out of a machine, mapped from home to each
                 remote host and colored by state or by process, a live table grouped by process or
                 host, rates in and out over time with a timeline to look back, and alerts (a new
                 country, a new process talking out, a rate spike) to acknowledge; simulated by
                 default, placed by GeoLite2 when the file is downloaded, and this machine's own
                 connections through lsof in the Electron shell (its README says how)
  control/       a control site: live feeds from many places (earthquakes, disasters, weather
                 warnings, vessels, flights, satellites, the space station, a server's health and a
                 machine's connections), each a source with its own checks, read by one engine that
                 raises an alert when a source's status changes; a wall for a screen nobody sits at,
                 the operator's console and the sources, all reading one state kept in sync across
                 windows and tabs; live through its own proxy, each source falling back to its
                 simulation (its README says how)
  cameras/       a camera watch: six cameras round harbor, juniper and larkspur, their pictures drawn
                 live in the page and handed to the player as streams; a wall of them, one taken
                 large with the finder's boxes over it; a camera turned and zoomed, a box followed
                 and zones drawn on its picture that raise alerts behind the bell; its last half hour
                 reviewed on a timeline of what was seen, and sightings tagged
  departures/    Tidevann's trains between harbor, juniper and larkspur: each station's departure
                 board worked out from the timetable and the clock, late, cancelled, replaced or on
                 another track as the notices and the day say, shown large on a wall with the
                 disruptions along its foot; the traffic page of incidents and work, ongoing and
                 planned, searched by station or line; and the lines
  calendar/      Tidevann's calendar around a fixed today: the day, the week and the month, events
                 dragged to another time and resized by their edge, and an agenda of the days ahead;
                 events made and edited, repeating every day, weekday, week, two weeks or month, a
                 repeating one moved or deleted once or every time, deletes undone; invitees whose
                 replies come in, and an answer to an invitation; the team, on-call, harbor, juniper
                 and larkspur calendars shown, hidden and ordered by drag; the mini month, search,
                 and Settings for the week's start, the weekends, working hours, the view it opens on
                 and the time zone every time is shown in
  mail/          Tidevann's mail: the mailboxes and labels in the rail with their unread counts,
                 conversations read as letters with their pictures, tables and files, a composer
                 for new letters, replies and forwards that keeps its draft as it is typed and
                 holds a send for a moment to be undone, search with filters, selection with bulk
                 actions, snooze, conversations dragged onto a mailbox or a label, the keys, and
                 new mail and answers arriving on a simulated post
  chat/          Tidevann's team chat: channels about harbor, juniper, larkspur and the nightly
                 export, and direct messages, starred and ordered by drag, with unread counts and
                 mentions; messages with reactions, threads (a reply sent to the channel too), @mentions
                 and emoji in the composer, files attached, edits, pins and saved messages; search, a
                 call with its tiles and bar, people's profiles, and teammates who post, reply, react
                 and answer live
  casework/      an analyst's workbench for public information: cases in the rail, each with its
                 entities (organizations, vessels, aircraft, sites, domains, documents, accounts),
                 the sources simulated collectors read on a timer, an evidence log of captures with
                 their source, time and SHA-256 (previewed, checked again, imagery marked), a link
                 graph, a timeline, a map of sites and of the tracks decoded from AIS and flight
                 captures, notes in markdown whose [[links]] open entities, confidence and tags, and
                 a findings report exported as markdown; search across every case
  scene-editor/  a 3D scene editor over the scene add-on: the harbor's pier scene drawn by three.js,
                 its objects picked, moved, turned and scaled with handles (snapped, in world or
                 local space) and looked at down any axis; panels docked around it to fold, move and
                 maximize: the hierarchy (renamed in place, hidden by the eye, duplicated, deleted),
                 an inspector drawn from a schema (vectors, color, the script as a reference), the
                 project's prefabs and scripts, and a console filtered by level; Lua scripts edited
                 with their problems marked as typed, then played by an interpreter in the page (play,
                 pause, step, stop, with what they print in the console); a chat that edits the
                 object in its context; undo and redo over every change, saved as it is made
  example.mk     the targets every example's Makefile includes
```

and inside each example:

```
  web/           the Vite app
  electron/      a thin Electron shell that opens web/dist, under the example's name
  tauri/         a thin Tauri shell that does the same
  example.json   its name and one line, for the examples' index
  Makefile
```

`.github/workflows/examples.yaml` runs on each pull request that touches them and every night
against main. It builds every web app, bundles every Electron main file and builds every Tauri shell,
then starts each shell once on Linux, on a virtual display (Xvfb) and with no network, and takes a
still of its window (`scripts/shell-stills.ts`). A shell that crashes, shows no window or shows one
with nothing drawn fails the run; the stills are the run's `shell-stills` artifact. The script runs
on Linux alone, under `xvfb-run`, since its windows are real. `examples-web.yaml` builds the web
apps on each pull request that changes the packages. The size budget's apps are not examples; they live in `size/` at the root.

Every web app is published beside the Storybook at
**https://winterop-com.github.io/sokkel-ui/examples/**, under its folder's name, with an index that
shows each one's still, its name, its line and the packages it installs. `.github/workflows/pages.yaml`
publishes them on every push to main; `make examples-site` builds the same site into
`examples-static/` (`scripts/examples-site.ts`, whose `--shots` takes the stills in Playwright's
chromium). The examples never hold Storybook back: when the site fails to build, Storybook is
published without it and the run fails on its last step, and when chromium does not install, or a
still cannot be taken, the index shows the card without one. Every app builds with `base: './'`, so
it runs under any path. Published, the examples share one origin and so one `localStorage`: the
look chosen in one is worn by all, while each example's data is kept under its own prefix
(`tidevann-demo:<example>:`), so no two examples' data can clash, whatever their collections are
named.

## Running one

From the repository root, every example has the same targets as `make <example>-<target>`;
`make examples-list` names them:

```sh
make tasks-web          # build the web app and serve it (Tasks on 4180, Runs on 4181, Records on 4182, Models on 4183, Dataviz on 4184, Metrics on 4185, Music on 4186, Video on 4187, Notes on 4188, Podcasts on 4189, Status on 4190, Analytics on 4191, Studio on 4192, FHIR Workbench on 4193, DHIS2 Workbench on 4194, Dashboard on 4195, Cut on 4196, Harbor watch on 4197, Flight watch on 4198, Network watch on 4199, Control site on 4200, Camera watch on 4201, Departures on 4202, Chat on 4203, Mail on 4204, Calendar on 4205, Casework on 4206)
make tasks-dev          # the web app's dev server
make tasks-electron     # open it in Electron
make tasks-tauri        # open it in Tauri
make tasks-tauri-build  # a Tauri release binary, without installers
make tasks-tauri-app    # the Tauri app in dist/apps/: Tasks.app on macOS, the binary elsewhere
make apps               # every example's Tauri app in dist/apps/
make examples           # build every web app and check every shell, as CI does
```

Inside an example's folder, the same targets run without the prefix: `make tauri`, `make web`.
Each does only the work that is out of date: it builds the packages when a package source is newer
than their last build (`make packages`; `make build` always builds them), takes a fresh copy of them
when they were rebuilt since the last copy, and builds the web app when a file of its own, of
`examples/shared` or that copy is newer than its `dist/`. The shells use that build, so Tauri's
`beforeDevCommand` and `beforeBuildCommand` are dropped when make runs them. The Tauri shells share
one Cargo target folder in every checkout and worktree, `~/.cache/sokkel-ui/examples-cargo-target`
(under `$XDG_CACHE_HOME` when set; `CARGO_TARGET_DIR` overrides it), so Rust builds its crates once
for all of them. Builds in two worktrees at once wait on Cargo's lock, and both write an example's
binary to the same place, so a worktree that builds the shells beside another sets a
`CARGO_TARGET_DIR` of its own. Tauri needs Rust and, on
Linux, the system libraries it lists (webkit2gtk 4.1 and others; see the workflow). Electron's
binary is fetched in its `postinstall`.

Nothing needs Node: every script runs its tools under bun (`bun --bun tsc`, `vite`, `electron`,
`tauri`), and Electron's main process runs on the Node built into Electron itself.

## How an example is built

- **The packages:** each `web/` installs the core package through `file:../../../packages/core`,
  which bun installs as a copy, with its own dependencies in the app's `node_modules`. Run
  `bun install` again after rebuilding the packages to refresh the copy. An add-on is installed the
  same way (`file:../../../packages/charts`), with an `overrides` entry pointing the core at the
  same folder, since an add-on names the core as a `workspace:*` peer, which bun cannot find outside
  the workspace; the add-on's `styles.css` is imported after the core's in `app.css`. `styles.css` is Tailwind
  source, so the app runs Tailwind v4 through `@tailwindcss/vite`, and its `app.css` adds
  `examples/shared` as a source.
- **In CI:** `examples.yaml` and `examples-web.yaml` build each `web/` against the packed tarballs
  instead (`scripts/examples-packed.ts`): it packs every package as a release does and points each
  app's `file:` references and `overrides` at the tarballs, so an app is built from only what a
  package ships, as it would be from the registry. Its rewritten `package.json` files are not to be
  committed; `git checkout examples` puts them back.
- **What they share:** `examples/shared/` is the local package `tidevann-shared`, installed the same
  way: `tidevann-shared/backend` (typed collections kept in localStorage under the example's own
  prefix, which `configureDemo({ app })` in its `main.tsx` names before the example's own modules
  load through `await import`, answering promises after a short
  delay as a server would; `useStored` keys take the same prefix, and `storageKey` gives it to any
  other key the example keeps), `tidevann-shared/frame` (`useFrame`: the look, the window, the
  route, the themes the example carries and the palette's shared groups, Reset demo data among them,
  asked before it runs), `tidevann-shared/router` (a hash route of its own), `tidevann-shared/mark`
  and `tidevann-shared/vite` (`pagePolicyVite`, the page's Content Security Policy, and the mark as
  its icon, from `shared/favicon.svg`, so an example keeps no icon of its own). A change is
  kept in storage at once and only its answer waits, so a change made as the page leaves is kept; a
  full quota refuses it with an error, and `useSaving` says where the changes stand. `version` in
  `configureDemo` names the shape of the example's kept data: raise it when a stored shape changes,
  and data kept under another drops, so the example starts from its seed. `onReset` adds a step of
  the example's own to Reset demo data, which also drops every `useStored` value.
- **Themes:** `web/src/themes.ts` lists the themes whose styles `app.css` imports; the example
  passes it to `useFrame`, and its palette and Settings offer those (`frame.themes`) and no other.
- **Security:** the built page carries a Content Security Policy as a meta tag, the same in the
  browser and in both shells: scripts only from the app's own files, and `'unsafe-eval'` only in an
  example that checks values against a schema (`pagePolicyVite({ generatedCode: true })`). Tauri's
  own `csp` stays off, since it would add nonces to the page that turn off the inline styles the
  editors and maps write. Each Electron shell's `main.ts` calls `keepToTheApp` from
  `examples/shared/electron.ts`: only web and mail links leave for the system browser, the window
  never navigates away from the app, and the page is granted only full screen and the clipboard.
- **The desktop frame:** inside a shell the app passes `desktop` to `Shell`, so its top strip is the
  window's title bar, with room for the macOS window buttons. Electron uses `hiddenInset`; Tauri an
  overlay title bar with the title hidden, and `capabilities/default.json` lets the page drag, zoom
  and fill the window, since WebKit ignores the CSS drag region. Both place the buttons on the
  strip's middle with `trafficLightPosition` (Electron `{ x: 12, y: 16 }`, Tauri `{ x: 12, y: 25 }`,
  which each reads its own way). Electron's preload (`src/preload.ts`) tells the page when the window
  enters or leaves full screen, which `useFrame` passes on as `desktop.fullscreen`, so the room for
  the buttons goes while macOS hides them.
- **Assets:** the web build uses relative asset paths, so the shells load it from a file URL.
- **The flight watch's live feed:** the one example that may reach a public source, as `AGENTS.md`
  allows: adsb.lol's readsb v2 API (`/v2/point/{lat}/{lon}/{radius}`), off by default and chosen in
  Settings › Source. adsb.lol answers without CORS headers, so no page in a browser (nor in Tauri's
  webview) can read it; the Electron shell's main process fetches it (`tidevann:flights:point`, only
  that endpoint, only for its own page, never twice in ten seconds) and its preload hands the page
  the JSON. The web and Tauri builds offer the simulation alone and say why. While live is on the
  foot strip and Settings carry adsb.lol's attribution under the ODbL; a read that fails leaves the
  simulation running with a banner saying why.
- **The control site's live sources:** the other example that may reach public sources, as
  `AGENTS.md` allows, and the one that does so by default. Its page asks a proxy of its own
  (`examples/control/web/server/proxy.ts`), served beside the page by `vite dev` and `vite preview`
  and held by the Electron shell's main process: a fixed table of routes, each with one upstream, a
  cache and a limit that keep to the source's terms, never an open proxy. The AIS stream is a TCP
  connection the proxy holds and hands the page as events. A statically hosted build and the Tauri
  shell have no proxy: there the page reads the few sources that allow it directly, and the rest
  show their simulation. Every source's status says whether it is live or simulated, and its
  attribution is shown while it is live. `examples/control/README.md` lists the routes, the limits
  and the licenses.
- **Maps in the dev server:** an example that draws maps adds `mapsVite()` from
  `@winterop-com/sokkel-ui-maps/vite` to the plugins in its `vite.config.ts`, as any app does, since
  the dev server's prebundling cannot load the maps package's `?worker&url` import of maplibre's
  worker. The build needs nothing.

## Adding one

Copy an example's folder, rename it, and change its name in `web/index.html`, the two
`package.json` files, `example.json`, `electron/src/main.ts`'s title, and `tauri/src-tauri/Cargo.toml`
and `tauri.conf.json` (`productName`, `identifier`, the window's title). In `web/src/main.tsx`,
`configureDemo({ app })` takes the new folder's name, which keeps its data apart from every other
example's; the backend refuses to read or write until it is called, so `main.tsx` imports the
example's own modules after it with `await import`, never with a static import, and its collections need no
prefix of their own. Give its `Makefile` a port of its own. The root Makefile, the workflows and the
examples site pick it up by its folder; without an `example.json`, the index takes its name and line
from the comment that heads its `Makefile`.
