// Draws the favicon set (audit item 8) from design/logo-mark.svg. The results are committed, so
// this only runs when the logo changes: npm run icons
//
// The mark sits on a white tile: its navy piece would vanish on a dark browser tab.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import sharp from "sharp"; // installed with Next.js, which uses it for image optimisation

const [, viewBox, shapes] = /viewBox="([^"]+)"[^>]*>(.*)<\/svg>/s.exec(
  readFileSync("design/logo-mark.svg", "utf8"),
);
const [, , markWidth, markHeight] = viewBox.split(" ").map(Number);

/** A square white tile with the mark centred and `fill` of its width. */
function tile(fill, radius = 0) {
  const side = markWidth / fill;
  const x = (side - markWidth) / 2;
  const y = (side - markHeight) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"><rect width="${side}" height="${side}" rx="${side * radius}" fill="#fff"/><g transform="translate(${x} ${y})">${shapes}</g></svg>\n`;
}
const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();

/** An .ico file is a small directory followed by ordinary PNG files. */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

const favicon = tile(0.84, 0.12);
// Phones crop or round these themselves, so the mark keeps its distance from the edge.
const appIcon = tile(0.6);

mkdirSync("public", { recursive: true });
writeFileSync("app/icon.svg", favicon);
writeFileSync(
  "app/favicon.ico",
  ico(
    await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(favicon, size) }))),
  ),
);
writeFileSync("app/apple-icon.png", await png(appIcon, 180));
writeFileSync("public/icon-192.png", await png(appIcon, 192));
writeFileSync("public/icon-512.png", await png(appIcon, 512));
