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

## Fixed

- `PaginationPrevious` and `PaginationNext` are as wide as their words again: they took the page
  links' `square`, so "Previous" and "Next" ran over the page numbers beside them. Under `sm`, where
  the words are hidden, the chevron stands alone in a box a finger wide. `square` still draws one
  square.
- `InlineValue` lines up with the `InlineEdit` values around it in a `DescriptionList`: its box now
  reaches into the gap before it as theirs does, where its text stood about 10px to the right. Its
  `data-slot` is `inline-edit-value` (was `inline-value`).
- `StatusChip` and `Chip` stay as wide as their words in a column that stretches its children, such
  as a `PanelSection`, a `Stack` or any flex column, where they stretched to its whole width.
- `Kiosk` holds its `foot` in sight at the frame's bottom while the rest scrolls, so a short room
  no longer cuts off the strip along the bottom, such as an alert ticker. Where everything fits it
  lays out as before.
- `InlineField` (at its default `md`) and a `bare` `AddressInput` draw the rule under their row
  that their docs describe, for a form whose rows are divided by rules, such as a message being
  written. An app that added `border-b border-border` to them itself can drop it; a row that should
  not be ruled takes `border-b-0` in `className`.
