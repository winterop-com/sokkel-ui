# Unreleased

What changed since 0.44.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `TimeRangePicker` takes `min`, `max` and `maxDays`, holding a custom range to the days an app can
  show, as a dashboard over the past whose server reads at most two weeks
  (`@winterop-com/sokkel-ui/dashboard/TimeRange`). The calendar offers no day before `min` or after
  `max`, and none further from a picked first day than `maxDays` reach, both ends counted whole;
  Apply waits for a range that keeps to them. The presets keep to them too, measured by the days they
  cover: a relative preset ("Last 7 days") ends on `today`, or on `max` where that falls before
  today, and keeps its length, so one that would start before `min` or run longer than `maxDays` is
  turned off, never shortened. The longest span is said beside the calendar's heading ("At most 14
  days", `timeRange.longest`, translated in the nb and fil catalogs). `RangePreset` takes `days`, how
  far an app's own relative preset reaches back (the default presets know theirs), or `from` and `to`
  for an absolute one, as a month, which is turned off where a day it covers falls outside `min`,
  `max` or `maxDays`. `presetSpan(preset, today, max)` gives the days a preset covers, ending where
  the picker measured it, so an app resolves the preset it applied to the same days, and
  `presetFits` whether it keeps to the limits. Left out, the picker is as before.
- Charts take `minStep`, the least step between the value axis' ticks, and a two-axis chart's
  `axes.left` and `axes.right` take one each (`@winterop-com/sokkel-ui-charts`). Charts sharing a
  scale (`ChartGrid`) keep it.

## Changed

- `BarPanel`, `TimeSeriesPanel` and `ComboPanel`'s axes tick no closer than one step of the last
  place their `decimals` write: `decimals={0}` ticks at whole figures, so a panel of counts from 0
  to 1 ticks at 0 and 1, where it ticked at 0.2, 0.4 and on; `decimals={1}` ticks at tenths at the
  closest. A panel without `decimals` ticks as before.

## Fixed

- The tray theme's light status inks hold 4.5:1 on a status chip's wash over the tray:
  `status-pending-ink` (3.7:1 before), `status-completed-with-errors-ink` (3.7:1) and
  `status-waiting-ink` (4.48:1) are a step darker, near the other run inks' lightness, and
  `status-skipped-ink` moves with `status-pending-ink`, which it matches.
- `DescriptionList` draws a term beside its value (side by side, and in a row) 20 tall, the list's
  line, where it was 21: the term stands on the xs line, 16, inside the value's 20, its baseline
  still on the value's, a code value's included. A wide pair, a stacked list and `size="sm"` are
  drawn as before.
