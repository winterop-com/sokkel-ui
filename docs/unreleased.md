# Unreleased

What changed since 0.46.9, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- Maps: `MapMiddle` sets a place on a map without a pointer. A cross is in the middle of the map, and the user
  moves the map below it. A press of the button gives the app the position below the cross.
- Maps: `wrapLongitude` in `geometry` gives a longitude from -180 to 180.
- Maps: a `Basemap` can have a `streetMap`, a quiet map of streets in the colors and the font of the theme. It
  is drawn from vector tiles, or from `streets` that the app has itself, which need no server. Its credits are
  required. `QUIET_BASEMAP` is this map with the tiles of OpenFreeMap. The default basemaps do not change.
||||||| 8977cfc7
