# Unreleased

What changed since 0.45.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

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
