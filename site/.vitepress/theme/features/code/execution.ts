export type ExecutionPhase =
  | 'idle'
  | 'preparing'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed-out';
export type ExecutionLanguage = 'javascript' | 'typescript' | 'python';
export type ExecutionState = {
  phase: ExecutionPhase;
  stage?: 'preparation' | 'execution';
};
type TerminalPhase = 'completed' | 'failed' | 'cancelled' | 'timed-out';
export type ExecutionResult = {
  phase: TerminalPhase;
  logs: string[];
  error?: string;
};

// The executor needs this small transport contract, not the entire browser Worker API.
export interface ExecutionRuntime {
  onmessage?: (event: {data: {type: string; text: string}}) => void;
  onerror?: (event: {message: string}) => void;
  postMessage(payload: {code: string; input: string}): void;
  terminate(): void;
}
interface ExecutionOptions {
  createRuntime: () => ExecutionRuntime;
  compile: (source: string, signal: AbortSignal) => Promise<string>;
  onState: (state: ExecutionState) => void;
  onOutput: (message: string) => void;
}

// One execution owns its abort signal, timers and runtime. All exits settle once.
export function createExecutor({
  createRuntime,
  compile,
  onState,
  onOutput,
}: ExecutionOptions) {
  let cancelCurrent: (() => void) | undefined;
  function execute(request: {
    code: string;
    input: string;
    language: ExecutionLanguage;
  }): Promise<ExecutionResult> {
    cancelCurrent?.();
    return new Promise((resolve) => {
      const controller = new AbortController();
      const logs: string[] = [];
      let runtime: ExecutionRuntime | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let finished = false;
      let stage: 'preparation' | 'execution' = 'preparation';
      const cancel = () => finish('cancelled');
      function finish(phase: TerminalPhase, error?: string, output?: string) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        controller.abort();
        if (runtime) {
          runtime.onmessage = undefined;
          runtime.onerror = undefined;
          runtime.terminate();
        }
        if (cancelCurrent === cancel) cancelCurrent = undefined;
        resolve({phase, logs: [...logs], ...(error ? {error} : {})});
        onState({phase, stage});
        if (output) onOutput(output);
      }
      cancelCurrent = cancel;
      onState({phase: 'preparing', stage});
      async function prepare() {
        try {
          JSON.parse(request.input);
          if (request.language === 'python')
            throw new Error('Python 暂仅支持编辑，隔离执行尚未开放。');
          runtime = createRuntime();
          runtime.onmessage = ({data}) => {
            if (finished) return;
            if (data.type === 'ready') {
              if (stage === 'execution') return;
              stage = 'execution';
              clearTimeout(timer);
              timer = setTimeout(
                () =>
                  finish('timed-out', '执行超时', '执行超过 3 秒，已终止。'),
                3000,
              );
              onState({phase: 'running', stage});
            } else if (data.type === 'log') {
              logs.push(String(data.text));
              onOutput(String(data.text));
            } else if (data.type === 'done') {
              finish('completed', undefined, String(data.text));
            } else if (data.type === 'error') {
              finish('failed', String(data.text), String(data.text));
            }
          };
          runtime.onerror = (event) =>
            finish('failed', event.message, `运行错误：${event.message}`);
          timer = setTimeout(
            () =>
              finish(
                'timed-out',
                '准备超时',
                '运行环境准备超过 30 秒，请稍后重试。',
              ),
            30000,
          );
          const executable =
            request.language === 'typescript'
              ? await compile(request.code, controller.signal)
              : request.code;
          if (!finished)
            runtime.postMessage({code: executable, input: request.input});
        } catch (error) {
          if (finished) return;
          if (error instanceof Error && error.name === 'AbortError')
            finish('cancelled');
          else {
            const message =
              error instanceof Error ? error.message : String(error);
            finish('failed', message, `无法运行：${message}`);
          }
        }
      }
      void prepare();
    });
  }
  return {execute, cancel: () => cancelCurrent?.()};
}
