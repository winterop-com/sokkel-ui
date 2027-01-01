# Unreleased

What changed since 0.48.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- `Rail`: `collapseWith` is gone. Remove it. The rail now has one sidebar button, first in its head, at the same place
  in both states. `onCollapsedChange` gives the rail this button, as before.
- `Rail`: a `nav` rail no longer shows `mark`. You can remove it there. A `strip` shows it as before.
- `TopBarWords` has two more words, `hideSidebar` and `showSidebar`. An app that gives all the words of the type
  translates them too.

## Changed

- `Rail` and its `strip`: a count over an icon is gray. Before, each count was in the critical color, also a plain total.
  For something wrong that a person must look at, give the entry `countTone: 'critical'`.

## New

- `Rail`: Mod+B presses the sidebar button, also while the user types in an input. An editor of rich text keeps the keys,
  and an app's own binding for them wins. The tooltip of the button shows the keys.
- `Rail` in a desktop window: the sidebar button is just after the window's buttons, collapsed or not, and the name is
  after it. The row below the window's buttons is gone. It stays only in a shell without a top bar.
- `TopBar`: `sidebar` puts the same button at the start of the bar, for a frame without a rail, such as an editor. Do not
  give `mark` to the top bar of an editor.
- `DockLayout`: `toggleOutside` leaves out the fold and open buttons of a side whose button is in another place.
- `useDockLayout` (`DockLayout`) holds a layout for an app that folds a pane from outside. Give `toggle('left')` to
  `sidebar` of `TopBar`. Give `value` and `onValueChange` to `DockLayout`, with `toggleOutside={['left']}`.
- `useShortcuts`: with `{ fallback: true }`, the bindings of a part are after those of the app.
