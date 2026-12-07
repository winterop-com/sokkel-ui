# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- Phrases that wrote a value themselves take it worked out, so each has a catalog message (no
  message id is lost: none of these had one). An app that gives its own takes the new arguments:
  `TAG_CHIPS_WORDS.rest(count, tags)`, the tags listed in the locale; `USAGE_LINE_WORDS.time(value,
  unit)`, from `usageTime(ms)`, and `speed(rate)` given the rate rounded (`usageSpeed`);
  `API_PLAYGROUND_WORDS.removeParam(name)`, undefined for a parameter with no name;
  `ASSISTANT_REPLY_WORDS.summary(state, count, total)`, from `toolSummary(calls)`;
  `BOARD_COLUMN_WORDS.over(past, limit)`, given how many it is past the limit, not the count;
  `REFRESH_WORDS.seconds(value, unit)`, from `refreshInterval(seconds)`; `CALENDAR_WORDS.hour(date)`,
  given a time on that hour; `EVENT_DETAILS_WORDS.when(start, end, span)`, from `eventSpan(event)`;
  `REPEAT_FIELD_WORDS.describe(frequency, every, days, date, day)`, its weekdays already listed, with
  `sayRepeat(words, rule, first, locale)` saying a whole rule in a repeat field's words;
  `SCHEMA_FORM_WORDS.use(fix)` and `fallback(value)`, given the value as text, and
  `removeEntry(field, key)`, with the new `removeRow(field, row)` for a row that has no key yet.

## Added

- `Rail`: `labels={false}` on `variant="strip"` draws the strip at the collapsed rail's size, for an
  icon strip beside a sidebar of the app's own: a 32 tile, each entry the collapsed rail's icon tile
  with a 16 icon and its label in the library's tooltip, a parent's flyout and the corner counts as
  the collapsed rail draws them. Unlike a `nav` rail held `collapsed`, it keeps the strip's `foot`
  stacked at its bottom and its tile as a link to `markHref`, and it never collapses or resizes.
  `labels` is true by default, and a `nav` rail ignores it.
- `AccountMenu`: in a strip's foot, with or without its labels, it draws a compact face: the avatar
  alone, centered on a square tile as large as the strip's other foot controls (36 with labels, 32
  without), its name in the library's tooltip beside it, the same menu opening beside the strip. It
  takes this from the strip (`RailStripFoot`, which the strip sets around its `foot`), so the app
  writes the same `<AccountMenu>` it puts in a rail's foot cell, whatever `collapsed` says.

- `TextField`: `busy` holds the value read only while the app adds or saves it, with a spinner at the
  control's end (before the issue mark when one shows), `aria-busy` on the control and the focus kept
  in it; Enter and Escape call nothing until it is done. `Field` takes `busy` for the spinner alone,
  for a control of the app's own.

- `Kiosk`: PageUp, PageDown, Home and End scroll the frame where the focused stop does not take the
  key, as nobody points at a wall: the aside while focus is in it beside the stage, else the frame,
  else the aside while the frame fits its room.

- The words the primitives and parts said outside their `words` have message ids, each still
  overridden by the prop it had: `dialog.close` (`DialogContent`'s corner close and the footer's
  Close), `sheet.close`, `spinner.label`, `pagination.*` (the landmark, Previous and Next with their
  names, More pages), `carousel.*`, `breadcrumb.*`, `sidebar.*` (its toggle, also the Mod+B
  shortcut's name, and the phone sheet's title), `messageScroller.*`, `questionnaire.*`,
  `progressRing.label`, `audioScrubber.label`, `barVisualizer.label`, `soundVisualizer.label`,
  `commandList.label`, `issueMarks.label`, `chatNewDivider.label`, `boardGrip.move`, `code.label`,
  `searchField.placeholder`, `quickAdd.placeholder`, `placeCommand.title` (`placeCommands`'s
  group), `facet.kind` (`countFacets`), and in the charts package `panelChart.*` (a panel's chart
  name where its title is not text) and `pivot.count`.
- `SchemaForm` says each issue in `SCHEMA_ISSUE_WORDS` (`schema/issues`, ids `schemaIssue.*`), which
  `words.issues` overrides word by word, and `SchemaView` each field's rules in `SCHEMA_RULE_WORDS`
  (`schema/read`, ids `schemaRule.*`, `words.rules`); `constraints(schema, words)` takes them.
