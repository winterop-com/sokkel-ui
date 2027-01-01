# Examples

These apps use the sokkel-ui packages exactly as any app does. They install the packages and import only
their public entry points: `@winterop-com/sokkel-ui/<Component>`,
`@winterop-com/sokkel-ui/primitives/<name>` and the `styles.css` of each package. No example copies a
component or reaches into the `src/` of a package. Each example is a Tidevann product.

Each example has a folder of its own in `examples/`:

- `tasks/`: task lists.
    - A quick add, and tasks that you edit in place and drag into your own order.
    - A board whose cards move between To do, Doing and Done.
- `runs/`: a jobs console.
    - An overview that you arrange by drag.
    - Runs, a page for each run, jobs, schedules and settings.
- `records/`: a records app. `GAPS.md` maps the records app that it rehearses onto the library.
    - Forms filled in sections, responses and receipts, and households and their visits.
    - Places on a map, an API playground and metadata health.
    - You drag the sections and questions of a form into the order in which every fill asks them.
    - Each person has their own order for the forms that start a record.
- `metrics/`: live dashboards over a simulated source.
    - You arrange a dashboard by drag from a palette of panels, and drag the list into order.
    - A panel editor with a live preview, and alerts.
- `status/`: a live operations board that you arrange by drag.
    - Services in the order that you drag them to, and on-call.
    - Regions and incidents that change while the page is open.
    - The public status page with its subscribe form.
- `analytics/`: a live sales dashboard that you arrange by drag from a palette of figures and panels.
    - Revenue, customers, funnels, reports and goals.
    - You drag the steps of a funnel and the panels of a report into order.
- `notes/`: a vault of linked notes.
    - Folders in the rail, and markdown beside its preview in tabs.
    - `[[links]]` that the editor completes as you type, backlinks and mentions, and tags.
    - A quick switcher, search, a graph of the links and a daily journal.
    - You drag notes and folders into folders and into your own order.
- `dataviz/`: a data visualizer.
    - Datasets that you import, edit and filter.
    - A chart builder with a live preview and suggested views.
    - Charts that you save, download and share as links that carry their data.
    - Boards that you build when you drag charts on. You filter the charts of a board together and
      present it.
- `models/`: a local library of language models.
    - The models on a disk and the space they take, and pulls from simulated sources.
    - A chat and a side-by-side comparison that a simulated model streams.
    - The runner that holds the models in memory.
- `music/`: a music player that really plays.
    - Songs that a small synthesizer makes in the page.
    - Albums, artists, favorites, and the tree of the library in the rail.
    - Playlists that you order by drag. You can drag a song onto a playlist in the rail.
    - Simulated downloads, endless radio, the queue, crossfade and the media keys.
    - The full screen with its visualizer and timed words.
- `video/`: a video site that really plays.
    - Clips that the page draws and encodes (WebCodecs into WebM, kept in IndexedDB).
    - A watch page with the channel, likes, saving, sharing, downloads, comments and up next.
    - Theater mode and stats, and player settings that the site keeps.
    - Channels, subscriptions, search, and a library with history and playlists.
- `studio/`: an editor for pipelines, schemas and queries.
    - A workspace of files in the tree of the rail. You drag files into order and open them in tabs.
    - Pipelines that the editor checks and completes against their schema as you type, with a list of
      their problems.
    - Pipeline steps that you edit as text, on a graph or both, with one undo.
    - Pipeline runs, with a mark in the log where a run failed.
    - JSON Schemas that you edit against the 2020-12 meta-schema, beside a value to try against them.
    - SQL over the runs.
    - Any editor can open in a window of its own.
- `podcast/`: podcasts that really play.
    - Episodes spoken in the page, with a transcript that follows, chapters, speed and a sleep timer.
    - The queue. You can drag an episode onto the queue, Starred or Downloads in the rail.
    - New as an inbox, downloads, Discover, stats and settings.
- `fhir/`: a FHIR workbench over the fhir add-on.
    - The resources of a server, edited as JSON. The editor checks them as you type, and the server
      checks them again. The findings are marked on their values.
    - Resources saved as versions that you can compare.
    - FHIRPath that the FHIRPath engine evaluates live.
    - CQL libraries that you keep in versions and publish.
    - FHIR search by the parameters of the server, with saved searches that you order by drag.
