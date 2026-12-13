# Unreleased

What changed since 0.41.3, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `StatPanel` takes `direction` (`up`, `down` or `flat`, an arrow across) for the change's arrow,
  where the written `delta` does not say which way it goes (`(3)`, a sign after the figure). When
  omitted the arrow still follows the sign, now for the minus sign a locale writes (`−12 %`, U+2212)
  as well as `-`. `deltaDirection(delta)` is exported beside it.
- `Stat` takes the same `direction`, and its arrow follows either minus sign when it is omitted.
  `deltaDirection` is exported from `Stat` too.

## Fixed

- `StatPanel`'s change and what it is against (`compared`) drop under the title when the two do not
  fit one line whole, so a narrow tile no longer wraps its title or cuts `compared` short; the info
  and menu buttons stay beside the title.
- `Rating`'s star names plural on the total, not the star: the first star is `1 of 5 stars` (was
  `1 of 5 star`). The message id `rating.star` is unchanged; its English, Norwegian and Filipino
  messages now choose the plural by `{total}`.
