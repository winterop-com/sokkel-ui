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
