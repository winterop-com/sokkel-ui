# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- `TooltipContent`: the box stands 6 from its trigger by default, up from 4 (`sideOffset`), so its
  arrow clears the trigger. Every tooltip that takes the default moves with it, an `IconButton`'s
  name, a `Button`'s reason and `SwitchField`'s reason among them; the collapsed rail keeps its own 8.
