# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Rail`: `labels={false}` on `variant="strip"` draws the strip at the collapsed rail's size, for an
  icon strip beside a sidebar of the app's own: a 32 tile, each entry the collapsed rail's icon tile
  with a 16 icon and its label in the library's tooltip, a parent's flyout and the corner counts as
  the collapsed rail draws them. Unlike a `nav` rail held `collapsed`, it keeps the strip's `foot`
  stacked at its bottom and its tile as a link to `markHref`, and it never collapses or resizes.
  `labels` is true by default, and a `nav` rail ignores it.
- `AccountMenu`: in a strip's foot, with or without its labels, it draws a compact face: the avatar
  alone, centered on a square tile as large as the strip's other foot controls (36 with labels, 32
  without), its name in the library's tooltip beside it, the same menu opening beside the strip. It
  takes this from the strip (`RailStripFoot`, which the strip sets around its `foot`), so the app
  writes the same `<AccountMenu>` it puts in a rail's foot cell, whatever `collapsed` says.

- `TextField`: `busy` holds the value read only while the app adds or saves it, with a spinner at the
  control's end (before the issue mark when one shows), `aria-busy` on the control and the focus kept
  in it; Enter and Escape call nothing until it is done. `Field` takes `busy` for the spinner alone,
  for a control of the app's own.

- `Kiosk`: PageUp, PageDown, Home and End scroll the frame where the focused stop does not take the
  key, as nobody points at a wall: the aside while focus is in it beside the stage, else the frame,
  else the aside while the frame fits its room.

## Changed

- `DataTable`: the counts in its English words ("1,234 rows", "1–50 of 1,234", "3 selected", a
  group's count) are written in the `LocaleProvider`'s locale where its catalog does not say the
  word, so a table under `locale="de-DE"` says "1.234 rows"; before, they were always written in
  en-US figures. Without a provider they stay en-US.
- `DataTable`: with `paging="server"` and no `total`, the pager counts the rows on the pages before
  the one held, so it shows that page ("11–15 of 15", "Page 3 of 3") and First and Previous go back;
  before, it said page 1 of 1 and could not go back.

- `Composer`, `MessageComposer`: while the mention list is open, Home and End choose its first and
  last person, as every list of choices does, and the caret stays where it is; with the list closed
  they move the caret as before. `mentionKey` answers `first` and `last` for them.
- `TooltipContent`: the box stands 6 from its trigger by default, up from 4 (`sideOffset`), so its
  arrow clears the trigger. Every tooltip that takes the default moves with it, an `IconButton`'s
  name, a `Button`'s reason and `SwitchField`'s reason among them; the collapsed rail keeps its own 8.
- `FilterChip`: keyboard focus shows the focus ring, under `:focus-visible` only. On the face it
  rings the whole chip outside its edge, as a button's ring, where before the chip's
  `overflow-hidden` clipped the browser's outline; on the remove button it is drawn inside the
  button. `FilterBar`'s chips take it with them.
- `Composer`: `composerDictation.refused` reads "The microphone is not allowed. Allow it to
  dictate.", without "for this site", since every renderer reads the catalog. The id is unchanged.
- `FilterChip`: a set chip's value is drawn in the label text role (`text-label`), as its spec says,
  in place of `text-sm` at the medium weight.
- `CodeEditor`: the find bar's fields show their placeholder in `muted-foreground`.
- The design pin moves to sokkel-design a2f7425 (filter-chip and filter-bar specified, the cells
  notes of c27, c28 and c31 to c39); `parts.test` checks both filter parts.
- The design pin moves to sokkel-design 287e8ca (text-field's busy as it landed, with its spinner
  piece; table and text field built in sokkel-ui); `parts.test` checks the spinner, and the table's
  locale drift is gone.
