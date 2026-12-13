// Genera los iconos PNG de la PWA sin dependencias (rasterizado simple con antialias).
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function png(size, file) {
  const px = new Float32Array(size * size * 3);
  const S = size / 512;
  const shapes = [
    // [cx, cy, rx, ry, r, g, b, alpha]
    { c: [256, 256], r: [256, 256], col: [27, 19, 12] },
    { c: [256, 256], r: [236, 236], col: [90, 20, 16] },
    { c: [190, 320], r: [150, 150], col: [255, 226, 122], a: 0.25 },
    { c: [190, 320], r: [104, 82], col: [27, 19, 12] },
    { c: [186, 316], r: [92, 70], col: [255, 230, 120] },
    { c: [300, 300], r: [70, 84], col: [27, 19, 12] },
    { c: [320, 190], r: [104, 98], col: [27, 19, 12] },
    { c: [348, 206], r: [70, 60], col: [246, 220, 180] },
    { c: [326, 172], r: [24, 38], col: [255, 250, 240] },
    { c: [374, 172], r: [24, 38], col: [255, 250, 240] },
    { c: [330, 180], r: [12, 22], col: [27, 19, 12] },
    { c: [378, 180], r: [12, 22], col: [27, 19, 12] },
    { c: [372, 220], r: [16, 13], col: [212, 85, 59] },
    { c: [262, 76], r: [22, 22], col: [255, 226, 122] },
    { c: [392, 70], r: [22, 22], col: [255, 226, 122] },
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let col = [0, 0, 0];
      for (const s of shapes) {
        let cov = 0;
        for (let sy = 0; sy < 3; sy++)
          for (let sx = 0; sx < 3; sx++) {
            const X = (x + (sx + 0.5) / 3) / S;
            const Y = (y + (sy + 0.5) / 3) / S;
            const dx = (X - s.c[0]) / s.r[0];
            const dy = (Y - s.c[1]) / s.r[1];
            if (dx * dx + dy * dy <= 1) cov++;
          }
        const a = (cov / 9) * (s.a ?? 1);
        col = col.map((v, i) => v * (1 - a) + s.col[i] * a);
      }
      px.set(col, (y * size + x) * 3);
    }
  }
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size * 3; x++) raw[y * (size * 3 + 1) + 1 + x] = Math.round(px[y * size * 3 + x]);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  writeFileSync(file, out);
}

function crc32(buf) {
  let c,
    crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return crc ^ 0xffffffff;
}

png(192, 'public/icon-192.png');
png(512, 'public/icon-512.png');