- `dhis2/`: a metadata and expression workbench on a simulated DHIS2-shaped server. It shows the
  dhis2 add-on.
    - Indicators, validation rules and program rules, written in the two expression languages of the
      add-on. The editor offers, checks and names what you type.
    - The rules run on the data values of the server. They give a chart over the year, a list of
      violations, and a form whose fields react to the rules.
    - The data elements and organization units of the server.
    - A server version that gives the plugin another list of names.
- `dashboard/`: a home of live dashboards (Overview, Operations, Team and any that you make).
    - Many kinds of widget: stats, charts, a gauge, runs, activity, a log, a map, a note, a to-do list,
      what is coming up, uptime and on call.
    - Edit moves, resizes, configures and removes widgets, and adds them from a palette by drag.
    - Cancel discards the edits, and Reset puts the dashboard back.
    - You can make, rename, duplicate and delete dashboards, and order them by drag.
- `cut/`: a linear video editor.
    - Projects of clips, cut from a media bin that the page draws.
    - A preview drawn directly from the scenes, with play, scrub, frame steps and J/K/L.
    - Titles over the picture, and sound mixed under it.
    - Split, delete and ripple delete, and an inspector for the chosen clip.
    - Undo and redo over every edit. The app saves each edit as you make it.
    - An export that the page draws and encodes to WebM.
- `flights/`: a flight watch.
    - Aircraft over southern Norway and the North Sea, from a simulated feed in the shape of readsb.
      The Electron app can also read them live from adsb.lol, as an opt-in.
    - A map painted by altitude or affiliation, with trails, follow, the ruler, go to and the compass.
    - A table that you search by callsign or address and filter by altitude and phase.
    - The last hour, played back on a timeline.
- `harbor/`: a harbor watch, for an area round harbor, juniper and larkspur.
    - Vessels written as AIS sentences, which the tracking add-on decodes, and aircraft read from
      readsb-shaped answers.
    - The roster beside a map of zones, radar cover and task lines. The map tools are ruler, go to,
      MGRS, follow and compass.
    - The card and facts of the picked track, and playback over six hours.
    - Tasks to investigate, follow and report.
    - Zones that you show, hide and edit.
    - A log of contacts: heard, stale, lost and judged.
    - Darkroom, a theme for the night watch.
- `network/`: a network watch. Its README gives the details.
    - Every connection in and out of a machine, mapped from home to each remote host. The color shows
      the state or the process.
    - A live table, grouped by process or host.
    - Rates in and out over time, with a timeline to look back.
    - Alerts to acknowledge: a new country, a new process that sends out, a rate spike.
    - The connections are simulated by default. GeoLite2 places them when the file is downloaded.
    - The Electron shell can read the connections of this machine through lsof.
- `control/`: a control site. Its README gives the details.
    - Live feeds from many places: earthquakes, disasters, weather warnings, vessels, flights,
      satellites, the space station, the health of a server and the connections of a machine.
    - Each feed is a source with its own checks. One engine reads them all, and raises an alert when the
      status of a source changes.
    - A wall for a screen that has no operator, the console of the operator, and the sources. All read
      one state, kept in sync across windows and tabs.
    - The site is live through its own proxy. If a source fails, that source uses its simulation.
- `cameras/`: a camera watch, with six cameras round harbor, juniper and larkspur.
    - The page draws the pictures live and gives them to the player as streams.
    - A wall of the cameras. You can make one large, with the boxes of the finder over it.
    - You can turn and zoom a camera, and follow a box.
    - You can draw zones on the picture. They raise alerts behind the bell.
    - The last half hour of a camera, reviewed on a timeline of what was seen, and tags on sightings.
- `departures/`: Tidevann's trains between harbor, juniper and larkspur.
    - The departure board of each station, calculated from the timetable and the clock. A train can be
      late, cancelled, replaced or on another track, as the notices and the day say.
    - The board shown large on a wall, with the disruptions along its foot.
    - The traffic page of incidents and work, ongoing and planned, with a search by station or line.
    - The lines.
- `calendar/`: Tidevann's calendar around a fixed today.
    - The day, the week and the month, and an agenda of the days ahead.
    - Events that you make and edit, drag to another time, and resize by their edge.
    - Events that repeat every day, weekday, week, two weeks or month. You can move or delete one
      occurrence or every occurrence, and undo a delete.
    - Invitees whose replies come in, and an answer to an invitation.
    - The team, on-call, harbor, juniper and larkspur calendars, which you show, hide and order by drag.
    - The mini month and search.
    - Settings for the start of the week, the weekends, working hours, the first view, and the time zone
      of every time shown.
