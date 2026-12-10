# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `CameraControl`: every move and the zoom work from the keyboard. Two arrows held together on the
  focused pad turn the camera on the diagonal between them (`onMove` hears each change, and `null`
  once every arrow is let go), Home on the pad calls `onHome`, and Enter or Space held on a zoom
  button calls `onZoom` as a press does.
- `PictureZones`: with `onSelect` the zones' names are a listbox of one tab stop: the arrows, Home
  and End move between them and Enter or Space picks, as a press on the zone does. While drawing,
  a cursor the arrows move (Shift five times as far) marks where Enter places a point, and a live
  region says its place (`words.cursor`, `pictureZones.cursor`) and each point placed
  (`words.placed`, `pictureZones.placed`).
- `DetectionTimeline`: with `onSeek` the playhead is a slider across the lanes, as
  `PlaybackTimeline`'s is: the arrows step by `step` (new, a second by default), Shift a tick of the
  axis, Page Up and Page Down ten steps, Home and End to the ends; a press on a lane focuses it, and
  a lane with no detections seeks from the keys too. Named by `words.position`
  (`detectionTimeline.position`, "Time shown").

## Changed

- `PictureZones`: Enter while drawing places a point at the cursor, and finishes only where the last
  point stands; a press moves the cursor onto its point, so Enter after presses still finishes. The
  hint (`pictureZones.drawing`) now reads "Click or press Enter to add points; Enter on the last
  point finishes".
