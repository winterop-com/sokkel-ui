# Unreleased

What changed since 0.37.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `VideoPlayer`'s `live`: a live feed, such as a camera's, says Live beside its title where the
  position would be, and leaves out the skips, the speed and pause; its controls stay in sight, and
  a press on the picture only shows them. Only the app turns it on, so a live stream it does not
  mark still pauses and seeks its window. Its word is `live` (id `videoPlayer.live`).
