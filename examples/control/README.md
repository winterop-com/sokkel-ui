# Control site

Tidevann's control site shows live feeds from many places on one map and one status wall. It keeps
them in sync across windows. The feeds are earthquakes, disaster alerts, weather warnings, satellites,
the space station, aircraft, vessels and the health of a server. The site reads them from open public
sources where it can, and from the simulation everywhere else.

```sh
make control-dev        # the dev server on 4200, with the proxy, from the repository root
make control-web        # build and serve it on 4200, with the proxy
make control-electron   # the Electron shell, with the proxy in its main process
make control-tauri      # the Tauri shell, simulated where a source needs the proxy
```

## Views and sync

Three views read one state:

- **Wall** (`#/wall`): the map as a globe, a tile for every source, the counts and the alerts. Each
  tile shows the status of its source and the latency over the last reads. The wall has no rail and no
  top bar. Its camera moves from one region of interest to the next by itself.
- **Operator** (`#/operator`): the map with a layer for every source, the roster of tracks and the
  incidents. It also shows what is picked, the alerts to acknowledge, and the last hour to play back.
- **Sources** (`#/sources`): each source with the last results of its checks, its latency, its uptime,
  its changes of status, and its switches.

The engine (`createSourceEngine` from `@winterop-com/sokkel-ui-tracking/sources`) holds the state. Each
source is a plugin with its interval, its checks, its live read and its simulation. The engine does
this work:

- It reads the sources that are due.
- It judges each answer with the checks of the source.
- It holds a steady status with `createStatusMonitor`. A source is down after three failed reads in a
  row.
- It raises an alert when a status changes.

One window leads and the others follow (`web/src/store.ts`, on the rules in `web/src/sync.ts`).
Every window asks for the same Web Lock. The window that holds the lock runs the engine. It sends each
change over a `BroadcastChannel`, and sends only the data that changed. The other windows take this
data as the state of their own engine.

When the leader closes, the lock goes to the next window. That window continues from the state that it
already holds. If there are no Web Locks, the oldest window that sent a message in the last few seconds
leads.

- **Terms.** Each leadership has a term, which is one more than the last term that the window knows.
  Each snapshot has a place in the sequence that its leader sent. A window does not take a snapshot from
  a replaced leader, or one that comes late or twice. Thus a snapshot sent before a handoff cannot roll
  the state back after it. A new leader claims its term, waits a moment for the last snapshot of the old
  leader, and only then reads the sources.
- **Commands.** A command switches a source, reads one now, or gives a sign-in. A window sends a
  command until the leader acknowledges it, and sends it again when the leader changes. The command
  runs once. A command that a window sends while no window leads is not lost.
- **Visibility.** Every window says each second whether it is in sight. A browser slows the timers of a
  window that is out of sight. Thus a leader out of sight gives the lock to a window in sight, no matter
  when that window opened.
- **Shared choices.** These are what is picked, which alerts are acknowledged and the position of the
  playback. The window that changes one of them sends it. The later change wins. If two windows make a
  change at the same time, the same change wins in every window. Thus all windows end on one value.

"Open wall in new window" opens a second window in the Electron shell and a tab in a browser. If you
type a sign-in for the checks of the server in Settings, the page sends it to the window that leads.
That window holds it only in its memory. When that window closes, the sign-in is gone.

## Where the data comes from

Every source has a simulated twin. When the page cannot read a source, it uses the simulation. This
example is the second exception that `AGENTS.md` allows to the simulated backend, after the flight
watch: it may read the public sources below. No story and no test reaches them.

| Feed            | Source                                                           | A page could read it directly                                 | Here     |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- | -------- |
| Earthquakes     | USGS earthquake feed, magnitude 2.5 and up, the last day         | Yes: any origin                                               | Proxied  |
| Disaster alerts | GDACS event list                                                 | Yes: any origin                                               | Proxied  |
| Warnings        | MET Norway MetAlerts                                             | Yes, but its terms ask for a server of the app's own          | Proxied  |
| Satellites      | CelesTrak GP elements, the stations group, as CSV                | Yes, but one download per update for a whole address          | Proxied  |
| Space station   | wheretheiss.at                                                   | Yes: any origin                                               | Proxied  |
| Aircraft        | adsb.lol, the readsb v2 point query                              | No: it sends no CORS header                                   | Proxied  |
| Vessels         | Norwegian Coastal Administration AIS, a TCP stream of NMEA lines | No: a page cannot open a TCP connection                       | Streamed |
| Server health   | the health-checked server, on an allow-listed host               | Through the proxy only, which reaches the allowed hosts alone | Proxied  |

The proxy also reads the sources that a page could read directly. Thus every window and every reload
shares one cache, and no source gets more requests than it allows.

## The proxy

`web/server/proxy.ts` is plain Node with no dependencies. The dev and preview servers serve it under
`proxy/` (`web/server/vite-proxy.ts`). The Electron shell runs it in its main process and gives it to
the page through its preload (`window.tidevannControl`).

It is never an open proxy:

