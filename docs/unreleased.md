# Unreleased

What changed since 0.37.5, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Changed

- `TagsField`'s `full` is a plural: "Up to 1 tag" at one, its message
  `Up to {count, plural, one {# tag} other {# tags}}` (id `tagsField.full`, unchanged). A catalog
  that translates it may add the one form.
