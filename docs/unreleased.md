# Unreleased

What changed since 0.45.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `SwitchField`: the help mark wears the focus outline every control wears on keyboard focus (`ring`,
  `focus-ring-width`, `focus-ring-offset` off), in place of the browser's own.
- `ReferenceField` writes what it points at in `foreground`, as the other fields do, where it took
  the ink of what held it, which on a popover in some themes is not foreground.
