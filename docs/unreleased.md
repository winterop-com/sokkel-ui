# Unreleased

What changed since 0.40.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `VideoPlayer`'s controls no longer lie over one another on a phone. Below a medium container
  width the skips and Play lead and the rest of the row (volume, captions, More, full screen) follows
  at the end, on a second line when there is no room for both, so every button keeps its full
  finger-sized target; at 390 the Mute button used to cover Play and Forward and take their presses.
  Wider players keep their three-column row.
- `VideoPlayer` keeps a Play pressed before it has media (no `src` or `source` yet, as while an app
  still makes or fetches the clip) and plays once the media comes, where the media's load used to
  drop it and leave the video paused. The handle's `play` and `toggle` keep it the same way; a pause
  takes it back.
- `PropertyRow` centers a one-line control on its label's line on a phone. Below md a `sm` row's
  control now stands centered in a column at least a finger tall, so a switch, a check box, a small
  number field or a select no longer sits above its label; a taller control (a `VectorField`'s
  stacked axes, a text area) keeps its label beside its first line. Desktop is unchanged.
