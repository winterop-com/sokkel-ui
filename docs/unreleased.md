# Unreleased

What changed since 0.38.10, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `Shell`: with `routeKey`, a new page's heading no longer takes the focus from a part of the page
  that moved it there first, such as `Markdown` opened at a `line`. `awaitHeading` takes what had the
  focus as the route changed as a fourth argument, by default whatever has it when it is called.
