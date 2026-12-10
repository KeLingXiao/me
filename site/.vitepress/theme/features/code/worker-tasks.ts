import {WorkerTaskClient} from '../../worker-client';
const highlighting = new WorkerTaskClient(
  () =>
    new Worker(new URL('./workers/highlight.worker.ts', import.meta.url), {
      type: 'module',
    }),
);
const compilation = new WorkerTaskClient(
  () =>
    new Worker(new URL('./workers/compile.worker.ts', import.meta.url), {
      type: 'module',
    }),
);

export const highlightCode = highlighting.request;
export const compileTypeScript = compilation.request;

// Module replacement must release the previous engines and pending requests.
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    highlighting.dispose();
    compilation.dispose();
  });
