# Unreleased

What changed since 0.41.5, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- A shadcn registry of the parts, for agent tools that read one: `registry.json` at the repository's
  root, served at https://winterop-com.github.io/sokkel-ui/r/registry.json, with each item at
  `r/<name>.json` (`r/data-table.json`, `r/chart.json`, `r/use-copy.json`). An item is a component,
  primitive or hook module with what it is, its import path, its story, and the packages at this
  version as its `dependencies`; it carries no files, so the CLI installs the package and nothing is
  copied. `bun run registry` writes it, and `bun run registry -- --check` fails when it drifts.

- `Button` takes `href` (with `target` and `rel`): the button is then a real link drawn as a button,
  which a middle click opens in a new tab and a screen reader names a link, rather than an anchor
  given the button role. With `reason` or `busy` it is drawn as the shut button, since a link cannot
  be shut.
- `WizardView` takes `width`: `form` (the default) keeps a form's measure, `wide` takes more, and
  `full` takes the whole room, the body filling the page's height, for a step that is a map. Set it
  for the current step so the form steps keep their measure.

## Fixed

- `ActivityList`'s action with `href` and `Pagination`'s page links are links to a screen reader,
  no longer anchors with the button role, and Space no longer follows them.
