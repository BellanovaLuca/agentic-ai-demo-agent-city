import type { SpecialistRole } from "../agents/types";

export const TILE_SIZE = 32;
export const GRID_W = 30;
export const GRID_H = 20;

export const TILE = {
  GRASS: 0,
  ROAD: 1,
  PLAZA: 2,
  BUILDING: 9, // not walkable
} as const;

export type TileId = (typeof TILE)[keyof typeof TILE];

export interface BuildingDef {
  id: SpecialistRole | "HOME";
  label: string;
  emoji: string;
  color: number; // 0xRRGGBB
  // top-left corner of the building footprint
  x: number;
  y: number;
  w: number;
  h: number;
  // tile in front of the door, where the orchestrator stops to talk
  doorX: number;
  doorY: number;
}

export const BUILDINGS: BuildingDef[] = [
  // ──────────────────── TOP ROW (y=2, h=3, doors at y=5) ────────────────────
  {
    id: "HOME",
    label: "Casa",
    emoji: "🏠",
    color: 0x8b5e34,
    x: 1,
    y: 2,
    w: 3,
    h: 3,
    doorX: 2,
    doorY: 5,
  },
  {
    id: "RESEARCHER",
    label: "Biblioteca",
    emoji: "🏛️",
    color: 0xb08968,
    x: 6,
    y: 2,
    w: 3,
    h: 3,
    doorX: 7,
    doorY: 5,
  },
  {
    id: "WRITER",
    label: "Studio",
    emoji: "✍️",
    color: 0xc89f6e,
    x: 11,
    y: 2,
    w: 3,
    h: 3,
    doorX: 12,
    doorY: 5,
  },
  {
    id: "CODER",
    label: "Laboratorio",
    emoji: "🔬",
    color: 0x6c8ea4,
    x: 16,
    y: 2,
    w: 3,
    h: 3,
    doorX: 17,
    doorY: 5,
  },
  {
    id: "STRATEGIST",
    label: "Cittadella",
    emoji: "♟️",
    color: 0x8a7a5a,
    x: 21,
    y: 2,
    w: 3,
    h: 3,
    doorX: 22,
    doorY: 5,
  },
  {
    id: "ECONOMIST",
    label: "Borsa",
    emoji: "💹",
    color: 0xa67c52,
    x: 26,
    y: 2,
    w: 3,
    h: 3,
    doorX: 27,
    doorY: 5,
  },
  // ──────────────────── BOTTOM ROW (y=14, h=3, doors at y=13) ───────────────
  {
    id: "CRITIC",
    label: "Tribunale",
    emoji: "⚖️",
    color: 0x9aa3b2,
    x: 2,
    y: 14,
    w: 3,
    h: 3,
    doorX: 3,
    doorY: 13,
  },
  {
    id: "ANALYST",
    label: "Osservatorio",
    emoji: "📊",
    color: 0x7e9c83,
    x: 8,
    y: 14,
    w: 3,
    h: 3,
    doorX: 9,
    doorY: 13,
  },
  {
    id: "DESIGNER",
    label: "Atelier",
    emoji: "🎨",
    color: 0xc78fb1,
    x: 14,
    y: 14,
    w: 3,
    h: 3,
    doorX: 15,
    doorY: 13,
  },
  {
    id: "ENGINEER",
    label: "Officina",
    emoji: "🛠️",
    color: 0x9a8a6e,
    x: 20,
    y: 14,
    w: 3,
    h: 3,
    doorX: 21,
    doorY: 13,
  },
  {
    id: "LEGAL",
    label: "Notaio",
    emoji: "📜",
    color: 0xb8a78a,
    x: 26,
    y: 14,
    w: 3,
    h: 3,
    doorX: 27,
    doorY: 13,
  },
];

export interface CityMap {
  width: number;
  height: number;
  tiles: number[][]; // [y][x]
  buildings: BuildingDef[];
  homeDoor: { x: number; y: number };
}

export function buildCityMap(): CityMap {
  const tiles: number[][] = [];
  for (let y = 0; y < GRID_H; y++) {
    const row: number[] = [];
    for (let x = 0; x < GRID_W; x++) {
      row.push(TILE.GRASS);
    }
    tiles.push(row);
  }

  // central plaza band (horizontal road / piazza around y=9-10)
  for (let x = 0; x < GRID_W; x++) {
    const r1 = tiles[9];
    const r2 = tiles[10];
    if (r1) r1[x] = TILE.PLAZA;
    if (r2) r2[x] = TILE.ROAD;
  }

  // vertical roads connecting building doors (top + bottom) to plaza
  const vRoads = Array.from(new Set(BUILDINGS.map((b) => b.doorX)));
  for (const vx of vRoads) {
    for (let y = 0; y < GRID_H; y++) {
      const row = tiles[y];
      if (!row) continue;
      const cur = row[vx];
      if (cur === TILE.GRASS) row[vx] = TILE.ROAD;
    }
  }

  // mark building footprints as non-walkable
  for (const b of BUILDINGS) {
    for (let yy = b.y; yy < b.y + b.h; yy++) {
      const row = tiles[yy];
      if (!row) continue;
      for (let xx = b.x; xx < b.x + b.w; xx++) {
        if (xx >= 0 && xx < GRID_W) row[xx] = TILE.BUILDING;
      }
    }
    // ensure door tile is walkable (road)
    const doorRow = tiles[b.doorY];
    if (doorRow) doorRow[b.doorX] = TILE.ROAD;
  }

  const home = BUILDINGS.find((b) => b.id === "HOME")!;
  return {
    width: GRID_W,
    height: GRID_H,
    tiles,
    buildings: BUILDINGS,
    homeDoor: { x: home.doorX, y: home.doorY },
  };
}

export function doorFor(
  map: CityMap,
  role: SpecialistRole | "HOME",
): { x: number; y: number } {
  const b = map.buildings.find((x) => x.id === role);
  if (!b) throw new Error(`Unknown building: ${role}`);
  return { x: b.doorX, y: b.doorY };
}
