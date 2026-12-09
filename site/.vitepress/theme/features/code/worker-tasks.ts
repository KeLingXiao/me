import {createTasks} from '../../worker-client';
export const highlightCode = createTasks(
  () =>
    new Worker(new URL('./workers/highlight.worker.ts', import.meta.url), {
      type: 'module',
    }),
);
export const compileTypeScript = createTasks(
  () =>
    new Worker(new URL('./workers/compile.worker.ts', import.meta.url), {
      type: 'module',
    }),
);
