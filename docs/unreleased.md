# Unreleased

What changed since 0.38.12, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- One naming across the parts (`AGENTS.md` says it; `src/rules.test.ts` holds it): a held state is
  `x`, `defaultX` and `onXChange`; a value `value` and `onValueChange`; a pick `onSelect(item)`; a
  selection a part keeps `selected`, `defaultSelected` and `onSelectedChange`; a close `onOpenChange`;
  and one size scale (`2xs` to `2xl`, `md` the ordinary size). Every rename, old to new:
- One size scale. `size="default"` is now `size="md"` on `Button`, `SplitButton`, `DownloadButton`,
  `AttachmentList`, `SelectionBar`, `DescriptionList` (and `DescriptionListGroup`), `Code`,
  `DiffView`, `InlineField`, `DashboardEditActions`, and the primitives `Switch`, `SelectTrigger`,
  `NativeSelect`, `Avatar`, `Toggle`, `ToggleGroup` (and its items), `SidebarMenuButton`, `Item`,
  `Attachment`, `Card`, `CodeBlock`, `AlertDialogContent`, `AlertDialogAction`, `AlertDialogCancel`
  and the `Questionnaire` buttons; a `data-size` they set reads `md` where it read `default`.
- `Button`: the icon sizes become a size and `square`: `size="icon-xs"` is `size="xs" square`,
  `icon-sm` is `size="sm" square`, `icon` is `square`, `icon-lg` is `size="lg" square`.
  `buttonVariants` takes `{ variant, size, square, destructiveHover }` the same way, and `ButtonSize`
  (`'xs' | 'sm' | 'md' | 'lg'`) names the scale; a square button carries `data-square`, where
  `data-button-size` read `icon-*`. `InputGroupButton` takes `square` the same way (`icon-xs` is
  `size="xs" square`, `icon-sm` is `size="sm" square`), and `PaginationLink`, `CarouselPrevious`,
  `CarouselNext`, `AttachmentAction`, `CodeBlockCopyButton` and `MessageScrollerButton` draw square
  at `md`, `sm`, `sm`, `xs`, `xs` and `sm` by default.
- `IconButton`, `CopyButton`, `WindowedPaneButton`, `StarButton`: `size` is `xs`, `sm`, `md` or `lg`
  in place of `icon-xs`, `icon-sm`, `icon` or `icon-lg` (always square).
- `Chip`: `size="default"` is `size="sm"` and `size="control"` is `size="md"` (`ChipSize`).
- Value: `onChange` is now `onValueChange` on `TextField`, `SelectField`, `SecretField`,
  `SearchField`, `SliderField`, `CronField`, `CodeField`, `CodeEditor`, `FileField`,
  `AddressInput`, `TimeRangePicker`, `ThemePicker` (and `useThemeSettings`'s options),
  `MediaSlider` and `useSchemaForm`'s options; `DataTable`'s `searchField` and
  `useAttachmentField`'s props follow. `PeopleFilter`'s `chosen` and `onChange` are `value` and
  `onValueChange`. `PictureZones`' `onChange` is `onZonesChange`, `PermissionMatrix`'s
  `onChange(role, permission, granted)` is `onGrantChange`, `AssistantReplyVersions`' `onChange` is
  `onAtChange`, and a `VariablesBar` variable's `onChange` is `onValueChange` on a select and
  `onCheckedChange` on a toggle.
- Selection: `DataTable`'s `selection`, `defaultSelection` and `onSelectionChange` are `selected`,
  `defaultSelected` and `onSelectedChange`. `Tree`'s `onSelect(ids)` is `onSelectedChange(ids)`
  and its mode `selection` is `selectionMode`. `GraphCanvas`'s `onSelectionChange` is
  `onSelectedChange`; `PipelineGraph`'s `selection` and `onSelectionChange` are `selected` (a list
  there) and `onSelectedChange`, `onSelect` still hearing the step pressed.
- A pick is `onSelect`: `onPick` on `EmojiPicker`, `EmojiPickerPopover`, `BlockPicker` and
  `BlockPalette`, and `onChoose` on `CapabilityPicker`, `SeriesScopeDialog` and `ExampleList`
  (`ReactionPickerOptions` and `MessageComposerEmojiPicker` leave out `onSelect` now).
- Dismissal: `onClose` is now `onOpenChange`, called with `false`, on `EmojiPicker`, `PointMenu`,
  `Inspector`, `MapPopup`, `VideoStatsOverlay`, `BlockPicker`, `GraphOverlay` and `GraphNotice`.
  `Banner`'s `onDismiss` is `onOpenChange`, and `open={false}` draws nothing. `UploadTray`'s
  `onClose`, which clears the finished tray, is `onClear` (its `open` stays the rows unfolded), and
  `DocumentTabs`' `onClose(id)` is `onRemove(id)`.