- `mail/`: Tidevann's mail.
    - The mailboxes and labels in the rail with their unread counts.
    - Conversations shown as letters with their pictures, tables and files.
    - A composer for new letters, replies and forwards. It keeps the draft as you type. It holds a send
      for a moment, so that you can undo it.
    - Search with filters, selection with bulk actions, snooze and the keys.
    - Conversations that you drag onto a mailbox or a label.
    - New mail and answers that arrive on a simulated post.
- `chat/`: Tidevann's team chat.
    - Channels about harbor, juniper, larkspur and the nightly export, and direct messages. You can star
      them and order them by drag. They show unread counts and mentions.
    - Messages with reactions, files, edits and pins, and saved messages.
    - Threads. You can also send a reply to the channel.
    - @mentions and emoji in the composer.
    - Search, a call with its tiles and bar, and the profiles of people.
    - Teammates who post, reply, react and answer live.
- `casework/`: a workbench for an analyst of public information.
    - Cases in the rail, each with its entities: organizations, vessels, aircraft, sites, domains,
      documents and accounts.
    - The sources that simulated collectors read on a timer.
    - An evidence log of captures with their source, time and SHA-256. You can preview a capture and
      check it again. Imagery has a mark.
    - A link graph, a timeline, and a map of sites and tracks. The tracks are decoded from AIS and
      flight captures.
    - Notes in markdown whose `[[links]]` open entities, confidence and tags.
    - A findings report that you export as markdown, and search across every case.
- `scene-editor/`: a 3D scene editor over the scene add-on.
    - The pier scene of the harbor, drawn by three.js.
    - You pick, move, turn and scale its objects with handles, with snap, in world or local space. You
      can look at them down any axis.
    - Panels docked around the scene, which you fold, move and maximize.
    - The hierarchy: rename an object in place, hide it with the eye, duplicate it or delete it.
    - An inspector drawn from a schema: vectors, color, and the script as a reference.
    - The prefabs and scripts of the project, and a console that you filter by level.
    - Lua scripts, with their problems marked as you type. An interpreter in the page plays them, with
      play, pause, step and stop. The console shows what they print.
    - A chat that edits the object in its context.
    - Undo and redo over every change. The app saves each change as you make it.

Two more items are in `examples/`:

- `shared/`: the fake backend, the window frame, the hash route and the Tidevann mark. It also holds the
  scenes and sounds that the video clips are made from, with their WebM encoding.
- `example.mk`: the targets that the `Makefile` of every example includes.

Each example contains:

```
  web/           the Vite app
  electron/      a thin Electron shell that opens web/dist, under the example's name
  tauri/         a thin Tauri shell that does the same
  example.json   its name and one line, for the examples' index
  Makefile
```

`.github/workflows/examples.yaml` runs on each pull request that touches the examples, and every night
against main. It does these steps:

1. It builds every web app, bundles every Electron main file and builds every Tauri shell.
2. It starts each shell once on Linux, on a virtual display (Xvfb) and with no network.
3. It takes a still of the window of each shell (`scripts/shell-stills.ts`).

The run fails if a shell crashes, shows no window or shows a window with nothing drawn. The stills are
the `shell-stills` artifact of the run. The script runs only on Linux, under `xvfb-run`, because its
windows are real.

`examples-web.yaml` builds the web apps on each pull request that changes the packages. The apps of the
size budget are not examples. They are in `size/` at the root.

Every web app is published beside the Storybook at
**https://winterop-com.github.io/sokkel-ui/examples/**, under the name of its folder. An index shows the
still, the name and the line of each app, and the packages that it installs.
`.github/workflows/pages.yaml` publishes the apps on every push to main. `make examples-site` builds the
same site into `examples-static/`. It runs `scripts/examples-site.ts`, whose `--shots` takes the stills
in Playwright's chromium.

The examples never stop the publication of Storybook. If the site fails to build, Storybook is published
without it, and the run fails on its last step. If chromium does not install, or a still cannot be
taken, the index shows the card without a still.

Every app builds with `base: './'`, so it runs under any path. The published examples share one origin,
and thus one `localStorage`. The look that you choose in one example applies to all of them. The data of
each example has its own prefix (`tidevann-demo:<example>:`). Thus the data of two examples cannot
clash, whatever the names of their collections are.

