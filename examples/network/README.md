# Network watch

Tidevann's network watch shows every connection in and out of a machine. A map links home to each
remote host, and a live table lists the connections. Charts show them over time, with a timeline to
look back. Alerts wait for a user to acknowledge them.

It is the model for an app that watches the traffic of its own machine. It is built from these parts of
the library:

- `createFlowTracker` and `flowTracks` from `@winterop-com/sokkel-ui-tracking/network`;
- `LinkLayer`, `TrackLayer` and the map tools from the maps package;
- `DataTable`, `PlaybackTimeline` and `Freshness`;
- `TimeSeriesPanel` from the charts package.

```sh
make network-web        # build and serve it on 4199, from the repository root
make network-electron   # the Electron shell, which can also read this machine
make network-tauri      # the Tauri shell, simulated only
```

## Pages

- **Map**: this machine at home (Settings › Watch › Home), each located remote host, and a link to it.
  The color shows the state of its connections, or the process that moves the most data with it. Pick a
  host or a link to show its connections in the side panel.
- **Connections**: every connection, live. The columns are process, pid, protocol, both ends, place,
  state, bytes in and out, and rate. You can search, sort, and group by process or by remote host.
- **Traffic**: bytes a second in and out, for the whole machine and by process, over the last 1, 5 or
  15 minutes. It also shows the processes at the time shown.
- **Alerts**: a process that sends out for the first time, a country reached for the first time, and a
  process over its receive or send limit. You can acknowledge alerts one at a time, by selection or
  all at once. You can also reopen, delete and clear them.
- **Settings**:
    - Watch.
    - Alerts: on and off, the limits, and a control to forget what is known.
    - Appearance: the themes, darkroom among them.
    - Data: the source, the lookup in use, and the attribution.

The timeline at the foot of Map, Connections and Traffic takes all three back over the last fifteen
minutes and plays them forward.

## Where the data comes from

**Simulated** (the default, everywhere): six processes (browser, mail, sync, updater, backup and
shell) open and close connections. Each has its own pace and realistic rates. The updater downloads in
bursts, and the backup uploads in bursts. One minute after the page opens, a process that the machine
has not run before (nightly-export) starts. Each of its runs goes to a host in another far country.
When the page opens, it already has fifteen minutes of history.

**This machine** (the Electron shell only, off by default, Settings › Data › Source): the main
process runs `lsof -i -n -P +c 0 -F pcPnT` on an interval of 2, 5 or 10 seconds. If there is no lsof,
it runs `netstat -an`. It runs a fixed command and arguments through `execFile`, never a shell. The
main process then does these steps:

1. It parses the output into `ConnectionRecord`, a type of the tracking package.
2. If the GeoLite2 file is there, it uses the file to place each remote end.
3. It sends the records to the page through `tidevannNetwork`, the bridge of the preload.

Neither tool counts bytes. Thus the watch shows only connections and states, and says that rates are
unavailable. It charts connections in place of rates, and raises no spikes. Without root, lsof lists
only the processes of the current user.

## Locations: GeoLite2

When this machine has MaxMind's GeoLite2 City, the simulation draws seeded public addresses and
GeoLite2 places them. The Electron shell also places the real connections of this machine with it.
Without the file (CI, other machines), a built-in lookup places the documentation networks in plain
cities, and the app works the same. These networks are 203.0.113.0/24, 198.51.100.0/24, 192.0.2.0/24
and 2001:db8::/32. Settings › Data says which lookup is in use.

Never commit the file: its license does not allow you to redistribute it, and it is updated twice a
week. `scripts/geolite.sh` downloads it into `geolite/`, which git ignores. The script reads the license
key at run time from 1Password, through a reference that you give it. It never writes the key to disk,
prints it or puts it on a command line.

```sh
cd examples/network
MAXMIND_LICENSE_REF='op://<vault>/<item>/<license key field>' make geolite
# With the account id too, for MaxMind's newer download:
MAXMIND_LICENSE_REF='op://<vault>/<item>/<license key field>' MAXMIND_ACCOUNT_REF='op://<vault>/<item>/<account id field>' make geolite
```

To refresh the file, run the script again. A running server or shell uses the new file when it arrives.

The page never holds the file. `mmdb-lib`, a dependency of this example only, reads it in Node. Two
things read it this way:

- the dev and preview servers (`server/vite-geolite.ts`), which answer `geolite/status` and
  `geolite/locate`;
- the main process of the Electron shell.

If you open the built page in another place, such as the Tauri shell or the published examples site, it
uses the built-in lookup. `TIDEVANN_GEOLITE` gives the Electron shell the path of a file in another
location.

Every location is approximate, to the city at best. A host in the cloud shows where its data center is.
This product includes GeoLite2 data created by MaxMind, available from https://www.maxmind.com.
