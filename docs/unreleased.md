# Unreleased

What changed since 0.42.0, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `@winterop-com/sokkel-ui-presentation`, a new package beside `media`: the presentation parts,
  with no engine and no domain. An app that draws them installs it at the same version as the core
  and imports its `styles.css` after the core's. It holds the two titles over a picture below.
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
- `VideoPlayer`'s `overlay` now spans the whole player (what it held stays at the top left), so a
  part can take any corner, and the player sets `--video-bottom-held`: the height its controls
  (while they show) and two lines of captions (while a track is on) hold at its bottom, which
  anything drawn at the bottom keeps above. The first play button stands over the overlay.
