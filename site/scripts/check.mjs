// Run independent checks in child processes; synchronization checks stay serial.
import {spawnSync} from 'node:child_process';
import path from 'node:path';

const checks = [
  'check-graph-performance.mjs',
  'check-graph-gesture.mjs',
  'check-search-index.mjs',
  'check-search-session.mjs',
  'check-search-mutations.mjs',
  'check-date-time.mjs',
  'check-feature-state.mjs',
  'check-payload-cache.mjs',
  'check-reading.mjs',
  'check-orbit-interactions.mjs',
  'check-runner.mjs',
  'check-execution.mjs',
  'check-worker-client.mjs',
  'check-article-index.mjs',
  'check-generated-files.mjs',
  'check-performance.mjs',
  'check-highlight-cache.mjs',
  'check-highlight-window.mjs',
  'check-incremental-highlight.mjs',
  'check-code-fullscreen.mjs',
  'check-highlighter.mjs',
  'check-draft-saving.mjs',
  'check-sidebar-drag.mjs',
  'check-video-visibility.mjs',
  'check-interaction-upgrades.mjs',
  'check-development-sync.mjs',
  'check-sync.mjs',
  'check-article-publisher.mjs',
  'check-reference-links.mjs',
  'check-reference-resolver.mjs',
  'check-code-file-tabs.mjs',
  'check-source-files.mjs',
  'check-learning.mjs',
  'check-learning-storage.mjs',
  'check-learning-recovery.mjs',
  'check-orbit-performance.mjs',
  'check-orbit-worker.mjs',
  'check-page-motion.mjs',
  'check-home-initialization.mjs',
  'check-diagrams.mjs',
  'check-sidebar.mjs',
  'check-topic-navigation.mjs',
];
let failed = false;
for (const check of checks) {
  console.log(`\n[check] ${check}`);
  const result = spawnSync(
    process.execPath,
    [
      '--experimental-strip-types',
      path.join(import.meta.dirname, '../tests', check),
    ],
    {stdio: 'inherit', cwd: path.resolve(import.meta.dirname, '..')},
  );
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failed = true;
}
process.exitCode = failed ? 1 : 0;
