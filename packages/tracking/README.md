# @winterop-com/sokkel-ui-tracking

A domain add-on of sokkel-ui for map tracking consoles. It covers:

- things that move: vessels, aircraft, satellites, vehicles;
- things that happen: earthquakes, disasters, weather warnings;
- network flows, and the health of servers.

It is data only and UI only. It draws nothing and needs no plugin, it never calls a server, and it ships
no database. The app fetches the data. This package turns that data into tracks, incidents and statuses.

```
bun add @winterop-com/sokkel-ui @winterop-com/sokkel-ui-tracking
```

## Tracks

Every reader gives one plain, serializable shape, `Track` (`/track`). Thus a map layer, a list and a
filter take any feed in the same way. Units are SI: meters, meters per second, degrees from true north
and milliseconds since the epoch.

```ts
interface Track {
    id: string
    lon: number
    lat: number
    heading?: number
    speed?: number
    altitude?: number
    affiliation: 'friend' | 'hostile' | 'neutral' | 'unknown' | 'pending'
    kind: 'vessel' | 'aircraft' | 'satellite' | 'vehicle' | 'sensor' | 'other'
    label?: string
    trail?: [number, number][] // lon, lat, oldest first
    updatedAt?: number
    source?: string
    properties?: Record<string, string | number | boolean | null>
}
```

Each reader takes a `classify(track)`, which gives a track its affiliation. Without `classify`, or when
it gives no affiliation, a track is `unknown`.

## Modules

| Module         | Holds                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/track`       | `Track` and its types, `TRACK_AFFILIATIONS`, `TRACK_KINDS`, `KNOT` and `FOOT`                                                                                                                                                                                                                                                               |
| `/adsb`        | `parseReadsb` (readsb's JSON and the v2 APIs on it: `/v2/point`, `/v2/hex`), `parseOpenSky` (`/api/states/all`) and `parseFlights`, which tells them apart; `altitudeBand` and `verticalTrend`                                                                                                                                              |
| `/ais`         | `createAisDecoder`, which reads `VDM` and `VDO` lines of any talker (`!AIVDM`, `!BSVDM`) into vessel tracks with a registry by MMSI; the functions that it uses: `parseAisSentence`, `decodeAisPayload` and `aisChecksum`                                                                                                                   |
| `/geo`         | `distance`, `bearing` and `destination` on a great circle; `toUtm`, `fromUtm`, `formatUtm`, `utmZone` and `latitudeBand`; `toMgrs` and `parseMgrs`                                                                                                                                                                                          |
| `/network`     | `createFlowTracker`, which gathers connection records by remote host and by process, or lists each, with byte rates over a window; `flowTracks`, the located hosts as tracks and links from home; `addressScope` and the address checks                                                                                                     |
| `/affiliation` | `TRACKING_WORDS` and `TRACKING_PART`, `AFFILIATION_ORDER`, `compareAffiliation`, `sortByAffiliation`, `groupByAffiliation` and `AFFILIATION_TOKENS`                                                                                                                                                                                         |
| `/orbits`      | `parseOmm` and `parseOmmCsv`, which read satellites from OMM in JSON and in CSV; `satellitePosition` and `satelliteTracks`, which place them at any time with SGP4; `groundTrack`, `splitAtAntimeridian`, `footprint` and `horizonRange`; `parseStationPosition` for the space station's position services                                  |
| `/events`      | `Incident` and its types; `parseUsgsQuakes`, `parseGdacs` and `parseMetAlerts`; `incidentZones`, `incidentsAt` and `cancelledMetAlerts`; `quakeSeverity`, `areaMiddle`, `compareSeverity`, `atLeast`, `SEVERITY_ORDER`, and `INCIDENT_WORDS` and `INCIDENT_PART`                                                                            |
| `/checks`      | `Check` and its types; `evaluateCheck`, `checkUrl`, `readPath` and `statusPasses`; `createStatusMonitor`, `combineResults` and `worstStatus`; `httpCheck` and `HTTP_KIND`; `CHECK_WORDS` and `CHECK_PART`                                                                                                                                   |
| `/sources`     | `Source` and its types; `createSourceEngine`. The engine reads each source when it is due and judges it with its checks. It holds the status, raises an alert when the status changes, and gives its state to another window                                                                                                                |
| `/simulate`    | Simulated feeds for an example, a story or a test, each from a seed and a moment: `simulateFlights`, `simulateAis` and `simulateCoast`, `createNetworkSimulation`, `simulateQuakes`, `simulateDisasters` and `simulateWarnings`, `simulateOmmCsv` and `simulateStation`, `simulateAnswer`, and `createSimClock`, the clock they are read at |

## Sources and their engine

```ts
import { createSourceEngine, type Source } from '@winterop-com/sokkel-ui-tracking/sources'

