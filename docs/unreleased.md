# Unreleased

What changed since 0.41.6, for the next release's notes. A release copies this into its GitHub
release and empties it.

## Added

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
- `PointLayer` takes `draggable` and `onPositionChange(id, position)`: a reader moves its points,
  every one or those a function passes, by dragging with a pointer or a finger (the point follows
  under it, lifted a little while held, and Escape puts it back) or, with a point selected and the
  map's canvas focused, by the arrow keys (Shift for a longer step). The app hears where each was set
  down and keeps it in its data; until the layer is given new data the point stays where it was put.
- One thing drawn as several features on a map, such as two points and the line between them, is
  selected as one: `PointLayer` and `GeoJsonLayer` take `group` (where each feature's thing is
  read, a property's name or a function), and a `Zone` and a `MapLink` take `group` (the thing's
  id). A press on any part selects the thing, so `MapView`'s `selected` and `onSelectedChange` carry
  the thing's id (with the feature pressed, or the thing's first part when it is selected otherwise),
  and every part of it, in every layer, takes the selection's look; `flyToSelected` flies to its
  first part. A feature of no group is selected by its own id as before.
- `MapArea` (`@winterop-com/sokkel-ui-maps/MapArea`): a tool to draw an area on a map and adjust
  it by hand, in the selection's ink. Its button (or `active`) starts drawing: a drag with a pointer
  or a finger draws a box corner to corner, or a circle out from its center (`shape`), the map holding
  still meanwhile, and Enter draws one in the middle of the view. Handles then adjust it, dragged or
  focused and moved with the arrow keys: a box's corners and middle, a circle's center and edge;
  Delete on one clears it. Hold it with `area`, `defaultArea` and `onAreaChange(area)`, a
  `DrawnArea` with its outline as `positions`, its `bounds`, its `center` and a circle's `radius` in
  meters (`mapArea.*` words). `boxArea` and `circleArea` make one to open on.
- `MapSearch` (`@winterop-com/sokkel-ui-maps/MapSearch`): a place search over the map, beside
  `MapGoTo` in the top left by default. What is typed goes to the app's own `search` (a
  `MapPlaceSearch`, answering at once or with a promise, its signal aborted when a newer query
  replaces it), and the places it finds (`MapPlace`, a search result with a `position` or `bounds`)
  are listed under the field; choosing one frames its bounds or flies to its position (`zoom`),
  holds the camera and calls `onSelect(place)`. The app brings the geocoder (`mapSearch.*` words).
- `Search` and `PopoverContent` take `container`, the element the results are drawn in, so a search
  over a map shows its results in the map's full screen too.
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

- `reason` on the entry fields, as `Button` and `SwitchField` take it: `TextField`, `NumberField`
  (and so `MoneyField`), `DateField`, `TimeField`, `DateTimeField`, `ColorField`, `SelectField`,
  `SecretField`, `TagsField`, `YesNoField` and `Field` itself. Given, the field is shut and says why on
  hover, on a tap and on focus: the shut control stands in the tab order as a group named by its
  label, and the reason is the control's description (`describedBy` takes `reason`; `shutBy` says
  whether one is given). `CheckboxField` takes `reason` too: its box stays in the tab order,
  `aria-disabled`, says why over the row, and has the reason as its description.

- `issuePlacement="below"` on `Field` and the entry fields (`TextField`, the typed fields,
  `SelectField`, `SecretField`, `TagsField`, `YesNoField`): the issues are said as lines under the
  control, each in its tone's ink after its mark with its detail and actions, rather than behind the
  issue mark, for a short form where the reason is the one thing to read; the control's description
  names them (`describedBy` takes `issuesBelow`). `mark` stays the default. `IssuePlacement` is
  exported from `Field`.

- `OneTimeCodeField` (`@winterop-com/sokkel-ui/OneTimeCodeField`): a short code typed into its
  places, such as a sign-in's one-time code, wired as `TextField` is (label, `hint`, `description`,
  `help`, `required`, `error` and `issues`, `reason`): `length` places (6), digits only with the number
  keyboard or `characters="alphanumeric"`, `autocomplete="one-time-code"`, `groups` such as `[3, 3]`,
  `onComplete` once every place is filled. Its issues are said under the places by default.

