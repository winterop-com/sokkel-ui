# Unreleased

What changed since 0.46.2, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `CodeEditor`'s schema checks read a YAML document's plain numbers, booleans and nulls again with
  `@codemirror/lang-yaml` 6.1.4, whose parser names them `IntLiteral`, `FloatLiteral`, `BoolLiteral`
  and `NullLiteral`: they were read as null. They are still typed by the document's YAML version
  (1.1 or 1.2).
