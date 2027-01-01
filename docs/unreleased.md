# Unreleased

What changed since 0.49.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## New

- Code has colors for 20 more languages: C, C++, C#, Dart, Dockerfile, Go, HCL, Java, Just, Kotlin, Lua, Makefile, PHP,
  Protobuf, Ruby, Scala, SCSS, Swift, TOML and Zig. `Markdown`, `Code` and `FilePreview` use them without a change. Each one
  loads when a page first shows it. An app no longer needs `registerLanguage` for these.
- More names for the languages from before, such as `jsonc`, `mjs`, `patch` and `console`.
- `FilePreview` colors a file whose full name tells the language, such as `Dockerfile` or `Makefile`.

## Fixed

- `Shell`: a closed side panel has no shadow. Before, below `lg` and on a phone, its shadow showed along the edge of the page.
- `cn`: a later shadow wins over each shadow of the tokens, so `shadow-none` removes `shadow-pop`.
