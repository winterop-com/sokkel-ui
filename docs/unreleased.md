# Unreleased

What changed since 0.41.3, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `StatPanel` takes `direction` (`up`, `down` or `flat`, an arrow across) for the change's arrow,
  where the written `delta` does not say which way it goes (`(3)`, a sign after the figure). When
  omitted the arrow still follows the sign, now for the minus sign a locale writes (`−12 %`, U+2212)
  as well as `-`. `deltaDirection(delta)` is exported beside it.
- `Stat` takes the same `direction`, and its arrow follows either minus sign when it is omitted.
  `deltaDirection` is exported from `Stat` too.
- `DashboardPanel` and every chart panel (`TimeSeriesPanel`, `BarPanel`, `ComboPanel`,
  `HeatmapPanel`, `RadarPanel`, `ChartPanel`, and `ChartFrame` under them) take `figure`, a headline
  figure written in the head beside the title: `value`, `unit`, `change` with its arrow (`direction`,
  else its sign), `good` for its ink, and `compared` (`vs. yesterday at this time`). It drops under
  the title when the two do not fit one line. `PanelFigure` draws it, from
  `@winterop-com/sokkel-ui/dashboard/PanelFigure`.
- `HeatmapPanel` takes `firstRow`: `top` draws the first of `y` at the top, as a table reads
  (Monday over Tuesday); `bottom`, the default, keeps it at the bottom as on a value axis.
- `StreetRoute`, sign-in art beside `FlowLines` and `LevelBars` (`@winterop-com/sokkel-ui/SignInArt`):
  a few streets of a city in the border's ink and one route along them lit in `color`, from a dot
  to a pin with faint rings, flowing toward the pin while a marker travels it. `seed` picks the
  city; `avenues`, `streets`, `rings`, `lit` and `flow` change it. It fills its box to the edges, the
  route kept in the middle so a tall or a wide pane keeps it whole; motion stops under reduced
  motion or with `flow={false}`.

## Fixed

- `StatPanel`'s change and what it is against (`compared`) drop under the title when the two do not
  fit one line whole, so a narrow tile no longer wraps its title or cuts `compared` short; the info
  and menu buttons stay beside the title.
- `Rating`'s star names plural on the total, not the star: the first star is `1 of 5 stars` (was
  `1 of 5 star`). The message id `rating.star` is unchanged; its English, Norwegian and Filipino
  messages now choose the plural by `{total}`.
