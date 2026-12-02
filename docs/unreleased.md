# Unreleased

What changed since 0.38.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- Tree: a label cut short is read to a screen reader as its whole text, never the cut, and a
  middle cut keeps at least eight characters of the head, else cuts at the end.
- Keyboard focus draws its ring again on Segmented, TextLink, ApiLink, ThemeCards, settings sections,
  MessageRow, RelativeTime, ProfileRow, ShowMore, SignIn's links and the graph's controls: their
  outline had a width and a color but no style beside `outline-none`, so nothing showed.
- CodeEditor: an editable editor tells a screen reader how to leave it (Tab indents; Escape, then
  Tab, moves on), on its editable text. The words are `CODE_EDITOR_WORDS.leave` (message
  `codeEditor.leave`), given through `words`, which now takes the editor's own words beside the
  schema check's.
- TableOfContents: a long entry wraps onto further lines, under its own start, rather than being cut
  with no way to read the rest; its mark stays level with the first line.
