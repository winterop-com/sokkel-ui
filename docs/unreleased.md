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
- `ResizeHandle` gives its size to a screen reader also without `size`.
- `Search`: the text of a failed or an empty search is outside the list of results, and the row for all results
  is one of its options.
- `FileGrid`, `FileField`, `AsyncSelect`, `SortableGrid`, `DockLayout`, `TrackList`, `WeekGrid`, `MermaidDiagram`,
  the graph's add button and the rule in a command list have valid roles and names.