## Running one

From the repository root, every example has the same targets, as `make <example>-<target>`.
`make examples-list` shows their names:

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

Inside the folder of an example, the same targets run without the prefix: `make tauri`, `make web`.

Each target does only the work that is out of date:

- It builds the packages when a package source is newer than their last build (`make packages`).
  `make build` always builds them.
- It takes a new copy of the packages when they were rebuilt since the last copy.
- It builds the web app when a file is newer than its `dist/`. The file can be one of its own, one of
  `examples/shared` or one of that copy.

The shells use that build. Thus, when make runs Tauri, it drops `beforeDevCommand` and
`beforeBuildCommand`.

The Tauri shells share one Cargo target folder in every checkout and worktree,
`~/.cache/sokkel-ui/examples-cargo-target`. Thus Rust builds its crates once for all of them. If
`$XDG_CACHE_HOME` is set, the folder is under it. `CARGO_TARGET_DIR` overrides it. Builds in two
worktrees at the same time wait on Cargo's lock, and both write the binary of an example to the same
place. If you build the shells in one worktree beside another, set a separate `CARGO_TARGET_DIR` for it.

Tauri needs Rust. On Linux it also needs the system libraries that it lists (webkit2gtk 4.1 and others;
see the workflow). Electron fetches its binary in its `postinstall`.

Nothing needs Node: every script runs its tools under bun (`bun --bun tsc`, `vite`, `electron`,
`tauri`). Electron's main process runs on the Node built into Electron itself.

## How an example is built

- **The packages:** each `web/` installs the core package through `file:../../../packages/core`. Bun
  installs it as a copy, with its own dependencies in the `node_modules` of the app. After you rebuild
  the packages, run `bun install` again to refresh the copy.
    - An add-on is installed the same way (`file:../../../packages/charts`), with an `overrides` entry
      that points the core at the same folder. This is necessary because an add-on names the core as a
      `workspace:*` peer, which bun cannot find outside the workspace.
    - `app.css` imports the `styles.css` of the add-on after that of the core.
    - `styles.css` is Tailwind source, so the app runs Tailwind v4 through `@tailwindcss/vite`. Its
      `app.css` adds `examples/shared` as a source.
- **In CI:** `examples.yaml` and `examples-web.yaml` build each `web/` against the packed tarballs
  instead (`scripts/examples-packed.ts`). The script packs every package as a release does. It then
  points the `file:` references and `overrides` of each app at the tarballs. Thus an app is built from
  only what a package ships, as it would be from the registry. Do not commit the `package.json` files
  that the script changes. To put them back, run `git checkout examples`.
- **What they share:** `examples/shared/` is the local package `tidevann-shared`, installed the same
  way. It has these modules:
    - `tidevann-shared/backend`: typed collections kept in localStorage under the prefix of the example.
      It answers promises after a short delay, as a server would. `configureDemo({ app })` in the
      `main.tsx` of the example sets the prefix. It runs before the example's own modules load through
      `await import`. `useStored` keys take the same prefix, and `storageKey` gives it to any other key
      that the example keeps.
    - `tidevann-shared/frame`: `useFrame`, which gives the look, the window, the route, the themes that
      the example carries and the shared groups of the palette. One of these is Reset demo data, which
      asks before it runs. The route is the library's `useHashRoute`.
      `frame.rail` keeps whether the rail is collapsed, also after a reload. Spread it on the `Rail` and
      give `frame.rail.collapsed` to the `AccountMenu`.
    - `tidevann-shared/mark`: the Tidevann mark.
    - `tidevann-shared/vite`: `pagePolicyVite`, which sets the Content Security Policy of the page, and
      the mark as its icon, from `shared/favicon.svg`. Thus an example keeps no icon of its own.
- **Kept data:** the backend keeps a change in storage immediately, and only its answer waits. Thus a
  change made as the page closes is kept. A full quota refuses the change with an error. `useSaving` gives the
  state of the changes.
    - `version` in `configureDemo` names the shape of the kept data of the example. When a stored shape
      changes, raise `version`. The backend then drops the data kept under another version, and the
      example starts from its seed.
    - `onReset` adds a step of the example's own to Reset demo data, which also drops every `useStored`
      value.
- **Themes:** `web/src/themes.ts` lists the themes whose styles `app.css` imports. The example passes
  the list to `useFrame`. Its palette and Settings offer those themes (`frame.themes`) and no other.
