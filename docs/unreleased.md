# Unreleased

What changed since 0.47.1, for the next release's notes. A release copies this into its GitHub
release and empties it.

## New

- `VideoPlayer` has buttons for the previous and the next video beside play: `onPrevious` and `onNext`. They show in
  a narrow player too, and on a live feed. The one without a handler is disabled. The new words are
  `videoPlayer.previous` and `videoPlayer.next`.

## Fixed

- `DocumentTabs`: Delete or Backspace closes the tab that has the focus. Before, a person without a pointer could not
  close a tab.
- `DocumentTabs` and `PaneTabs`: when a key closes a tab, the tab shown next gets the focus. Before, the focus was lost.
  A screen reader now tells the key (`aria-keyshortcuts`).
- `SignUp`: the link to sign in always has an underline. Before, only its color made it different from the text.
