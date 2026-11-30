# Unreleased

What changed since 0.38.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `WeekGrid`: a title in a narrow lane wraps at its spaces and hyphenates, each line cut with an
  ellipsis, never broken mid-word.
- `ToolbarTitle` starts at its own width, so the tools beside it move to the next line before the
  title is cut ("Th..." at phone width).
