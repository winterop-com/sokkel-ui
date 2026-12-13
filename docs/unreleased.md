# Unreleased

What changed since 0.41.4, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `TimeSeriesPanel`, `BarPanel`, `ComboPanel`, `HeatmapPanel`, `RadarPanel` and `GaugePanel` take
  `error`, `technical`, `onRetry` and `stale`, as `ChartPanel` does: a failed read with Retry in the
  chart's place, and figures kept but behind marked in the head.
- `ActivityItem.action` takes `href`: the action is then a link to the item's own page, which can
  open in a new tab or be copied, and still marks the item read. `onClick` is optional now; the
  action's type is exported as `ActivityAction`.
- `useWakeLock(active)` (`@winterop-com/sokkel-ui/hooks/use-wake-lock`) keeps the screen awake for a
  wall nobody touches: it holds a screen wake lock, takes it again when the page comes back into
  view, and answers `held`, `off`, `refused` or `unsupported`, so a kiosk can say so in its head.
- `useAutoReload({ build, readBuild, checkEvery, maxAge, quietFor })`
  (`@winterop-com/sokkel-ui/hooks/use-auto-reload`) reloads a page left running when the build
  deployed is no longer the one running, or after `maxAge`, once nobody has touched it for
  `quietFor` (a minute), or at once while it is out of view. The address is kept.
- `Kiosk` takes `scale`: `room` sizes the page's root type to the screen while the kiosk is shown,
  20px at 1920 by 1080 and 40px at 3840 by 2160 (the smaller of the width's and the height's share,
  never under the browser's own size), so one layout fills a full HD screen and a 4K one alike.
- A departure on `DepartureBoard` takes `tone` (`warning` or `critical`), drawing its time, mark and
  note in that ink, the critical mark pulsing, and given to an on-time departure drawing the mark
  and note too; and `statusWord`, its own word in the status column.
- `DepartureBoard` and `ActivityList` take `fit`: they fill the height they are given and draw only
  the rows that fit, then a last line saying how many more ("and 4 more"), counting `more`, the rows
  the app left out. `useFitRows` (`@winterop-com/sokkel-ui/hooks/use-fit-rows`) does the measuring
  for any list. New words: `departureBoard.more` and `activity.more`.
- `StatusWall` takes `fill`, letting the tiles given share the row where a few leave empty places
  at its end, and `columns`, at most that many tiles in a row (fewer in a narrow room).
- `MapView` takes `labelScale`, a multiple of the basemap's own text and icon sizes (zoom curves
  included), so its names read from as far as the rest of a wall at 4K.

## Changed

- `AlertTicker` moves on every `interval` where motion is reduced too, swapping the alert in place
  without the slide; it holds still only while `paused`, hovered or focused, or with one alert.
