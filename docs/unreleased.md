# Unreleased

What changed since 0.37.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `VideoPlayer`'s `live`: a live feed, such as a camera's, says Live beside its title where the
  position would be, and leaves out the skips, the speed and pause; its controls stay in sight, and
  a press on the picture only shows them. A stream with no end, or a source whose stats say live,
  turns it on by itself. Its word is `live` (id `videoPlayer.live`).