const quakes: Source = {
    id: 'quakes',
    label: 'Earthquakes',
    kind: 'incidents',
    interval: 60_000,
    checks: [{ id: 'answers', label: 'Feed answers', path: '', expect: { status: 200 }, latency: { degraded: 3000 } }],
    read: async ({ at }) => {
        const started = performance.now()
        const answer = await fetch(url)
        const feed = await answer.json()
        return { responses: { answers: { at, status: answer.status, latency: performance.now() - started } }, data: parseUsgsQuakes(feed) }
    },
    simulate: ({ at }) => ({ responses: { answers: { at, status: 200, latency: 200 } }, data: parseUsgsQuakes(simulateQuakes(at)) }),
}

const engine = createSourceEngine({ sources: [quakes] })
setInterval(() => engine.poll(Date.now(), { hidden: document.hidden }), 1000)
engine.subscribe(() => draw(engine.state(), engine.data('quakes')))
```

A source is a plugin. It says what the source is called, how often to read it, and the checks that its
answers must pass. It also says how to read the source live, and what replaces it when a read fails.

The engine holds no timer and asks no server. The app calls `poll`, which reads each source that is due
through its own `read`. The checks of the source judge the answers of each read. The worst result is one
observation for the status monitor of the source. The engine keeps a change of status in the
`transitions` of the source. It also raises the change once as an alert, newest first in
`state().alerts`.

If a live read comes back `down`, the source shows its simulation (`mode: 'simulated'`,
`fallback: true`) until a later read is better.

- `setEnabled` switches a source off and on.
- `setLive` switches a source between its live read and only its simulation.
- `refresh` reads a source now.

Everything that the engine holds is plain data. `snapshot()` gives the state and the data of every
source. If you give it the versions that a reader holds, it gives only what changed. `adopt` takes a
snapshot as the engine's own, monitors included. Thus one window can read the sources, and other windows
can follow it and take over.

## Flights

```ts
import { parseFlights } from '@winterop-com/sokkel-ui-tracking/adsb'

const aircraft = parseFlights(await (await fetch(url)).json(), {
    classify: (track) => (String(track.properties?.callsign).startsWith('TDV') ? 'friend' : undefined),
})
```

The reader converts knots, feet and feet per minute to SI. It skips an aircraft without a position.

## Vessels

```ts
import { createAisDecoder } from '@winterop-com/sokkel-ui-tracking/ais'

const decoder = createAisDecoder({ trail: 20 })
socket.onmessage = (event) => update(decoder.push(event.data))
```

`push` takes one line or many, and gives the tracks that they changed. The decoder does this work:

- It checks each checksum and joins the parts of multi-sentence messages.
- It reads position reports (types 1, 2, 3 and 18) and static data (types 5 and 24). Thus a name sent in
  a static report labels the later positions of the vessel.
- It takes a sentence from any talker: a receiver on board (`!AIVDM`) or a base station on shore
  (`!BSVDM`, `!ABVDM`).
- It skips a tag block before a sentence. Thus it can read the feed of a coastal network line by line.

## Network connections

```ts
import { createFlowTracker, flowTracks } from '@winterop-com/sokkel-ui-tracking/network'

const tracker = createFlowTracker({ window: 10_000, locate: (address) => lookup.get(address) })
tracker.add(records)
const { tracks, links } = flowTracks(tracker.byRemote(), { home: [10.75, 59.91] })
```

`byConnection` lists each connection on its own, for a table of every connection. It gives the process,
the pid, both ends and the latest state. It also gives the bytes that the connection moved in the window
and since its first record, and their rates. Its `metered` says whether the records had byte counts at
all. A host read through `lsof` or `netstat` gives none.

`locate` is the app's own lookup of where an address is. The tracker never locates loopback, private,
link-local, multicast and unspecified addresses. By default, byte counts are the running totals of each
connection. With `counters: 'delta'`, they are the bytes since its last record.

## Simulated feeds

`/simulate` gives a console data to read where there is no live feed: an example, a story, a test or a
demo. A seed and a simulated moment set the content of each feed. Each feed has the shape of its real
feed, so it goes through the same readers. If you play a moment back, the picture is the same as it was
live.

```ts
import { parseReadsb } from '@winterop-com/sokkel-ui-tracking/adsb'
import { createSimClock, simulateCoast, simulateFlights } from '@winterop-com/sokkel-ui-tracking/simulate'

