import { Vector3, type Camera } from "three";
import type { World } from "../sim/world.ts";

type TestHook = {
  world: World;
  /** Stops the real clock and moves the game on by hand, without drawing. */
  advance: (seconds: number) => void;
  draw: () => void;
  /** Where a point on the table shows on screen, in CSS pixels. */
  toScreen: (x: number, y: number, z: number) => { x: number; y: number };
};

declare global {
  var gameForTests: TestHook | undefined;
}

export function exposeForTests(
  world: World,
  view: { camera: Camera; canvas: HTMLCanvasElement; draw: () => void },
  advance: TestHook["advance"],
) {
  if (!new URLSearchParams(location.search).has("test")) return;
  globalThis.gameForTests = {
    world,
    advance,
    draw: view.draw,
    toScreen(x, y, z) {
      const p = new Vector3(x, y, z).project(view.camera);
      return {
        x: ((p.x + 1) / 2) * view.canvas.clientWidth,
        y: ((1 - p.y) / 2) * view.canvas.clientHeight,
      };
    },
  };
}
