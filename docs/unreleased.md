# Unreleased

What changed since 0.41.6, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

- `Shell`'s `phoneNav="tabs"`: below `md` the rail's first places (`phoneTabs`, four by default,
  those with an icon) also stand as a tab bar along the window's foot, each its icon over its label,
  the place shown marked, its ground running on under the home indicator and its tabs above the
  safe-area inset. The rail hands the shell its own groups, so nothing is given twice; the whole rail
  and the account stay in the drawer. The bar is `RailTabs` (`@winterop-com/sokkel-ui/Rail`), and
  its name is the new word `shell.places`. The podcast example uses it.
- `Contours` in `@winterop-com/sokkel-ui/SignInArt`: a calm contour map for a sign-in screen's brand
  pane, beside `FlowLines` and `LevelBars`, for a service about places. A few soft hills from a
  `seed` (`levels`, `hills`) in the border's ink over a faint grid (`grid`), the line ringing the
  summit lit in the theme's primary or `color` with a dot on the summit (`lit`); it holds still and
  fills its box to the edges. `contourMap` gives the lines as data.
- `SignUp` (`@winterop-com/sokkel-ui/SignUp`), the sign-in screen's twin for making an account: the
  same brand pane beside a name, an email address and a new password with its rule shown
  (`minLength`, 8 by default) and `autocomplete="new-password"`, checked before sending, each issue
  shown once its field is left. The app's own `fields` (each a `SignUpField` with an optional
  `check`) stand first; `issues` shows the server's refusals by field; `busy`, `error` and `ready` as
  on `SignIn`; `signInHref` or `onSignIn` draws the link back to signing in.
- `Setup` (`@winterop-com/sokkel-ui/Setup`), the screen a fresh installation opens on: `SignUp` with
  the installation's own `fields` under one heading and the first account under another, its own
  words (`setup.*`) for the title and the verb.
- `NoAccess` (`@winterop-com/sokkel-ui/NoAccess`), the full-window screen for a signed-in account
  that cannot use the app: the app's bar (`mark`, `name`), the `reason`, who is signed in (`account`,
  `detail`, `image`) and Sign out (`onSignOut`, `busy`), with the app's own `action` beside it.
- `SignIn` takes `identifier="email"`: the first field asks for an email address, named "Email"
  (`signIn.email`), drawn with the email keyboard and checked as an address, still `autocomplete`
  `username` for the password manager. It reaches the app as `values.user` as before, so nothing
  that reads `values.user` changes.
- Money in minor units: `lib/money` (`formatMoney`, `currencyExponent`, `currencyMark`,
  `moneyNumber`, `toMinor`, `toMajor`) writes a sum in the locale with its currency's decimals and a
  true minus sign; `Money` draws one in tabular figures, for a `Stat`'s value or a table's cell; and
  `MoneyField` is a number field for a sum held in minor units, with its currency's symbol or code
  where the locale puts it (`currency`, `exponent`, `display`, `locale`).
- `NumberField`'s `places`: the most decimals a number takes, one typed with more said with the new
  word `numberField.places` and not taken.
- `Money`'s `was`: the sum it replaces, drawn before it struck through in the muted ink and said to
  a screen reader as one phrase, "Was $90.00, now $72.00" (`money.was`), for a lowered price in a
  row's `aside`.
- The maps' tones (`MapTone`, which `ZoneLayer`, `CoverageLayer` and `LinkLayer` take) gain
  `primary`, drawn in the primary token, for what belongs to the app itself, such as the area it
  serves; `zoneLegendEntry` keys it as the other tones. A `Record<MapTone, string>` written out in
  full needs a `primary` color too; the layers' `colors` stay partial.
- `MapLegendEntry` takes `fill`, how much of its color an area's or a point's inside carries, so a
  layer drawn as a faint wash is keyed by that wash inside an edge of the color, not the solid
  color; `geoJsonEntry` takes the layer's `opacity` after its `fill` for the same.
- `LineItems`: lines of money with their total, as a bill lists them: each sum at the right in
  tabular figures, a negative one in the good ink with the minus sign, a rule before the total (the
  lines' sum, or `total`) in the strong weight, and a `note` under it (`lineItems.total`).
- `MoneyChoiceField`: a sum chosen from a few (`amounts`, in minor units) as one segmented choice, or
  typed: Other opens a `MoneyField` under the choices with the focus in it, held to `min` and `max`;
  nothing is chosen until a press unless a value is given (`moneyChoiceField.other`,
  `moneyChoiceField.amount`).
- `ChoiceList`'s choices take `aside`: a value at the row's end in tabular figures, such as a price
  (a `Money`, with `was` for a lowered one) or a count, lined up down the list.
- `BarList`'s `max`: values in any unit (a sum, a count) rather than shares, a full bar standing for
  `max`, each written by `format` or as a number in the locale, so a short run of sums reads as bars
  without the charts package.
- `DataTable`'s `stackLabel` names a `secondary` fact on a stacked card when it is `true` or a word,
  written after the value as a unit is ("3 runs · $240.75 total"); a word is said in the column's
  name's place, on a line too. Without it a fact stays unnamed, as before.
- `PointLayer` takes `shape`: `circle` (the default), `square` or `diamond` for every point, or a
  function giving each point's shape from its feature, so a kind reads without leaning on color
  alone; a square and a diamond take the area of the point's circle. A track takes `mark`, the same
  shapes drawn small at its symbol's corner in its color, for what it is beyond its kind. A
  `MapLegendEntry`'s `shape` (and `MapLegendShape`) takes these shapes, so the legend keys them
  alike.
- `MapNote` (`@winterop-com/sokkel-ui-maps/MapNote`): a short instruction or state in a map corner
  (`corner`, the top left by default), on the card's ground with the controls' shadow so it reads
  over any basemap, with an optional `icon`, announced as a status.
- `MapLayerToggle` (`@winterop-com/sokkel-ui-maps/MapLayerToggle`): a button among the map's controls
  that shows or hides one layer, its `icon` on the controls' ground, pressed while the layer is
  shown and named by its `label`; hold it with `visible` and `onVisibleChange` and hand the same to
  the layer's `visible` (`defaultVisible` when the toggle holds it).
- The contract's map-note and map-layer-toggle (preview), map-follow's camera, the primary tone of
  zone-layer, coverage-layer and link-layer, and a track-layer track's mark, with design/ pinned at
  sokkel-design's round for them.

## Fixed

- `mapsVite()` resolves maplibre's worker from the maps package, so the map engine loads in the
  dev server under isolated installs (`bun install --linker isolated`) without the app listing
  `maplibre-gl` itself.
- `MapFollow`'s first move waits for the map to have its size, so a map drawn before it is given
  room (under a `SplitPane` on a phone) goes in to the followed thing rather than following it at
  world zoom.
- When a `MapFollow` ends, the map eases back to its `bounds` or its layers, unless the reader moved
  it meanwhile; it no longer stays where the follow left it.
- `sokkelStyles()` hears of files added while the dev server runs, so a new file that is the first
  to import a library module gets that module's styles without a restart.
- An input in an `InputGroup` that says `aria-invalid` no longer draws its own ring inside the
  group's while it has the focus.
