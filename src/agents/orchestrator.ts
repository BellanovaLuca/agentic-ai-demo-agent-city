import type { SceneApi } from "../city/types";
import { doorFor } from "../city/mapConfig";
import { callEditorialReport, callOrchestrator } from "../llm/gemini";
import { EDITOR_IN_CHIEF_SYSTEM, ORCHESTRATOR_SYSTEM } from "../llm/prompts";
import { useMission } from "../store/missionStore";
import type {
  LogEntry,
  LogEntryKind,
  OrchestratorAction,
  SpecialistRole,
} from "./types";
import { runSpecialist } from "./specialists";

const MAX_STEPS = 14;

/**
 * Progresso minimo derivato dal numero di passi compiuti, indipendente dalla
 * stima dell'LLM. Cap a 80 perché il 100 lo merita solo FINISH.
 */
const STEP_FLOOR_CAP = 80;
function stepFloor(step: number): number {
  return Math.min(
    STEP_FLOOR_CAP,
    Math.round((step / MAX_STEPS) * STEP_FLOOR_CAP),
  );
}

/**
 * Aggiorna la barra in modo monotono crescente: combina la stima dell'LLM
 * con un floor basato sul passo, e non torna mai indietro.
 */
function advanceProgress(llmValue: number, step: number): void {
  const store = useMission.getState();
  const target = Math.max(stepFloor(step), Math.max(0, Math.min(100, llmValue)));
  if (target > store.progress) store.setProgress(target);
}

export interface RunMissionArgs {
  scene: SceneApi;
  objective: string;
}

/**
 * Esegue il loop dell'Orchestrator: pensa → muoviti → parla → ripeti.
 * Si interrompe quando lo store passa a runState "paused" (attesa) o "idle" (abort).
 */
export async function runMission(args: RunMissionArgs): Promise<void> {
  const { scene, objective } = args;
  const store = useMission.getState();

  store.setRunState("running");
  store.setStatus("idle");
  store.setProgress(0);
  store.setFinalReport(null);

  store.pushLog({
    kind: "user" satisfies LogEntryKind,
    actor: "USER",
    title: "Obiettivo ricevuto",
    body: objective,
  });

  try {
    for (let step = 1; step <= MAX_STEPS; step++) {
      await waitWhilePaused();
      if (useMission.getState().runState === "idle") return;

      store.bumpStep();

      // 1) Orchestrator pensa
      scene.setStatus("thinking");
      store.setStatus("thinking");
      scene.setThought("Sto pensando…");

      const history = formatHistoryForLLM(useMission.getState().log);
      let decision: OrchestratorAction;
      try {
        const { parsed, raw } = await callOrchestrator({
          systemPrompt: ORCHESTRATOR_SYSTEM,
          objective,
          history,
          currentStep: step,
          maxSteps: MAX_STEPS,
        });
        decision = parsed;
        store.pushLog({
          kind: "thought" satisfies LogEntryKind,
          actor: "ORCHESTRATOR",
          title: `Passo ${step} · ragionamento`,
          body: parsed.reasoning,
          json: tryParse(raw),
        });
      } catch (err) {
        store.pushLog({
          kind: "error" satisfies LogEntryKind,
          actor: "ORCHESTRATOR",
          title: "Errore Orchestrator LLM",
          body: err instanceof Error ? err.message : String(err),
        });
        store.setRunState("error");
        scene.setStatus("idle");
        scene.setThought(null);
        return;
      }

      advanceProgress(decision.progress, step);

      store.pushLog({
        kind: "decision" satisfies LogEntryKind,
        actor: "ORCHESTRATOR",
        title: `Decisione · ${decision.action}${decision.action === "GO_TO" ? ` → ${decision.target}` : ""}`,
        body:
          decision.action === "GO_TO"
            ? `Richiesta: ${decision.message_to_specialist}`
            : decision.action === "FINISH"
              ? `Missione conclusa.`
              : `Rientro a Casa.`,
        json: decision,
      });

      // 2) Esegui l'azione
      if (decision.action === "FINISH") {
        await finalizeMission({
          scene,
          objective,
          orchestratorSummary: decision.final_report,
          forced: false,
        });
        return;
      }

      if (decision.action === "RETURN_HOME") {
        scene.setStatus("walking");
        store.setStatus("walking");
        store.setCurrentTarget("HOME");
        await scene.walkTo(scene.map.homeDoor);
        scene.setThought(null);
        continue;
      }

      // GO_TO
      const target: SpecialistRole = decision.target;
      store.setCurrentTarget(target);
      scene.setStatus("walking");
      store.setStatus("walking");
      scene.setThought(`→ ${target}`);
      const door = doorFor(scene.map, target);
      await scene.walkTo(door);

      await waitWhilePaused();
      if (useMission.getState().runState === "idle") return;

      // 3) Parla con specialista
      scene.setStatus("talking");
      store.setStatus("talking");
      scene.flashBuilding(target);
      scene.setThought(`Consulta: ${target}`);

      try {
        const resp = await runSpecialist({
          role: target,
          objective,
          messageFromOrchestrator: decision.message_to_specialist,
        });
        store.pushLog({
          kind: "specialist" satisfies LogEntryKind,
          actor: target,
          title: `${target} risponde`,
          body: resp.text,
        });
        // tick visibile dopo la risposta dello specialista: garantisce che la
        // barra avanzi anche tra una decisione e la successiva
        advanceProgress(stepFloor(step + 1), step);
      } catch (err) {
        store.pushLog({
          kind: "error" satisfies LogEntryKind,
          actor: target,
          title: `Errore specialista ${target}`,
          body: err instanceof Error ? err.message : String(err),
        });
      }

      scene.setThought(null);
    }

    // Limite passi raggiunto senza FINISH esplicito → wrap-up automatico:
    // l'agente torna a Casa e l'Editor-in-Chief compone comunque il report
    // con il materiale raccolto. Mai uscire con la missione "appesa".
    store.pushLog({
      kind: "system" satisfies LogEntryKind,
      actor: "SYSTEM",
      title: "Limite passi raggiunto — wrap-up automatico",
      body: `Raggiunto il tetto di ${MAX_STEPS} passi senza un FINISH esplicito. Torno a Casa e produco il report con il materiale raccolto.`,
    });
    await finalizeMission({
      scene,
      objective,
      orchestratorSummary: `Missione chiusa al limite di ${MAX_STEPS} passi senza un FINISH dichiarato. Il report finale è composto sul materiale raccolto fino a questo punto, segnalando onestamente eventuali aree non esplorate.`,
      forced: true,
    });
  } catch (err) {
    store.pushLog({
      kind: "error" satisfies LogEntryKind,
      actor: "SYSTEM",
      title: "Errore di esecuzione",
      body: err instanceof Error ? err.message : String(err),
    });
    store.setRunState("error");
  } finally {
    if (useMission.getState().runState === "running") {
      // safety net
      useMission.getState().setRunState("idle");
    }
  }
}