const clock = createSimClock({ start: Date.parse('2026-11-20T14:30:00Z'), speed: 30 })
clock.subscribe(() => {
    const aircraft = parseReadsb(simulateFlights(clock.get()))
    const { tracks } = simulateCoast(1, clock.get())
})
```

- **Flights.** `simulateFlights(at, { seed })` is a timetable between real cities round southern Norway
  and the North Sea. It has the form in which readsb's v2 API answers `/v2/point`. Each flight rolls
  out, climbs, cruises, descends and rolls in, and three light aircraft fly circuits.
    - `flightsAt` gives the same aircraft before the feed rounds them, with the cities and phase of each.
    - `flightRoute(callsign)` gives the cities that a callsign flies between.
    - `flightTrails(at, { minutes })` gives where each aircraft was over the minutes before.
- **Vessels.** `simulateCoast(seed, at, judgments)` is the picture of a coast with three harbors. The
  regular traffic follows its routes. Passing contacts appear, are classified, become silent (stale,
  then lost) and go.
    - The vessels are written as real AIS sentences, and `createAisDecoder` decodes them.
      `simulateAis(seed, at)` writes them, or `encodeAisPosition` and `encodeAisStatic` for one report.
    - The aircraft are written as a readsb answer. The radars do not move.
    - `coastEvents` lists what happened over a period, and `coastActivity` says how busy it was.
    - `coastContact`, `coastContacts` and `findCoastContact` give the contacts themselves.
- **Network.** `createNetworkSimulation({ seed, hosts, newcomerAt })` is a machine of six processes that
  open and close connections.
    - `tick(at)` moves the machine on by a second. It gives the connection table as `ConnectionRecord`s
      with running byte totals, for `createFlowTracker`.
    - `simulateNetwork` gives the tables of a whole period at once.
    - `networkHosts()` gives the hosts that the machine reaches. Their addresses are only on the
      documentation networks. `networkPlace(address)` places each in a plain city.
- **The clock.** `createSimClock({ start, speed })` is at `start` and plays on at `speed` times real
  time. It moves in whole ticks, a second apart unless `tick` sets another interval.
    - `pause`, `play`, `seek` and `setSpeed` hold the clock, start it, move it and change its speed.
    - `get` and `subscribe` make it a store that a component reads.

The flights and the coast are pure functions of the seed and the moment. The simulated machine moves on
one second at a time. Two machines made from the same options do the same from their start.

## Grid references

```ts
import { parseMgrs, toMgrs, toUtm } from '@winterop-com/sokkel-ui-tracking/geo'

toMgrs([10.7522, 59.9139]) // '32V NM 97979 43118'
parseMgrs('32VNM9797943118') // the square's south-west corner, [lon, lat]
toUtm([5.3221, 60.3913]) // zone 32, by the exception over western Norway
```

UTM and MGRS cover 80°S to 84°N on WGS84. Zone 32V is wider over western Norway, and so are the zones
31X, 33X, 35X and 37X over Svalbard.

## Affiliations

`TRACKING_WORDS` gives the affiliations and kinds in English. An app translates them by their message
ids (`tracking.affiliations.hostile`, `tracking.kinds.vessel`), which `messages/en.json` lists.
`AFFILIATION_ORDER` groups tracks, the most urgent first: hostile, unknown, pending, neutral, friend.
`AFFILIATION_TOKENS` names the color token that a theme paints each affiliation with (`track-friend`).

## Satellites

```ts
import { footprint, groundTrack, parseOmmCsv, satelliteTracks } from '@winterop-com/sokkel-ui-tracking/orbits'

