import { callSpecialistLLM } from "../llm/gemini";
import { specialistSystemPrompt } from "../llm/prompts";
import { extractFirstJsBlock, runJsInWorker } from "../tools/codeEval";
import type {
  LogEntryKind,
  SpecialistResponse,
  SpecialistRole,
} from "./types";
import { useMission } from "../store/missionStore";

export interface SpecialistRunArgs {
  role: SpecialistRole;
  objective: string;
  messageFromOrchestrator: string;
}

/**
 * Esegue uno specialista, incluso eventuale uso di tool reali.
 * - RESEARCHER: Gemini con Google Search grounding
 * - CODER: due step → genera codice, poi esegue in Web Worker, poi sintetizza
 * - Altri: sola call LLM
 */
export async function runSpecialist(
  args: SpecialistRunArgs,
): Promise<SpecialistResponse> {
  const { role, objective, messageFromOrchestrator } = args;
  const pushLog = useMission.getState().pushLog;

  const systemPrompt = specialistSystemPrompt(role);

  if (role === "CODER") {
    return runCoder({
      systemPrompt,
      objective,
      messageFromOrchestrator,
      pushLog,
    });
  }

  const enableGoogleSearch = role === "RESEARCHER";
  if (enableGoogleSearch) {
    pushLog({
      kind: "tool_call" satisfies LogEntryKind,
      actor: role,
      title: "Tool: Google Search grounding attivo",
      body: "Il RESEARCHER può consultare il web per fatti aggiornati",
    });
  }

  const resp = await callSpecialistLLM({
    role,
    systemPrompt,
    objective,
    messageFromOrchestrator,
    enableGoogleSearch,
  });
  return resp;
}

async function runCoder(args: {
  systemPrompt: string;
  objective: string;
  messageFromOrchestrator: string;
  pushLog: ReturnType<typeof useMission.getState>["pushLog"];
}): Promise<SpecialistResponse> {
  const { systemPrompt, objective, messageFromOrchestrator, pushLog } = args;

  // Step 1: chiedi al modello di proporre il codice
  const first = await callSpecialistLLM({
    role: "CODER",
    systemPrompt,
    objective,
    messageFromOrchestrator,
  });

  const code = extractFirstJsBlock(first.text);
  if (!code) {
    return {
      text: first.text,
      tool_used: "code_eval",
      tool_output: "(nessun blocco JS rilevato — nessuna esecuzione)",
    };
  }

  pushLog({
    kind: "tool_call" satisfies LogEntryKind,
    actor: "CODER",
    title: "Tool: codice JS in sandbox (Web Worker)",
    body: code.length > 600 ? `${code.slice(0, 600)}…` : code,
  });

  const result = await runJsInWorker(code);

  pushLog({
    kind: "tool_result" satisfies LogEntryKind,
    actor: "CODER",
    title: result.ok
      ? `Esecuzione OK in ${Math.round(result.durationMs)}ms`
      : `Esecuzione fallita${result.timedOut ? " (timeout)" : ""}`,
    body: result.ok
      ? `Risultato:\n${result.value ?? "(undefined)"}${result.logs.length ? `\n\nLog:\n${result.logs.join("\n")}` : ""}`
      : `Errore: ${result.error}${result.logs.length ? `\nLog:\n${result.logs.join("\n")}` : ""}`,
  });

  // Step 2: sintesi del risultato (solo se è andata)
  if (result.ok) {
    const synth = await callSpecialistLLM({
      role: "CODER",
      systemPrompt:
        systemPrompt +
        "\n\nOra hai già eseguito il codice. Sintetizza il risultato in 2-4 frasi per l'Orchestrator.",
      objective,
      messageFromOrchestrator,
      toolContext: `Codice eseguito:\n${code}\n\nRisultato:\n${result.value ?? "(undefined)"}\n\nLog:\n${result.logs.join("\n") || "(nessuno)"}`,
    });
    return {
      text: synth.text,
      tool_used: "code_eval",
      tool_input: code,
      tool_output: result.value,
    };
  }

  return {
    text: `Il codice ha fallito: ${result.error}. Il codice proposto era:\n${code}`,
    tool_used: "code_eval",
    tool_input: code,
    tool_output: result.error,
  };
}
