# Unreleased

What changed since 0.41.7, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Breaking

- An app's own `WordsPart` whose words always hold a phrase in a group or a list now names that
  phrase's arguments in `args` by its path (`'alerts.failed': 'count'`), and its `WordMessages` its
  message, or it fails to compile; before, such a phrase was never translated. `WordsPart` is now a
  type rather than an interface, so an interface can no longer merge into it. A part with no phrase
  below the top compiles as before.

## Added

- `LowerThird` (`@winterop-com/sokkel-ui-media/LowerThird`), a title over a video in
  `VideoPlayer`'s `overlay`: at the picture's lower left, an accent bar down its start edge, a small
  `kicker` letter-spaced in capitals in the accent's ink and a large bold `headline`, on a dark
  translucent ground; `tone` (`primary`, `neutral`, `good`, `warning`, `critical`) and `size`
  (`sm`, `md`, `lg`, each stepping up the type scale as the player grows). It shows while `open`
  holds, or while the player's playhead is between `from` and `to` (`onOpenChange` hears it enter
  and leave), sliding in from its start edge, at once under reduced motion.
- `ChapterBadge` (`@winterop-com/sokkel-ui-media/ChapterBadge`), at the picture's upper right:
  the chapter's number over the count (3 / 10), its title in the accent's ink and a segment per
  chapter, played, playing and to come. It follows the player's playhead through `chapters`
  (`MediaChapter`s, as `ChapterList` takes them), or `position`, or takes `index`, `count` and
  `title` from the app; a screen reader hears `chapterBadge.chapterOf`, "Chapter 3 of 10: The harbor
  at dawn". `chapterSegments(index, count)` gives the segments.
- `VideoPlayer`'s `overlay` now spans the whole player (what it held stays at the top left), so a
  part can take any corner, and the player sets `--video-bottom-held`: the height its controls
  (while they show) and two lines of captions (while a track is on) hold at its bottom, which
  anything drawn at the bottom keeps above. The first play button stands over the overlay.

- `sokkel-messages`, a bin in `@winterop-com/sokkel-ui`: the library's catalog tool run over an
  app's own words, kept in the library's shape (`<NAME>_PART` and `<NAME>_MESSAGES` beside each
  `<NAME>_WORDS`). `sokkel-messages --parts 'src/**/*.{ts,tsx}' --out messages` writes
  `messages/en.json`; `--check` fails a catalog the parts no longer make and a translation with an id
  the English lacks, a missing id, a message that does not parse, other arguments than the English,
  or English changed since it was translated; `--stamp nb [id...]` records the English a translation
  was made from. It runs with bun (`bun run`, `bunx` or a package script), which must be installed.
- A phrase in a group or a list of a part's words is translated: `WordsPart.args` and
  `WordMessages` (`@winterop-com/sokkel-ui/lib/words`) name it by its path inside the words
  (`args: { 'alerts.failed': 'count', 'steps.0': 'job' }`), `translateWords` and `partMessageIds`
  (`lib/catalog`) read the names there, and `bun run messages` writes its message under that id. A
  part whose words hold such a phrase must name it, or it fails to compile; a phrase under an optional
  word (a nested part's `Partial` words) may be named. `NestedPhrasePaths<W>` gives the paths. A
  part with no phrase below the top is typed as before (see Breaking for one that has one).
- `DataTable`'s column `stackLabel` takes a function, `(value, row) => ReactNode`, beside `true`
  and a word: it says the whole fact on a stacked card, value and name, so the name can follow the
  value ("1 run", "3 runs", "No runs"; a plural from `formatMessage` in
  `@winterop-com/sokkel-ui/lib/message-format`). An empty value goes to the function too, which
  decides what is said; a secondary fact it says nothing for is left out, and a line it says takes
  the whole line, unnamed. `true` and a word work as before.
- `Shell`'s `phoneNav="tabs"`: below `md` the rail's first places (`phoneTabs`, four by default,
  those with an icon) also stand as a tab bar along the window's foot, each its icon over its label,
  the place shown marked, its ground running on under the home indicator and its tabs above the
  safe-area inset. The rail hands the shell its own groups, so nothing is given twice; the whole rail
  and the account stay in the drawer. The bar is `RailTabs` (`@winterop-com/sokkel-ui/Rail`), and
  its name is the new word `shell.places`. The podcast example uses it.
