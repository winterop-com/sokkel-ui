# Unreleased

What changed since 0.45.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Rail` `ribbon`, for an editor's strip whose presses (`onSelect` with `active`) switch a sidebar
  beside it, such as Pages, Search and Tags beside Home. The presses carry the selection: the active
  one wears the wash (in the expanded rail, the wash and its bar), and no place, nor a parent or a
  collapsed parent holding it, is marked, so with the sidebar folded nothing is. The place shown
  keeps `aria-current="page"`, which a screen reader says apart from a press's `aria-pressed`. Off by
  default; an app that passed `active: false` on its places to get this passes `ribbon` instead.
- `SubNav` `open`, `defaultOpen` and `onOpenChange`, and drag to close: with `onOpenChange`, its edge
  dragged well past `minSize` (the width under the pointer below half of it) fades the column, and
  released there folds it; the left arrow on the edge at the narrowest folds it too, a held key's
  repeats stopping at the narrowest. Folded, the column eases to no width as far as motion allows,
  its content kept and inert, and its edge stays a keyboard stop (`words.show`) whose Enter, Space or
  right arrow open it again; the pointer passes through it to the app's toggle, which reopens the
  column at the width it had before the drag. A fold or opening through the edge is said in a live
  region (`words.folded`, `words.unfolded`). New message ids `subNav.show`, `subNav.folded` and
  `subNav.unfolded`. Without `onOpenChange` the column resizes as before.
- `ResizeHandle` `onFold` and `foldBelow`, the edge's fold for any panel: a drag below `foldBelow`
  (half of `min` by default) marks the target `data-folding`, and a release there calls `onFold` with
  the size put back to where the drag started; a new press of the shrinking arrow at `min` calls it
  too.

## Changed

- KaTeX 0.19 and Mermaid 13: the optional peers `katex` and `mermaid` take `^0.18.2 || ^0.19.0` and
  `^12.3.0 || ^13.0.0`, so an app may stay on KaTeX 0.18 and Mermaid 12 or move to the new ones;
  nothing is dropped. An app on KaTeX 0.19 names it in its `overrides` (`"katex": "^0.19.1"`), as the README
  says. Under Mermaid 13 a diagram's labels are SVG text and an edge's label sits in a bordered tag,
  as Mermaid 13 draws them; `MermaidDiagram` keeps the theme's colors, typeface and corners in both.

## Fixed

- `SwitchField`: the help mark wears the focus outline every control wears on keyboard focus (`ring`,
  `focus-ring-width`, `focus-ring-offset` off), in place of the browser's own.
- `ReferenceField` writes what it points at in `foreground`, as the other fields do, where it took
  the ink of what held it, which on a popover in some themes is not foreground.
- `SceneCanvas` draws its keyboard focus ring inside the viewport, on a layer over the 3D drawing
  (`@winterop-com/sokkel-ui-scene`). It was an outline outside the box, which the canvas covered
  and any container that clips the viewport cut off, so a focused viewport showed no ring.
