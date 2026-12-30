# Unreleased

What changed since 0.46.14, for the next release's notes. A release copies this into its GitHub
release and empties it.

## New

- `VideoPlayer` has a menu of sound tracks after the captions: `soundTracks`, `soundTrack` and
  `onSoundTrackChange`. In a narrow player, the sound tracks are in the More menu. The app plays the
  chosen track. The new word is `videoPlayer.soundTrack`.
- `Toaster` has `place`: `bottom-end` (the default), `bottom`, `top-end` or `top`. At the top, the
  stack grows down, and a swipe up closes a toast.

## Fixed

- The controls of a `VideoPlayer` stay inside the player at every width. Before, a full row lost its
  last buttons, such as full screen. Now the title gives way first, and then the buttons use a second
  line. The captions stay above both lines.
- `VideoPlayer` keeps what the viewer does around a network error. Before, a paused video played by
  itself after a try, and a pause or a seek during a try was lost.
- The captions of `VideoPlayer` show `&` for `&amp;`, and also read the other character references.
- The Enter that ends a word of an input method (Japanese, Chinese, Korean) no longer saves or sends.
  This applies to `AddressInput`, `BlockPicker`, `CommentComposer`, `ConversationHistory`,
  `EmojiPicker`, `FilterBar`, `PromptDialog`, `TextField`, `Tree` and `TypedConfirmDialog`.
- `TimeField` and `DateTimeField` read the period words of every language, such as `p. m.` and `오후`.
- `AddressInput` keeps a comma in a quoted name: `"Berg, Ada" <ada@example.org>` is one address.
- `useStoreValue` reads the new fact when `select` changes. Before, it kept the old one until the
  store changed.
- `useDictation` and `Composer` show the error when `transcribe` or `microphone` throws at once. If the
  recorder does not start, the microphone goes off.
- The calendar views show an event that starts and ends at midnight.
- `moveTreeNode` keeps the tree as it is when the target is not in it. Before, the node was lost.
- `readHash` and `useHashRoute` read a `?` in the value of a param.
- A number field steps correctly by less than 0.000001.
- `parseAnsi` keeps a window title that is cut at the end of a piece in `rest`, up to 4096 characters.
