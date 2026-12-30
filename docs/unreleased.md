# Unreleased

What changed since 0.47.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `TopBar`: the current page keeps its place in a very narrow trail. When there is no room for the screens above, the
  first ones are not shown. They show when they get the focus. Before, the current page could go out of view.
- `Shell`: the command palette loads after the page is drawn, as the menus do, not when it first opens. Thus what a
  person types right after the first Ctrl+K goes to the palette, not to the field below.
