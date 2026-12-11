# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- `Board` lays out its own columns: its children side by side, 12px apart and as tall as the board.
  Drop the `Row` (or other flex row) you put inside it, or the columns are spaced twice. A board in
  lanes takes `lanes`, and its column heads go in the new `BoardHeads` in place of a hand-built
  sticky row; the heads row and the lanes stack 4px apart.

## Changed

- Every text color pair now reads at 4.5:1 in every theme and scheme; the contract's list of
  exceptions is empty. A filled `StatPanel` stands on its tone's ink (darker in dark) with its faded
  text at 90 percent; `LineBadge`'s kind hues stand on their ink; `DepartureBoard`'s mark is on
  `warning-ink`; the link `Button` is in `primary-ink`; `AxisGizmo`'s letters are in `on-fill`; an
  empty `MessageComposer` send and `DockLayout`'s drop edge words are in `muted-foreground`; a chosen
  `Segmented` (and `YesNoField`) answer is on `input/50` in dark; `TrackLayer`'s clusters mix 86
  percent foreground.
- An empty board zone's words (`BoardDrop` and `BoardColumn` `empty`) are in `muted-foreground`, not
  `faint`, as readable quiet text is.
- A toast's mark is in its type's ink, as a banner's tone is: success in `good-ink`, info in `info-ink`,
  warning in `warning-ink` and error in `critical-ink` (it was `destructive`; the others were in the
  card's ink). The card's edge names `border-border`, the color it already drew.
- Text keeps 4.5:1 against what it stands on in every theme and scheme, as the design review of
  2026-12-10 decided. Several themes' inks move to hold it, each only as far as its lightness must:
  `primary-foreground`, `muted-foreground`, `critical-foreground`, `destructive`, `primary-ink`,
  `editor-gutter-ink`, and the tone and kind inks. An app that matched one of these colors by eye
  should look again.
- Where a fill's text could not hold 4.5:1, the fill moves and the text keeps its color (amber's
  primary, darkroom's primary), except Leave's text on red in the dark themes, which takes the
  theme's own dark ground.
- The primary button's, the composer's and the message composer's hover is a paired fill,
  `primary-hover`, not `primary` faded; the call bar's Leave hovers in `critical-hover`.
- A chip's numbered hue writes in `chart-<n>-ink`, its chosen wash and edge from it; a line badge's
  numbered block is `chart-<n>-badge`, the chart color deepened a touch where the code, in the page's ground, needs it.
- Stat's change, StatPanel's delta and StatusLine's tone words take the tone's ink (`good-ink`,
  `critical-ink`, `warning-ink`, `info-ink`); StatusLine's error tone is `critical-ink`, not
  `destructive`.
- Quiet words a reader needs take `muted-foreground`, not `faint`: GroupLabel (and so every panel and
  rail heading), field hints and notes, the description list's missing dash, the JSON tree's count,
  the command palette's kinds, AlertTicker's position, Freshness when stale, Stat's note and
  StatusLine's labels.

- `ClipTimeline` trims from the keyboard: I trims each chosen clip's start to the playhead and O
  its end, held within its source and its neighbors as a drag is, through `onClipsChange`; a clip
  on a locked track, or one the playhead stands beyond, stays put.
- `SceneCanvas` picks objects from the keyboard: in the focused viewport the arrows pick the
  objects in turn, in the order of `objects`, through `selected` and `onSelectedChange`, each name
  said politely; Enter calls the new `onInspect(id)` with the selected object, where an app moves
  focus to its inspector's fields. The handles stay pointer only.
- `Tour` holds the page. A backdrop takes the presses outside the spotlight, the target's too, and
  a press there no longer ends the tour (Skip tour, Done and Escape do); focus is trapped in the
  card and goes back where it was when the tour ends, and keys bound with `useShortcuts` stay quiet
  meanwhile. A step that wants its target pressed sets the new `interactive`.
- `PictureZones`: Enter while drawing places a point at the cursor, and finishes only where the last
  point stands; a press moves the cursor onto its point, so Enter after presses still finishes. The
  hint (`pictureZones.drawing`) now reads "Click or press Enter to add points; Enter on the last
  point finishes".
  ||||||| 704da663

## Added

- `BoardHeads`: the column heads over a board's lanes, staying in view as the board scrolls down.
- `Board` `align`: `start` keeps each column only as tall as its cards; `stretch`, the default,
  makes each as tall as the board.
- `toast.region` ("Notifications"): the name of the region the toasts stand in, which a screen reader
  says on reaching it with F6; it was Base UI's English, which no catalog could translate.
- Tokens `primary-hover`, `critical-hover`, `chart-1-ink` to `chart-5-ink` and `chart-1-badge`
  to `chart-5-badge`, with their color classes; a theme of an app's own derives them from its
  own colors.
  ||||||| parent of e25ce28d (feat: keys to trim clips and pick scene objects, and a tour that holds the page)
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

## Fixed

- The toast's slide and stack motion is stilled when motion is reduced.
- `Rating`: a choice too long for a phone's width (ten stars on a folded phone) wraps below md, its
  rows a finger apart as its stars are, where it ran off the page.
- Keyboard focus wears the decided look in the parts that kept a half-strength `ring/50` ring: the
  outline in `ring`, `focus-ring-width` wide and `focus-ring-offset` off. Outside on `CameraControl`'s
  pad, `CameraWall`'s wake, `ColorField`'s area, thumbs and swatches, `DetectionGallery`'s tiles,
  `DetectionOverlay`'s marks, `IssueCount` and the issue popover's actions, `PictureZones`' handles and
  `Rating`'s stars; inside, where an edge, a scroll or a neighbour would clip it, on the issue mark,
  the date, time, secret and number fields' frame buttons, `EmojiPicker`, `ReactionBar`'s chips and
  add, `MessageComposer`'s buttons, `NotificationInbox`'s notices, `CameraWall`'s tiles and the
  `PictureZones` drawing layer.
- `TagsField`'s suggestions wear every popup's look on the popup layer, their rows a control tall (a
  finger on a phone) and marked in `accent` by the arrows or the pointer; the arrows stop at the
  first and last suggestion, where they used to wrap, and Home and End reach them.
- A chart's tooltip wears every popup's look (`radius-surface`, a `border-strong` edge) on the popup
  layer, as one box: ECharts' own container no longer draws an edge and a pad of its own around it.
- Small targets take a finger-sized hit area on a phone without growing: `Rating`'s stars (which
  stand a finger apart below md), a small interactive `Chip`'s face and remove, `PictureZones`'
  handles and a seeking `DetectionTimeline`'s lanes (a finger apart below md). Neighbours' areas meet
  rather than overlap.
