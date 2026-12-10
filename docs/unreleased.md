# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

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
