# Unreleased

What changed since 0.46.3, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `NoAccess`: an `action` that takes the full width, such as a form, is now as wide as the account
  card, with Sign out wrapping under it; it was as narrow as its own content before.
- Code highlighting: the first lines of a language are colored in full in Safari. Its engine compiles
  each grammar pattern the first time a line meets it, which for TypeScript can take a second or
  more on its own, and the one-second limit a line has to be colored counted that, drawing the rest
  of the line plain. Compiling no longer counts: a pass that compiled patterns and ran past the limit
  colors again with them compiled, and a line still slow to match is drawn plain as before.
