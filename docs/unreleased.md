# Unreleased

What changed since 0.42.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- A typed field whose text no longer reads calls `onValueChange(null)`: `DateField`, `TimeField`,
  `DateTimeField`, `NumberField`, `MoneyField` and `ColorField`. Before, it kept the last value that
  read, so a form could send a date the field showed as wrong. An app that saves on every change, or
  reads null as the field emptied, now hears null while the text is unreadable (also part way
  through typing, as `2026-11-0`), and the value again once the text reads. An app that keeps its
  last value rather than take null still works: the field keeps the text as typed and says it.
