# Unreleased

What changed since 0.46.13, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- Markdown: with `measure` and `measureAlign="center"`, a code block is in the reading column also when the blocks
  have their lines (`line`, or a `tree` with positions). Before, it took the full width. The code block now has
  `data-line` and `data-line-end` itself, without a `div` around it.
- `Tree`: with `actions`, the `meta` of a row stays in view. It moves to the left of the menu button while the button
  shows, and the label is cut before it. Before, the `meta` faded out under the button. The label of a row with
  toggles is also cut now and does not fade.
