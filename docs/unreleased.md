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
- `MessageComposer` `attach`: add opens the browser's file picker, and the files picked, pasted or
  dropped on the composer wait in it as removable attachments until Send hands them to `onSend`
  (which now hears them: `onSend(files)`); `files` and `onFilesChange` hold them from the app.
  Send is open with files and no text.
- `ChatMessage`: `onAuthor` makes the author's picture and name a button; `reveal` scrolls the
  message into view and marks it; `editing` edits it in place (Cancel and Save, Escape and
  Enter); `lightbox` opens its pictures full screen in `ImageLightbox`.
- `Markdown` `mentions`: each `@handle` of the people given drawn as a chip, the reader's own in
  the warning wash, a button with `onOpen`. `mentionSpans` in `lib/mentions` finds them.
- `ThreadView` `typing`: who is writing a reply, between the replies and the reply box.
- `CallTile` `color` (the tile's ground in the person's color) and `speaking` (a ring inside its
  edge, named by the new word `callTile.speaking`).
- `ProfileRow` `presence`: the dot at the picture's corner.
- `AddressInput` takes `contacts` (each a `Contact`: a name, an address and a picture): typing
  offers the people who match under the field, best first, and picking one adds their address with
  their name; `suggestContacts` is the match, and `defaultText` the text typed on the first render.
  The mail example's composer suggests the people the post knows.
- `RepeatField` (`calendar/RepeatField`, preview): how an event repeats, as a choice named from its
  first day or a custom rule (every so many days, weeks, months or years, a weekly one on the weekdays
  toggled), when it ends, and the rule said under it. Its value is a `RepeatRule`; `calendar/repeat`
  holds `repeatDates`, which turns a rule into the times it falls on, and `describeRepeat`.
- `SeriesScopeDialog` (`calendar/SeriesScopeDialog`, preview): the question a change to a repeating
  event asks, this event, this and the following ones, or all of them, with Save or Delete.
- `Agenda` (`calendar/Agenda`, preview): several days as one list, each day under a head that stays at
  the top, Today and Tomorrow said, its events as `DayAgenda` lists them; `emptyDays="show"` lists the
  empty days too.
- `CallStage`: a filled stage takes focus, so the arrow keys, Page Up and Page Down, Space, Home
  and End scroll its tiles; its name is `words.label` (id `callStage.label`).
- `NetworkGraph`: a link's `label` is written at its middle, a `directed` link ends in an arrowhead
  at its target's dot, and a `dashed` one is drawn dashed; every line now stops at the dots' edges,
  and a network with labels is laid out with longer links to give them room. The casework example's
  link graph is a network of its entities, colored by kind, with the links labeled and directed.
- The World basemap draws finer coasts at a region's scale: from zoom 3.5 (`WORLD_DETAIL_ZOOM`) it
  draws Natural Earth's 1:50m countries (`loadWorldDetail`, about 1.4 MB, 450 kB compressed),
  fetched the first time a map is zoomed in that far, still with no network. A geometry `Basemap`
  takes `detail` (`BasemapDetail`: finer `geometry` and the `zoom` it is drawn from). The casework
  example's map of a fjord coast draws its bays and islands.

## Fixed

- `CallStage`: the bar stands after the tiles, keeping its own height and 12 under the last row
  rather than a fixed 80, and sticks 12 above the foot while a filled stage scrolls.
- `Rail`: a parent the active entry moves to or into after the rail mounts unfolds, however it was
  reached, and an app holding `expanded` hears it through `onExpandedChange`; a parent that is
  itself the active entry starts unfolded too. The casework example drops its own unfolding.
- `TabsList`: a row of tabs wider than its box, as on a phone, scrolls sideways under faded edges
  instead of pushing the page wide, and keeps the shown tab in view. The casework example's
  entities are split by kind in line tabs.
