# Unreleased

What changed since 0.43.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Fixed

- `PaginationPrevious` and `PaginationNext` are as wide as their words again: they took the page
  links' `square`, so "Previous" and "Next" ran over the page numbers beside them. Under `sm`, where
  the words are hidden, the chevron stands alone in a box a finger wide. `square` still draws one
  square.
- `InlineValue` lines up with the `InlineEdit` values around it in a `DescriptionList`: its box now
  reaches into the gap before it as theirs does, where its text stood about 10px to the right. Its
  `data-slot` is `inline-edit-value` (was `inline-value`).
- `StatusChip` and `Chip` stay as wide as their words in a column that stretches its children, such
  as a `PanelSection`, a `Stack` or any flex column, where they stretched to its whole width.
- `Kiosk` holds its `foot` in sight at the frame's bottom while the rest scrolls, so a short room
  no longer cuts off the strip along the bottom, such as an alert ticker. Where everything fits it
  lays out as before.
- `InlineField` (at its default `md`) and a `bare` `AddressInput` draw the rule under their row
  that their docs describe, for a form whose rows are divided by rules, such as a message being
  written. An app that added `border-b border-border` to them itself can drop it; a row that should
  not be ruled takes `border-b-0` in `className`.