const satellites = parseOmmCsv(await (await fetch(url)).text()) // once: the elements hold for days
const tracks = satelliteTracks(satellites, clock) // every tick, for any time
const circles = tracks.flatMap((track) => footprint(track) ?? [])
const { past, future } = groundTrack(satellites[0], clock)
```

`parseOmm` reads the mean elements that CelesTrak and Space-Track publish as OMM in JSON. It takes them
as numbers or as text. `parseOmmCsv` reads the same elements in CSV. CelesTrak asks its readers to take
CSV, because it is a third of the size.

A `Satellite` is a plain record, so it survives JSON. It holds its catalog number as `id`, its name, the
epoch of its elements, its period and its inclination. SGP4 (satellite.js) places it at any time from
its elements. Thus every reader of one clock agrees on where it is. If SGP4 cannot place a satellite,
such as one whose orbit has decayed, the reader skips it.

The track of a satellite has kind `satellite`. Its position is the point under the satellite, and its
altitude is the height over the WGS84 ellipsoid. Its `heading` and `speed` are those of that point over
the ground. The speed along the orbit is `properties.velocity`. The other properties are the catalog
number, designator, period, inclination and the epoch of its elements. A position far from that epoch is
less accurate: with elements a week old, a satellite in low orbit is kilometers off.

`groundTrack` gives the path that the point draws. By default this is one revolution behind and one
ahead (`before`, `after` and `step` in milliseconds). It gives the path as lines, split where they cross
the antimeridian. Thus a map never draws a line back across the world. `splitAtAntimeridian` does the
same for any path.

`footprint` gives the circle from which a satellite is in view, as a position and a range in meters. A
coverage layer draws it as a full cone. `elevation` makes the circle smaller: inside it, the satellite
is at least that many degrees over the horizon.

`parseStationPosition` reads the position of the International Space Station from wheretheiss.at or Open
Notify into the same track. It is for an app that asks a service and does not calculate the position.

satellite.js is the only dependency of this package, under the MIT license. It reaches only an app that
imports `/orbits`: about 10 kB gzipped. The package stays on version 6. Version 7 adds a WebAssembly
propagator, and a Vite build refuses its worker unless the app sets `worker.format` to `es`.

## Incidents

```ts
import { incidentsAt, incidentZones, parseGdacs, parseMetAlerts, parseUsgsQuakes } from '@winterop-com/sokkel-ui-tracking/events'

const incidents = [...parseUsgsQuakes(quakes), ...parseGdacs(disasters), ...parseMetAlerts(warnings)]
const now = incidentsAt(incidents, clock, 86_400_000) // what holds at the clock's time; a quake for a day
const zones = incidentZones(now) // the warned areas, for a zone layer
```

An `Incident` is a thing that happens at a place and a time. A track is a thing that moves.

```ts
interface Incident {
    id: string
    lon: number
    lat: number
    at: number // when it happened or takes effect
    until?: number // when it ends, for one that lasts
    kind: 'earthquake' | 'tsunami' | 'cyclone' | 'flood' | 'volcano' | 'drought' | 'wildfire' | 'weather' | 'other'
    severity: 'minor' | 'moderate' | 'severe' | 'extreme' | 'unknown'
    magnitude?: number // an earthquake's
    label: string
    url?: string
    area?: Polygon | MultiPolygon // as GeoJSON holds one
    updatedAt?: number
    source?: string
    properties?: Record<string, string | number | boolean | null>
}
```

Severity is on the CAP scale. The colors of every feed convert to it in the same way: green is `minor`,
yellow `moderate`, orange `severe` and red `extreme`.

- `parseUsgsQuakes` reads a USGS summary feed. If the USGS gave a PAGER alert level, a quake takes that
  level. If not, it takes the `quakeSeverity` of its magnitude: `minor` below 5, `moderate` below 6,
  `severe` below 7, `extreme` from 7. Its depth is `properties.depth`, in meters.
- `parseGdacs` reads a GDACS event list. The event type gives the kind, and the alert level gives the
  severity. The event's own measure (the wind of a cyclone, the area of a drought) is
  `properties.measure` with its `unit`. The reader reads dates as UTC.
- `parseMetAlerts` reads MET Norway's weather warnings. Each is of kind `weather`, and
  `properties.event` says what it warns of. It applies from `at` until `until`. It carries the warned
  area as `area`, and its position is the middle of that area.
    - The reader leaves out a warning that is not `Actual`, such as a test. It also leaves out a
      cancellation, with every warning in the feed that the cancellation references.
    - `cancelledMetAlerts` gives those ids, for an app that kept warnings from an earlier answer.
    - The feed also lists warnings that have not started. `incidentsAt` leaves these out until they
      start.

`incidentZones` gives every incident with an area as `{ id, area, label, kind, severity }`. A zone layer
draws this shape after the app gives each a tone for its severity. `INCIDENT_WORDS` gives the kinds and
severities in English (message ids `incident.kinds.*` and `incident.severities.*`).

## Health checks

```ts
import { checkUrl, combineResults, createStatusMonitor, evaluateCheck, HTTP_KIND } from '@winterop-com/sokkel-ui-tracking/checks'

