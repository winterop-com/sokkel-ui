# Unreleased

What changed since 0.42.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `@winterop-com/sokkel-ui-presentation`, a new package beside `media`: the presentation parts,
  with no engine and no domain. An app that draws them installs it at the same version as the core
  and imports its `styles.css` after the core's. It holds the deck and its slide layouts and the two
  titles over a picture below.
- `@winterop-com/sokkel-ui/lib/chapters`: the chapter helpers (`chapterIndex`, `chapterSpan`,
  `chapterStarts`, `MediaChapter` and the rest), now in the core, as the media and presentation
  packages both read them; `@winterop-com/sokkel-ui-media/chapters` and `ChapterList` still export
  them.
- `LowerThird` (`@winterop-com/sokkel-ui-presentation/LowerThird`), a title over a video in
  `VideoPlayer`'s `overlay`: at the picture's lower left, an accent bar down its start edge, a small
  `kicker` letter-spaced in capitals in the accent's ink and a large bold `headline`, on a dark
  translucent ground; `tone` (`primary`, `neutral`, `warning`, `critical`) and `size`
  (`sm`, `md`, `lg`, each stepping up the type scale as the player grows). It shows while `open`
  holds, or while the player's playhead is between `from` and `to` (`onOpenChange` hears it enter
  and leave), sliding in from its start edge, at once under reduced motion.
- `ChapterBadge` (`@winterop-com/sokkel-ui-presentation/ChapterBadge`), at the picture's upper right:
  the chapter's number over the count (3 / 10), its title in the accent's ink and a segment per
  chapter, played, playing and to come. It follows the player's playhead through `chapters`
  (`MediaChapter`s, as `ChapterList` takes them), or `position`, or takes `index`, `count` and
  `title` from the app; a screen reader hears `chapterBadge.chapterOf`, "Chapter 3 of 10: The harbor
  at dawn". `chapterSegments(index, count)` gives the segments.
- `Deck` (`@winterop-com/sokkel-ui-presentation/Deck`): a slide set on a 16:9 stage laid out at one
  size and scaled to its container, dark in either scheme, for a talk and an explainer alike. It
  holds the slide and step (`slide`, `defaultSlide`, `onSlideChange`, `step`, `defaultStep`,
  `onStepChange`), goes on with the arrows, Space, Page Up and Page Down, Home and End, F for full
  screen, P for the presenter view (`view`: the slide, the next one, the speaker `notes` and the
  `elapsed` time from the app's clock) and C for captions, with a progress line under the slide.
  Given `cues` (a slide and step at a second) and a `position` from the app or a media element, it
  plays timed: the cue in force sets the slide and step and the keys ask `onSeek`. `captions` are
  drawn in the viewer's caption settings, the ones `VideoPlayer`'s captions menu keeps, and the stage
  sets `--video-bottom-held` so a `LowerThird` or `overlay` on it keeps above them.
- `DeckPlayer` (`@winterop-com/sokkel-ui-presentation/DeckPlayer`): a `Deck` played to a narration in
  the core's `AudioPlayer` under it (`src`, `cues`, `captions`); `useMediaPosition(element)` reads
  any media element's position for a `Deck` of the app's own.
- The slide layouts, each in `Deck`'s `slides`: `TitleSlide` (a kicker, a headline, a subtitle),
  `StepsSlide` (numbered steps in square tiles, the current one in the accent and the ones to come
  dimmed or hidden by `later`), `StatementSlide` (a statement, or a big `figure` over it),
  `ComparisonSlide` (before and after, the side after shown at its second step), `QuoteSlide`,
  `PictureSlide` (a picture filling the slide with a `LowerThird` on it) and `Slide`, a free slide
  that takes children, a chart among them. `Kicker` is the small letter-spaced line in the accent
  they share, and `useSlideStep` (`slide-step`) gives a slide of the app's own the deck's step.
- `VideoPlayer`'s `overlay` now spans the whole player (what it held stays at the top left), so a
  part can take any corner, and the player sets `--video-bottom-held`: the height its controls
  (while they show) and two lines of captions (while a track is on) hold at its bottom, which
  anything drawn at the bottom keeps above. The first play button stands over the overlay.
- `ChoiceList` takes `readOnly`, such as while its form is sent: the choice stays shown and filled,
  and a press, the arrows and Space leave it as it is (focus still moves through the rows); the
  radio group says `aria-readonly`, and a read-only row draws no hover fill and no pointer.
- `Columns` takes `min="2xs"` (5rem), the narrowest column, so three figure tiles stand in a row on a
  phone.
- The message format (`lib/message-format`, and so every catalog) reads the number skeletons
  `sign-except-zero` (concise `+?`), a sign on every number but zero, as a change is written
  (`{delta, number, ::sign-except-zero}` gives +3, -3 and 0), and `sign-always` (`+!`), a sign on
  zero too. Each sign follows the locale, as nb's minus sign does.
- `sokkel-messages --check` (and `bun run messages --check`) fails a `plural` or `selectordinal`
  branch the catalog's locale can never choose, such as `few` in a Norwegian message: a branch is
  `other`, `=N` or one of `new Intl.PluralRules(locale, { type }).resolvedOptions().pluralCategories`,
  and the English catalog is held to English's. The core's nb and fil catalogs drop the ordinal
  branches it caught in `cron.ordinal`, `repeatField.describe` and `repeatField.monthly`; what they
  say is unchanged.
- Verified translations: `sokkel-messages --verify <locale> [id...]` (and `bun run messages
  --verify`) records that a person who speaks the locale checked its messages, in
  `messages/<locale>.verified.json` beside the catalog: by id, `{ "from": <the English>, "text":
  <the translation> }` as both stood, every translated message when no id is named. An entry counts
  only while both still match; `--check` warns of one that no longer does as a stale verification,
  without failing. `--status` prints, per locale, how many messages are translated, stale (English
  changed since stamped) and verified.

## Fixed

- A token text size beside a text color keeps both: `cn` (`@winterop-com/sokkel-ui/lib/cn`) knew
  most of the tokens' sizes but not `statistic-hero`, `eyebrow`, `brand-name`, `welcome-title` and
  `emoji`, so a later color dropped them. `CodeReadout`'s `size="lg"` drew its digits at the body
  size, as did any other part that set one of them beside a color.
- `BarList`'s quiet bars (every bar but the chosen one) are drawn in `muted-foreground` at 75
  percent rather than 40, so they keep 3:1 against their track in every theme, light and dark; in
  dark they were barely brighter than the track.
- `sokkelStyles()` (`@winterop-com/sokkel-ui/vite`) draws a part the app starts to import while the
  dev server runs, after the page loads again, without a restart. In the dev server it now writes the
  parts' lists to a file in Vite's cache folder (`node_modules/.vite/sokkel-ui/sources.css`) that the
  stylesheet imports, since Tailwind builds a stylesheet again only when a file it read changes on
  disk. Builds are as before.
- A `Stat`'s value no longer breaks inside a figure: it stays on one line and steps down the type
  scale (a tile's `text-statistic`, then `text-page`, `text-base`, `text-sm`, `text-xs`, `text-2xs`)
  by its own measured width against the room its tile gives it, so a ten-character sum in a third of a
  phone's width steps down while a short one beside it keeps its size. Before it is measured, such as
  in server rendering, it takes the step the tile's width alone suggests, as before; only a value too
  wide at the last step wraps, and then only at its spaces.
