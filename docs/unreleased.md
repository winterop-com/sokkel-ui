# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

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

## Added

- Tokens `primary-hover`, `critical-hover`, `chart-1-ink` to `chart-5-ink` and `chart-1-badge`
  to `chart-5-badge`, with their color classes; a theme of an app's own derives them from its
  own colors.
  ||||||| parent of e25ce28d (feat: keys to trim clips and pick scene objects, and a tour that holds the page)
