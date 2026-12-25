import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function crc32(buf) {
  let crc = ~0;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function png(size, paint) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = paint(x, y, size);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function paint(x, y, size) {
  const nx = (x + 0.5) / size;
  const ny = (y + 0.5) / size;
  const dx = nx - 0.5;
  const dy = ny - 0.5;
  const radius = 0.22;
  const ax = Math.abs(dx) - (0.5 - radius);
  const ay = Math.abs(dy) - (0.5 - radius);
  const outside = Math.hypot(Math.max(ax, 0), Math.max(ay, 0)) + Math.min(Math.max(ax, ay), 0) - radius;
  if (outside > 0.01) return [0, 0, 0, 0];

  const t = ny;
  let r = mix(255, 139, t);
  let g = mix(79, 108, t);
  let b = mix(163, 255, t);

  const star = Math.hypot(dx, dy + 0.02);
  if (star < 0.2) {
    r = 255;
    g = 201;
    b = 60;
  }
  const spark = Math.abs(dx) + Math.abs(dy + 0.02);
  if (spark < 0.12) {
    r = 255;
    g = 247;
    b = 214;
  }
  if (Math.hypot(nx - 0.28, ny - 0.28) < 0.035 || Math.hypot(nx - 0.74, ny - 0.7) < 0.028) {
    r = 255;
    g = 255;
    b = 255;
  }
  return [r, g, b, 255];
}

mkdirSync(join(root, "public/icons"), { recursive: true });
for (const size of [180, 192, 512]) {
  const file = size === 180 ? join(root, "public/apple-touch-icon.png") : join(root, `public/icons/icon-${size}.png`);
  writeFileSync(file, png(size, paint));
  console.log("wrote", file);
}
