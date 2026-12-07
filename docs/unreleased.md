# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- The sonner toast is removed: `primitives/sonner` and the `Toaster` it exported are gone, and
  `sonner` is no longer a peer dependency. The library has one toast, `primitives/toast` (Base UI's
  Toast): `Toaster` around the root once, and `toast.add({ title, description, type })` where
  sonner's `toast(title, { description })` and `toast.success(...)` stood.
- The `Loaders` module is removed: `LoadingBar`, `PageProgress`, `LoadingOverlay` and `useLongWait`
  now come from `Loading`, beside `ListSkeleton` and `Pending`, the one loading module.
- `ThemeToggle` is removed into `SchemeToggle`, named for the scheme it toggles: its `dark` and
  `onToggle` become `scheme` (`'light' | 'dark'`) and `onSchemeChange(scheme)`; left without
  `scheme`, `SchemeToggle` follows `useScheme` as before. `ThemeToggleWords`, `THEME_TOGGLE_WORDS`
  and `THEME_TOGGLE_PART` become `SchemeToggleWords`, `SCHEME_TOGGLE_WORDS` and
  `SCHEME_TOGGLE_PART`, and its message ids move: `themeToggle.toLight` to `schemeToggle.toLight`,
  `themeToggle.toDark` to `schemeToggle.toDark`. `SchemeToggle`'s `words` takes them too.
- `Composer`, `MessageComposer`: `onChange` is now `onValueChange`, under the one naming.
- `ComposerMentions` (the `mentions` of both composers): `onChange`, which hears the ids the text
  mentions, is now `onMentionedChange`.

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

- `Kiosk`: PageUp, PageDown, Home and End scroll the frame where the focused stop does not take the
  key, as nobody points at a wall: the aside while focus is in it beside the stage, else the frame,
  else the aside while the frame fits its room.

## Changed

- `Pending`, `PageState`'s loading line and a loading toast draw the `Spinner` primitive, and
  `ListSkeleton`'s bars the `Skeleton` primitive, so every spinner and skeleton is the same part; their
  looks are unchanged.
- The roles of `Banner`, `PageState`, `Problem`, `Callout`, the `alert` primitive and the toast are
  written down, in each part's doc comment and in the plan: which says what, and how long it holds.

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