- **Security:** the built page carries a Content Security Policy as a meta tag. It is the same in the
  browser and in both shells.
    - Scripts come only from the files of the app. `'unsafe-eval'` is only in an example that checks
      values against a schema (`pagePolicyVite({ generatedCode: true })`).
    - Tauri's own `csp` stays off. It would add nonces to the page, and those turn off the inline
      styles that the editors and maps write.
    - The `main.ts` of each Electron shell calls `keepToTheApp` from `examples/shared/electron.ts`. Only
      web and mail links leave for the system browser, and the window never navigates away from the app.
      The page may use only full screen and the clipboard.
- **The desktop frame:** inside a shell, the app passes `desktop` to `Shell`. The top strip is then the
  title bar of the window, with room for the macOS window buttons.
    - Electron uses `hiddenInset`. Tauri uses an overlay title bar with the title hidden.
    - In Tauri, `capabilities/default.json` lets the page drag, zoom and fill the window, because WebKit
      ignores the CSS drag region.
    - Both shells use `trafficLightPosition` to put the buttons on the middle of the strip. Electron
      takes `{ x: 12, y: 16 }` and Tauri `{ x: 12, y: 25 }`, because each reads the value its own way.
    - Electron's preload (`src/preload.ts`) tells the page when the window enters or leaves full screen.
      `useFrame` passes this on as `desktop.fullscreen`. Thus the room for the buttons goes away while
      macOS hides them.
- **Assets:** the web build uses relative asset paths, so the shells load it from a file URL.
- **The flight watch's live feed:** this is one of the two examples that may reach a public source, as
  `AGENTS.md` allows. The source is adsb.lol's readsb v2 API (`/v2/point/{lat}/{lon}/{radius}`). It is
  off by default, and the user chooses it in Settings › Source.
    - adsb.lol answers without CORS headers, so no page in a browser or in Tauri's webview can read it.
      The main process of the Electron shell fetches it (`tidevann:flights:point`), and the preload
      gives the JSON to the page.
    - The main process fetches only that endpoint, only for its own page, and never twice in ten
      seconds.
    - The web and Tauri builds offer only the simulation and say why.
    - While live is on, the foot strip and Settings show adsb.lol's attribution under the ODbL.
    - If a read fails, the simulation continues, and a banner says why.
- **The control site's live sources:** this is the other example that may reach public sources, as
  `AGENTS.md` allows, and the one that does so by default.
    - Its page asks a proxy of its own (`examples/control/web/server/proxy.ts`). `vite dev` and
      `vite preview` serve the proxy beside the page, and the main process of the Electron shell holds
      it.
    - The proxy is a fixed table of routes and never an open proxy. Each route has one upstream, a cache
      and a limit that keep to the terms of the source.
    - The AIS stream is a TCP connection. The proxy holds it and gives it to the page as events.
    - A statically hosted build and the Tauri shell have no proxy. There the page reads directly the few
      sources that allow it, and the other sources show their simulation.
    - The status of every source says whether it is live or simulated. The page shows the attribution of
      a source while it is live.
    - `examples/control/README.md` lists the routes, the limits and the licenses.
- **Maps in the dev server:** an example that draws maps adds `mapsVite()` from
  `@winterop-com/sokkel-ui-maps/vite` to the plugins in its `vite.config.ts`, as any app does. The
  prebundling of the dev server cannot load the `?worker&url` import of maplibre's worker in the maps
  package. The build needs nothing.

## Adding one

1. Copy the folder of an example and rename it.
2. Change the name in these files:
    - `web/index.html`, the two `package.json` files and `example.json`;
    - `electron/src/main.ts` (the title);
    - `tauri/src-tauri/Cargo.toml`;
    - `tauri.conf.json` (`productName`, `identifier` and the title of the window).
3. In `web/src/main.tsx`, give `configureDemo({ app })` the name of the new folder. This keeps its data
   apart from that of every other example.
4. In its `Makefile`, set a port of its own.

The backend refuses to read or write until `configureDemo` is called. Thus `main.tsx` imports the
example's own modules after that call with `await import`, never with a static import. The collections
of the example need no prefix of their own.

The root Makefile, the workflows and the examples site find the example by its folder. Without an
`example.json`, the index takes its name and line from the comment at the top of its `Makefile`.