- It serves a fixed table of named routes. Each route has a cache and a limit of its own.
- The upstream address of a route is fixed, or built from checked numbers, or on an allow-listed host.
- It answers only its own page. The servers refuse a request from another origin and send no CORS
  headers. The Electron shell answers only messages from the app's own file.
- The proxy itself follows a redirect from a source, three at most inside the one time limit. It
  follows a redirect only to an https address on one of its fixed hosts, and refuses any other.
- The AIS stream drops the data that a slow page cannot take, and never queues it. It closes a page
  that takes nothing for a minute.

| Route        | Upstream                                                            | Cache                                              | Limit                                                            |
| ------------ | ------------------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| `quakes`     | `earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson` | 60 seconds                                         | One request in 60 seconds                                        |
| `disasters`  | `www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP`         | 5 minutes                                          | One request in 5 minutes                                         |
| `warnings`   | `api.met.no/weatherapi/metalerts/2.0/current.json?lang=en`          | Until the answer's `Expires`, 2 minutes least      | Never before `Expires`; asks with `If-Modified-Since`            |
| `satellites` | `celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=csv`     | 2 hours                                            | One download in 2 hours; 15 minutes off after any answer but 200 |
| `station`    | `api.wheretheiss.at/v1/satellites/25544`                            | 5 seconds                                          | One request in 5 seconds                                         |
| `flights`    | `api.adsb.lol/v2/point/{lat}/{lon}/{radius}`                        | 60 seconds for each point and radius               | One request in 60 seconds over all points; 480 in any 24 hours   |
| `server`     | An https address on `play.dhis2.org` or `play.im.dhis2.org`         | 20 seconds for each address, none with credentials | Two requests a second                                            |

- Every request names the proxy in `User-Agent` and stops after 15 seconds without an answer. The
  proxy refuses an answer over 8 MB.
- Every answer says where it came from:
    - `x-proxy-cache`: `hit` or `miss`.
    - `x-proxy-age`: the seconds since the source answered.
    - `x-proxy-latency`: the milliseconds that the source took.
    - `x-proxy-remaining`, on `flights` only: the part of the day's budget that is left.
- If a source fails and the proxy has an earlier answer, it serves that answer and gives the reason in
  `x-proxy-stale`. If it has no earlier answer, it answers with the status of the source and
  `{ "error": "..." }`. If it could not reach the source, the status is 502.
- If a limit refuses a request and the proxy has no earlier answer, it answers 429 and says when to try
  again.
- `flights` takes `lat` (-90 to 90), `lon` (-180 to 180) and `radius` (1 to 250 nautical miles) as
  plain numbers. It rounds `lat` and `lon` to two decimals and `radius` to a whole number. It answers
  400 for anything else.
- `server` takes `url`, and answers 400 unless it is https on an allow-listed host. From the page it
  passes on only `Accept`, `X-Requested-With` and `Authorization`. It never follows a redirect: a 3xx
  answer comes back with its status and its `location`. The page then asks again with the new address,
  which must pass the same check.

The dev and preview servers answer `GET proxy/status` (the route names), `GET proxy/<route>` and
`GET proxy/vessels`. They answer 405 to every method except `GET`.

## The AIS stream

The Norwegian Coastal Administration sends its AIS data as NMEA lines on a TCP connection
(`153.44.253.27:5631`), with no key and no registration.

- **Connection.** The proxy opens one connection when the first listener arrives, for any number of
  windows. It says when the connection opens and closes. It closes the connection 10 seconds after the
  last listener leaves.
- **Data.** The proxy sends the lines on as it received them, in one batch each second of at most 2000
  lines. The page decodes the lines with `createAisDecoder` from the tracking add-on.
- **Failure.** While there is a listener, the proxy reconnects after 5 seconds. It doubles this time
  after each failure, up to 60 seconds.

The servers send the stream as server-sent events on `proxy/vessels`. The Electron shell sends it
over its preload.

## Without the proxy

The Tauri shell has no proxy. A build hosted as static files, such as the published examples site, also
has none. There the page gets no answer from `proxy/status`, and every source that needs the proxy runs
on its simulation.

## Credentials

By default, the server health check takes no credentials: it reads only what the server answers to
anyone. The page keeps credentials that you type in Settings only in memory, never in storage. It sends
them only through the proxy, and only to the allow-listed hosts. The proxy does not keep the answer to
a request that had credentials.

## Licenses and credit

- **USGS earthquake feeds**: public domain in the United States. Credit the U.S. Geological Survey.
- **GDACS**: CC BY 4.0. Credit GDACS and say what was changed. Its alerts are only an indication: never
  make a decision from them alone.
- **MET Norway MetAlerts**: NLOD 2.0 and CC BY 4.0. Credit "Data from MET Norway".
- **CelesTrak**: no license stated. Credit CelesTrak.
- **wheretheiss.at**: no license stated.
- **adsb.lol**: ODbL 1.0.
- **Norwegian Coastal Administration AIS**: NLOD. It covers vessels in Norway's economic zone and off
  Svalbard and Jan Mayen. It leaves out fishing vessels under 15 m and leisure craft under 45 m.
