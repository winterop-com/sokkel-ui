# Unreleased

What changed since 0.41.6, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `SignIn` takes `identifier="email"`: the first field asks for an email address, named "Email"
  (`signIn.email`), drawn with the email keyboard and checked as an address, still `autocomplete`
  `username` for the password manager. It reaches the app as `values.user` as before, so nothing
  that reads `values.user` changes.

## Fixed

- `mapsVite()` resolves maplibre's worker from the maps package, so the map engine loads in the
  dev server under isolated installs (`bun install --linker isolated`) without the app listing
  `maplibre-gl` itself.
- `MapFollow`'s first move waits for the map to have its size, so a map drawn before it is given
  room (under a `SplitPane` on a phone) goes in to the followed thing rather than following it at
  world zoom.
- When a `MapFollow` ends, the map eases back to its `bounds` or its layers, unless the reader moved
  it meanwhile; it no longer stays where the follow left it.
- `sokkelStyles()` hears of files added while the dev server runs, so a new file that is the first
  to import a library module gets that module's styles without a restart.
