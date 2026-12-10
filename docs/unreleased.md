# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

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
