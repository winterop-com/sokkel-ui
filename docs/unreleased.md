# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Rail`: `labels={false}` on `variant="strip"` draws the strip at the collapsed rail's size, for an
  icon strip beside a sidebar of the app's own: a 32 tile, each entry the collapsed rail's icon tile
  with a 16 icon and its label in the library's tooltip, a parent's flyout and the corner counts as
  the collapsed rail draws them. Unlike a `nav` rail held `collapsed`, it keeps the strip's `foot`
  stacked at its bottom and its tile as a link to `markHref`, and it never collapses or resizes.
  `labels` is true by default, and a `nav` rail ignores it.
