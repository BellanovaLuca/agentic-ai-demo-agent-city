import type { SpecialistRole } from "../agents/types";
import { BUILDINGS } from "./mapConfig";

export type BuildingId = SpecialistRole | "HOME";

export type SilhouetteType =
  | "house"
  | "temple"
  | "narrow"
  | "atelier"
  | "industrial"
  | "sawtooth"
  | "observatory"
  | "court"
  | "tower"
  | "fortress"
  | "office";

export interface CityStop {
  id: BuildingId;
  type: SilhouetteType;
  width: number;
  height: number;
  /** spazio extra dopo l'edificio (in px) */
  gap: number;
}

/**
 * Ordine sinistra→destra degli stop visibili lungo la strada.
 * Specchiato dal design "Cielo" di Claude Design.
 */
export const CITY_STOPS: CityStop[] = [
  { id: "HOME",       type: "house",       width: 90,  height: 90,  gap: 36 },
  { id: "RESEARCHER", type: "temple",      width: 160, height: 145, gap: 22 },
  { id: "WRITER",     type: "narrow",      width: 80,  height: 175, gap: 22 },
  { id: "DESIGNER",   type: "atelier",     width: 130, height: 150, gap: 22 },
  { id: "CODER",      type: "industrial",  width: 140, height: 170, gap: 28 },
  { id: "ENGINEER",   type: "sawtooth",    width: 165, height: 105, gap: 26 },
  { id: "ANALYST",    type: "observatory", width: 130, height: 195, gap: 24 },
  { id: "CRITIC",     type: "court",       width: 175, height: 155, gap: 22 },
  { id: "LEGAL",      type: "tower",       width: 75,  height: 215, gap: 24 },
  { id: "STRATEGIST", type: "fortress",    width: 165, height: 180, gap: 24 },
  { id: "ECONOMIST",  type: "office",      width: 100, height: 235, gap: 0  },
];

export interface PlacedStop extends CityStop {
  leftX: number;
  centerX: number;
  baseY: number;
  topY: number;
}

/**
 * Calcola le posizioni assolute degli edifici sulla side-view, posizionando
 * ciascuno a partire da `startX` e impilandoli orizzontalmente.
 */
export function placeStops(startX: number, baselineY: number): PlacedStop[] {
  const out: PlacedStop[] = [];
  let x = startX;
  for (const s of CITY_STOPS) {
    out.push({
      ...s,
      leftX: x,
      centerX: x + s.width / 2,
      baseY: baselineY,
      topY: baselineY - s.height,
    });
    x += s.width + s.gap;
  }
  return out;
}

/** Larghezza totale occupata dagli stop, gap inclusi. */
export function totalStopsWidth(): number {
  let w = 0;
  for (const s of CITY_STOPS) w += s.width + s.gap;
  return w;
}

/**
 * Mappa una `door` della griglia logica (mapConfig BUILDINGS.doorX/doorY) al
 * centerX dell'edificio corrispondente nella side-view. Serve per tradurre
 * `SceneApi.walkTo({x,y})` in posizione orizzontale dell'agente senza dover
 * modificare l'orchestrator.
 */
export function findStopByGridDoor(
  stops: PlacedStop[],
  doorX: number,
  doorY: number,
): PlacedStop | null {
  const b = BUILDINGS.find((x) => x.doorX === doorX && x.doorY === doorY);
  if (!b) return null;
  return stops.find((s) => s.id === b.id) ?? null;
}

export function findStopById(
  stops: PlacedStop[],
  id: BuildingId,
): PlacedStop | null {
  return stops.find((s) => s.id === id) ?? null;
}
