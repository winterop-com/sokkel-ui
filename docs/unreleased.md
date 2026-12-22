# Unreleased

What changed since 0.46.3, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `Rail`: a collapsed rail and a strip (with or without labels) whose entries are more than its
  height holds no longer show the browser's classic scroll bars, where scroll bars take room. The
  vertical bar took the column's width and brought a horizontal one with it; the column now scrolls
  by wheel, touch and keyboard without a bar, never sideways, its entries keep their width, and its
  top and bottom edges fade where more waits above or below. The expanded rail keeps its scroll bar.
- `NoAccess`: an `action` that takes the full width, such as a form, is now as wide as the account
  card, with Sign out wrapping under it; it was as narrow as its own content before.
