import EasyStar, { type EasyStarInstance } from "easystarjs";
import { TILE, type CityMap } from "./mapConfig";
import type { PathPoint } from "./types";

export type { PathPoint };

export function createPathfinder(map: CityMap): EasyStarInstance {
  const es = new EasyStar.js();
  es.setGrid(map.tiles);
  es.setAcceptableTiles([TILE.GRASS, TILE.ROAD, TILE.PLAZA]);
  es.disableDiagonals();
  es.setIterationsPerCalculation(2000);
  return es;
}

export function findPath(
  es: EasyStarInstance,
  start: PathPoint,
  end: PathPoint,
): Promise<PathPoint[] | null> {
  return new Promise((resolve) => {
    es.findPath(start.x, start.y, end.x, end.y, (path) => {
      resolve(path);
    });
    es.calculate();
  });
}
