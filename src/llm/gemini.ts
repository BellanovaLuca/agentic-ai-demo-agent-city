import {
  GoogleGenerativeAI,
  SchemaType,
  type GenerationConfig,
  type Tool,
} from "@google/generative-ai";
import type {
  OrchestratorAction,
  SpecialistRole,
  SpecialistResponse,
} from "../agents/types";
import { SPECIALIST_ROLES } from "../agents/types";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_MODEL ?? "gemini-2.0-flash";

if (!API_KEY) {
  console.warn(
    "[gemini] VITE_GEMINI_API_KEY non impostata: le chiamate falliranno.",
  );
}

const genAI = new GoogleGenerativeAI(API_KEY ?? "");

// rate-limit: minimo 500ms tra le call (regola brief)
const MIN_INTERVAL_MS = 500;
let lastCallAt = 0;
async function rateLimit(): Promise<void> {
  const now = Date.now();
  const wait = lastCallAt + MIN_INTERVAL_MS - now;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallAt = Date.now();
}

const orchestratorSchema = {
  type: SchemaType.OBJECT,
  properties: {
    action: {
      type: SchemaType.STRING,
      enum: ["GO_TO", "RETURN_HOME", "FINISH"],
      description: "La prossima azione dell'Orchestrator",
    },
    target: {
      type: SchemaType.STRING,
      enum: [...SPECIALIST_ROLES],
      description: "Specialista da consultare (solo per GO_TO)",
      nullable: true,
    },
    message_to_specialist: {
      type: SchemaType.STRING,
      description: "Domanda/richiesta precisa allo specialista (solo GO_TO)",
      nullable: true,
    },
    reasoning: {
      type: SchemaType.STRING,
      description: "Spiegazione concisa (1-2 frasi) del perché di questa mossa",
    },
    progress: {
      type: SchemaType.NUMBER,
      description: "Stima 0-100 di completamento dell'obiettivo",
    },
    final_report: {
      type: SchemaType.STRING,
      description: "Report finale conciso (obbligatorio per FINISH)",
      nullable: true,
    },
  },
  required: ["action", "reasoning", "progress"],
};

export interface OrchestratorCallArgs {
  systemPrompt: string;
  objective: string;
  history: string; // formatted log of past steps
  currentStep: number; // 1-based step number that this call represents
  maxSteps: number; // limite massimo prima del wrap-up forzato
}

export async function callOrchestrator(
  args: OrchestratorCallArgs,
): Promise<{ parsed: OrchestratorAction; raw: string }> {
  await rateLimit();
  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: args.systemPrompt,
  });

  const generationConfig: GenerationConfig = {
    responseMimeType: "application/json",
    // schema typing in the SDK is loose; cast safely
    responseSchema: orchestratorSchema as unknown as GenerationConfig["responseSchema"],
    temperature: 0.5,
  };

  const stepsLeft = Math.max(0, args.maxSteps - args.currentStep + 1);
  const isLastStep = stepsLeft <= 1;
  const isLowBudget = stepsLeft <= 3;
  const budgetBlock = [
    `BUDGET PASSI: passo ${args.currentStep} di ${args.maxSteps}. Ti restano ${stepsLeft} mosse (inclusa questa).`,
    isLastStep
      ? "ATTENZIONE: questa è l'ULTIMA mossa disponibile. DEVI scegliere FINISH (mai GO_TO o RETURN_HOME). Componi un final_report onesto col materiale che hai."
      : isLowBudget
        ? "Budget basso: pensa al wrap-up. Fai solo le mosse strettamente necessarie e poi chiudi con FINISH."
        : null,
  ]
    .filter(Boolean)
    .join("\n");

  const userPrompt = `OBIETTIVO UTENTE:\n${args.objective}\n\n${budgetBlock}\n\nSTORICO AZIONI E RISULTATI:\n${args.history || "(nessuna azione ancora — sei a Casa)"}\n\nDecidi la PROSSIMA mossa. Rispondi SOLO con un JSON conforme allo schema.`;

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig,
  });

  const text = result.response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error(`Orchestrator: JSON non valido: ${text.slice(0, 200)}`);
  }
  validateOrchestratorAction(parsed);
  return { parsed: parsed as OrchestratorAction, raw: text };
}

