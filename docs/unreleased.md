# Unreleased

What changed since 0.40.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `VideoPlayer` keeps a Play pressed before it has media (no `src` or `source` yet, as while an app
  still makes or fetches the clip) and plays once the media comes, where the media's load used to
  drop it and leave the video paused. The handle's `play` and `toggle` keep it the same way; a pause
  takes it back.
