# Data

`emoji-en.json` is the English emoji list. `EmojiPicker` loads it the first time a picker opens.

`bun run emoji-data` writes the file from `emojibase-data` 18.0.0 (https://emojibase.dev, MIT,
Copyright (c) 2017-2019 Miles Johnson). It keeps the character, English name, keywords, group, version
and skin tones of each emoji. That data is derived from the Unicode emoji data files and the Unicode
CLDR annotations, Copyright (c) 1991-2026 Unicode, Inc., under the Unicode License v3
(https://www.unicode.org/license.txt).

Never edit the file by hand. After you move the pinned `emojibase-data` version in the root
`package.json`, run `bun run emoji-data`.