- The sonner toast is removed: `primitives/sonner` and the `Toaster` it exported are gone, and
  `sonner` is no longer a peer dependency. The library has one toast, `primitives/toast` (Base UI's
  Toast): `Toaster` around the root once, and `toast.add({ title, description, type })` where
  sonner's `toast(title, { description })` and `toast.success(...)` stood.
- The `Loaders` module is removed: `LoadingBar`, `PageProgress`, `LoadingOverlay` and `useLongWait`
  now come from `Loading`, beside `ListSkeleton` and `Pending`, the one loading module.
- `ThemeToggle` is removed into `SchemeToggle`, named for the scheme it toggles: its `dark` and
  `onToggle` become `scheme` (`'light' | 'dark'`) and `onSchemeChange(scheme)`; left without
  `scheme`, `SchemeToggle` follows `useScheme` as before. `ThemeToggleWords`, `THEME_TOGGLE_WORDS`
  and `THEME_TOGGLE_PART` become `SchemeToggleWords`, `SCHEME_TOGGLE_WORDS` and
  `SCHEME_TOGGLE_PART`, and its message ids move: `themeToggle.toLight` to `schemeToggle.toLight`,
  `themeToggle.toDark` to `schemeToggle.toDark`. `SchemeToggle`'s `words` takes them too.
- `Composer`, `MessageComposer`: `onChange` is now `onValueChange`, under the one naming.
- `ComposerMentions` (the `mentions` of both composers): `onChange`, which hears the ids the text
  mentions, is now `onMentionedChange`.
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
- React Server Components: every module that uses hooks (or makes a context, or hands a prop a
  function) now starts with `'use client'`, 409 in all. Its plain values (the `*_WORDS`, `*_PART`
  and `*_MESSAGES`, the `*Variants`, constants and helpers) moved into a server-safe module beside
  it, `<module>.shared`, which the client module re-exports, so every import path keeps working in a
  client. Code a server runs reads a plain value from the `.shared` path, since through
  `'use client'` it gets a client reference, not the value: `BANNER_WORDS` from
  `@winterop-com/sokkel-ui/Banner.shared`, `buttonVariants` from
  `@winterop-com/sokkel-ui/primitives/button.shared`, `CHART_WORDS` from
  `@winterop-com/sokkel-ui-charts/kinds` as before (a module without the directive keeps its path).
  An app without a server renderer changes nothing.

## Added

- `<module>.shared` entry points, one beside each public client module that has plain values (271):
  its `*_WORDS`, `*_PART`, constants and helpers, importable from a server component.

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
  `commandList.label`, `loading.label` and `loading.page` (the loading parts' names, each part's
  `label` still first), `toast.close`, `issueMarks.label`, `chatNewDivider.label`, `boardGrip.move`, `code.label`,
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

- `Pending`, `PageState`'s loading line and a loading toast draw the `Spinner` primitive, and
  `ListSkeleton`'s bars the `Skeleton` primitive, so every spinner and skeleton is the same part; their
  looks are unchanged.
- The roles of `Banner`, `PageState`, `Problem`, `Callout`, the `alert` primitive and the toast are
  written down, in each part's doc comment and in the plan: which says what, and how long it holds.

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
- `Meter`, `Progress`, `BarList`, `DetectionGallery`, `DetectionOverlay` and `ImageAnnotations`:
  without a `format`, a share is written as a whole percent in the `LocaleProvider`'s locale, so
  under `locale="nb-NO"` it reads "42 %" and at its edges "<1 %" and ">99 %"; before, it was always
  written in en-US. Without a provider, and in en-US, it is unchanged ("42%", "<1%", ">99%").
- `DOWNLOAD_BUTTON_WORDS.share` is also given the share's edge (`percentShare`), and
  `FILE_PREVIEW_WORDS.rows` whether every row is shown.
- The forms size budget's start rises from 198.3 to 199.4 kB: the schema form's issue words now
  load with the form, so a catalog can translate them before the checker arrives.
- The design pin moves to sokkel-design 287e8ca (text-field's busy as it landed, with its spinner
  piece; table and text field built in sokkel-ui); `parts.test` checks the spinner, and the table's
  locale drift is gone.
- The design pin moves to sokkel-design e03a3da, whose specs take the one naming (the button's,
  chip's, select's and description list's sizes, the banner's `open` and `onOpenChange`, and the
  renamed callbacks); `parts.test` checks the new names.
- The design pin moves to sokkel-design 0ee7942 (the agenda's day, the repeat field's phrases and
  the set time given their messages, with the one naming); `parts.test` checks them.
