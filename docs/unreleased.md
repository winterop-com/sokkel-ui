# Unreleased

What changed since 0.45.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `SwitchField`: the help mark wears the focus outline every control wears on keyboard focus (`ring`,
  `focus-ring-width`, `focus-ring-offset` off), in place of the browser's own.
- `ReferenceField` writes what it points at in `foreground`, as the other fields do, where it took
  the ink of what held it, which on a popover in some themes is not foreground.
- `SceneCanvas` draws its keyboard focus ring inside the viewport, on a layer over the 3D drawing
  (`@winterop-com/sokkel-ui-scene`). It was an outline outside the box, which the canvas covered
  and any container that clips the viewport cut off, so a focused viewport showed no ring.
