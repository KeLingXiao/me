// Build smaller delivery assets without modifying the repository's source images.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
const site = path.resolve(import.meta.dirname, '..');
const root = path.dirname(site);
const output = path.join(site, 'public/optimized-images');
const cache = path.join(site, '.vitepress/cache/image-manifest.json');
await fs.mkdir(output, {recursive: true});
await fs.mkdir(path.dirname(cache), {recursive: true});
let previous = {};
try {
  previous = JSON.parse(await fs.readFile(cache, 'utf8'));
} catch {}
const manifest = {};
let before = 0,
  after = 0;
async function visit(directory) {
  for (const entry of await fs.readdir(directory, {withFileTypes: true})) {
    if (
      entry.isSymbolicLink() ||
      entry.name.startsWith('.') ||
      ['site', 'code', 'node_modules', 'dist'].includes(entry.name)
    )
      continue;
    const source = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await visit(source);
      continue;
    }
    if (!/\.(png|jpe?g)$/i.test(entry.name)) continue;
    const stat = await fs.stat(source);
    if (stat.size < 200_000) continue;
    const key = path.relative(root, source).split(path.sep).join('/');
    const old = previous[key];
    if (
      old &&
      old.size === stat.size &&
      old.mtime === stat.mtimeMs &&
      old.ctime === stat.ctimeMs &&
      (await fs.stat(path.join(output, old.file)).then(
        () => true,
        () => false,
      ))
    ) {
      manifest[key] = old;
      before += old.size;
      after += old.bytes;
      continue;
    }
    const input = await fs.readFile(source);
    const encoded = await sharp(input)
      .webp({lossless: true, effort: 4})
      .toBuffer();
    if (encoded.length >= input.length * 0.95) continue;
    const file =
      crypto.createHash('sha256').update(encoded).digest('hex').slice(0, 20) +
      '.webp';
    await fs.writeFile(path.join(output, file), encoded);
    manifest[key] = {
      file,
      size: stat.size,
      mtime: stat.mtimeMs,
      ctime: stat.ctimeMs,
      bytes: encoded.length,
    };
    before += input.length;
    after += encoded.length;
  }
}
await visit(root);
for (const entry of await fs.readdir(output)) {
  if (
    /^[a-f0-9]{20}\.webp$/.test(entry) &&
    !Object.values(manifest).some((item) => item.file === entry)
  )
    await fs.unlink(path.join(output, entry));
}
await fs.writeFile(cache, JSON.stringify(manifest));
const logo = path.join(site, 'public/cs-lab.png');
await sharp(logo)
  .resize(32, 32)
  .png()
  .toFile(path.join(site, 'public/cs-lab-icon.png'));
await sharp(logo)
  .resize(192, 192)
  .webp({quality: 90})
  .toFile(path.join(site, 'public/cs-lab-logo.webp'));
console.log(
  `Images: ${Object.keys(manifest).length} lossless WebP assets, ${(before / 1e6).toFixed(2)} MB -> ${(after / 1e6).toFixed(2)} MB`,
);
