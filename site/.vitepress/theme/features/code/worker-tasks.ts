import {WorkerTaskClient, workerIdleMilliseconds} from '../../worker-client';
import {createHighlightWindowRequest} from './highlight-window-client';
import {createHighlightCache} from './highlight-cache';
const highlighting = new WorkerTaskClient(
  () =>
    new Worker(new URL('./workers/highlight.worker.ts', import.meta.url), {
      type: 'module',
    }),
  workerIdleMilliseconds.highlight,
);
const compilation = new WorkerTaskClient(
  () =>
    new Worker(new URL('./workers/compile.worker.ts', import.meta.url), {
      type: 'module',
    }),
  workerIdleMilliseconds.compile,
);

export const highlightCode = createHighlightCache(
  createHighlightWindowRequest(highlighting.request),
);
export const compileTypeScript = compilation.request;

// Module replacement must release the previous engines and pending requests.
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    highlighting.dispose();
    compilation.dispose();
  });