- Phrases that formatted rather than said have catalog messages, their dates and numbers written
  in the locale: `dueText.title`, `boardCard.dueTitle`, `agenda.day`, `dayStrip.day`,
  `miniMonth.day`, `eventDetails.when`, `calendar.hour`, `calendar.changed`, `repeatField.yearly`,
  `weekday`, `weekdayName`, `describe` and `lastDay`, `filePreview.rows`, `tagChips.rest`,
  `usageLine.time` and `speed`, `apiPlayground.removeParam` and `took`, `assistantReply.summary`,
  `downloadButton.share`, `boardColumn.over`, `refresh.seconds`, `schemaForm.use`, `fallback`,
  `removeEntry` and `removeRow`, `typedConfirm.prompt` and `secretField.setWhen`.
  `TimeRangePicker` names its default presets with `timeRange.lastHours` and `lastDays`, and joins a
  range's ends with `timeRange.between`.
- A phrase given a node (`typedConfirm.prompt`'s code, `secretField.setWhen`'s live time) puts the
  node in its place in the translated message.
- `writeDay` (`lib/dates`) writes a date in American English with the options a catalog's date
  skeleton names, for a word's English default.

## Changed

- `DataTable`: the counts in its English words ("1,234 rows", "1–50 of 1,234", "3 selected", a
  group's count) are written in the `LocaleProvider`'s locale where its catalog does not say the
  word, so a table under `locale="de-DE"` says "1.234 rows"; before, they were always written in
  en-US figures. Without a provider they stay en-US.
- `DataTable`: with `paging="server"` and no `total`, the pager counts the rows on the pages before
  the one held, so it shows that page ("11–15 of 15", "Page 3 of 3") and First and Previous go back;
  before, it said page 1 of 1 and could not go back.

- `Composer`, `MessageComposer`: while the mention list is open, Home and End choose its first and
  last person, as every list of choices does, and the caret stays where it is; with the list closed
  they move the caret as before. `mentionKey` answers `first` and `last` for them.
- `TooltipContent`: the box stands 6 from its trigger by default, up from 4 (`sideOffset`), so its
  arrow clears the trigger. Every tooltip that takes the default moves with it, an `IconButton`'s
  name, a `Button`'s reason and `SwitchField`'s reason among them; the collapsed rail keeps its own 8.
- `FilterChip`: keyboard focus shows the focus ring, under `:focus-visible` only. On the face it
  rings the whole chip outside its edge, as a button's ring, where before the chip's
  `overflow-hidden` clipped the browser's outline; on the remove button it is drawn inside the
  button. `FilterBar`'s chips take it with them.
- `Composer`: `composerDictation.refused` reads "The microphone is not allowed. Allow it to
  dictate.", without "for this site", since every renderer reads the catalog. The id is unchanged.
- `FilterChip`: a set chip's value is drawn in the label text role (`text-label`), as its spec says,
  in place of `text-sm` at the medium weight.
- `CodeEditor`: the find bar's fields show their placeholder in `muted-foreground`.
- The design pin moves to sokkel-design a2f7425 (filter-chip and filter-bar specified, the cells
  notes of c27, c28 and c31 to c39); `parts.test` checks both filter parts.
- Dates in the calendar parts' and the due dates' English words are written as `Intl` writes
  them in `en-US`, the order their catalog messages write, so a word reads the same with and
  without a catalog: "Thursday, December 3" (was "Thursday 3 December"), "March 3, 2027", and
  `describeRepeat` the same way. A rule's weekdays are listed as the locale lists them ("Monday,
  Wednesday, and Friday"). `DownloadButton`'s share, `FilePreview`'s row count, a schema's rules
  ("1 to 3,600") and `ApiPlayground`'s time group their thousands, and `UsageLine` writes a time
  in seconds without a trailing zero ("1.2 s").
- Pagination's landmark is "Pagination" and its steps "Go to the previous page" and "Go to the
  next page"; the breadcrumb's landmark is "Breadcrumb"; the sidebar's toggle and rail are "Toggle
  sidebar", as its shortcut was.
- `SchemaForm`: the counts in its English words ("3 more fields", "Item 2", a map's row) are
  written in the `LocaleProvider`'s locale where its catalog does not say the word, as the data
  table's are. Without a provider they stay en-US.
- `DOWNLOAD_BUTTON_WORDS.share` is also given the share's edge (`percentShare`), and
  `FILE_PREVIEW_WORDS.rows` whether every row is shown.
- The forms size budget's start rises from 198.3 to 199.4 kB: the schema form's issue words now
  load with the form, so a catalog can translate them before the checker arrives.
- The design pin moves to sokkel-design 287e8ca (text-field's busy as it landed, with its spinner
  piece; table and text field built in sokkel-ui); `parts.test` checks the spinner, and the table's
  locale drift is gone.