async function waitWhilePaused(): Promise<void> {
  while (useMission.getState().runState === "paused") {
    await new Promise((r) => setTimeout(r, 150));
  }
}

/**
 * Termina la missione in modo coerente sia in caso di FINISH dichiarato
 * dall'Orchestrator, sia in caso di wrap-up forzato al limite di passi.
 * Cammina a Casa in parallelo alla composizione del report editoriale.
 */
async function finalizeMission(args: {
  scene: SceneApi;
  objective: string;
  orchestratorSummary: string;
  forced: boolean;
}): Promise<void> {
  const { scene, objective, orchestratorSummary, forced } = args;
  const store = useMission.getState();

  scene.setThought(
    forced
      ? "Limite passi raggiunto, torno a Casa…"
      : "Missione conclusa, torno a Casa…",
  );
  scene.setStatus("walking");
  store.setStatus("walking");
  store.setCurrentTarget("HOME");

  // In parallelo: cammino verso casa + il redattore compone il report
  const transcript = formatFullTranscript(useMission.getState().log);
  const reportPromise = callEditorialReport({
    systemPrompt: EDITOR_IN_CHIEF_SYSTEM,
    objective,
    orchestratorSummary,
    transcript,
  }).catch((err: unknown) => {
    store.pushLog({
      kind: "error" satisfies LogEntryKind,
      actor: "SYSTEM",
      title: "Errore sintesi finale",
      body: err instanceof Error ? err.message : String(err),
    });
    return null;
  });

  await scene.walkTo(scene.map.homeDoor);
  scene.setStatus("thinking");
  store.setStatus("thinking");
  scene.setThought("Sto componendo il report…");

  const editorial = await reportPromise;
  const finalText =
    editorial && editorial.trim().length > 0 ? editorial : orchestratorSummary;

  scene.setStatus("done");
  store.setStatus("done");
  scene.setThought(forced ? "⏱ wrap-up automatico" : "✅");
  store.setProgress(100);
  store.setFinalReport(finalText);
  store.pushLog({
    kind: "system" satisfies LogEntryKind,
    actor: "ORCHESTRATOR",
    title: editorial
      ? forced
        ? "Report editoriale composto (wrap-up automatico)"
        : "Report editoriale composto"
      : forced
        ? "Report finale (fallback al budget esaurito)"
        : "Report finale (sintesi orchestrator)",
    body: finalText,
  });
  store.setRunState("finished");
}

function formatHistoryForLLM(log: LogEntry[]): string {
  // ultimi 20 entry, formato compatto
  const recent = log.slice(-24);
  const lines: string[] = [];
  for (const e of recent) {
    const tag =
      e.kind === "decision"
        ? "DECISION"
        : e.kind === "specialist"
          ? `${e.actor}_REPLY`
          : e.kind === "tool_result"
            ? `${e.actor}_TOOL`
            : e.kind === "user"
              ? "USER"
              : null;
    if (!tag) continue;
    const body = (e.body ?? "").replace(/\s+/g, " ").slice(0, 400);
    lines.push(`[${tag}] ${e.title} — ${body}`);
  }
  return lines.join("\n");
}

function tryParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

/**
 * Trascrizione completa per il redattore finale: tutte le entry rilevanti, in ordine,
 * con i corpi NON troncati (entro un limite ragionevole per non saturare il context).
 */
function formatFullTranscript(log: LogEntry[]): string {
  const lines: string[] = [];
  for (const e of log) {
    if (e.kind === "system" && e.actor !== "ORCHESTRATOR") continue;
    if (e.kind === "thought" && !e.body) continue;
    const tag =
      e.kind === "user"
        ? "USER"
        : e.kind === "thought"
          ? "ORCHESTRATOR.thought"
          : e.kind === "decision"
            ? "ORCHESTRATOR.decision"
            : e.kind === "specialist"
              ? `${e.actor}.reply`
              : e.kind === "tool_call"
                ? `${e.actor}.tool_call`
                : e.kind === "tool_result"
                  ? `${e.actor}.tool_result`
                  : e.kind === "error"
                    ? `${e.actor}.error`
                    : e.kind;
    const body = (e.body ?? "").trim();
    const head = `[${tag}] ${e.title}`;
    if (body.length === 0) {
      lines.push(head);
    } else {
      // limite per-entry generoso (~1200 char) per restare entro il context window
      const trimmed = body.length > 1200 ? `${body.slice(0, 1200)}…` : body;
      lines.push(`${head}\n${trimmed}`);
    }
  }
  return lines.join("\n\n");
}
