/**
 * Generates crisp solid-brand PNG icons (no native dependencies required)
 * for PWA manifest, Apple touch icon, and Capacitor Android/iOS branding.
 */
import fs from "fs";
import path from "path";
import zlib from "zlib";

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ -1) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function generateIconPNG(size, maskable = false) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const pad = maskable ? size * 0.14 : 0;
  const s = (size - pad * 2) / 512;
  const ox = pad + 256 * s;
  const oy = pad + 246 * s;

  const diamond = [
    [ox, oy - 96 * s],
    [ox + 146 * s, oy - 26 * s],
    [ox, oy + 44 * s],
    [ox - 146 * s, oy - 26 * s],
  ];
  const baseCap = [
    [ox - 86 * s, oy + 14 * s],
    [ox, oy + 56 * s],
    [ox + 86 * s, oy + 14 * s],
    [ox + 86 * s, oy + 76 * s],
    [ox + 44 * s, oy + 106 * s],
    [ox, oy + 118 * s],
    [ox - 44 * s, oy + 106 * s],
    [ox - 86 * s, oy + 76 * s],
  ];

  const tx = ox + 126 * s;
  const ty1 = oy - 16 * s;
  const ty2 = oy + 80 * s;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < size; x++) {
      // Navy background #1E3A5F
      let r = 30, g = 58, b = 95, a = 255;

      // White graduation cap diamond & base
      if (pointInPolygon(x, y, diamond) || pointInPolygon(x, y, baseCap)) {
        r = 255; g = 255; b = 255;
      }

      // Amber tassel #F59E0B
      const inLine = Math.abs(x - tx) <= Math.max(3, 6 * s) && y >= ty1 && y <= ty2;
      const inBall = Math.hypot(x - tx, y - (ty2 + 8 * s)) <= Math.max(5, 14 * s);
      if (inLine || inBall) {
        r = 245; g = 158; b = 11;
      }

      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "icon-192.png"), generateIconPNG(192, false));
fs.writeFileSync(path.join(outDir, "icon-512.png"), generateIconPNG(512, false));
fs.writeFileSync(path.join(outDir, "icon-maskable-512.png"), generateIconPNG(512, true));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), generateIconPNG(180, false));
console.log("Generated ShikshaHub PNG icons in public/icons/");
