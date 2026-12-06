import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';
import {syncRepository} from './content/sync.ts';

export function watchRepository(
  root = fileURLToPath(new URL('../../', import.meta.url)),
): Plugin {
  const excluded = new Set([
    'site',
    'node_modules',
    'dist',
    '_template',
    'TASK.md',
  ]);
  return {
    name: 'watch-repository-content',
    apply: 'serve',
    configureServer(server) {
      const sources = fs
        .readdirSync(root, {withFileTypes: true})
        .filter(
          (entry) =>
            !entry.name.startsWith('.') &&
            !excluded.has(entry.name) &&
            !entry.isSymbolicLink(),
        )
        .map((entry) => path.join(root, entry.name));
      server.watcher.add(sources);
      let menu = JSON.stringify(syncRepository(root));
      let timer: ReturnType<typeof setTimeout> | undefined;
      let imageChanged = false,
        disposed = false;
      let pending = Promise.resolve();
      const update = () => {
        pending = pending
          .then(async () => {
            if (disposed) return;
            if (imageChanged) {
              imageChanged = false;
              const {prepareImages} =
                await import('../scripts/lib/image-pipeline.mjs');
              await prepareImages({root, site: path.join(root, 'site')});
            }
            if (disposed) return;
            const next = JSON.stringify(syncRepository(root));
            if (next !== menu) {
              menu = next;
              const now = new Date();
              fs.utimesSync(
                path.join(root, 'site/.vitepress/config.mts'),
                now,
                now,
              );
            }
            // Generated notes and data files are already watched by VitePress.
          })
          .catch((error) => server.config.logger.error(String(error)));
      };
      const changed = (_event: string, file: string) => {
        const relative = path.relative(root, file);
        if (
          relative.startsWith('..') ||
          path.isAbsolute(relative) ||
          relative
            .split(path.sep)
            .some((part) => part.startsWith('.') || excluded.has(part))
        )
          return;
        if (
          !/\.(md|markdown|png|jpe?g|svg|webp|gif|pdf|mp4|webm|mp3|wav|ts|mts|js|mjs|py|html|css|json)$/i.test(
            file,
          )
        )
          return;
        imageChanged ||= /\.(png|jpe?g|svg|webp|gif)$/i.test(file);
        clearTimeout(timer);
        timer = setTimeout(update, 100);
      };
      server.watcher.on('all', changed);
      // Observe only the top level for newly created content roots/files.
      const rootWatcher = fs.watch(root, (_event, name) => {
        if (!name || name.startsWith('.') || excluded.has(name)) return;
        const source = path.join(root, name);
        if (fs.existsSync(source)) server.watcher.add(source);
        if (fs.existsSync(source) && fs.statSync(source).isDirectory()) {
          clearTimeout(timer);
          timer = setTimeout(update, 100);
        } else changed(_event, source);
      });
      rootWatcher.on('error', (error) =>
        server.config.logger.error(String(error)),
      );
      const dispose = () => {
        disposed = true;
        clearTimeout(timer);
        rootWatcher.close();
        server.watcher.off('all', changed);
      };
      server.httpServer?.once('close', dispose);
    },
  };
}
