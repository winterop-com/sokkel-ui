# Charts

ECharts draws every chart from rows. `Chart` takes the rows, a `kind` that says how to draw them, and
the fields to read. You pick the fields as you pick the columns of a table. To show the same rows as a
bar, a line, a ring or a grid, change only the kind and the fields. Thus a view of data is a choice, not
code.

Neither an app nor a story builds an ECharts option. If the kinds cannot draw a chart, add a new
kind, or an option on one.

Charts are in their own package, `@winterop-com/sokkel-ui-charts`, beside the core
`@winterop-com/sokkel-ui`. An app that draws charts installs this package, which brings `echarts` with
it. The app imports the `styles.css` of the package after that of the core, in the same stylesheet:

```css
@import '@winterop-com/sokkel-ui/styles.css';
@import '@winterop-com/sokkel-ui-charts/styles.css';
```

The package holds:

- `Chart`, `ChartFrame`, `ChartGrid` and `ChartLegend`;
- the kinds (`@winterop-com/sokkel-ui-charts/kinds`);
- the dashboard panels that ECharts draws, under `@winterop-com/sokkel-ui-charts/dashboard/`.

`EChart`, the raw ECharts wrapper that they draw through, is private. An app draws with `Chart` and a
kind, and a chart that no kind draws becomes a new kind.

The frame of the dashboard and the panels with no chart are in the core, under
`@winterop-com/sokkel-ui/dashboard/`. These are `DashboardGrid`, `DashboardRow`, `StatPanel`,
`ScoreTable`, `ThresholdLegend`, `TimeRange`, `VariablesBar` and the thresholds. Thus a dashboard of
tiles needs no ECharts.

**What loads, and when.** A page loads only the code that its charts need:

- The core of ECharts loads with the first chart, with the canvas renderer, the legend and the tooltip.
- Every chart type loads the first time an option draws with it. So does every other component and
  mark: the grid, zoom, color scale and the lines that a series marks. Thus an app that draws only bars
  loads the bar series and the grid, and never a line, a gauge or a sankey.
- The SVG renderer loads only for an export to SVG. The title component loads only for an export with a
  title.
- The builder of a kind loads with the first chart of that kind, beside the engine. Thus, at start, a
  page carries none of the code of the charts except `Chart`'s own. A page that draws lines never loads
  the builder of a gauge or a sankey.
- `chartLegend` names the legend of a kind and imports none. A frame loads that legend, and the shaping
  that it shares with the builder, the first time the frame lists one. Thus a page carries no legend at
  start, and a page of lines never carries the legend of a fan or a sankey.
- The table mode of a legend loads `DataTable` the first time a legend is drawn as a table. Thus a list
  legend carries none of it.

## Drawing a chart

```tsx
import { Chart } from '@winterop-com/sokkel-ui-charts/Chart'

export function RunsByJob({ runs }: { runs: readonly Run[] }) {
    return <Chart kind="bar" label="Runs per job by state" rows={runs} x="job" series="state" stack="stacked" />
}
```

`label` is what the chart shows, for a screen reader. Keep `rows` stable between renders, at module
level or memoized: when they change, the chart is built again. A chart fills its box, so give the box a
size. The colors, typefaces and sizes come from the theme around the chart. This is the theme of the
page, or of a `data-theme-scope` around the chart. When either changes, the chart is drawn again.

**In a frame.** `ChartFrame` puts a title, a subtitle, an Export menu (SVG and PNG), an expand button
and a legend around a chart.

- **Export.** The frame offers Export while a `Chart` inside can draw an image. Thus a frame around a
  `ChartGrid` has none.
- **Expand.** The expand button opens the chart and its legend near full screen. It uses the core's
  `WindowedPane`, as every expandable pane does.
- **Legend.** `chartLegend` (`@winterop-com/sokkel-ui-charts/chart-legend`) gives the frame the legend
  for the same kind and spec. The frame lists it after the legend of that kind loads. The state of the
  frame goes to the chart, so the legend hides and highlights what it lists.
- **Figures.** `legendFigures` writes the figure of each entry beside it, such as that of a slice or a
  stage. `chartLegendItems` gives the entries themselves, for a test.

