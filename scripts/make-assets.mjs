// Generates the extension icons (PNG) and the optional chime (WAV) from code,
// so there are no third-party assets. Run: node scripts/make-assets.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

// ── PNG ──────────────────────────────────────────────────────────────
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── Icon geometry (unit square): a person stretching, arms raised ────
const BG = [0x2d, 0x6a, 0x4f];
const FG = [0xf6, 0xf5, 0xf1];
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function inRoundRect(x, y, r) {
  const cx = Math.max(r, Math.min(1 - r, x));
  const cy = Math.max(r, Math.min(1 - r, y));
  return Math.hypot(x - cx, y - cy) <= r && x >= 0 && x <= 1 && y >= 0 && y <= 1;
}
function inFigure(x, y, size) {
  const w = size <= 16 ? 0.105 : size <= 32 ? 0.09 : 0.08; // thicker strokes at small sizes
  if (Math.hypot(x - 0.5, y - 0.255) <= (size <= 16 ? 0.105 : 0.09)) return true; // head
  const segs = [
    [0.5, 0.43, 0.5, 0.62], // body
    [0.5, 0.46, 0.3, 0.25], // left arm
    [0.5, 0.46, 0.7, 0.25], // right arm
    [0.5, 0.62, 0.37, 0.8], // left leg
    [0.5, 0.62, 0.63, 0.8], // right leg
  ];
  return segs.some(([ax, ay, bx, by]) => segDist(x, y, ax, ay, bx, by) <= w / 2);
}
function icon(size) {
  const SS = 6;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bg = 0, fg = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          if (inRoundRect(u, v, 0.22)) {
            if (inFigure(u, v, size)) fg++;
            else bg++;
          }
        }
      }
      const n = SS * SS;
      const a = (bg + fg) / n;
      const i = (y * size + x) * 4;
      if (a === 0) continue;
      const f = fg / (bg + fg);
      for (let c = 0; c < 3; c++) buf[i + c] = Math.round(BG[c] * (1 - f) + FG[c] * f);
      buf[i + 3] = Math.round(a * 255);
    }
  }
  return png(size, buf);
}

mkdirSync('public/icons', { recursive: true });
for (const s of [16, 32, 48, 128]) writeFileSync(`public/icons/${s}.png`, icon(s));
mkdirSync('store', { recursive: true });
writeFileSync('store/icon-512.png', icon(512));

// ── Chime: two soft sine partials with exponential decay ─────────────
const RATE = 44100;
const DUR = 1.4;
const N = Math.floor(RATE * DUR);
const data = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) {
  const t = i / RATE;
  const attack = Math.min(1, t / 0.008);
  const s =
    0.55 * Math.sin(2 * Math.PI * 659.25 * t) * Math.exp(-t * 3.2) +
    0.3 * Math.sin(2 * Math.PI * 987.77 * t) * Math.exp(-t * 4.5) +
    0.08 * Math.sin(2 * Math.PI * 1318.5 * t) * Math.exp(-t * 7);
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s * attack * 0.5)) * 32767), i * 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);
mkdirSync('public/sounds', { recursive: true });
writeFileSync('public/sounds/chime.wav', Buffer.concat([header, data]));
console.log('Icons and chime written.');
