# Unreleased

What changed since 0.38.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `MessageRow` takes `density="compact"`: the sender, the subject with the text after it, the labels
  and the time on one line, for a long list. The mail example's compact setting uses it.
- `AttachmentList` takes `onOpen` and `onDownload`: a press on a file's tile opens it, and a
  download button saves it, with the words `open` and `download`. The mail example opens a letter's
  files in a dialog or a new tab and saves them to disk.
