# Unreleased

What changed since 0.46.8, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `QrCode` draws a text as a QR code: a link to pair a device, or the setup of an authenticator app. The
  page makes the code itself and sends the text nowhere. The code is dark on light in each theme. `label`
  says what it is for, and `level` sets how much of the code can be dirty. The core has a new small
  dependency for this, `uqr`.

## Fixed

- `Rail` brings the active entry into view when it changes, also when the app goes there without a press on
  the rail. After that, the places stay where the user scrolls them.
