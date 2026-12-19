# Unreleased

What changed since 0.44.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- The tray theme's light status inks hold 4.5:1 on a status chip's wash over the tray:
  `status-pending-ink` (3.7:1 before), `status-completed-with-errors-ink` (3.7:1) and
  `status-waiting-ink` (4.48:1) are a step darker, near the other run inks' lightness, and
  `status-skipped-ink` moves with `status-pending-ink`, which it matches.
- `DescriptionList` draws a term beside its value (side by side, and in a row) 20 tall, the list's
  line, where it was 21: the term stands on the xs line, 16, inside the value's 20, its baseline
  still on the value's, a code value's included. A wide pair, a stacked list and `size="sm"` are
  drawn as before.