```tsx
const SPEC: ChartSpec = { rows: RUNS, x: 'day', y: 'runs', series: 'project' }
const LEGEND = chartLegend('line', SPEC)

export function RunsPerDay() {
    return (
        <ChartFrame title="Runs" subtitle="per day" legend={LEGEND}>
            {(state) => <Chart kind="line" label="Runs per day by project" {...SPEC} {...state} />}
        </ChartFrame>
    )
}
```

**The data view.** A `Chart` or `ChartGrid` in a frame tells the frame what it draws. The Data button
of the frame then shows those rows as a table (`DataTable`, unframed and with no bar) in the place of
the chart. The Chart button brings the chart back.

- **Columns.** First come the fields that the spec reads, from the outermost in (the facet of a grid,
  `path`, `x`, `series`). Then come the figures (the `ohlc` fields of a candlestick, `y`, `value`,
  `history`, `points`). `fieldNames` gives the heads, and the `format` and `unit` of the spec write the
  figures.
- **Bands.** The `bands` of a fan are around its `y` in quantile order (`q10`, `q25`, `median`, `q75`,
  `q90`). First come the lows of the bands from the outermost in, then the median, then the highs from
  the innermost out.
- **More fields.** The `dataFields` of the spec add fields that the chart does not draw but that a
  reader needs beside it. Examples are the place that the title of the frame names, or how far ahead a
  forecast reaches. They come after the drawn fields. `fieldNames` gives their heads, and they are
  written as they are. They are on the spec, beside the rows and `fieldNames` that they read. Thus a
  `Chart`, a `ChartGrid` and a `ChartPanel` all carry them to the frame.
- **Width.** The first column stays pinned while the other columns scroll sideways in a narrow frame.
  Every column is as wide as its longest cell or head. Thus a period such as `2020-01` is fully visible
  and more figures fit. A column of labels stops at a width of 14rem.
- **Load.** The table loads the first time the view opens, so no page carries it at start.
- **Control.** `defaultView` opens the view from the start. `view` with `onViewChange` opens it from
  outside. `data={false}` leaves the button out. A gauge, a single figure, has no button.
- **Panels.** Every dashboard panel drawn in a frame takes `data`, `defaultView`, `view` and
  `onViewChange`, and gives them to its frame. These panels are `ChartPanel`, `TimeSeriesPanel`,
  `BarPanel`, `ComboPanel`, `HeatmapPanel` and `RadarPanel`. The view is on by default.

`dataColumns(kind, spec, facet?)` (`@winterop-com/sokkel-ui-charts/data-columns`) gives the columns of
the data view in order, each with its `field` and `header`. Thus a test in an app can check what its
readers see:

```ts
import { dataColumns } from '@winterop-com/sokkel-ui-charts/data-columns'

expect(dataColumns('fan', FORECAST).map((column) => column.header)).toEqual(['Week', 'q10', 'Median', 'q90', 'Project'])
```

`dataCell` writes the cell of a row as the view writes it, and `dataTrack` gives the width of a column.

**Small multiples.** `ChartGrid` draws the same kind and fields once for each label of `facet`. Each
chart draws the rows of its label. All charts have one shared scale and one set of colors. Thus one
frame legend (with `fit` on the frame) serves them all.

Each value axis is shared with the same axis of the other charts:

- The right axis of a `dual` chart is shared with the other right axes.
- Each panel of a `linked` chart is shared with the same panel of the others.
- The bins of a histogram are cut from the numbers of every chart.
- The spokes of a radar and the scale of a bullet chart end where the furthest chart reaches.

**A press.** `onPress` of a `Chart` gives the category that the user presses, as `{ index, category }`.

- It works in each kind that draws along one axis of categories, such as `bar`, `line`, `area` and `linked`.
- A press counts anywhere in the plot. A drag is not a press.
- The chart is then a Tab stop. The arrow keys, Home and End go to a category, and Enter or Space presses it.
- To show the category, keep it in the app and give it back in `marks`. The story Charts/Linked/Pressed day does this.
- `ChartPanel`, `TimeSeriesPanel` and `BarPanel` have `onPress` too.

**In a dashboard.** `ChartPanel` is a dashboard panel of a `Chart`. It takes the same `kind` and fields.
It adds the title of the panel, its span in a `DashboardGrid`, a legend, and loading and empty states.
The other dashboard panels draw what dashboards draw most, each with its own props:

