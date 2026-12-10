# Unreleased

What changed since 0.40.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- Text keeps 4.5:1 against what it stands on in every theme and scheme, as the design review of
  2026-12-10 decided. Several themes' inks move to hold it, each only as far as its lightness must:
  `primary-foreground`, `muted-foreground`, `critical-foreground`, `destructive`, `primary-ink`,
  `editor-gutter-ink`, and the tone and kind inks. An app that matched one of these colors by eye
  should look again.
- The primary button's, the composer's and the message composer's hover is a paired fill,
  `primary-hover`, not `primary` faded; the call bar's Leave hovers in `critical-hover`.
- A chip's numbered hue writes in `chart-<n>-ink`, its chosen wash and edge from it; a line badge's
  numbered code is in `chart-<n>-foreground`.
- Stat's change, StatPanel's delta and StatusLine's tone words take the tone's ink (`good-ink`,
  `critical-ink`, `warning-ink`, `info-ink`); StatusLine's error tone is `critical-ink`, not
  `destructive`.
- Quiet words a reader needs take `muted-foreground`, not `faint`: GroupLabel (and so every panel and
  rail heading), field hints and notes, the description list's missing dash, the JSON tree's count,
  the command palette's kinds, AlertTicker's position, Freshness when stale, Stat's note and
  StatusLine's labels.

## Added

- Tokens `primary-hover`, `critical-hover`, `chart-1-ink` to `chart-5-ink` and `chart-1-foreground`
  to `chart-5-foreground`, with their color classes; a theme of an app's own derives them from its
  own colors.
