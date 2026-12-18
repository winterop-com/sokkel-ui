# Unreleased

What changed since 0.43.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Rail` lists an app's own things, as a chat or notes app's sidebar does, with four options; left
  out, each draws as before (`@winterop-com/sokkel-ui/Rail`):
    - a group's `titleStyle`: `caps`, the default, the small upper-case title; `sentence`, the title
      as written at the size of an entry's label, for pinned items or projects;
    - an entry's `openIcon`, the icon a parent shows while unfolded (a folder that opens), drawn in
      place of its chevron; on a parent with a page of its own the icon is the button that folds it;
    - `actions(entry)`, an entry's menu (rename, move, delete, as `DataAction`s, as `Tree`'s
      `actions`): a more button at the row's end, shown on hover or keyboard focus and a Tab stop
      after the entry, and the same menu on a right-click; a new word `rail.actions`
      ("Actions for {item}") names the button;
    - `activeStyle`: `bar`, the default, the accent bar at the active entry's start over its wash;
      `wash`, the wash alone, its corners rounded all round.
