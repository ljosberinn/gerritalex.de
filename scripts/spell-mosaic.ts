// Builds a blog header mosaic and a seamless gutter tile from the spell icons referenced in a prebuild/*.json data file.
// Usage: node scripts/spell-mosaic.ts <data.json> <out-dir> [--seed 12] [--tile 48] [--gap 2] [--width 900] [--height 300]
// Writes <out-dir>/banner.jpg and <out-dir>/rail.jpg.
import { existsSync } from 'fs';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { parseArgs } from 'util';
import sharp, { type OverlayOptions } from 'sharp';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seed: { type: 'string', default: '12' },
    tile: { type: 'string', default: '48' },
    gap: { type: 'string', default: '2' },
    width: { type: 'string', default: '900' },
    height: { type: 'string', default: '300' },
  },
});

const [src, outDir] = positionals;
if (!src || !outDir) {
  console.error(
    'Usage: node scripts/spell-mosaic.ts <data.json> <out-dir> [--seed N] [--tile N] [--gap N] [--width N] [--height N]'
  );
  process.exit(1);
}

const seed = Number(values.seed);
const tile = Number(values.tile);
const gap = Number(values.gap);
const width = Number(values.width);
const height = Number(values.height);
const step = tile + gap;
const background = { r: 10, g: 10, b: 12 };
const cacheDir = join(tmpdir(), 'spell-mosaic-icons');

// Gutters are ~190px wide at 1920px; a 6×18 cell period keeps repeats out of sight within one viewport.
const RAIL_COLS = 6;
const RAIL_ROWS = 18;

/** Collects every `icon` value except those under `sources`, which hold dungeon/encounter icons. */
function collectIcons(node: unknown, key: string | null, acc: Set<string>): Set<string> {
  if (Array.isArray(node)) {
    for (const v of node) collectIcons(v, key, acc);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k !== 'sources') collectIcons(v, k, acc);
    }
  } else if (key === 'icon' && typeof node === 'string') {
    acc.add(node);
  }
  return acc;
}

async function loadIcon(name: string): Promise<Buffer> {
  const path = join(cacheDir, `${name}.jpg`);
  if (!existsSync(path)) {
    const res = await fetch(`https://wow.zamimg.com/images/wow/icons/large/${name}.jpg`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await writeFile(path, Buffer.from(await res.arrayBuffer()));
  }
  const img = sharp(path);
  const { width: w, height: h } = await img.metadata();
  // Trim the border baked into the icon, matching the default UI's texcoord crop.
  const c = Math.round(w * 0.07);
  return img
    .extract({ left: c, top: c, width: w - 2 * c, height: h - 2 * c })
    .resize(tile, tile, { kernel: 'lanczos3' })
    .toBuffer();
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Each cell is a tile followed by its gap, so the grid repeats seamlessly at `cols × step` by `rows × step`. */
function renderGrid(
  tiles: Buffer[],
  cols: number,
  rows: number,
  rand: () => number
): Promise<Buffer> {
  const composites: OverlayOptions[] = [];
  let pool: Buffer[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (pool.length === 0) pool = shuffle([...tiles], rand);
      composites.push({ input: pool.pop(), left: c * step, top: r * step });
    }
  }
  return sharp({ create: { width: cols * step, height: rows * step, channels: 3, background } })
    .composite(composites)
    .png()
    .toBuffer();
}

/** Black overlay whose alpha fades from the edges inwards. */
function vignette(size = 60, strength = 110): OverlayOptions {
  const buf = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.min(x, y, width - 1 - x, height - 1 - y);
      if (d < size) buf[(y * width + x) * 4 + 3] = Math.round(strength * (1 - d / size) ** 2);
    }
  }
  return { input: buf, raw: { width, height, channels: 4 } };
}

await mkdir(cacheDir, { recursive: true });
const names = [...collectIcons(JSON.parse(await readFile(src, 'utf-8')), null, new Set())].sort();
console.log('unique icons:', names.length);

const tiles: Buffer[] = [];
for (const name of names) {
  try {
    tiles.push(await loadIcon(name));
  } catch (error) {
    console.warn('skipped', name, error instanceof Error ? error.message : error);
  }
}
console.log('usable:', tiles.length);
if (tiles.length === 0) process.exit(1);

await mkdir(outDir, { recursive: true });

// One extra row and column, cropped from the centre, so partial tiles bleed evenly off each edge.
const cols = Math.ceil(width / step) + 1;
const rows = Math.ceil(height / step) + 1;
const bannerPath = join(outDir, 'banner.jpg');
await sharp(await renderGrid(tiles, cols, rows, mulberry32(seed)))
  .extract({
    left: Math.floor((cols * step - width) / 2),
    top: Math.floor((rows * step - height) / 2),
    width,
    height,
  })
  .composite([vignette()])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(bannerPath);
console.log('saved', bannerPath);

// No vignette and no crop: either would leave a seam where the tile repeats.
const railPath = join(outDir, 'rail.jpg');
await sharp(await renderGrid(tiles, RAIL_COLS, RAIL_ROWS, mulberry32(seed + 1)))
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(railPath);
console.log('saved', railPath);
