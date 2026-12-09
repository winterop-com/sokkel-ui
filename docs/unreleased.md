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

- `@winterop-com/sokkel-ui-scene` (new engine add-on, on three.js 0.187, which it carries as a
  dependency and loads the first time a canvas is drawn; `loadSceneEngine` fetches it ahead). Import
  its `styles.css` after the core's. three.js now draws every 3D scene.
    - `SceneCanvas` (`/SceneCanvas`): a 3D viewport. `objects` (`SceneObject`: `id`, `name`, `kind`
      of `box`, `sphere`, `cylinder`, `cone`, `plane`, `torus`, `mesh` with `mesh`, or `group` with
      `children`; `position`, `rotation` in degrees, `scale`, `color` as any CSS color) kept in step
      by id; `selected`, `defaultSelected` and `onSelectedChange` (a click picks, a click on nothing
      clears); `tool`, `defaultTool` and `onToolChange`; `space`, `defaultSpace` and `onSpaceChange`;
      `view`, `defaultView` and `onViewChange`; `snap` with `snapSteps`; `onTransformChange(id,
      transform)` on every frame of a handle drag and `onTransformCommit(id, transform)` once at its
      end; `defaultCamera`; `playing` with `onFrame(seconds)`; `grid`; a `ref` with `frame()`. With
      focus, Q, W, E and R pick the tool, F frames the selection and Esc drops it. Without WebGL it
      says so in place of the scene. Its words are `sceneCanvas.*`.
    - `ViewportOverlay` (`/ViewportOverlay`): pieces pinned to a corner or an edge of the viewport,
      `placement` (`top-left`, `top`, `top-right`, `right`, `bottom-right`, `bottom`,
      `bottom-left`, `left`), drawn as a floating bar with `bar`, a toolbar with `label`;
      `placeViewportOverlay` is its placement.
    - `AxisGizmo` (`/AxisGizmo`): the axes turned as the camera is, `view`, `defaultView` and
      `onViewChange` (pressing an end looks down that axis), `orientation`, `hideLabel`, `size`
      (`sm`, `md`). Its words are `axisGizmo.*`.
    - `TransformTools` (`/TransformTools`): select, move, rotate, scale and rect, `value`,
      `defaultValue` and `onValueChange`, `tools`, `orientation`, `size`. Its words are
      `transformTools.*`.
    - `TransformSpace` (`/TransformSpace`): world or local, `value`, `defaultValue` and
      `onValueChange`. Its words are `transformSpace.*`.
    - Inside a `SceneCanvas`, the gizmo, the tools and the space switch follow the canvas's view,
      camera, tool and space when given no value of their own.
- `PaneTabs` (new, `@winterop-com/sokkel-ui/PaneTabs`): a pane's own tab strip in small capitals,
  for any side of a workspace. `tabs` (`PaneTab`: `id`, `label`, `icon?`, `closable?`, `content?`);
  `value`, `defaultValue` and `onValueChange`; `onAdd` draws an add button, `menu` a more button with
  the pane's menu, `end` the app's own controls after them; `onRemove(id)` closes a closable tab from
  its button, a middle click, Delete or Backspace; `side` (`left`, `right`, `bottom`) opens the menu
  and tooltips toward the workspace's middle; `size` (`xs`, `sm`, `md`). Tabs with `content` draw it
  as their tabpanel; without, `panelId` and `paneTabId` compose the strip with the app's own panel.
  Its words are `paneTabs.add`, `paneTabs.menu` and `paneTabs.close`.
