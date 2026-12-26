# Unreleased

What changed since 0.46.6, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `DataTable`: Shift+F10 or the menu key opens the menu of the active row, in the table, grid and
  stacked views. It also opens with `actionButton` `none`. The menu opens under the row, at the
  start of the row. Escape or a choice gives the focus back to the table. Before, only a pointer
  could open the menu.
- `DataTable`: the grid now names its active row to a screen reader as the keys move it
  (`aria-activedescendant`, with an id on each drawn row). In a table with `editing`, it names the
  active cell. Before, the keys moved the row and a screen reader read nothing.
- `DataTable`: `label` tells a screen reader what the table is, such as Jobs.

## Changed

- Six messages are now two short sentences each, with no semicolon: `calendar.changeKeys`,
  `dragDrop.cancelled`, `filePreview.unreadable`, `mermaidDiagram.failed`, `periodIssue.otherType` and
  `pictureZones.drawing`. The Norwegian and Filipino texts changed in the same way.

## Fixed

- `DataTable` with `editing`: a first `-`, `+`, `.` or `,` typed on a number cell at rest now shows in the
  editor. Before, the editor opened empty, so `-` and then `5` saved 5.
- `DataTable` with `editing`, and `InlineEdit`: a number editor now writes and reads a number as the
  locale writes it. In `nb-NO` it opens on `1,5` and reads `2,5`. The field and the save use one
  reader. Before, the save dropped each comma, so a draft of `1,5` saved 15.
- `DataTable` with `editing`, and `InlineEdit`: a number, date or time editor never saves text that it
  cannot read. It refuses a lone `,` or `-` in place. The cell keeps the typed text with its mark
  after a press outside, and after its row scrolls out of the rows drawn. The editor opens on that
  text again. Before, the cell was blank, and the scroll saved null.
- `readHash` and `useHashRoute`: a hash with a percent sign that is not an escape, such as
  `#/reports/100%`, no longer throws. The part stays as written.
- `useStore` and `useStoreValue`: a store kept under a `key` gives its initial value on a server. It
  gives the same value in the first draw over a server's page, then the kept value. Before, a kept
  value that was not the initial one gave a hydration error, or a page that did not show it. `Store`
  has an optional `getServer` for this, which a store of the app can give too.
- `useSharedText` (from `CodeEditor`) can draw on a server. Before, it threw there.
- `useUploads`: an `upload` that throws at once fails only its file. Before, `add` and `retry` threw,
  the files after it did not start, and each file stayed `uploading`.
- `DataTable`: a `loadChildren` that throws at once gives the line that says so, with Try again.
  Before, it took the table down.
- A function of the app that throws at once now fails as one that rejects. This applies to `Tree` and
  `TreeSelect` (`loadChildren`, `search`), `AsyncSelect` (`load`), the `mentions` search of a composer,
  `ApiPlayground` (`send`) and `useAutoReload` (`readBuild`). Before, it took the part down or left
  it busy.
- `parseCoordinates` (maps), and `checkUrl` and `normalizeAddress` (tracking): a very long text with a long
  run of spaces, slashes or percent signs no longer takes minutes. The results are the same.
