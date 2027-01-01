# Unreleased

What changed since 0.49.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `Shell`: a closed side panel has no shadow. Before, below `lg` and on a phone, its shadow showed along the edge of the page.
- `cn`: a later shadow wins over each shadow of the tokens, so `shadow-none` removes `shadow-pop`.
