# Unreleased

What changed since 0.38.2, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `RepeatField`: the end of a rule in words of its own, each a catalog message: `endsCount`
  ("once", "10 times", `repeatField.endsCount`), `endsUntil` ("until 3 March 2027",
  `repeatField.endsUntil`) over `lastDay`, and `withEnd` (`repeatField.withEnd`), which puts the end
  after the rule's line. `describe` now says the rule without its end, and `repeatLine` and
  `lastDayOf` in `calendar/repeat` are its parts; `describeRepeat` still says the whole line.
- `SeriesScopeDialog`: Enter on a choice confirms a change, as Save does; a delete still takes a
  press on Delete.
