export interface CodeEvalResult {
  ok: boolean;
  value?: string;
  error?: string;
  logs: string[];
  timedOut?: boolean;
  durationMs: number;
}

const DEFAULT_TIMEOUT_MS = 5000;

export function extractFirstJsBlock(text: string): string | null {
  // matches ```js ... ``` or ```javascript ... ``` or generic ``` ... ```
  const fence = /```(?:js|javascript)?\s*\n([\s\S]*?)```/i;
  const m = fence.exec(text);
  return m && m[1] ? m[1].trim() : null;
}

export async function runJsInWorker(
  code: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<CodeEvalResult> {
  const start = performance.now();
  const worker = new Worker(
    new URL("./codeEval.worker.ts", import.meta.url),
    { type: "module" },
  );

  return new Promise<CodeEvalResult>((resolve) => {
    let settled = false;
    const finish = (r: CodeEvalResult) => {
      if (settled) return;
      settled = true;
      worker.terminate();
      resolve(r);
    };

    const timer = setTimeout(() => {
      finish({
        ok: false,
        error: `Timeout: esecuzione > ${timeoutMs}ms (worker terminato)`,
        logs: [],
        timedOut: true,
        durationMs: performance.now() - start,
      });
    }, timeoutMs);

    worker.addEventListener(
      "message",
      (ev: MessageEvent) => {
        clearTimeout(timer);
        const data = ev.data as
          | { type: "result"; value: string; logs: string[] }
          | { type: "error"; message: string; logs: string[] };
        if (data.type === "result") {
          finish({
            ok: true,
            value: data.value,
            logs: data.logs,
            durationMs: performance.now() - start,
          });
        } else {
          finish({
            ok: false,
            error: data.message,
            logs: data.logs,
            durationMs: performance.now() - start,
          });
        }
      },
      { once: true },
    );

    worker.addEventListener(
      "error",
      (ev: ErrorEvent) => {
        clearTimeout(timer);
        finish({
          ok: false,
          error: ev.message || "worker error",
          logs: [],
          durationMs: performance.now() - start,
        });
      },
      { once: true },
    );

    worker.postMessage({ type: "run", code });
  });
}
