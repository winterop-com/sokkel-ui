# Data

`countries-110m.json` holds the countries of the world. `loadWorld` fetches it the first time a
`CountryLayer` or the World basemap draws, and no sooner.

`bun run world-data` writes the file from Natural Earth's 1:110m Admin 0 countries, version 5.1.2
(https://www.naturalearthdata.com, public domain). For each country it keeps:

- the outline, with positions rounded to two decimals;
- the ISO 3166-1 alpha-3 code, as the id of the feature. If a country has no such code, the id is
  Natural Earth's own code, such as `KOS`;
- the name.

Antarctica is left out.

`countries-50m.json` is the same data from Natural Earth's 1:50m Admin 0 countries, with finer coasts.
`loadWorldDetail` fetches it the first time a user zooms the World basemap in to the scale of a region.

Never edit either file by hand. After you move the pinned version in `scripts/world-data.ts`, run
`bun run world-data`.
