# Unreleased

What changed since 0.49.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- `Rail`: the width at the start is 264 in a desktop window with `trafficLights`, also in full screen. Before, it was
  240, and the window's buttons and the sidebar button left little room for the name. In a browser it is 240, as before.
  `defaultSize` sets another width. `RAIL_SIZE.desktop` is the new value.
