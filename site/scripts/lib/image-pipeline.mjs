import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import sharp from 'sharp';
const execute = promisify(execFile);
const digest = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
export const IMAGE_VERSION =
  'responsive-v5:' +
  sharp.versions.sharp +
  ':' +
  sharp.versions.vips +
  ':' +
  digest(
    (await fs.readFile(new URL(import.meta.url), 'utf8')).replace(
      /\r\n/g,
      '\n',
    ),
  ).slice(0, 16);
export async function writeChanged(file, buffer) {
  const previous = await fs.readFile(file).catch(() => null);
  if (previous?.equals(Buffer.from(buffer))) return false;
  await fs.mkdir(path.dirname(file), {recursive: true});
  await fs.writeFile(file, buffer);
  return true;
}
export async function prepareImages({
  root,
  site,
  concurrency = 2,
  ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg',
}) {
  const output = path.join(site, 'public/optimized-images');
  const cache = path.join(site, '.vitepress/cache/image-manifest.json');
  await fs.mkdir(output, {recursive: true});
  let previous = {};
  try {
    const stored = JSON.parse(await fs.readFile(cache, 'utf8'));
    if (stored.version === IMAGE_VERSION) previous = stored.entries;
  } catch {}
  const videoEngine = await execute(ffmpeg, ['-version'], {
    timeout: 10000,
    windowsHide: true,
  }).then(
    (result) => result.stdout.split('\n')[0],
    () => 'unavailable',
  );
  const entries = {},
    jobs = [];
  let encoded = 0,
    hits = 0;
  async function visit(directory) {
    for (const entry of await fs.readdir(directory, {withFileTypes: true})) {
      if (
        entry.isSymbolicLink() ||
        entry.name.startsWith('.') ||
        ['site', 'code', 'node_modules', 'dist'].includes(entry.name)
      )
        continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (/\.(png|jpe?g|webp|gif|svg)$/i.test(entry.name)) jobs.push(file);
    }
  }
  await visit(root);
  async function asset(buffer, extension) {
    const file = digest(buffer).slice(0, 24) + extension;
    await writeChanged(path.join(output, file), buffer);
    return file;
  }
  async function processImage(source) {
    const key = path.relative(root, source).split(path.sep).join('/');
    const input = await fs.readFile(source);
    const stat = await fs.stat(source);
    const fingerprint = digest(input);
    const old = previous[key];
    if (
      old?.fingerprint === fingerprint &&
      (!/\.gif$/i.test(source) || old.videoEngine === videoEngine) &&
      (
        await Promise.all(
          (old.outputs || []).map((file) =>
            fs.stat(path.join(output, file)).then(
              () => true,
              () => false,
            ),
          ),
        )
      ).every(Boolean)
    ) {
      entries[key] = {
        ...old,
        size: stat.size,
        mtime: stat.mtimeMs,
        ctime: stat.ctimeMs,
      };
      hits++;
      return;
    }
    const metadata = await sharp(input).metadata();
    const base = {
      fingerprint,
      videoEngine: /\.gif$/i.test(source) ? videoEngine : undefined,
      size: stat.size,
      mtime: stat.mtimeMs,
      ctime: stat.ctimeMs,
      width: metadata.width,
      height: metadata.pageHeight || metadata.height,
      outputs: [],
      variants: [],
    };
    if (/\.gif$/i.test(source) && (metadata.pages || 1) > 1) {
      const poster = await asset(
        await sharp(input).webp({quality: 90}).toBuffer(),
        '.webp',
      );
      const temporary = path.join(
        output,
        fingerprint.slice(0, 24) + '.working.mp4',
      );
      try {
        await execute(
          ffmpeg,
          [
            '-v',
            'error',
            '-y',
            '-i',
            source,
            '-an',
            '-vf',
            'pad=ceil(iw/2)*2:ceil(ih/2)*2',
            '-c:v',
            'libx264',
            '-preset',
            'fast',
            '-crf',
            '22',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            '-threads',
            '2',
            temporary,
          ],
          {timeout: 120_000, windowsHide: true},
        );
        const video = await asset(await fs.readFile(temporary), '.mp4');
        const fallback = await asset(input, '.gif');
        entries[key] = {
          ...base,
          kind: 'video',
          file: video,
          poster,
          fallback,
          outputs: [video, poster, fallback],
          bytes: (await fs.stat(path.join(output, video))).size,
        };
      } catch {
        const fallback = await asset(input, '.gif');
        entries[key] = {
          ...base,
          kind: 'gif',
          fallback,
          poster,
          outputs: [poster, fallback],
          negative: true,
        };
      } finally {
        await fs.unlink(temporary).catch(() => {});
      }
      encoded++;
      return;
    }
    if (stat.size < 200_000) {
      entries[key] = {...base, kind: 'image', negative: true};
      return;
    }
    const full = await sharp(input)
      .autoOrient()
      .webp({lossless: true, effort: 4})
      .toBuffer();
    encoded++;
    if (full.length >= input.length * 0.95) {
      entries[key] = {...base, kind: 'image', negative: true};
      return;
    }
    const dimensions = await sharp(full).metadata();
    const file = await asset(full, '.webp');
    const variants = [];
    for (const width of [640, 1024, 1600].filter(
      (width) => width < dimensions.width,
    )) {
      variants.push({
        width,
        file: await asset(
          await sharp(full)
            .resize({width})
            .webp({lossless: true, effort: 4})
            .toBuffer(),
          '.webp',
        ),
      });
    }
    variants.push({width: dimensions.width, file});
    entries[key] = {
      ...base,
      kind: 'image',
      file,
      width: dimensions.width,
      height: dimensions.height,
      variants,
      outputs: [...new Set(variants.map((item) => item.file))],
      bytes: full.length,
    };
  }
  let next = 0;
  await Promise.all(
    Array.from(
      {length: Math.max(1, Math.min(4, concurrency, jobs.length))},
      async () => {
        while (next < jobs.length) {
          const job = jobs[next++];
          await processImage(job);
        }
      },
    ),
  );
  const active = new Set(
    Object.values(entries).flatMap((entry) => entry.outputs),
  );
  for (const file of await fs.readdir(output))
    if (/^[a-f0-9]{20,24}\.(webp|mp4|gif)$/.test(file) && !active.has(file))
      await fs.unlink(path.join(output, file));
  await writeChanged(cache, JSON.stringify({version: IMAGE_VERSION, entries}));
  console.log(
    `Images: ${jobs.length} inspected, ${hits} cache hits, ${encoded} encodes, ${Object.values(entries).filter((e) => e.kind === 'video').length} GIF videos`,
  );
  return {entries, hits, encoded};
}
