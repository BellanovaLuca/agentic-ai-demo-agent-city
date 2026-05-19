import type { OrchestratorStatus, SpecialistRole } from "../agents/types";
import type { CityMap as CityMapData } from "./mapConfig";

export interface PathPoint {
  x: number;
  y: number;
}

export interface SceneApi {
  map: CityMapData;
  walkTo: (target: PathPoint) => Promise<void>;
  setThought: (text: string | null) => void;
  setStatus: (status: OrchestratorStatus) => void;
  flashBuilding: (role: SpecialistRole | "HOME") => void;
  getPosition: () => PathPoint;
  /** Riporta l'agente a Casa istantaneamente e annulla l'eventuale walk in corso. */
  reset: () => void;
}