- `DockLayout` (new, `@winterop-com/sokkel-ui/DockLayout`): an editor's workspace, panes on the
  left, the right and the bottom around the documents (`children`), each a `PaneTabs` strip of
  `panels` (`DockPanel`: `id`, `title`, `icon?`, `content`). A pane folds to a strip of its panels'
  icons at its edge; a tab drags onto another pane's tabs, or onto an empty pane's edge while
  dragging (dnd-kit, with Space or Enter on the shown tab and the arrows from the keyboard); a double
  click on a tab maximizes its pane, Escape or the restore button gives the room back; a pane's edge
  resizes it (`ResizeHandle`); a closed panel comes back through the add button; the pane menu does
  every move without dragging. The layout is plain JSON (`DockLayoutValue`) held with `value`,
  `defaultValue` and `onValueChange`, or remembered under `id` through `lib/stored`;
  `dockLayoutReduce` takes the same steps. On a phone the side panes fold to their edges and open
  over the documents. Its words are `dockLayout.*`.
- `PaneTabs`: `addMenu`, dropdown menu items the add button opens in place of calling `onAdd`, and
  `renderTab(tab, drawn)`, which draws each tab in a wrapper of the app's, such as one that drags.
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
  renames a row in place, by a double-click, F2 or a menu item calling the row's `rename` (`actions`
  now hears a second argument, `TreeRowControl`), Enter keeps and Escape drops (new word
  `tree.rename`); a reason it gives back, at once or from a promise, or a promise that rejects
  refuses the name, and the field stays open with it and says the reason under it. A node with
  `renamable: false` is never opened for renaming. `rowToggles` (`TreeRowToggle`: `id`, `icon`, `iconOff?`, `label`, `value(node)`,
  `onValueChange(node, value)`) puts toggles such as show and lock at each row's end, shown on hover
  and kept in view while set; Tab from the focused row reaches them, and Space or Enter flips one.
- `LogView`: a bar over the log for a console. `levels`, `defaultLevels` and `onLevelsChange` pick
  the levels shown, with a toggle and its count for each; `filter` makes `query` hide the lines that
  miss it, and `defaultQuery` and `onQueryChange` put the search field in the bar; `collapse`,
  `defaultCollapse` and `onCollapseChange` fold every repeat of a line into its first with a count;
  `onClear` draws a Clear button. Each control shows once its handler or its default is given.
  `shownLines`, `levelCounts` and `LOG_LEVELS` are exported. New words: `logView.clear`, `collapse`,
  `filter`, `noMatch`, `levels`, `level.*` and `repeated`.
- `SchemaForm`: `layout` (`grid`, the default, or `inline`). `inline` draws an inspector's compact
  rows, a `PropertyGroup` of `PropertyRow`s with small controls, numbers scrubbed by their label, and
  each nested object a `ComponentSection`; lists, maps, long text and JSON keep their blocks. Both
  layouts draw built-in widgets the schema picks: a list of two to four numbers whose `minItems` and
  `maxItems` are the same is a `VectorField` (starting at zeros); a string of `format: "color"` a
  `ColorField`, with its alpha when `x-alpha` is true or its `pattern` takes eight hex digits; a
  number with `minimum`, `maximum` and `x-widget: "slider"` an editable `SliderField`; and a string
  with `x-widget: "reference"` a `ReferenceField` holding the id of what it points at, narrowed to
  `x-accept`'s kinds, from the new props `references` or `loadReferences`, with
  `renderReferenceIcon`. `x-widget` (`vector`, `color`, `slider`, `reference`) picks a widget the
  schema fits, and any other value keeps the form's own control; `field` still comes before all of
  them. `widgetOf`, `colorAlpha`, `vectorLength` and `acceptOf` are exported, with the types
  `SchemaWidget` and `SchemaFormLayout`. A string of `format: "color"` was a text box before.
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
- `PropertyGroup` and `PropertyRow`: an inspector's compact rows, each property's name in a label
  column the group sets to one width (`labelWidth`, in steps of the spacing scale, 24 by default),
  so every control starts at the same line. `PropertyRow` takes `label`, `htmlFor` and `size`
  (`xs` or `sm`).
