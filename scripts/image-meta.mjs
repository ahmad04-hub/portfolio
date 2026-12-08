// Metadata dump for image files: what sharp sees, the EXIF tags themselves,
// and a raw byte scan for metadata markers.
// Usage: node scripts/image-meta.mjs <file> [more files]
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const TAGS = {
  0x010f: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'DateTime', 0x0112: 'Orientation',
  0x8769: 'ExifIFD', 0x8825: 'GPSInfoIFD', 0x9003: 'DateTimeOriginal', 0xa434: 'LensModel',
  0x0001: 'GPSLatitudeRef', 0x0002: 'GPSLatitude', 0x0003: 'GPSLongitudeRef', 0x0004: 'GPSLongitude', 0x0006: 'GPSAltitude',
};

/** Minimal TIFF/EXIF reader: lists tags in IFD0, the EXIF IFD and the GPS IFD. */
function readExif(buf) {
  const t = buf.subarray(buf.indexOf('Exif\0\0') === 0 ? 6 : 0);
  const le = t.toString('latin1', 0, 2) === 'II';
  const u16 = (o) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o));
  const u32 = (o) => (le ? t.readUInt32LE(o) : t.readUInt32BE(o));
  const out = {};
  const walk = (off, name) => {
    const n = u16(off);
    const tags = [];
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
      let val = '';
      if (type === 2) { const p = count > 4 ? u32(e + 8) : e + 8; val = t.toString('latin1', p, p + count - 1); }
      const label = TAGS[tag] || `0x${tag.toString(16)}`;
      if (tag === 0x8769 || tag === 0x8825) walk(u32(e + 8), label);
      if (TAGS[tag]) tags.push(val ? `${label}=${val}` : label);
    }
    out[name] = `${n} tags` + (tags.length ? `: ${tags.join(', ')}` : '');
  };
  walk(u32(4), 'IFD0');
  return out;
}

for (const file of process.argv.slice(2)) {
  const m = await sharp(file).metadata();
  const raw = await readFile(file);
  const s = raw.toString('latin1');
  const markers = ['Exif', 'http://ns.adobe.com/xap', 'ICC_PROFILE', 'Photoshop 3.0', 'Apple', 'iPhone', 'GPS']
    .filter((k) => s.includes(k));
  console.log(JSON.stringify({
    file, format: m.format, size: `${m.width}x${m.height}`, bytes: raw.length,
    orientation: m.orientation ?? null,
    exif: m.exif ? readExif(m.exif) : null,
    icc: m.icc ? `${m.icc.length} bytes` : null,
    xmp: m.xmp ? `${m.xmp.length} bytes` : null,
    iptc: m.iptc ? `${m.iptc.length} bytes` : null,
    rawMarkersFound: markers,
  }, null, 1));
}
