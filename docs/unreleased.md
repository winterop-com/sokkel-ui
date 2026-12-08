# Unreleased

What changed since 0.39.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- `FileKind` gains six values, `material`, `audio`, `script`, `scene`, `prefab` and `sky`: an
  app's exhaustive `Record<FileKind, ...>` or `switch` over it needs them.
- `RailMode` gains `none`: an app's exhaustive `switch` over it needs it.
- `SidePanel`'s tabs are drawn as `PaneTabs`: small capitals with a line under the shown tab, in
  place of filled pills. Its props are as before. Its header keeps room at its end for the shell's
  panel toggle only when it stands in `Shell`'s `panel`, where the toggle is.

## Added

- `PaneTabs` (new, `@winterop-com/sokkel-ui/PaneTabs`): a pane's own tab strip in small capitals,
  for any side of a workspace. `tabs` (`PaneTab`: `id`, `label`, `icon?`, `closable?`, `content?`);
  `value`, `defaultValue` and `onValueChange`; `onAdd` draws an add button, `menu` a more button with
  the pane's menu, `end` the app's own controls after them; `onRemove(id)` closes a closable tab from
  its button, a middle click, Delete or Backspace; `side` (`left`, `right`, `bottom`) opens the menu
  and tooltips toward the workspace's middle; `size` (`xs`, `sm`, `md`). Tabs with `content` draw it
  as their tabpanel; without, `panelId` and `paneTabId` compose the strip with the app's own panel.
  Its words are `paneTabs.add`, `paneTabs.menu` and `paneTabs.close`.
- `SidePanel`: `side` (`right`, the default, or `left`, its edge and resize edge at its right); `onAdd`, `menu` and `onRemove` from `PaneTabs`, and `closable`
  on a `SidePanelTab`. A panel with an add or a menu heads even one tab as tabs.
- `Dock`: a tabs form, `tabs` with `value`, `defaultValue` and `onValueChange`, and `onAdd`,
  `onRemove` and `menu`, drawn as `PaneTabs` at the bottom with the tools and the fold control at the
  strip's end. `title` and `children` are now optional; the title form is as before.
- `TopBar`: `center`, a slot centered on the bar whatever its start and end hold (the window's center
  where the bar spans it), for play controls or a mode switch; below `md` it wraps to a row of its
  own under them, and `Shell`'s and `AppBar`'s bar grows to hold it.
- `Shell`: `railMode="none"` draws no rail and no menu button at any width, for a frame with no
  places to go, such as an editor's.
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
- `ComponentSection` (in `Inspector`): a foldable inspector section for one component of a thing,
  with `title`, `icon`, `open`/`defaultOpen`/`onOpenChange`, `enabled`/`defaultEnabled`/
  `onEnabledChange` (a box in the header; off mutes the title and dims the body) and `menu`
  (`DataAction[]`, as a tree row's `actions`). Words `componentSection.menu` and
  `componentSection.enabled`. `InspectorSection` is unchanged.
- `SwatchPicker`: one of a few pictures to choose, as a radio group of image tiles with the chosen
  one ringed: `value`/`defaultValue`/`onValueChange`, `options` (`{ value, label, image }`, the image
  a URL or a node), `size` (`sm`, `md`, `lg`), `label` and `disabled`. `BasemapGallery` (maps) now
  draws one, with its props and looks unchanged; its arrow keys now move between the basemaps.
- `ReferenceField`: points at one object or asset, with its icon and name, a clear button and a
  pick button that opens a search list (`AsyncSelect`): `value`/`defaultValue`/`onValueChange`
  (`Reference | null`), `accept` (kinds), `options` or `loadOptions`, `renderIcon`, `label`,
  `disabled` and `invalid`. Inside a `DragDrop` it takes a dropped thing that carries an `id` in its
  `value` or `value.row` (`referenceOf`), of a kind it accepts. Words `referenceField.*`.
- `AsyncSelect`: `pickButton` draws the closed one-value select as an icon button, for a part that
  shows the value itself, and `anchor` opens the list under another element.
- `Composer`: `context` (`{ id, label, icon? }[]`), chips over the text for what the message is
  about, removable with `onRemoveContext(id)`; and `note`, a short line under the field.
