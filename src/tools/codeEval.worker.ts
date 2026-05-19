/// <reference lib="webworker" />

// Worker isolato per esecuzione codice JS dei tool del CODER.
// Niente DOM, niente fetch, niente import. Il main thread applica un timeout
// e in caso lo terminate.

type RunRequest = { type: "run"; code: string };
type RunResponse =
  | { type: "result"; value: string; logs: string[] }
  | { type: "error"; message: string; logs: string[] };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.addEventListener("message", (ev: MessageEvent<RunRequest>) => {
  const { code } = ev.data;
  const logs: string[] = [];

  // intercept console.log
  const origLog = console.log;
  console.log = (...args: unknown[]) => {
    logs.push(args.map((a) => safeStringify(a)).join(" "));
  };

  try {
    // Wrap come funzione async per consentire await e l'ultima espressione
    // viene ritornata implicitamente.
    const fn = new Function(
      `"use strict";
       return (async () => {
         ${injectReturnOnLastExpr(code)}
       })();`,
    ) as () => Promise<unknown>;

    Promise.resolve(fn())
      .then((value) => {
        const resp: RunResponse = {
          type: "result",
          value: safeStringify(value),
          logs,
        };
        ctx.postMessage(resp);
      })
      .catch((err: unknown) => {
        const resp: RunResponse = {
          type: "error",
          message: err instanceof Error ? err.message : String(err),
          logs,
        };
        ctx.postMessage(resp);
      })
      .finally(() => {
        console.log = origLog;
      });
  } catch (err) {
    console.log = origLog;
    const resp: RunResponse = {
      type: "error",
      message: err instanceof Error ? err.message : String(err),
      logs,
    };
    ctx.postMessage(resp);
  }
});

function safeStringify(v: unknown): string {
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(
      v,
      (_k, val: unknown) => {
        if (typeof val === "bigint") return val.toString();
        if (typeof val === "function") return "[Function]";
        if (typeof val === "undefined") return "[undefined]";
        return val;
      },
      2,
    );
  } catch {
    return String(v);
  }
}

// Naive: se l'ultima riga "sembra" un'espressione (no statement keyword)
// la prefisso con `return`. Funziona per espressioni semplici come `42`,
// `arr.reduce(...)`, `{ a: 1 }` (con parentesi).
function injectReturnOnLastExpr(src: string): string {
  const trimmed = src.trim();
  if (!trimmed) return "";
  const lines = trimmed.split("\n");
  const last = lines[lines.length - 1] ?? "";
  const lastTrim = last.trim();
  const isStatement = /^(return|throw|if|for|while|switch|var|let|const|function|class|try|do|import|export|\}|;)/.test(
    lastTrim,
  );
  if (!isStatement && !lastTrim.endsWith(";")) {
    lines[lines.length - 1] = `return (${last});`;
  }
  return lines.join("\n");
}