- `VectorField`: two, three or four numbers in one row (`axes`: `xy`, `xyz` or `xyzw`), each with a
  tag in its axis color; a drag sideways on a tag scrubs that axis. It takes `value`,
  `defaultValue` and `onValueChange` (a `number[]`), `step`, `precision` and `size`.
- Axis colors: the tokens `axis-x`, `axis-y`, `axis-z` and `axis-w` (`bg-axis-x` and so on), in
  every theme and both schemes, legible under `on-fill` text.
- `NumberField`: `scrub`, so a drag sideways on the label changes the number, a `step` a pixel
  and a tenth of one with Shift, within `min` and `max`; drawn `bare` in a `PropertyRow`, the row's
  label is the handle. `size` (`xs`, `sm` or `md`) draws it small for a dense row.
- `useScrub` (`hooks/use-scrub`): the same drag on any element, for a part of an app's own.
- `SliderField`: `editable`, a number box to type in beside the slider in place of the value
  written out, and `size` for that box.
- `ColorField` and `ColorPicker`: `alpha`. The value is `#rrggbbaa`; the field writes the hex and an
  alpha percent beside it, its swatch over a checkerboard, and the picker gains an alpha strip.
  `ColorField` also takes `size`. `readColor(text, { alpha: true })` reads `#rgba`, `#rrggbbaa`,
  `rgba()` and `rgb(r g b / a)`, `Hsv` carries an optional `a`, and `alphaOf` and `withAlpha` read
  and set a color's alpha. Without `alpha` nothing changes: colors are `#rrggbb` as before.
- `ColorPicker`'s words gain `alpha` (`colorPicker.alpha`).
- `PaneTabs`: a `PaneTab` takes `count`, drawn after its label in figures as `Segmented`'s count
  is ("Problems 3"), and `disabled` with a `hint`: the tab shows but cannot be shown, still taking
  focus so the hint says why in a tooltip ("Not run yet").
- `ReferenceField`: `size` (`xs`, `sm` or `md`, the default), its height and text as the other
  fields of a row, so it stands at one height with them in a `PropertyRow`. On a phone its text is
  16px at every size, as the other inputs'. `SchemaForm`'s inline
  layout draws its reference widget at `sm`, as its other widgets.
- `PaneTabs`: a `PaneTab` takes `actions`, buttons that act on what it shows, at the strip's end
  before the add and more buttons while it is shown.
- `DockLayout`: a `DockPanel` takes `actions`, drawn in its pane's header while it is shown, before
  the pane's add, menu and fold buttons, so a panel's own tools (a console's clear, a timeline's
  zoom) live in the pane header rather than a second header inside the panel.
- `DockLayout`: `bottomSpan` (`documents`, the default, or `full`). With `full` the bottom pane
  spans the whole workspace, under the side panes too, as a video or 3D editor's timeline or
  console; the side panes stand beside the documents alone. `DockBottomSpan` is its type.

## Changed

- `LogView`'s level toggles are a finger wide on a phone, so their hit areas stay inside the bar: a
  framed log flush against a pane's edge no longer scrolls that pane sideways.
- `VectorField` on a phone (below the `md` breakpoint) wraps its axes, so each has room for its
  number and a tag wide enough to drag: two axes stay side by side, three stand one under another,
  four stand two by two. Desktop is unchanged. A `sm` `PropertyRow` on a phone sets its label by
  the control's first line, so it stays beside a wrapped vector's first axis.
- `Segmented`: an icon-only option is a finger wide on a phone, so its finger-sized hit area stays
  inside the control. `AssetGrid`'s view switch no longer reaches a few pixels past its pane at
  390 px wide, and its tile grid scrolls up and down only.
- `PaneTabs`: the shown tab's panel lays its content out as a column, so content that grows
  (`flex-1`) fills the pane's height.
- `AxisGizmo` names the view off the axes "Perspective" (`axisGizmo.persp`), where it said
  "Persp".
- `SliderField` with `inline` fills its container's width, where it was 14rem wide; the slider
  keeps at least 5rem.