| Panel                                               | What it draws                                                                    | Story                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `ChartPanel`                                        | A `Chart` of any kind, drawn from rows                                           | Patterns/Monitoring/Dashboard panels, Charts/Gauges   |
| `StatPanel`                                         | One reading as a tile: the value large, a trend behind it, a change and a target | Charts/Tiles                                          |
| `GaugePanel`                                        | One reading on a dial, colored by its thresholds                                 | Patterns/Monitoring/Dashboard panels                  |
| `BarGauge`                                          | Readings as bars against one scale, each colored by its thresholds               | Patterns/Monitoring/Dashboard panels                  |
| `TimeSeriesPanel`                                   | Values over time as lines or areas, with threshold lines and a legend table      | Patterns/Monitoring/Dashboard panels                  |
| `BarPanel`                                          | Bars per category, side by side, stacked or as shares                            | Patterns/Monitoring/Dashboard panels                  |
| `ComboPanel`                                        | Bars and lines over the same categories, a second axis on the right              | Charts/Combined                                       |
| `HeatmapPanel`                                      | A value for each pair of categories, shaded on a scale                           | Patterns/Monitoring/Dashboard panels                  |
| `RadarPanel`                                        | A few items on several measures, one polygon each                                | Charts/Radar                                          |
| `ScoreTable`                                        | A scorecard: rows against periods or measures, each value colored by its band    | Charts/Scorecard                                      |
| `ThresholdLegend`                                   | The key to a threshold scale, as a list or a bar                                 | Charts/Scorecard                                      |
| `DashboardGrid`, `DashboardRow`                     | The grid panels sit in, and a collapsible group of them under a heading          | Patterns/Monitoring/Dashboard panels, Apps/Dashboards |
| `VariablesBar`, `TimeRangePicker`, `RefreshControl` | The bar of variables, the range and the refresh across a dashboard's top         | Patterns/Monitoring/Dashboard panels, Apps/Dashboards |

Each panel does little work: it shapes its props into rows and draws them with `Chart` and a kind. Thus
a panel looks the same as its kind. If a panel needs something from a chart, that is a field of the
kind. The panels draw these kinds:

- `BarPanel` draws `bar`.
- `TimeSeriesPanel` draws `area`, or `line` without a fill, or `step` for steps.
- `ComboPanel` draws `dual`.
- `HeatmapPanel` draws `heatmap`.
- `RadarPanel` draws `radar`.
- `GaugePanel` draws `gauge`.

Every panel takes a `menu` of dropdown items, behind a more button in its head. The panels that open in
a window take `expanded` with `onExpandedChange`. Thus the app's own menu can open a panel as its expand
button does (Patterns/Monitoring/Dashboard panels, Panel menus). `RefreshControl` offers the app's own
`intervals`. With `onPausedChange` it also offers a pause, which keeps the interval for when the refresh
starts again.

## The spec

The spec is what a chart reads. Each kind reads some of these fields. The row of the kind in the tables
below says which.

