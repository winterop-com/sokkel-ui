# Unreleased

What changed since 0.42.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `SignUp` (and so `Setup`) takes `issuePlacement`: each field's issue, such as a password too
  short, an address that is none or the server's refusal in `issues`, is said as a line under the
  field by default (`below`), where it is typed, rather than behind the mark at its end; `mark` keeps
  the form's height as before.
- `Segmented`'s `optionWidth` (`@winterop-com/sokkel-ui/Segmented`, type `SegmentedOptionWidth`):
  `equal`, the default, keeps every option as wide as the widest label; `content` sizes each option
  to its own label with the same padding around every label, for labels of very different lengths
  ("XS" beside "Standard"). With `fill`, every option grows by the same amount.
- `StatusTile`'s `detailLines` (`@winterop-com/sokkel-ui/StatusWall`): how many lines the detail may
  take before it is cut with an ellipsis, 1 by default; `detailLines={2}` lets a long or translated
  detail wrap onto a second line.
- `DueText`'s `kind` (`@winterop-com/sokkel-ui/DueText`, type `DueKind`): `kind="expiry"` writes the
  date with its year ("Mar 4, 2029") and its tooltip as Expires or Expired in place of Due or
  Overdue; new words `dueText.expiryDate` and `dueText.expiryTitle`.
- `FileField` takes `issuePlacement`, as `TextField` and `DateField` do: `below` says its issues as
  lines under the zone in their ink rather than behind the mark.
- A refused file takes `message`, the reason in the app's own words (`CheckedRefusal`, from
  `@winterop-com/sokkel-ui/FileField` and `lib/uploads`): `FileField` says it in place of its own
  words, so a file a server refused is said under the zone with its name, as the field's own
  refusals are. `reason` stays the kind it is nearest.
- On a touch screen `FileField` leaves out "Drop a file here", which no finger can do, and offers
  "Take a photo" (`fileField.photo`) beside choosing a file, when it takes images (`accept` empty,
  `image/*` or JPEG). `camera` picks the camera: `environment` (or `true`, the default) faces away,
  `user` faces the person, `false` offers none. `cameraAccept` gives what the camera's input takes.
- `FilePreview` shows a `pdf` file given `src` in the browser's own viewer, 28rem tall (or filling
  its container with `fill`), with a link under it that opens it in a new tab (`filePreview.open`).
  Where the browser has no viewer of its own (`navigator.pdfViewerEnabled` false, as on most
  phones) it shows the link alone and says why (`filePreview.noViewer`). The frame has no sandbox,
  as Chromium shows no PDF in a sandboxed frame, so `src` must be a relative, http(s) or blob URL
  (any other shows no preview; `framable(src)` says which) that serves the file as
  `application/pdf` and that no one can make the app's own origin serve as HTML. A file a person
  uploaded is safest as a blob URL made from its bytes with `type: 'application/pdf'`.
- `FilePreview`'s image opens full screen when pressed, with `ImageLightbox`'s zoom, pan and keys,
  drawn there on the same checkered ground in a frame.
- `ImageLightbox` takes `checkered`: full screen, the image sits on a checkered ground in a frame,
  so its transparent parts show. `CHECKERED_GROUND` is that ground's classes.
- `DeckPlayer` plays and pauses its narration with K while the deck has the keys, as a video
  player does (`deckPlayerPlays` in `@winterop-com/sokkel-ui-presentation/DeckPlayer` says which key).

## Changed

- `FormBar` at the `foot` stands at the foot of what scrolls it on a page shorter than the window,
  on a wide screen as on a phone, rather than right under the content; the room between is left
  empty. `SaveBar` and `StepIndicator`'s bar do the same. A page whose content fills its scroller
  (`min-h-full` with the content `flex-1`) looks as before.
- `DataTable` draws no bar over an empty table whose bar would hold only the columns button: no
  `search`, `searchBy` or `toolbar`, no sort menu or view switch, nothing selected, and the rows
  neither loading nor failed. `bar` keeps it.
- `OneTimeCodeField` takes a pasted code written with spaces or dashes ("123 456", "123-456"),
  leaving them out (`codeFromPaste`), where it refused the whole paste before. A paste with any other
  character the places do not take is still refused.
- `StepsSlide`'s list stands centered in the room under the header, as its spec draws it, rather
  than right under the header.
- A chart's waterfall bars, a bullet's target ticks and a candlestick chart's OHLC bars fade to 25
  percent while another series is emphasized, as every bar and point does, rather than to 10.

## Breaking

- A typed field whose text no longer reads calls `onValueChange(null)`: `DateField`, `TimeField`,
  `DateTimeField`, `NumberField`, `MoneyField` and `ColorField`. Before, it kept the last value that
  read, so a form could send a date the field showed as wrong. An app that saves on every change, or
  reads null as the field emptied, now hears null while the text is unreadable (also part way
  through typing, as `2026-11-0`), and the value again once the text reads. An app that keeps its
  last value rather than take null still works: the field keeps the text as typed and says it.
