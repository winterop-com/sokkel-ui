# Unreleased

What changed since 0.47.2, for the next release's notes. A release copies this into its GitHub
release and empties it.

## New

- `useKeepFocus` (`hooks/use-keep-focus`): when the control with the keyboard focus goes away, the nearest control in the
  same area gets the focus. `Shell`, `SignIn`, `SignUp` and `Setup` use it already. An app without them calls it one
  time, at its root.

## Fixed

- The keyboard focus is no longer lost when a press removes or replaces the control: the edge of the rail, Clear on a
  `FilterChip`, Remove on a file, a track or a filter, a banner's Dismiss, the folds of a `DockLayout`, Undo and Redo in
  the `PipelineEditor`, and many more. A button that is disabled only while it saves gets the focus back. It also
  works for a control that a class hides, as a mail list in a narrow window when a mail opens.
- `Position`, `MediaBar` and `VideoPlayer`: the times of a recording of an hour or more have enough space. Before,
  they went over the slider.
- `Shell`: the palette takes the letters that a person types directly after its first opening. Before, the first 300 ms
  of typing were lost. `DateField`, `DateTimeField` and `TimeRangePicker` also open their calendar without that wait.
