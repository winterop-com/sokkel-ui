# Unreleased

What changed since 0.41.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Shell`'s `phoneNav="tabs"`: below `md` the rail's first places (`phoneTabs`, four by default,
  those with an icon) also stand as a tab bar along the window's foot, each its icon over its label,
  the place shown marked, its ground running on under the home indicator and its tabs above the
  safe-area inset. The rail hands the shell its own groups, so nothing is given twice; the whole rail
  and the account stay in the drawer. The bar is `RailTabs` (`@winterop-com/sokkel-ui/Rail`), and
  its name is the new word `shell.places`. The podcast example uses it.
