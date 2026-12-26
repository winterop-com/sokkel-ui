# Regions and places

This is the geography that the maps of the examples draw. `bun run geo-examples` writes both files,
here and in `src/stories/map/fixtures/` for the map stories. Never edit either file by hand.

- `regions.json`: the fifteen counties of Liberia, from Natural Earth's 1:10m Admin 1 states and
  provinces, version 5.1.2 (https://www.naturalearthdata.com), which is in the public domain. Each
  county keeps its outline, rounded to about a hundred meters, and its name. It also has an id made
  from its name.
- `places.json`: 554 invented sites. Each has an id (`<county>/<site>`), a name and the county that it
  is in. The names come from two word lists. A seeded generator sets the positions inside each county,
  so the file is the same each time the script writes it.
