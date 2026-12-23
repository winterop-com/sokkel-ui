# Unreleased

What changed since 0.46.4, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixes

- **Charts:** a figure with none before or after it now shows as a dot in every kind that draws a
  line (line, area, step, range, fan, linked, a two-axis chart's dashed line, a candlestick's
  averages) and in `TimeSeriesPanel`. It drew nothing before, so a series with one month of figures
  looked empty. Other points stay hidden until hovered.
