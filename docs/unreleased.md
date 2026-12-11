# Unreleased

What changed since 0.41.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `DataTable`: an action drawn on the row with its label, `inline: 'label'` on a `DataAction`, the
  end column as wide as the widest row's actions; `inlineActions`, `hover` (the default) or
  `always`, for a table whose rows each exist for an action, which a stacked row on a phone draws
  before its menu too; and `reason` on a `DataAction`, which
  shuts it and says why under its label in the menu and in its row button's tooltip.
- `StatusServer` (`@winterop-com/sokkel-ui/StatusServer`): the server among the status line's
  facts, its state's dot and its name, with the state's words beside them while it does not answer
  or is in a state of the app's own; its states, colors and words are `ServerMenu`'s.
- `serverStates` and `SERVER_WELL` from `ServerMenu`: a server's states with their words and colors,
  and the colors a server is well in.
