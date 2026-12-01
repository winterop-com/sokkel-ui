# Unreleased

What changed since 0.38.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `MessageRow` takes `density="compact"`: the sender, the subject with the text after it, the labels
  and the time on one line, for a long list. The mail example's compact setting uses it.
- `AttachmentList` takes `onOpen` and `onDownload`: a press on a file's tile opens it, and a
  download button saves it, with the words `open` and `download`. The mail example opens a letter's
  files in a dialog or a new tab and saves them to disk.
- `WeekGrid` and `MonthGrid`: `onCreateEvent` hears a press or a drag on empty time (a day's hours,
  the all-day strip, a month's days) with the stretch it covers, an outline drawn while it is dragged;
  `createMinutes` sets how long a pressed one lasts. In the month the day's number then opens the day.
- `WeekGrid`: `workingHours` shades the hours outside the working day and the days not worked, and
  `secondZone` adds a gutter of hours in another zone, each zone named over its gutter (`zoneLabel`).
- `EventDetails`: a person's `reply` (accepted, declined, tentative, none) marks their picture and
  lists the people with their replies under a count, the `organizer` first; `reply` with
  `onReplyChange` asks the reader's own answer at the foot.
- `ImageAnnotations`: `onDraw` turns the picture into a place to draw, a drag drawing a new box
  dashed under a crosshair and handing its rectangle (`ImageRect`, in shares of the picture) to the
  app when let go; Escape drops it, and a drag too small to see draws nothing.
- `FileList`: an entry's `marks` (`FileMark`: a dot in a tone, or an icon) stand after its name, in
  the rows and on a `FileTile`; `columns` adds the app's own columns after the listing's, reading
  fields an entry carries beside `FileEntry`'s, `hide` leaves out the size, time or owner, and
  `sortFiles` sorts by an app column's `sortValue` given the columns.
- `FileField` takes `variant="compact"`: an attach button named by the label, and the files as
  chips after it, each removable, for a message being written. The mail example's composer uses it.