- `PhoneNumber` (`@winterop-com/sokkel-ui/PhoneNumber`): a phone number as a value, written as given
  in tabular figures after a phone glyph, and a `tel:` link that calls it (its separators taken out,
  `telHref`), named "Call" and the number for a screen reader (`phoneNumber.call`), its hit area a
  finger tall on a phone; `href` for another address, `plain` without the link. For a
  `DescriptionList`'s fact or a table's cell.

- `CodeReadout` (`@winterop-com/sokkel-ui/CodeReadout`): a short code shown to be read out or typed
  by hand elsewhere, large in the code face with its characters spaced and, with `group`, set in
  groups; its `label` over it with a copy button at its end, a `note` under it, `size="lg"` for the
  one thing on a screen to read, `variant="tile"` on a card. A screen reader hears it a character
  at a time. `expired` draws a code that no longer works quiet, without the copy button, and says
  so beside the label (`codeReadout.expired`).

- `Countdown` (`@winterop-com/sokkel-ui/Countdown`): the time left before a deadline, a bar (or with
  `shape="ring"` a small ring) that empties by itself from `start` to `end` with the time left as a
  clock writes it, in the critical tone for its last `critical` seconds (10), quiet and saying so
  once the time is up (`countdown.ended`), when it calls `onExpire` once. The app gives the two
  moments and keeps no timer; `now` draws it at a fixed moment, as a story does.

- `DateTimeField`'s `valueAs="instant"`: with an IANA `zone`, the value (and `min` and `max`) is an
  ISO 8601 instant (`2026-10-25T00:30:00Z`), shown and typed on that zone's wall clock across its
  changes of offset: a time the clock skips moves on by the gap, one it shows twice is the first.
  `zoneLabel` writes other words after the moment than the zone's id. `DateField` takes `zone` and
  `valueAs="instant"` too: the day an instant falls on in the zone, given back as that day's first
  moment there. `lib/dates` gains the conversions, `wallClockOf` and `instantOf`.

- `KpiRow`'s `phone="scroll"`: below `md` the figures stand on one short line at a smaller size,
  without their notes and trends, scrolling sideways with faded edges as `ChipBar` does, so a map
  or a table under the row starts high on a phone; `wrap`, two to a line, stays the default. A
  `Stat`'s value, note and trend carry `data-slot` (`stat-value`, `stat-note`, `stat-trend`).

- `WizardView` and `WizardDialog` take `after`, a step past the finish, such as the progress of
  what the finish started: named last among the steps, and shown once `current` is
  `steps.length`, the steps before it done and no longer pressable, no Back or Cancel, and the
  step's own `actions` as the footer's verbs (`WizardAfter`).

- `ShellPanel` (`@winterop-com/sokkel-ui/Shell`): a screen hands the shell its side panel while it is
  mounted, in place of `Shell`'s `panel`, as `ShellTop` does the top bar, so a page's detail stands as
  the shell's right column on a wide window and as its sheet on a narrow one rather than under the
  page. `open`, `defaultOpen` and `onOpenChange` hold it from the screen (left off, the shell holds it
  as its own); `words` name its toggle (`shellPanel.show`, `shellPanel.hide`: "Show the details",
  "Hide the details"). `panel` is back once no screen hands one.

## Changed

- `SceneCanvas`'s `unavailable` words (`sceneCanvas.unavailable`) say "This view cannot draw the
  scene.", naming no browser or engine; an app that set its own is unchanged.

## Fixed

- A `Stat` tile's value no longer runs out of a narrow tile: the tile measures its own width, and
  its value steps down a size when the tile is narrow (`text-page` below 8rem, then `text-base`;
  `size="lg"` to `text-statistic` below 12rem) and wraps at its spaces, breaking within a word only
  when nothing else fits. A tile takes the width it is given, as in `Columns`, not its value's.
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
