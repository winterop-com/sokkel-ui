# Unreleased

What changed since 0.46.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

- The fonts are IBM Plex Sans and IBM Plex Mono from Fontsource 6. The letters have the same shapes and widths as
  before. Arrows, `≤`, `≥`, `≈`, `‰` and check marks are now in Plex too. Before, the browser took them from a font of
  the system. On a screen with a low resolution, small text can look a little different, because the browser fits the
  letters to the pixels in another way.
- Fontsource 6 has only `woff2` files. An app that imports a `woff` file from these two packages by its path must use
  the `woff2` file.
