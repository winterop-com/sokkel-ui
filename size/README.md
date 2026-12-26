# Size budget

These are small Tidevann apps that hold the library to a size budget. They are not examples to open:
CI builds them to measure what the library costs an app. The apps are:

- `forms`: a settings page and a dialog with a schema form, and no engine.
- `dashboard`: stat and chart panels on ECharts, the range controls and a table.
- `map`: regions and sites on maplibre with a legend and a popup.
- `music`: the tracks of an album and the player bar.
- `forms-lean`: the forms app, built with `sokkelStyles()`, the core's Vite plugin.

The plugin replaces `styles.css` with `styles-base.css` and the list of sources of each module that
the app imports. The `forms` app takes all of `styles.css`. Thus `forms-lean` also measures the CSS
of an app that carries only the classes of its own modules.

`scripts/size-budget.ts` builds each app with Vite against the built packages. It measures these
sizes, gzipped:

- `start`: the JavaScript that loads with the page.
- `lazy`: the JavaScript that a dynamic import fetches later.
- The CSS.

`lazy` is the sum of every chunk that the app can fetch. Thus, if you split an engine into smaller
chunks, `lazy` grows although each page fetches less.

The dashboard has one more measure, `first`: what a page that draws one bar chart fetches before it
draws. This is the start and the chunks of the chart engine, the builder of the bar, the bar series of
ECharts and its grid. `first.fetches` in `budget.json` names these modules, and the measure includes
everything they import.

The script fails when an app grows past its budget in `budget.json`. It also fails when an app bundles
an engine that its budget does not list (ECharts, maplibre, React Flow, CodeMirror, Mermaid, dnd-kit).
The dashboard lists dnd-kit for its table. The drag layer of the table is in a lazy chunk that loads
only for a table that reorders. CI runs the script after it builds the packages.

The apps have no install of their own. They import the packages by their names from inside the
repository. Those names resolve through the links of the workspace and the `exports` of each package
to its `dist/`, as an installed copy does. `forms` imports only the core package. `dashboard` adds the
charts package, `map` the maps package and `music` the media package. Each of these three imports the
`styles.css` of the add-on after that of the core, in its own stylesheet.

If a change makes an app bigger on purpose, raise the budget of that app in the same PR.

```sh
bun run build
bun run size      # typecheck the apps, build them and compare each with its budget
```

On `styles.css`, five-sixths of the CSS is Tailwind's utilities. It has a rule for every class that a
core module names, even if the app does not draw that module. It leaves out only the primitives that no
part draws. Thus the classes of a part reach every app on `styles.css` (forms and music). With
`styles-base.css` or the plugin, they reach only the apps that import the part.

Tailwind reads every word of a module, also in comments and strings. Thus a comment that names a
utility (`shimmer`, `lowercase`) writes that utility. A class with two spellings
(`data-[highlighted]:` and `data-highlighted:`, `z-[1]` and `z-1`) writes two rules. Use the spelling
that is already in use. A tint (`bg-primary/10`) costs one rule, because `base.css` keeps Tailwind from
writing a second rule for browsers without color-mix.
