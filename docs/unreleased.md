# Unreleased

What changed since 0.37.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `LineBadge`: a transit line's code in its color (a chart hue or a kind color, or the line's own
  `color`, its code in `ink`, for an operator's colors), small, medium or large, its name said after
  the code.
- `DepartureBoard`: a station's departures under a head with a title, a second title and the clock:
  each row's time (a late one struck through over its new time), line, destination, status (late,
  cancelled, replaced or a new track, with its mark), track, and the stops it calls at, which a
  troubled departure's note takes the place of. `lg` sets it for a wall; in a narrow room the stops
  go under the destination.
- `ServiceNotice`: a notice of an incident, work under way or planned work, as a traffic page lists
  them: its stretch and times, unfolding into what happens, the lines and stations it may touch, and
  links out that say they open another site.
- `VideoPlayer`'s `live`: a live feed, such as a camera's, says Live beside its title where the
  position would be, and leaves out the skips, the speed and pause; its controls stay in sight, and
  a press on the picture only shows them. Only the app turns it on, so a live stream it does not
  mark still pauses and seeks its window. Its word is `live` (id `videoPlayer.live`).
- `CameraWall`: a camera's `facts` (its battery, signal, how far behind live, or when it last saw
  motion) as chips at its tile's foot, and the `asleep` state: a camera resting its battery shows its
  last picture under a button that wakes it, through the wall's `onWake` (words `asleep` and `wake`).
  `CameraState` gains `asleep`; an app that maps every state names it too.

## Fixed

- `CameraWall`: a player drawn in a tile, such as a live `VideoPlayer`, leaves out its own controls,
  which covered the tile's name and facts at its foot. The same player outside a wall keeps them.
