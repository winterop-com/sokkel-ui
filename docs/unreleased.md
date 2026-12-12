# Unreleased

What changed since 0.41.2, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- Translated catalogs: every package with words ships Norwegian Bokmål (`messages/nb.json`) and
  Filipino (`messages/fil.json`) beside its English one, to hand to `LocaleProvider`:
  `import nb from '@winterop-com/sokkel-ui/messages/nb.json'`, one per package, merged.
- `bun run messages --check` holds each translated catalog to the English. It fails an unknown id,
  a missing translation, a message that does not parse, other arguments than the English, and a
  message whose English changed since it was translated: each catalog keeps the English it was made
  from beside it (`messages/nb.from.json`), written by `bun run messages --stamp <locale> [id...]`.
