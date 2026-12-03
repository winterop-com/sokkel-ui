# Unreleased

What changed since 0.38.9, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Markdown`: `line` opens the text at a line of its source: the block written there is scrolled
  into view, marked for 2 seconds and focused. Each block whose lines are known carries
  `data-line` and `data-line-end`. A `tree` given from elsewhere now keeps its nodes' `position`
  for it.

## Fixed

- `Tree`: a label cut short gives its whole text once the mouse rests anywhere on its row, not only
  on the label's text.
