/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GEMINI_API_KEY: string;
  readonly VITE_GEMINI_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "easystarjs" {
  // L'API reale di easystarjs: `module.exports` è un namespace e il
  // costruttore si chiama `.js`. Esempio: `new EasyStar.js()`.
  export interface EasyStarInstance {
    setGrid(grid: number[][]): void;
    setAcceptableTiles(tiles: number[]): void;
    enableDiagonals(): void;
    disableDiagonals(): void;
    enableCornerCutting(): void;
    disableCornerCutting(): void;
    setIterationsPerCalculation(n: number): void;
    findPath(
      startX: number,
      startY: number,
      endX: number,
      endY: number,
      callback: (path: Array<{ x: number; y: number }> | null) => void,
    ): number;
    calculate(): void;
    cancelPath(id: number): boolean;
  }
  interface EasyStarNamespace {
    js: new () => EasyStarInstance;
  }
  const EasyStar: EasyStarNamespace;
  export default EasyStar;
}