| Field            | What it says                                                                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`           | The rows the chart reads, one record of named fields each.                                                                                                                                                                          |
| `x`              | The field along the category axis, or the first number for a kind that plots two.                                                                                                                                                   |
| `y`              | The field, or fields, whose numbers are drawn.                                                                                                                                                                                      |
| `series`         | The field that splits the rows into series.                                                                                                                                                                                         |
| `value`          | A third field some kinds read: a point's size, a bullet's target.                                                                                                                                                                   |
| `aggregate`      | How the values that fall in one place are combined (`sum`, `count`, `avg`, `min`, `max`, `median`, `p90`), or one per `y`.                                                                                                          |
| `stack`          | Bars and areas stacked (`stacked`), or as shares of each category's total (`percent`).                                                                                                                                              |
| `horizontal`     | Bars running sideways, categories down the side.                                                                                                                                                                                    |
| `order`          | Categories in this order first.                                                                                                                                                                                                     |
| `seriesOrder`    | Series in this order first.                                                                                                                                                                                                         |
| `colors`         | A color token for a series or a category by its name, such as `status-failed`; `muted-foreground/45` draws it at 45% opacity.                                                                                                       |
| `statuses`       | Gives series and categories named for a state the status color of that state: `true` for the run states, or the app's own `StatusMap` (as `StatusChip` reads it). A name in `colors` keeps its own token.                           |
| `palette`        | The color tokens that series and categories take in turn where `colors` names none, in place of the order of the theme.                                                                                                             |
| `format`         | How a figure is written in tooltips, labels and the ticks of the value axis. The figure of a tick is written short, so `1,500 GB` reads `1.5K GB`.                                                                                  |
| `unit`           | A unit written after each figure, such as `s` or `%`, or one per `y` field.                                                                                                                                                         |
| `fieldNames`     | What a field is called where the chart names it.                                                                                                                                                                                    |
| `dataFields`     | Fields the chart does not draw, shown after its own in a frame's data view, written as they are.                                                                                                                                    |
| `smooth`         | A line drawn smooth rather than straight between points.                                                                                                                                                                            |
| `labelEvery`     | Labels every nth category on the category axis.                                                                                                                                                                                     |
| `formatCategory` | How a category is written on the category axis and as the title of the tooltip, such as an hour `15:00` as `15:00-16:00`. The rows, `order` and `marks` keep the category itself.                                                   |
| `gap`            | How far apart bars stand: `tight` draws a histogram's tall bars, nearly touching.                                                                                                                                                   |
| `quiet`          | Bars and lines on a quiet axis: no value axis or lines across, the categories in mono.                                                                                                                                              |
| `baseline`       | A bar of zero drawn as a line one pixel high, so an empty category still shows.                                                                                                                                                     |
| `fill`           | How an area is filled: `solid`, `gradient`, fading from its line toward the axis, or `none`.                                                                                                                                        |
| `showScale`      | A heatmap's color scale shown beside the grid.                                                                                                                                                                                      |
| `total`          | The word under the total in the middle of a ring. Under the figure of a gauge, only the word is written.                                                                                                                            |
| `fit`            | Fits the axes to the figures, so that they do not start at zero: a pulse, a temperature. It applies to the axes of a scatter, and to the value axis of a line, an area or a step.                                                   |
| `minStep`        | The smallest step between the ticks of the value axis: `1` for counts, so 0 to 1 ticks at 0 and 1, never at 0.2. The dashboard panels set it from `decimals`, one step of the last place written.                                   |
| `bins`           | How many bins a histogram splits its numbers into, or `{ width }` for how wide each is, with `start` and `count` for the edges themselves.                                                                                          |
| `steps`          | Steps along the value axis, each a `value` where it starts, a `color` token and a `label`: thresholds, bands. A line draws each step after the first as a dashed line across. The dashed lines stay when the legend hides a series. |
| `min`, `max`     | Where the value axis starts and ends, for a kind that fixes it, such as a gauge's dial or a heatmap's scale.                                                                                                                        |
| `words`          | The words a chart writes itself (Count, Total, Rise, Fall, Open, Close, Target and others), for translation.                                                                                                                        |
| `path`           | The fields from the outermost in, for a kind that nests or flows through stages.                                                                                                                                                    |
| `dial`           | A gauge's shape: `arc` (the default), `ring`, `half`, `bands` or `needle`.                                                                                                                                                          |
| `panels`         | How each panel of a linked chart is drawn, by its field's or series' name: `mark` (`bar`, `line`, `area`), `hang`, `weight`.                                                                                                        |
| `scales`         | Whether a linked chart's panels share one value scale: `shared` for panels split by `series`, `own` for separate fields.                                                                                                            |
| `zoom`           | The part of a linked or candlestick chart's axis in view at first: `[from, to]` in percent, or the first and last category.                                                                                                         |
| `stacks`         | The stack each series joins, by its name; series sharing one are drawn on top of each other.                                                                                                                                        |
| `dashed`         | Series drawn as a thin dashed line with no area: a reference, such as a target or the period before.                                                                                                                                |
| `layers`         | How a two-axis chart draws each series or field, by its name: `mark` (`bar`, `line`) and `axis` (`left`, `right`).                                                                                                                  |
| `axes`           | The axes of a two-axis chart, `left` and `right`: the `name`, `unit`, `format`, `minStep`, `min` and `max` of each. A chart of one value axis reads the `unit` of `left` for its ticks.                                             |
| `rims`           | Where each radar spoke ends, by its category's name, in place of the one scale.                                                                                                                                                     |
| `round`          | A radar's rings drawn as circles rather than polygons.                                                                                                                                                                              |
| `levels`         | How many rings a radar's scale is drawn with.                                                                                                                                                                                       |
| `scale`          | The color tokens of the scale of a heatmap. With one token, the scale shades from the card to it. With several, the scale moves through them in steps.                                                                              |
| `small`          | A gauge's figure written at the small size, for a dial in a small box.                                                                                                                                                              |
| `bands`          | A fan's bands from the outermost in, each from its `low` field to its `high` field, with a `label` (the fields' figures, `10-90`, by default).                                                                                      |
| `points`         | The field drawn as dots, not a line: a fan's observed truth.                                                                                                                                                                        |
| `history`        | The field drawn as a solid line on the rows before a fan's forecast starts.                                                                                                                                                         |
| `bridge`         | Whether the median of a fan is drawn from the last `history` figure, so that history and forecast look like one line. True by default.                                                                                              |
| `marks`          | Lines down the chart at categories of `x`, each dashed, with a `label` at its top and a `color` token: where a forecast starts. In `linked` and `candlestick` they go through every panel.                                          |
| `ohlc`           | The fields that a candlestick reads its `open`, `high`, `low` and `close` from. Its `volume` is drawn as bars in a panel under it. Its `style` is `candles` (the default) or `bars`.                                                |
| `averages`       | Moving averages a candlestick draws over its closes, each a line over this many categories: `[5, 20]`.                                                                                                                              |

**Ticks.** A value axis writes its ticks as the tooltips write their figures: by `format`, then the
unit. Thus ticks and tooltips always agree on a unit.

- **Short figures.** `format` writes a figure for the value of a tick. The axis replaces that figure
  with a compact one (`1.5K` for 1,500, up to two decimals below ten). It keeps the words around the
  figure, so `1,500 GB` reads `1.5K GB`. If `format` writes a different figure, the axis keeps it. An
  example is a `format` that moves to a larger unit (`1.50 TB`).
- **Units.** On a chart of one value axis, `axes.left.unit` is the unit of the ticks in place of that of
  the spec. An axis with a `format` of its own in `axes` writes its ticks with it, unit included.
- **Percent.** Figures stacked to 100% are written in percent.
- **Other scales.** The ticks of a needle gauge and the scale of a heatmap also follow `format`.
- **In code.** A builder that draws a value axis writes its ticks with `tickWriter` from
  `kinds/axes.ts`.
- **Distance.** Ticks are never closer than `minStep`, also on charts that share one scale. A dashboard
  panel sets `minStep` from its `decimals`, one step of the last place written. Thus a panel of counts
  (`decimals={0}`) has ticks at whole figures, and never between two figures that it can write.

**Dates.** A `Date` in the rows is read by the reader's own calendar. It becomes a category of its local
day, `2026-03-01`. If the time is not midnight, the time comes after the day, `2026-03-01 10:00`. Thus
two hours of one day stay two categories. A histogram writes the edges of its bins to the decimals that
their width needs, `0.002–0.004`, unless `format` writes them.

**Categories.** `formatCategory` writes a category where the chart shows it: on the category axis and
as the title of the tooltip. It applies to the kinds with a category axis: `bar`, `line`, `area`,
`step`, `range`, `fan`, `heatmap`, `dual`, `linked`, `candlestick`, `boxplot`, `waterfall`, `bullet` and
`rose`. The category stays the key everywhere else: the rows, `order`, `marks`, `zoom` and the data view
of the frame. The data view shows the rows as they are.

```tsx
<Chart kind="bar" label="Runs per hour" rows={RUNS} x="hour" y="runs" formatCategory={(hour) => `${hour}-${next(hour)}`} />
```

**Missing figures.** A tooltip lists the series that have a figure at the category under the pointer. A
series with no figure there draws nothing at that category, as when a stack does not have one of its
series. The tooltip then leaves the series out and does not write a placeholder for it. In the same way,
the tooltip of a fan leaves out a band with no figure.

## The kinds

The registry is `packages/charts/src/kinds/index.ts`. Each kind is one builder in its own file there.
The doc comment of the builder says what it draws and which fields it reads. Stories have the names that
they have in Storybook.

### Categories and time

| Kind       | For                                                                                                       | Reads                                                                                                                                                                                                      | Story                        |
| ---------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `bar`      | Bars per category, one per series side by side, stacked, or as shares                                     | `x`, `y`, `series`, `aggregate`, `stack`, `stacks`, `horizontal`, `gap`, `order`, `seriesOrder`, `min`, `max`, `colors`, `format`, `unit`, `labelEvery`, `quiet`, `baseline`, `formatCategory`             | Charts/Bars, Charts/Chart    |
| `line`     | A line per series across the categories, with threshold lines                                             | `x`, `y`, `series`, `aggregate`, `stack`, `stacks`, `dashed`, `steps`, `marks`, `min`, `max`, `fit`, `smooth`, `order`, `seriesOrder`, `colors`, `format`, `unit`, `labelEvery`, `quiet`, `formatCategory` | Charts/Line                  |
| `area`     | Lines with the area under them filled, alone or stacked                                                   | what `line` reads, and `fill`                                                                                                                                                                              | Charts/Area                  |
| `step`     | A line that holds each figure until the next category: a pool's size, a limit                             | what `line` reads, and `fill` for an area under it                                                                                                                                                         | Charts/Trends                |
| `range`    | A band with a line through it: percentiles around the median, or low, middle and high                     | `x`, `y` (one or three), `series`, `aggregate`, `colors`, `format`, `unit`, `formatCategory`                                                                                                               | Charts/Trends                |
| `fan`      | A forecast against the truth: nested bands around the median, the observed as dots, the history as a line | `x`, `y` (the median), `bands`, `points`, `history`, `bridge`, `marks`, `series`, `aggregate`, `order`, `seriesOrder`, `colors`, `smooth`, `format`, `unit`, `words`, `formatCategory`                     | Charts/Forecast              |
| `stream`   | Series as bands flowing along time, stacked around a middle line                                          | `x`, `y`, `series`, `aggregate`, `order`, `seriesOrder`, `colors`, `format`, `unit`                                                                                                                        | Charts/Trends                |
| `heatmap`  | A grid of cells, `x` along and `series` down, each shaded by its figure                                   | `x`, `y`, `series`, `aggregate`, `showScale`, `scale`, `min`, `max`, `colors.value`, `format`, `unit`, `labelEvery`, `formatCategory`                                                                      | Charts/Heatmap               |
| `calendar` | Days on a calendar, each shaded by its figure: a month as a wall calendar, or a year                      | `x` (dates), `y`, `aggregate`, `horizontal`, `colors.value`, `format`, `unit`                                                                                                                              | Charts/Calendar              |
| `dual`     | Bars and lines over the same categories, on a left axis and one of their own on the right                 | `x`, `y` (two, or one with `series`), `series`, `aggregate`, `order`, `seriesOrder`, `layers`, `axes`, `stack`, `stacks`, `dashed`, `colors`, `format`, `unit`, `smooth`, `labelEvery`, `formatCategory`   | Charts/Dual, Charts/Combined |

### Distributions

| Kind        | For                                                                             | Reads                                                                                  | Story               |
| ----------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------- |
| `histogram` | The spread of one number, in bins on round edges, overlaid or stacked by series | `x`, `series`, `seriesOrder`, `bins`, `stack`, `colors`, `format`, `unit`              | Charts/Distribution |
| `boxplot`   | The spread of `y` per category: quartiles, whiskers and outliers                | `x`, `y`, `order`, `horizontal`, `colors`, `format`, `unit`, `words`, `formatCategory` | Charts/Distribution |

### Flows and targets

| Kind        | For                                                                                     | Reads                                                                                                                               | Story          |
| ----------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `waterfall` | A running total: each category rises or falls from where the last ended, then the total | `x`, `y`, `aggregate`, `order`, `colors`, `format`, `unit`, `words`, `formatCategory`                                               | Charts/Flows   |
| `funnel`    | Stages narrowing by their figure, each with its share of the first                      | `x`, `y`, `aggregate`, `order`, `colors`, `format`, `unit`, `words`                                                                 | Charts/Flows   |
| `sankey`    | Rows flowing through stages, one column per field of `path`                             | `path`, `y`, `order`, `colors`, `format`, `unit`                                                                                    | Charts/Flows   |
| `bullet`    | A figure against its target over qualitative bands, one bar per category                | `x`, `y`, `value`, `aggregate`, `steps`, `min`, `max`, `order`, `horizontal`, `colors`, `format`, `unit`, `words`, `formatCategory` | Charts/Targets |

### Shares and hierarchies

| Kind       | For                                                                          | Reads                                                                                                 | Story            |
| ---------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------- |
| `donut`    | A ring of slices, each its share of the whole, the total in its middle       | `x`, `y`, `aggregate`, `order`, `colors`, `format`, `unit`, `total`                                   | Charts/Donut     |
| `pie`      | The same slices as a whole circle, with no hole                              | `x`, `y`, `aggregate`, `order`, `colors`, `format`, `unit`                                            | Charts/Donut     |
| `rose`     | Categories around a circle, each wedge as long as its figure: hours, regions | `x`, `y`, `series`, `aggregate`, `order`, `seriesOrder`, `colors`, `format`, `unit`, `formatCategory` | Charts/Polar     |
| `treemap`  | Nested boxes, each sized by its share, grouped by the fields of `path`       | `path`, `y`, `order`, `colors`, `format`, `unit`                                                      | Charts/Hierarchy |
| `sunburst` | Rings of the same nesting from the middle out; a click opens a slice         | `path`, `y`, `order`, `colors`, `format`, `unit`                                                      | Charts/Hierarchy |

### Relations

| Kind       | For                                                                        | Reads                                                                                                                                   | Story                      |
| ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `scatter`  | One point per row, `x` against `y`, colored by series and sized by `value` | `x`, `y`, `series`, `seriesOrder`, `value`, `fieldNames`, `fit`, `colors`, `format`, `unit`                                             | Charts/Scatter             |
| `parallel` | One axis per `y` field and each row a line through them                    | `y`, `series`, `seriesOrder`, `order`, `smooth`, `colors`, `format`, `unit`                                                             | Charts/Parallel            |
| `radar`    | Categories as spokes and one polygon per series, on one scale              | `x`, `y`, `series`, `aggregate`, `order`, `seriesOrder`, `max`, `rims`, `levels`, `round`, `fill`, `dashed`, `colors`, `format`, `unit` | Charts/Polar, Charts/Radar |

### Gauges

| Kind    | For                                                                                     | Reads                                                                                         | Story         |
| ------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------- |
| `gauge` | One figure on a dial, in the color of the step it reaches, in the shape `dial` picks    | `y`, `aggregate`, `steps`, `min`, `max`, `dial`, `total`, `small`, `colors`, `format`, `unit` | Charts/Gauges |
| `rings` | Concentric rings, one per label of `series` or per `y` field, each filling to its share | `y`, `series`, `aggregate`, `seriesOrder`, `min`, `max`, `colors`, `format`, `unit`           | Charts/Gauges |

The dials are:

- `arc`, the default: an open dial filled to the figure, with the steps as a thin band outside it.
- `ring`: the same as a progress ring over a full circle.
- `half`: a half circle, low enough for a stat tile. It is for a box about twice as wide as it is tall.
- `bands`: a graded arc in the colors of the steps, with a triangle that points at the figure.
- `needle`: a speedometer with ticks, round figures and a needle.

`GaugePanel` draws the arc of the `gauge` kind, so the gauges of a dashboard match those of the charts.
On a phone, gauges are two to a row, with their figures at `--chart-stat-size-small`.

### Linked

| Kind     | For                                                                                        | Reads                                                                                                                                                                                    | Story         |
| -------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `linked` | Panels on one shared axis, one per `y` field or per series, pointed at and zoomed together | `x`, `y`, `series`, `aggregate`, `order`, `seriesOrder`, `scales`, `panels`, `zoom`, `marks`, `colors`, `fill`, `smooth`, `fieldNames`, `format`, `unit`, `labelEvery`, `formatCategory` | Charts/Linked |

Each panel has a value axis of its own.

- **Scale.** Panels split by `series` share one scale, fitted to the days in view. Thus you can compare
  the height of a panel with that of the others. Panels of separate `y` fields keep their own scale, as
  for rain in millimeters beside flow in cubic meters. `scales` (`shared`, `own`) changes this.
- **Pointer and zoom.** When you point at a category, every panel points at it. One zoom moves all the
  panels: the slider under the last panel, a drag across a panel, or a pinch. With a mouse, the pinch is
  Ctrl and the wheel. `zoom` sets the part in view at first.
- **Drawing.** `panels` says how to draw each panel, by the name of its field or series. `mark` draws
  bars, a line or an area. `hang` draws the panel down from its top on an inverted axis, as for rain
  above the flow that it feeds. `weight` sets its share of the height.
- **Legend.** When you hide a series in the legend, its panel goes away.

### Open, high, low and close

| Kind          | For                                                                                         | Reads                                                                                                                                                     | Story              |
| ------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `candlestick` | Prices or readings over time: a candle per category from its open to its close, low to high | `x`, `ohlc`, `averages`, `order`, `zoom`, `marks`, `colors`, `palette`, `smooth`, `format`, `unit`, `fieldNames`, `words`, `labelEvery`, `formatCategory` | Charts/Candlestick |

- **Tones.** A category that closes at or above its open rises, in the `good` tone. One that closes
  below its open falls, in the `critical` tone. The rises and falls of a waterfall are the same.
  `colors` gives other colors for the words `Rise` and `Fall`, and the legend can hide either.
- **Rows.** Several rows of one category make one candle: the first open, the last close, the highest
  high and the lowest low. Thus hourly readings draw daily candles.
- **Axis.** The value axis fits the figures in view.
- **Volume.** `ohlc.volume` adds a panel of bars under the candles on the same axis. Each bar is in the
  tone of its candle. `fieldNames` gives the name of the volume, and the second `unit` its unit.
- **Averages.** `averages` draws a moving average of the closes for each span, `Average 5`, in the
  colors of the palette.
- **Zoom.** `zoom` adds the zoom of the linked chart: a slider under the panels, a drag or a pinch. It
  moves both panels together.
- **Bars.** `ohlc.style` `bars` draws a line from the low to the high in place of each candle. The line
  has a tick on the left at the open and on the right at the close.
- **Tooltip.** The tooltip writes Open, High, Low and Close, the averages and the volume.

## Adding a kind

1. **A builder.** Add a file under `packages/charts/src/kinds/` that exports a `ChartBuilder`. This is a
   function of the spec, the look of the theme and the hidden names of the legend. It returns an ECharts
   option.
    - Take every color from the look (`look.token`, `colorOf`, `look.mix`), every size from `look.size`
      and every corner from `look.corner`. Thus a theme can change them.
    - In its doc comment, say what it draws and which fields it reads.
    - Put the code that shapes rows into figures in a function of its own, where a test can reach it.
      Put that function in the file of the builder, or in `data.ts`, `stats.ts` or `shapes.ts`.
    - Import what the builder shares with others: `written` from `kinds/spec.ts`, and the axes, ticks
      and marks from `kinds/axes.ts`.
    - Import the file of another builder only to draw through that builder, as `step` draws through
      `line`. Thus a kind loads only the builders that it draws with.
2. **The registry.** Add the kind in these places:
    - Add the builder to `KINDS` in `kinds/index.ts`.
    - Add its file to `FILES` in `kinds/load.ts`, so it loads the first time a chart of the kind is
      drawn.
    - Add its legend to `LEGENDS` in `kinds/legends.ts`. Use `seriesLegend` for one entry per series, a
      legend of its own for slices, bands or branches, or `none`.
    - Put a legend, and the shaping that it shares with the builder, in a `kinds/legend-*.ts` file of
      its own (`legend-series.ts` for the light ones). The builder imports the shaping from there. Thus
      a legend never loads a builder or the legend of another kind.
    - If the spec does not have a field that you need, add the field to `ChartSpec` in `kinds/spec.ts`,
      document it, and add it to the table in this file.
    - The file of the builder is private, and code reaches it through the registry. Name it in `PRIVATE`
      in `scripts/components-index.ts`, beside the other kinds.
3. **The engine.** If the kind needs a chart type or component outside the base set, add that to the
   `SERIES` or `COMPONENTS` map in `engine.ts`, so it loads on first use. Never add it to the base set,
   the `use([...])` call in `init`.
4. **Tests.** Add the spec of the kind to `kinds/kinds.test.ts`, so the test draws it and lists its
   legend. Add a test for each piece of shaping.
5. **Stories.** Add stories in `src/stories/charts/`, from the simplest spec to the fullest. Draw them
   with `Framed` from `Ground.tsx`, from the Tidevann fixtures in `src/stories/fixtures/`. Name a story,
   or its section, for the kind ("Treemap", "Box plot"), so that a search of the catalog finds the kind.
   `src/rules.test.ts` checks every kind. Add the kind to the tables above.
