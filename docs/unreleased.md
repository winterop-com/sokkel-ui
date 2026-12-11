# Unreleased

What changed since 0.41.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `useHashRoute` (`@winterop-com/sokkel-ui/hooks/use-hash-route`): the route in the location's hash
  for an app with no router, its `path` and `params`, followed as they change, with `href(path,
  params)` for a link and `navigate(path, params, { replace })` to go. `readHash`, `hashHref` and
  `navigate` are plain functions in `hooks/use-hash-route.shared`. The examples use it in place of
  their shared router.