const checks = HTTP_KIND.checks()
const monitor = createStatusMonitor({ failures: 3, window: 3_600_000 })

const results = await Promise.all(
    checks.map(async (check) => {
        const at = Date.now()
        const response = await fetch(checkUrl(server.url, check)).catch(() => undefined)
        return evaluateCheck(check, { at, status: response?.status, body: await response?.text(), latency: Date.now() - at })
    }),
)
const change = monitor.push(combineResults(results)!)
if (change) notify(`${server.label} is ${change.to}`)
const { status, uptime, latency } = monitor.summary()
```

A check is a plain object. It has these parts:

- `path`: what to request under the base URL of a server.
- `expect`: what the answer must have.
    - `status`: one status or a range.
    - `body`: text that the body must contain.
    - `json`: values that the JSON must contain, each by a path such as `database.connected` or
      `services[0].state`. The check can need an equal value, a pattern or only the presence of the value.
- `latency`: how to judge the time. `degraded` and `down` are limits in milliseconds. An answer slower than
  a limit gets that status.
- `capture`: the names of values to read from the JSON body and show, such as a version.

The app does the request with its own credentials. Where the browser is not allowed to ask, the app
uses its own server. It then gives the answer to `evaluateCheck`, which says `up`, `degraded` or `down`.
The result has the reason as data (`unreachable`, `status`, `body`, `json`, `latency`). It also has what
was expected and what came.

`createStatusMonitor` holds a status steady:

- It becomes `down` after `failures` observations in a row that were down (3 by default).
- It becomes `degraded` after the same number in a row that were not up.
- It improves after `recoveries` in a row that were better (1 by default).

`push` gives a change only when the status changes, and that is when to raise an alert. `summary` gives
the uptime and the latency over the `window`. The uptime is the share of observations that were not
down. The latency is the mean, median, 95th percentile, least and greatest.

`state()` is plain data to
keep, and `initial` starts a monitor from it again. One round of the checks of a server is one
observation: `combineResults` takes the worst status and the slowest answer.

A kind names the checks that a kind of server takes. `HTTP_KIND` is any server that answers over HTTP.
It has one check of the base URL: up on a status from 200 to 399, degraded after one second and down
after ten. `httpCheck` builds one for a path. A domain add-on gives its own kind in the same shape, as
`@winterop-com/sokkel-ui-dhis2/checks` does. `CHECK_WORDS` gives the statuses and the reasons in English
(message ids `check.statuses.*` and `check.reasons.*`).

## Live sources

This table shows what a page can fetch from each public source that these modules read. It was measured
on 20 November 2026 with a request from another origin. If a source sends no
`Access-Control-Allow-Origin`, the app's own server or desktop shell must fetch it.

| Source                                                                                                                                 | Read with                 | From a page                                                                                                                                                                                  | Key                                                     | Limits                                                                                                                                                                                                                                                                                | License and credit                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| USGS earthquake feeds, `earthquake.usgs.gov/earthquakes/feed/v1.0/summary/{all,1.0,2.5,4.5,significant}_{hour,day,week,month}.geojson` | `parseUsgsQuakes`         | Yes: any origin                                                                                                                                                                              | None                                                    | None stated; rebuilt every minute and cached for 60 seconds                                                                                                                                                                                                                           | Public domain in the United States; credit the U.S. Geological Survey                                                                                                                                      |
| GDACS event lists, `www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ,TC,FL,VO,DR,WF` and `EVENTS4APP`                | `parseGdacs`              | Yes: any origin. Its RSS feed (`/xml/rss.xml`) sends no such header                                                                                                                          | None                                                    | None stated                                                                                                                                                                                                                                                                           | CC BY 4.0, by the European Commission's notice that the site points to. Credit GDACS and say what was changed. Its terms say that the alerts are only an indication: never make a decision from them alone |
| MET Norway MetAlerts, `api.met.no/weatherapi/metalerts/2.0/current.json` (`?lang=en`)                                                  | `parseMetAlerts`          | Yes: any origin, `GET` with no headers of the app's own. Its terms still ask browsers to go through the app's own server. A low-volume site may ask directly, and its `Origin` identifies it | None; a server-side client names itself in `User-Agent` | 20 requests a second for the whole app; never before `Expires` (two minutes), and with `If-Modified-Since`                                                                                                                                                                            | NLOD 2.0 and CC BY 4.0; credit "Data from MET Norway"                                                                                                                                                      |
| CelesTrak GP data, `celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=csv` (or `json`)                                         | `parseOmmCsv`, `parseOmm` | Yes: any origin. On the day of the measurement it accepted no connection for an hour and a half, and then answered                                                                           | None                                                    | Its usage policy: one download of a set for each update, every two hours. Take CSV rather than JSON. Stop at any answer but 200, for 15 minutes at a 500 or 503. It blocks an address that continues to ask. Many readers behind one address go through a caching server of their own | None stated; credit CelesTrak                                                                                                                                                                              |
| wheretheiss.at, `api.wheretheiss.at/v1/satellites/25544`                                                                               | `parseStationPosition`    | Yes: any origin                                                                                                                                                                              | None                                                    | About one request a second; its headers said 350 in five minutes                                                                                                                                                                                                                      | None stated                                                                                                                                                                                                |
| Open Notify, `api.open-notify.org/iss-now.json`                                                                                        | `parseStationPosition`    | Only from a page served over HTTP: it allows any origin but answers on port 80 alone                                                                                                         | None                                                    | About one request in five seconds                                                                                                                                                                                                                                                     | None stated                                                                                                                                                                                                |
| Norwegian Coastal Administration AIS, TCP `153.44.253.27:5631`                                                                         | `createAisDecoder`        | No: a raw TCP stream of NMEA lines, for Node or a desktop shell. Its lines are `!BSVDM` after a tag block, which the decoder reads                                                           | None, and no registration                               | None stated                                                                                                                                                                                                                                                                           | NLOD. It covers vessels in Norway's economic zone and off Svalbard and Jan Mayen. It leaves out fishing vessels under 15 m and leisure craft under 45 m                                                    |
| adsb.lol, `api.adsb.lol/v2/point/{lat}/{lon}/{nm}`                                                                                     | `parseReadsb`             | No: no header                                                                                                                                                                                | None; a key raises the limit                            | 500 requests a day for an address without a key                                                                                                                                                                                                                                       | ODbL 1.0                                                                                                                                                                                                   |
| adsb.fi, `opendata.adsb.fi/api/v2/lat/{lat}/lon/{lon}/dist/{nm}` (its notes move this to `/api/v3/`)                                   | `parseReadsb`             | No: no header                                                                                                                                                                                | None                                                    | One request a second                                                                                                                                                                                                                                                                  | Personal, non-commercial use; cite adsb.fi with a link                                                                                                                                                     |
| airplanes.live, `api.airplanes.live/v2/point/{lat}/{lon}/{nm}`                                                                         | `parseReadsb`             | No: it answered 403, asking for a description of the project by mail first                                                                                                                   | Permission                                              | Not read                                                                                                                                                                                                                                                                              | Not read                                                                                                                                                                                                   |
| OpenSky, `opensky-network.org/api/states/all`                                                                                          | `parseOpenSky`            | No: it allows its own origin alone                                                                                                                                                           | None for 400 credits a day; an account for more         | 400 credits a day without an account, in steps of 10 seconds                                                                                                                                                                                                                          | Its terms page refused the request; read them before use                                                                                                                                                   |

Thus:

- A page may ask the USGS, GDACS, CelesTrak and wheretheiss.at itself.
- MetAlerts allows this too, but asks for a server of the app's own.
- Open Notify, the AIS stream and every flight service need that server.

The elements of CelesTrak change every two hours and are good for every reader for days. A page keeps
the copy that it fetched until the next update. An app with many readers behind one address fetches the
elements once on its own server, and gives every page the same copy.
