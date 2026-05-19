import { create } from "zustand";
import type {
  LogEntry,
  LogEntryKind,
  OrchestratorStatus,
  SavedMission,
  SpecialistRole,
} from "../agents/types";

export type RunState = "idle" | "running" | "paused" | "finished" | "error";

export type Speed = 0.25 | 0.5 | 1 | 2 | 4;

export interface MissionState {
  objective: string;
  setObjective: (v: string) => void;

  runState: RunState;
  setRunState: (s: RunState) => void;

  status: OrchestratorStatus;
  setStatus: (s: OrchestratorStatus) => void;

  currentTarget: SpecialistRole | "HOME" | null;
  setCurrentTarget: (t: SpecialistRole | "HOME" | null) => void;

  step: number;
  bumpStep: () => void;
  resetStep: () => void;

  progress: number; // 0..100
  setProgress: (p: number) => void;

  speed: Speed;
  setSpeed: (s: Speed) => void;

  log: LogEntry[];
  pushLog: (entry: Omit<LogEntry, "id" | "ts">) => LogEntry;
  clearLog: () => void;

  finalReport: string | null;
  setFinalReport: (r: string | null) => void;

  saved: SavedMission[];
  saveCurrent: () => void;
  loadSaved: (id: string) => void;
  deleteSaved: (id: string) => void;
}

const STORAGE_KEY = "agent-city.saved-missions";

function loadSavedFromStorage(): SavedMission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedMission[]) : [];
  } catch {
    return [];
  }
}

function persistSaved(list: SavedMission[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // localStorage may be unavailable (private mode) — ignore
  }
}

let logCounter = 0;
function nextLogId(): string {
  logCounter += 1;
  return `${Date.now()}-${logCounter}`;
}

export const useMission = create<MissionState>((set, get) => ({
  objective: "",
  setObjective: (v) => set({ objective: v }),

  runState: "idle",
  setRunState: (s) => set({ runState: s }),

  status: "idle",
  setStatus: (s) => set({ status: s }),

  currentTarget: null,
  setCurrentTarget: (t) => set({ currentTarget: t }),

  step: 0,
  bumpStep: () => set((s) => ({ step: s.step + 1 })),
  resetStep: () => set({ step: 0 }),

  progress: 0,
  setProgress: (p) => set({ progress: Math.max(0, Math.min(100, p)) }),

  speed: 1,
  setSpeed: (s) => set({ speed: s }),

  log: [],
  pushLog: (entry) => {
    const full: LogEntry = { id: nextLogId(), ts: Date.now(), ...entry };
    set((s) => ({ log: [...s.log, full] }));
    return full;
  },
  clearLog: () => set({ log: [] }),

  finalReport: null,
  setFinalReport: (r) => set({ finalReport: r }),

  saved: loadSavedFromStorage(),
  saveCurrent: () => {
    const { objective, step, finalReport, saved } = get();
    if (!objective.trim()) return;
    const entry: SavedMission = {
      id: `${Date.now()}`,
      ts: Date.now(),
      objective,
      steps: step,
      ...(finalReport ? { finalReport } : {}),
    };
    const next = [entry, ...saved].slice(0, 20);
    persistSaved(next);
    set({ saved: next });
  },
  loadSaved: (id) => {
    const item = get().saved.find((m) => m.id === id);
    if (!item) return;
    set({
      objective: item.objective,
      log: [],
      step: 0,
      progress: 0,
      status: "idle",
      runState: "idle",
      finalReport: null,
      currentTarget: null,
    });
  },
  deleteSaved: (id) => {
    const next = get().saved.filter((m) => m.id !== id);
    persistSaved(next);
    set({ saved: next });
  },
}));

export function logHelpers() {
  const pushLog = useMission.getState().pushLog;
  return {
    info: (title: string, body?: string) =>
      pushLog({
        kind: "system" satisfies LogEntryKind,
        actor: "SYSTEM",
        title,
        ...(body ? { body } : {}),
      }),
    err: (title: string, body?: string) =>
      pushLog({
        kind: "error" satisfies LogEntryKind,
        actor: "SYSTEM",
        title,
        ...(body ? { body } : {}),
      }),
  };
}
