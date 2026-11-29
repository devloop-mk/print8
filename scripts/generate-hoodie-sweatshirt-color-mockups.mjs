/**
 * Generates a separate JPG mockup per color × style × side (not runtime tinting).
 * Light swatches dye from the white blank; dark swatches from the black blank.
 * Hooded: grey/red from hoodie-white; navy/ink/olive from black hooded photo.
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.join(process.cwd(), 'public', 'hoodies');

const SLUGS = [
  { slug: 'siva', hex: '#6b7280', base: 'bela' },
  { slug: 'teget', hex: '#1e293b', base: 'crna' },
  { slug: 'mastilo', hex: '#0f287c', base: 'crna' },
  { slug: 'crvena', hex: '#dc2626', base: 'bela' },
  { slug: 'zelena', hex: '#3a3c1f', base: 'crna' },
];

const HOODED_LIGHT = new Set(['siva', 'crvena']);

const STYLES = ['crewneck', 'quarter-zip', 'full-zip'];

const AI_COLOR_SLUGS = new Set(['siva', 'teget', 'mastilo', 'crvena', 'zelena']);
const AI_SWEATSHIRT_STYLES = new Set([
  'crewneck',
  'quarter-zip',
  'full-zip',
  'zip-hood',
]);

const FORCE = process.argv.includes('--force');

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: Number.parseInt(h.slice(0, 2), 16),
    g: Number.parseInt(h.slice(2, 4), 16),
    b: Number.parseInt(h.slice(4, 6), 16),
  };
}

function luminance(r, g, b) {
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function isBackground(r, g, b) {
  return luminance(r, g, b) >= 251.5;
}

/** Photographic dye: keep fold shading, replace hue with target swatch. */
function dyeRgb(r, g, b, target, darkBase) {
  const lum = luminance(r, g, b);
  const shade = Math.min(1, lum / 255);
  const curve = darkBase ? Math.pow(shade, 0.88) : Math.pow(shade, 0.94);
  const ambient = darkBase ? 14 : 18;
  return {
    r: Math.min(255, Math.round(target.r * curve + ambient * (1 - curve))),
    g: Math.min(255, Math.round(target.g * curve + ambient * (1 - curve))),
    b: Math.min(255, Math.round(target.b * curve + ambient * (1 - curve))),
  };
}

async function buildSoftMask(inputPath) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const mask = Buffer.alloc(info.width * info.height);
  for (let i = 0; i < data.length; i += info.channels) {
    const pixel = i / info.channels;
    mask[pixel] = isBackground(data[i], data[i + 1], data[i + 2]) ? 0 : 255;
  }

  return sharp(mask, {
    raw: { width: info.width, height: info.height, channels: 1 },
  })
    .blur(1.2)
    .png()
    .toBuffer();
}

async function recolorMockup(inputPath, outputPath, hex, darkBase) {
  const target = hexToRgb(hex);
  const mask = await buildSoftMask(inputPath);

  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const recolored = Buffer.from(data);
  for (let i = 0; i < recolored.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (isBackground(r, g, b)) continue;

    const dyed = dyeRgb(r, g, b, target, darkBase);
    if (luminance(dyed.r, dyed.g, dyed.b) >= 250) {
      recolored[i] = 255;
      recolored[i + 1] = 255;
      recolored[i + 2] = 255;
    } else {
      recolored[i] = dyed.r;
      recolored[i + 1] = dyed.g;
      recolored[i + 2] = dyed.b;
    }
  }

  const shirtLayer = await sharp(recolored, {
    raw: { width: info.width, height: info.height, channels: info.channels },
  })
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await sharp(inputPath)
    .composite([{ input: shirtLayer, blend: 'over' }])
    .jpeg({ quality: 94, mozjpeg: true })
    .toFile(outputPath);
}

async function ensureFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing base mockup: ${filePath}`);
  }
}

function hoodedInput(slug, side, hoodedDarkFront, hoodedDarkBack) {
  const light = HOODED_LIGHT.has(slug);
  if (light) {
    return side === 'front'
      ? path.join(ROOT, 'hoodie-white.jpg')
      : path.join(ROOT, 'hoodie-white-back.jpg');
  }
  return side === 'front' ? hoodedDarkFront : hoodedDarkBack;
}

async function main() {
  const hoodedDarkFront = path.join(ROOT, 'generated', 'hoodie-crna-front.jpg');
  const hoodedDarkBack = path.join(ROOT, 'generated', 'hoodie-crna-back.jpg');
  await ensureFile(hoodedDarkFront);
  await ensureFile(hoodedDarkBack);
  await ensureFile(path.join(ROOT, 'hoodie-white.jpg'));
  await ensureFile(path.join(ROOT, 'hoodie-white-back.jpg'));

  const generatedDir = path.join(ROOT, 'generated');

  for (const { slug, hex, base } of SLUGS) {
    if (AI_COLOR_SLUGS.has(slug)) {
      console.log(`Skip AI hooded ${slug}`);
      continue;
    }
    for (const side of ['front', 'back']) {
      const out = path.join(generatedDir, `hoodie-${slug}-${side}.jpg`);
      if (!FORCE && fs.existsSync(out)) {
        console.log(`Skip existing ${out}`);
        continue;
      }
      const input = hoodedInput(slug, side, hoodedDarkFront, hoodedDarkBack);
      await recolorMockup(input, out, hex, !HOODED_LIGHT.has(slug));
      console.log(`Hooded ${slug} ${side}`);
    }
  }

  for (const style of STYLES) {
    for (const { slug, hex, base } of SLUGS) {
      if (AI_SWEATSHIRT_STYLES.has(style) && AI_COLOR_SLUGS.has(slug)) {
        continue;
      }
      const darkBase = base === 'crna';
      for (const side of ['front', 'back']) {
        const out = path.join(ROOT, style, `${slug}-${side}.jpg`);
        if (!FORCE && fs.existsSync(out)) {
          continue;
        }
        const input = path.join(ROOT, style, `${base}-${side}.jpg`);
        await ensureFile(input);
        await recolorMockup(input, out, hex, darkBase);
        console.log(`${style} ${slug} ${side}`);
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});