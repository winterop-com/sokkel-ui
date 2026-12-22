# Unreleased

What changed since 0.46.3, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `NoAccess`: an `action` that takes the full width, such as a form, is now as wide as the account
  card, with Sign out wrapping under it; it was as narrow as its own content before.
- Dates and times read the same in every browser, Safari included. Where a part writes a date and a
  time together (`PlaybackTimeline`'s readout, `RunTimeline`'s run titles, `Freshness`'s tooltip,
  `RelativeTime` and a catalog message's date or time), they are joined by the mark the locale's short
  date and time use, "Nov 17, 11:00:00" in English; Safari on macOS wrote "Nov 17 at 11:00:00" from
  the system's locale data. A long or full date keeps its locale's own joining ("at", "kl."), which
  every browser agrees on. `dateTimeWriter` in `lib/dates` is what they use.
