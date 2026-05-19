export const SPECIALIST_ROLES = [
  "RESEARCHER",
  "WRITER",
  "CODER",
  "CRITIC",
  "ANALYST",
  "DESIGNER",
  "STRATEGIST",
  "ECONOMIST",
  "ENGINEER",
  "LEGAL",
] as const;

export type SpecialistRole = (typeof SPECIALIST_ROLES)[number];

export type OrchestratorStatus =
  | "idle"
  | "thinking"
  | "walking"
  | "talking"
  | "done";

export type OrchestratorAction =
  | {
      action: "GO_TO";
      target: SpecialistRole;
      message_to_specialist: string;
      reasoning: string;
      progress: number;
    }
  | {
      action: "RETURN_HOME";
      reasoning: string;
      progress: number;
      final_report?: string;
    }
  | {
      action: "FINISH";
      reasoning: string;
      progress: 100;
      final_report: string;
    };

export type LogEntryKind =
  | "user"
  | "thought"
  | "decision"
  | "tool_call"
  | "tool_result"
  | "specialist"
  | "system"
  | "error";

export interface LogEntry {
  id: string;
  ts: number;
  kind: LogEntryKind;
  actor: "ORCHESTRATOR" | SpecialistRole | "SYSTEM" | "USER";
  title: string;
  body?: string;
  json?: unknown;
}

export interface SpecialistResponse {
  text: string;
  tool_used?: string;
  tool_input?: unknown;
  tool_output?: unknown;
  raw?: unknown;
}

export interface SavedMission {
  id: string;
  ts: number;
  objective: string;
  steps: number;
  finalReport?: string;
}
