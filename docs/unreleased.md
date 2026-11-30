# Unreleased

What changed since 0.38.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `CallStage`: a call's picture, its `CallTile`s in as many columns as fit on the call's dark
  ground in either scheme, the call bar (`bar`) floating over its foot with room kept under the
  last row, and an `overlay` for captions or a reaction; `fill` fills its container's height.

## Fixed

- `WeekGrid`: a title in a narrow lane wraps at its spaces and hyphenates, each line cut with an
  ellipsis, never broken mid-word.
- `ToolbarTitle` starts at its own width, so the tools beside it move to the next line before the
  title is cut ("Th..." at phone width).
- `Mentions`: the caret after a picked person is set as soon as the text is drawn, so a key typed
  right after lands after the mention and not at the end of the text.
- `FilterChip` sizes its `icon` to the chip's text, as its menu rows do.
- `StatusLine`: a fact with no room left drops out of sight whole, from the end, so a narrow strip
  shows only whole facts instead of cutting the last at its edge.
