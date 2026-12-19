# Unreleased

What changed since 0.46.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- `primitives/popover` loads Base UI's popover after the page is drawn, as the menus already do,
  so a page's start JavaScript no longer carries it: 2.5 to 2.8 kB gzipped less in the size budget's
  forms and dashboard apps, whose dialog and select keep Base UI's shared floating code, and 7.5 kB
  less in its map and music apps, whose rail was their only popover. The popover is fetched once the page is drawn, or as soon as a trigger is pointed at, focused or
  pressed. Until it is here a trigger is a stand-in with the same element and attributes as Base
  UI's closed trigger, a press or the focus on it carried over to the real one; a popover held open
  from the start opens once it is here. Every part that opens a popover (`Rail`'s flyouts, the time
  range picker, `DataTable`'s columns, `IssueMark`, the pickers, `Search` and the rest) follows.
