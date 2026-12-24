// Run from anniversary with Node and sharp. HEIC input uses macOS ImageIO via sips.
const fs = require('node:fs'),
  path = require('node:path'),
  sharp = require('sharp');
const { execFileSync } = require('node:child_process');
const folder = process.argv[2],
  out = 'version-b/photos';
const maxBytes = 300_000;
if (!folder) {
  console.error('Usage: node prepare.cjs /path/to/new-photos');
  process.exit(1);
}

async function encodeWebp(image, maxEdge, quality) {
  for (let edge = maxEdge; edge >= 128; edge = Math.floor(edge * 0.8)) {
    const bytes = await image
      .clone()
      .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    if (bytes.length <= maxBytes) return bytes;
  }
  throw new Error('Unable to encode a WebP within 300 kB');
}

const files = fs
  .readdirSync(folder)
  .filter((f) => /\.(jpg|jpeg|heic|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
fs.mkdirSync(out + '/thumb', { recursive: true });
(async () => {
  const ids = new Set();
  let lines = [];
  for (const file of files) {
    const source = path.join(folder, file),
      id = path.parse(file).name;
    if (ids.has(id)) throw Error('Duplicate id ' + id);
    ids.add(id);
    let input = source;
    if (/\.heic$/i.test(file)) {
      const tmp = fs.mkdtempSync(require('node:os').tmpdir() + '/bloom-');
      try {
        execFileSync('sips', ['-s', 'format', 'png', source, '--out', tmp + '/image.png']);
        input = fs.readFileSync(tmp + '/image.png');
      } finally {
        fs.rmSync(tmp, { recursive: true });
      }
    }
    const image = sharp(input, { failOn: 'error' }).rotate();
    for (const [prefix, size, q] of [
      ['', 1920, 85],
      ['thumb/', 440, 78],
    ]) {
      const name = out + '/' + prefix + id + '.webp';
      const bytes = await encodeWebp(image, size, q);
      const m = await sharp(bytes).metadata();
      if (m.exif || m.orientation) throw Error(name);
      fs.writeFileSync(name, bytes);
    }
    const role = /^featured-\d+$/i.test(id) ? 'featured' : /^finale$/i.test(id) ? 'finale' : 'memory';
    lines.push('  photo(' + JSON.stringify(id) + ', "' + role + '", "", ""),');
  }
  console.log(lines.join('\n'));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
