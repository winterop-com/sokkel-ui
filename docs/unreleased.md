# Unreleased

What changed since 0.46.14, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

Some roles and names for a screen reader changed. The look, the props and the keys are the same. Correct a
test or a script that selects one of these:

- `DataTable` has the role `treegrid`, not `grid`, when its rows open (`childRows`, `detail`) or when it has
  groups. A flat table keeps `grid`.
- The edge of a collapsed `Rail` or `SubNav` (a `ResizeHandle` with `onExpand`) has the role `button`, not
  `separator`.
- The name of the button of `AccountMenu` includes the person: `Account: grace, admin`, not `Account`.
- The name of an entry in a collapsed `Rail` includes its count or its unread mark: `Runs 3`.
- The names of the like button of a comment, the interval button of `RefreshControl` and the zoom button of
  `ImageLightbox` include the value that they show.
- The name of a day in `MonthGrid` is in the language of the page: `Wednesday, November 18, 2026`.

## New

- `VideoPlayer` has a menu of sound tracks after the captions: `soundTracks`, `soundTrack` and
  `onSoundTrackChange`. In a narrow player, the sound tracks are in the More menu. The app plays the
  chosen track. The new word is `videoPlayer.soundTrack`.
- `Toaster` has `place`: `bottom-end` (the default), `bottom`, `top-end` or `top`. At the top, the
  stack grows down, and a swipe up closes a toast.
- `DragDrop` has `announceIn`: the element that holds what a screen reader hears during a drag. Use it when
  the items are in a grid or a list, which cannot hold a status.
- The icon buttons of the `combobox` primitive have names. The new words are `combobox.open`,
  `combobox.clear` and `combobox.remove`.

## Fixed

- The controls of a `VideoPlayer` stay inside the player at every width. Before, a full row lost its
  last buttons, such as full screen. Now the title gives way first, and then the buttons use a second
  line. The captions stay above both lines.
- `TopBar`: in a narrow room, the screens above the current page lose their text first. Before, all the
  items of the trail became shorter together. A short name stays whole. The name of the search button does
  not include its shortcut.
- `DataTable`: all the content of a row is in cells for a screen reader, also in cards, in stacked rows and in
  a list. The empty text, a failed read and the load button are in a row. What a drag says is outside the grid.
- The keyboard can scroll a page of `Shell`, a filled `Section`, an `Inspector` and the aside of a `Kiosk` that
  have nothing to focus. The scroller is then a tab stop.
- `Slider`: `aria-label` and `aria-describedby` are on the input, so a screen reader says the name.
  The input of a `Questionnaire` has the name of its question.
- `DataTable` with `rowActions` or `onReorder`: a person who types in a row while the table still loads its menus or its
  drag layer keeps the text. Before, the row was drawn again and the text was lost.
- `ResizeHandle` gives its size to a screen reader also without `size`.
- `Search`: the text of a failed or an empty search is outside the list of results, and the row for all results
  is one of its options.
- `FileGrid`, `FileField`, `AsyncSelect`, `SortableGrid`, `DockLayout`, `TrackList`, `WeekGrid`, `MermaidDiagram`,
  the graph's add button and the rule in a command list have valid roles and names.
- `VideoPlayer` keeps what the viewer does around a network error. Before, a paused video played by
  itself after a try, and a pause or a seek during a try was lost.
- The captions of `VideoPlayer` show `&` for `&amp;`, and also read the other character references.
- The Enter that ends a word of an input method (Japanese, Chinese, Korean) no longer saves or sends.
  This applies to `AddressInput`, `BlockPicker`, `CommentComposer`, `ConversationHistory`,
  `EmojiPicker`, `FilterBar`, `PromptDialog`, `TextField`, `Tree` and `TypedConfirmDialog`.
- `TimeField` and `DateTimeField` read the period words of every language, such as `p. m.` and `오후`.
- `AddressInput` keeps a comma in a quoted name: `"Berg, Ada" <ada@example.org>` is one address.
- `useStoreValue` reads the new fact when `select` changes. Before, it kept the old one until the
  store changed.
- `useDictation` and `Composer` show the error when `transcribe` or `microphone` throws at once. If the
  recorder does not start, the microphone goes off.
- The calendar views show an event that starts and ends at midnight.
- `moveTreeNode` keeps the tree as it is when the target is not in it. Before, the node was lost.
- `readHash` and `useHashRoute` read a `?` in the value of a param.
- A number field steps correctly by less than 0.000001.
- `parseAnsi` keeps a window title that is cut at the end of a piece in `rest`, up to 4096 characters.
