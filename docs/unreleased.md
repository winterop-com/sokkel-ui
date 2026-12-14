# Unreleased

What changed since 0.41.6, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `SignIn` takes `identifier="email"`: the first field asks for an email address, named "Email"
  (`signIn.email`), drawn with the email keyboard and checked as an address, still `autocomplete`
  `username` for the password manager. It reaches the app as `values.user` as before, so nothing
  that reads `values.user` changes.
