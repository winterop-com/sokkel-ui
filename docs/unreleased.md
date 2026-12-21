# Unreleased

What changed since 0.46.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `MarkdownLinks.label(target, heading?)`: the words a `[[link]]` without a label of its own shows,
  such as a note's title for its path, so `[[runbooks/sync-inventory]]` reads "Syncing the
  inventory". `target` is what stands before the link's first `#`, trimmed and as written, a
  vault's prefix included (`harbor:runbooks/x` in `[[harbor:runbooks/x#Retries]]`), and `heading`
  what stands after it, or `undefined`. A link's own label (`[[target|words]]`) wins and the
  function is not asked; `undefined` or empty words keep today's. `onOpen`, `href`, `exists` and
  `embed` still get the target. The words are drawn as text, never as markdown or HTML, in an
  embed's framed link too and with `live={false}`.
