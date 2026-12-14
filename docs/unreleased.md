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
