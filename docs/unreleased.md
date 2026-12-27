# Unreleased

What changed since 0.46.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `PromptDialog`: `destructive` gives Submit the destructive look, for an answer that removes something.
- `formatSize`, `limitsText`, `refusalText` and `attachmentOf` take a `locale` as their last argument, and
  `useUploads` takes `locale`. Without it, the functions write `en-US` as before, and the hook uses the
  locale of the app.

## Fixed

- `FileList`, `FileTile`, `FileField`, `MessageComposer`, `UploadTray` and `useUploads`: the size of a file has the
  decimal mark of the app's locale, such as `3,1 MB` in `nb-NO`. Before, it was always `3.1 MB`.
- `DashboardPanel` and `ChartFrame`: the figure in the head is 16 after a subtitle, so that the two do not read
  as one phrase.
