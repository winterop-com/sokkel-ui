# Unreleased

What changed since 0.46.2, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `ProgressCell` (`@winterop-com/sokkel-ui/ProgressCell`), how far a thing with counted steps has come,
  small enough for a table's cell: a bar 4 tall on its track and the count after it (`2/3`) in the
  code face. Partial in primary (`tone="good"` paints it good), good once every step is done,
  critical with `failed`; the count in faint with nothing done; `quiet` fades the cell to the
  disabled opacity for a row no longer going. `countChars` gives every cell in a column the room of
  its widest count so the bars line up (`progressCountChars(max)` works one out), and
  `progressShare(value, max)` is the share done a column sorts by (`sortValue`). A progressbar to a
  screen reader, named by `progressRing.label` and its value said by `downloadButton.progress`
  ("2 of 3"), so it adds no message ids. As specified in sokkel-design's `progress-cell` (preview).
- The runs example's Runs table has a Progress column: each run's steps done of its steps, sorted by
  the share done, failed runs critical and cancelled or skipped ones quiet.

## Fixed

- `CodeEditor`'s schema checks read a YAML document's plain numbers, booleans and nulls again with
  `@codemirror/lang-yaml` 6.1.4, whose parser names them `IntLiteral`, `FloatLiteral`, `BoolLiteral`
  and `NullLiteral`: they were read as null. They are still typed by the document's YAML version
  (1.1 or 1.2).
