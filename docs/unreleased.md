# Unreleased

What changed since 0.46.5, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `SettingsPage`: an app's settings filling a window of their own, with `SettingsDialog`'s sections,
  search and reset and no box. Its rows are dense and gathered on a card (`rows`), a head can move
  the window (`head`, `desktop`), and `footError` says that the settings could not be kept.
- `SettingCard`, a card of dense settings for any page, and `SettingRow`'s `dense` and `error`; a
  setting in `SettingsDialog` takes an `error` too.
- `CommandPalette`: `inPage`, the palette as the whole of a launcher's window, with `onHeight`,
  `folded`, `mark`, `working` and `foot.hints`. There and over the page: a command's second action
  on Tab (`tab`), the steps before the list (`trail`, `trailDetail`, `onBack`), the search held by the
  app (`query`, `onQueryChange`), the active row (`defaultActive`, `onActiveChange`) and `filter`
  `given`, which keeps the app's own order.
- `KeyCaps`: the keys to press as caps, by their names or as a shortcut is bound, with then between
  the two presses of a sequence. `ShortcutsDialog` and `CommandPalette` draw theirs with it.
- `PageState`: `line`, one quiet line with no box and no padding where a section's rows would be.
- `TextField`: `onSubmit` on a text area, sent by Enter or, with `submitKey` `modEnter`, by ⌘+Enter
  or Ctrl+Enter alone.

## Changed

- `Rail`: what it holds stands still while it collapses and expands, its edge passing over it; the
  mark and the icons no longer jump to the middle and slide back.
- `Rail` in a `Shell` with `desktop.trafficLights`: the mark of a rail that collapses is its toggle
  in both states, with a tooltip, and the name leads home, whatever `collapseWith` says. Collapsed
  the rail is 81 wide, and its mark and icons stand centered under the window's buttons in both
  states. A strip is as before.
