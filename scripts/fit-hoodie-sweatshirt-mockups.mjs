/**
 * Normalize hooded + sweatshirt mockup framing so every color/side matches (~same bbox).
 */
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';

const ROOT = path.join(process.cwd(), 'public', 'hoodies');

/** Hooded kangaroo — matches existing generated pass. */
const HOODED_TARGET = {
  front: { x: 185, y: 23, w: 631, h: 618 },
  back: { x: 164, y: 25, w: 677, h: 608 },
};

/** Crew / zip styles share one flat-lay canvas (1152×864). */
const SWEATSHIRT_CANVAS = { w: 1152, h: 864 };
/** From crewneck/crna-* reference garment bbox. */
const SWEATSHIRT_TARGET = {
  front: { x: 180, y: 47, w: 806, h: 765 },
  back: { x: 178, y: 47, w: 811, h: 769 },
};

const STYLES = ['crewneck', 'quarter-zip', 'full-zip'];
const SLUGS = ['bela', 'crna', 'siva', 'teget', 'mastilo', 'crvena', 'zelena'];
const HOODED_SLUGS = ['siva', 'crna', 'teget', 'bela', 'mastilo', 'crvena', 'zelena'];

function bboxOf(data, w, h, c) {
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * c;
      const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      if (lum < 248) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

async function fitFile(file, outW, outH, target) {
  const { data, info } = await sharp(file)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const box = bboxOf(data, info.width, info.height, info.channels);
  const scale = Math.min(target.w / box.w, target.h / box.h);
  const resizedW = Math.max(1, Math.round(info.width * scale));
  const resizedH = Math.max(1, Math.round(info.height * scale));
  const resized = await sharp(file)
    .resize(resizedW, resizedH, { fit: 'fill' })
    .toBuffer();
  const cx = (box.minX + box.w / 2) * (resizedW / info.width);
  const cy = (box.minY + box.h / 2) * (resizedH / info.height);
  const left = Math.round(target.x + target.w / 2 - cx);
  const top = Math.round(target.y + target.h / 2 - cy);

  const srcLeft = Math.max(0, -left);
  const srcTop = Math.max(0, -top);
  const destLeft = Math.max(0, left);
  const destTop = Math.max(0, top);
  const cropW = Math.min(resizedW - srcLeft, outW - destLeft);
  const cropH = Math.min(resizedH - srcTop, outH - destTop);
  const cropped = await sharp(resized)
    .extract({ left: srcLeft, top: srcTop, width: cropW, height: cropH })
    .toBuffer();

  const tmp = `${file}.fit-tmp.jpg`;
  await sharp({
    create: {
      width: outW,
      height: outH,
      channels: 3,
      background: '#ffffff',
    },
  })
    .composite([{ input: cropped, left: destLeft, top: destTop }])
    .jpeg({ quality: 93, mozjpeg: true })
    .toFile(tmp);
  fs.renameSync(tmp, file);
}

async function main() {
  for (const slug of HOODED_SLUGS) {
    for (const side of ['front', 'back']) {
      const name = `hoodie-${slug}-${side}.jpg`;
      const file = path.join(ROOT, 'generated', name);
      if (!fs.existsSync(file)) continue;
      await fitFile(file, 1000, 667, HOODED_TARGET[side]);
      console.log('fitted generated', name);
    }
  }

  for (const style of STYLES) {
    for (const slug of SLUGS) {
      for (const side of ['front', 'back']) {
        const file = path.join(ROOT, style, `${slug}-${side}.jpg`);
        if (!fs.existsSync(file)) {
          console.warn('missing', file);
          continue;
        }
        await fitFile(
          file,
          SWEATSHIRT_CANVAS.w,
          SWEATSHIRT_CANVAS.h,
          SWEATSHIRT_TARGET[side],
        );
        console.log('fitted', style, `${slug}-${side}`);
      }
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});