function validateOrchestratorAction(
  v: unknown,
): asserts v is OrchestratorAction {
  if (!v || typeof v !== "object")
    throw new Error("Orchestrator: payload non oggetto");
  const o = v as Record<string, unknown>;
  if (o["action"] !== "GO_TO" && o["action"] !== "RETURN_HOME" && o["action"] !== "FINISH")
    throw new Error(`Orchestrator: action invalida: ${String(o["action"])}`);
  if (typeof o["reasoning"] !== "string")
    throw new Error("Orchestrator: reasoning mancante");
  if (typeof o["progress"] !== "number")
    throw new Error("Orchestrator: progress mancante");
  if (o["action"] === "GO_TO") {
    if (typeof o["target"] !== "string")
      throw new Error("Orchestrator: target richiesto per GO_TO");
    if (!SPECIALIST_ROLES.includes(o["target"] as SpecialistRole))
      throw new Error(`Orchestrator: target sconosciuto: ${o["target"]}`);
  }
  if (o["action"] === "FINISH") {
    if (typeof o["final_report"] !== "string" || !o["final_report"])
      throw new Error("Orchestrator: final_report richiesto per FINISH");
  }
}

export interface SpecialistCallArgs {
  role: SpecialistRole;
  systemPrompt: string;
  objective: string;
  messageFromOrchestrator: string;
  // optional tool output the orchestrator wants the specialist to use
  toolContext?: string;
  enableGoogleSearch?: boolean;
}

export async function callSpecialistLLM(
  args: SpecialistCallArgs,
): Promise<SpecialistResponse> {
  await rateLimit();

  const tools: Tool[] | undefined = args.enableGoogleSearch
    ? // Gemini 2.0+ supports googleSearch grounding; SDK typing is conservative.
      ([{ googleSearch: {} } as unknown as Tool] as Tool[])
    : undefined;

  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: args.systemPrompt,
    ...(tools ? { tools } : {}),
  });

  const userPrompt = [
    `OBIETTIVO GLOBALE DELLA MISSIONE:\n${args.objective}`,
    `RICHIESTA DELL'ORCHESTRATOR:\n${args.messageFromOrchestrator}`,
    args.toolContext ? `CONTESTO/TOOL OUTPUT:\n${args.toolContext}` : null,
    `Rispondi in italiano, conciso (max ~150 parole), pragmatico.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: { temperature: 0.6 },
  });

  return { text: result.response.text(), raw: result.response };
}

export interface EditorialReportArgs {
  systemPrompt: string;
  objective: string;
  /** transcript completo del log (formattato a riga) */
  transcript: string;
  /** report sintetico prodotto dall'Orchestrator al FINISH */
  orchestratorSummary: string;
}

/**
 * Call dedicata "Editor-in-Chief": riceve l'intero log e produce un report
 * editoriale strutturato in markdown. Più alta tolleranza di lunghezza,
 * temperatura bassa per coerenza.
 */
export async function callEditorialReport(
  args: EditorialReportArgs,
): Promise<string> {
  await rateLimit();
  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: args.systemPrompt,
  });

  const userPrompt = [
    `OBIETTIVO ORIGINALE DELL'UTENTE:\n${args.objective}`,
    `SINTESI BREVE DELL'ORCHESTRATOR:\n${args.orchestratorSummary}`,
    `TRASCRIZIONE COMPLETA DELLA MISSIONE (cronologica):\n${args.transcript}`,
    `Componi ora il report finale seguendo la struttura del system prompt. Solo markdown.`,
  ].join("\n\n");

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: { temperature: 0.45, maxOutputTokens: 6144 },
  });

  return result.response.text();
}
