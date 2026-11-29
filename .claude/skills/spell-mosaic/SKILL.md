---
name: spell-mosaic
description: Use when a WoW blog post needs a header, banner or gutter image built from its spell icons — or any post backed by a prebuild/*.json spell or aura data file that has no `images:` or `railImage:` frontmatter yet.
---

# Spell icon mosaic

`scripts/spell-mosaic.ts` tiles every spell icon referenced in a `prebuild/*.json` data file into two JPGs:

- `banner.jpg` — ~900×300 post header, centred grid with a vignette.
- `rail.jpg` — 300×900 seamless tile for the gutters beside the content column on 2xl screens. No vignette, grid aligned to the origin, so it repeats without seams.

Icons come from `wow.zamimg.com` and are cached in `os.tmpdir()/spell-mosaic-icons`, so re-runs are offline. Output is deterministic: same data file and options produce byte-identical files.

## 1. Find the data file

The post's MDX names its data source — `<SeasonalSpells dataSource="mn-s2-spells" />` means `prebuild/mn-s2-spells.json`. The key is not always the filename: `<Auras dataSource="auras-mn-s1" />` loads `prebuild/mn-s1-auras.json`. Check the `DATA_SOURCES` map in `components/seasonal-content/<Component>.tsx` when unsure. Any file with `icon` fields works (`zephyr-*`, `*-auras`, `wowhead-spells`).

Icons under a top-level `sources` key are dungeon and boss portraits, not spells; the script skips them.

## 2. Generate

```bash
node scripts/spell-mosaic.ts prebuild/<data>.json public/static/images/<post-slug>
```

| Option     | Default | Effect                                        |
| ---------- | ------- | --------------------------------------------- |
| `--seed`   | 12      | Shuffle order; change it to reroll the layout |
| `--tile`   | 48      | Icon size in px                               |
| `--gap`    | 2       | Dark gutter between icons                     |
| `--width`  | 900     | Banner width                                  |
| `--height` | 300     | Banner height                                 |

The rail is always 6×18 cells of `tile + gap`; only `--seed`, `--tile` and `--gap` affect it.

Icons repeat when the grid has more cells than unique icons. Fewer than ~40 unique icons makes repetition obvious — raise `--tile` to need fewer cells.

Regenerating overwrites both files. Any change to the data file's icon set reshuffles the whole layout, not just one tile.

## 3. Look at it

Read `banner.jpg` before wiring it up. If one icon dominates or the same colours cluster, reroll with a different `--seed`. The rail sits under an 85% veil, so checking it exists is enough.

## 4. Wire it into the post

Set these four frontmatter fields:

```yaml
layout: PostBanner
images: ['/static/images/<post-slug>/banner.jpg']
includeImageInPreview: true
railImage: '/static/images/<post-slug>/rail.jpg'
```

- `layout: PostBanner` — the only layout that renders `images[0]` as the header and applies `railImage`; `PostSimple` ignores both.
- `includeImageInPreview` — shows the banner on the home page and tag listings (`app/page.tsx`, `layouts/ListLayoutWithTags.tsx`).
- `railImage` — `PostBanner` replaces the `.rail` gutters' hatch pattern (`app/layout.tsx`) with this image under an 85% veil in the page background colour, scrolling with the page. Posts without it keep the hatch. Gutters only show at the `2xl` breakpoint.

## Common mistakes

| Mistake                                        | Why it bites                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Passing a file path instead of a directory     | Output lands in a folder named `banner.jpg/`                                  |
| Output outside `public/static/images/`         | Frontmatter paths resolve from `public/`; the images render broken            |
| Leaving `layout: PostSimple`                   | No header and no gutter art on the post page                                  |
| Omitting `includeImageInPreview: true`         | Post page has the header, but list views show no image                        |
| Using `banner.jpg` as `railImage`              | Vignette and centred crop leave dark seams at every repeat                    |
| Reporting `skipped` icons as harmless at scale | A handful is a renamed icon; many means zamimg is unreachable — check network |
