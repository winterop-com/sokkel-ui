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

- `DataTable`'s column `stack` takes `end`: the column stands at the end of a stacked card's title
  line, before its menu, such as a state or an amount, as wide as it is up to half the line, the
  title giving way. A press on a control in it is the control's, as in a lead. The title is now
  the first column that is neither `lead` nor `end`.

- `Deck` takes `presenterWindow`: the presenter's view (the slide, the next one, the notes and the
  time) opens in a window of its own beside the audience's, where P and the presenter view's
  button open it and the deck in the page shows the slide alone. The window draws the same deck,
  so both show the same slide and step. The deck's keys work in either window, and F there puts
  that window in full screen. Closing the window, by its own close button or with P from either
  window, goes back to the audience's view, and the deck going away closes it. Where the browser
  blocks the window, the presenter's view shows in the page as before. It wears the page's theme
  and stylesheets and follows them as they change. Left out, nothing changes
  (`@winterop-com/sokkel-ui-presentation/Deck`).

## Changed

- `SceneCanvas` says "The 3D view could not be loaded." (`sceneCanvas.failed`) where the scene did
  not load, naming the view as `Map` names the map, where it said "The 3D engine could not be
  loaded."; translated in the nb and fil catalogs. An app that translates the id itself may want to
  follow.

## Fixed

- `Markdown` and `PlainMarkdown` with `allowHtml` drop a `style` element with everything in it, as
  they drop a `script`. The sanitizer took away a style's tags alone, so its rules showed in the
  text as words.
- `Shell` with no `foot` draws no strip at the window's foot. With a `bottom` strip, such as a
  player, and no `foot`, it stood an empty status line beside the account; now the account stays at
  the rail's own foot and the bottom strip reaches the window's bottom edge, as the content does in
  a shell with neither.
- `Shell` keeps its page mounted when `foot` comes and goes. A page that shows the foot only while
  it has something to report lost its state, and ran its effects again, each time the foot appeared
  or went; an app that decided the foot from its route to get round it can decide it from what the
  page reports.
- `DataTable`'s stacked cards grow to a lead (`stack: 'lead'`) taller than the title's line, such as
  a cover or a name over its code, the title centered on it, where the lead ran over the lines under
  it. A card with leads is as tall as its values take, as one with a free title is.
- `DataTable`'s stacked cards set a line's value 12px after the column of names, where 8px let the
  widest name run into its value. The row's name belongs in the title, not a lead: a name over its
  code takes `stackTitle: 'free'`, and a lead stays a mark, a box or a cover. A table that led with
  the name left the next column floating beside it as the title; give that column `stack: 'end'`
  or a line of its own.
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
