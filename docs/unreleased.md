# Unreleased

What changed since 0.46.10, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- Maps: `MapMiddle` has `takenMessage`, the words that a screen reader says after each press of the button.

## Fixed

- Maps: the focused map has the `label` of its `MapView` as its name for a screen reader. Before, it had the
  name "Map" in each language. A map that takes keys now has the role `application`, so a screen reader gives
  it the arrow keys. A map with `interactive={false}` is an image.
