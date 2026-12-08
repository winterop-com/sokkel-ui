# Unreleased

What changed since 0.39.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- `FileKind` gains six values, `material`, `audio`, `script`, `scene`, `prefab` and `sky`: an
  app's exhaustive `Record<FileKind, ...>` or `switch` over it needs them.

## Added

- `AssetGrid` and `AssetTile` (new, `@winterop-com/sokkel-ui/AssetGrid`): a project's assets as
  tiles or as a `DataTable` list. `items` (`id`, `name`, `kind`, `thumbnail?`); `selected`,
  `defaultSelected` and `onSelectedChange`, a press choosing a tile alone, Cmd (Ctrl) adding one and
  Shift the run, with the arrows, Shift with them, Space and Cmd+A from the keyboard; `view`,
  `defaultView` and `onViewChange` (`grid` or `list`), the switch in the bar given the handler or the
  default; `tileSize` in pixels; `onOpen(item)` on a double-click or Enter; `draggable`, a tile or row
  dragging out through `DragDrop` as `ASSET_DRAG_KIND` carrying `{ row: item }`; `toolbar` for the
  app's tools in the bar. Its words are `assetGrid.*`.
- `lib/range-select` (new): `rangeSelect`, `rangeBetween` and `pressOf`, the press and Shift and Cmd
  selection `Tree` and `AssetGrid` share, for an app's own lists.
- `Tree`: in `selectionMode="multiple"`, Shift with a press or the up and down arrows chooses the run
  from the last row pressed, in the order shown, and Cmd (Ctrl) adds or takes away one row; Space
  does so from the keyboard. `selectionBehavior="replace"` draws no boxes and makes a plain press or
  Enter choose its row alone, as an editor's hierarchy does; with `"toggle"`, the default, each row
  keeps its box and a plain press still flips its row, so `TreeSelect` and every tree today keep their behavior. `onRename(id, name)`
  renames a row in place, by a double-click or F2 (Enter keeps, Escape drops; new word
  `tree.rename`). `rowToggles` (`TreeRowToggle`: `id`, `icon`, `iconOff?`, `label`, `value(node)`,
  `onValueChange(node, value)`) puts toggles such as show and lock at each row's end, shown on hover
  and kept in view while set; Tab from the focused row reaches them, and Space or Enter flips one.
- `LogView`: a bar over the log for a console. `levels`, `defaultLevels` and `onLevelsChange` pick
  the levels shown, with a toggle and its count for each; `filter` makes `query` hide the lines that
  miss it, and `defaultQuery` and `onQueryChange` put the search field in the bar; `collapse`,
  `defaultCollapse` and `onCollapseChange` fold every repeat of a line into its first with a count;
  `onClear` draws a Clear button. Each control shows once its handler or its default is given.
  `shownLines`, `levelCounts` and `LOG_LEVELS` are exported. New words: `logView.clear`, `collapse`,
  `filter`, `noMatch`, `levels`, `level.*` and `repeated`.
- `FileTypeIcon` and `FileKind`: the asset kinds `material`, `audio`, `script`, `scene`, `prefab`
  and `sky`, each with its icon and color.
- `Segmented`: a `Segment` takes an `icon` before its label, and `iconOnly` draws the icon alone,
  the label still naming it to a screen reader and in a tooltip.
