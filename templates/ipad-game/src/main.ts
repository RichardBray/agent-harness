import { STEP, createWorld, stepWorld, type Input } from "./sim/world.ts";
import { listenToFinger } from "./view/finger.ts";
import { createGrownUps } from "./view/grown-ups.ts";
import { createKitchen } from "./view/kitchen.ts";
import { exposeForTests } from "./view/test-hook.ts";

// After a pause (app switched away) the game carries on instead of fast-forwarding.
const MAX_CATCH_UP = 0.1;

const world = createWorld();
const kitchen = createKitchen(world);
let inputs: Input[] = [];
let last = performance.now();
let behind = 0;

let running = true;

function step() {
  stepWorld(world, inputs);
  inputs = [];
}

function frame(now: number) {
  if (!running) return;
  behind = Math.min(behind + (now - last) / 1000, MAX_CATCH_UP);
  last = now;
  for (; behind >= STEP; behind -= STEP) step();
  kitchen.draw();
  requestAnimationFrame(frame);
}

function advance(seconds: number) {
  running = false;
  for (let left = Math.ceil(seconds / STEP); left > 0; left--) step();
}

const fit = () => {
  kitchen.resize(innerWidth, innerHeight);
};
addEventListener("resize", fit);
fit();
document.body.append(kitchen.canvas);
createGrownUps();
listenToFinger(kitchen.canvas, kitchen.camera, kitchen.touchable, world, (input) => inputs.push(input));
exposeForTests(world, kitchen, advance);
requestAnimationFrame(frame);
