import { expect, test } from "bun:test";
import { BOWL, visibleShare } from "../src/sim/landing.ts";
import { createWorld, solid, stepWorld, type Input } from "../src/sim/world.ts";

const session = new Map<number, Input[]>([
  [10, [{ type: "grab", id: "milk" }]],
  [30, [{ type: "move", x: -1, z: 0.4 }]],
  [60, [{ type: "move", x: BOWL.x, z: BOWL.z }]],
  [120, [{ type: "release" }]],
]);

function play(steps: number) {
  const world = createWorld();
  for (let step = 0; step < steps; step++) stepWorld(world, session.get(step) ?? []);
  return world;
}

test("the same input always gives the same kitchen", () => {
  expect(play(400)).toEqual(play(400));
});

test("something dropped on the bowl settles beside it, upright and still", () => {
  const milk = play(900).items.find((i) => i.id === "milk");
  if (!milk) throw new Error("no milk");
  expect(Math.hypot(milk.x.value - BOWL.x, milk.z.value - BOWL.z)).toBeGreaterThan(
    BOWL.radius + milk.radius - 0.02,
  );
  expect(milk.y.value).toBe(0);
  for (const s of [milk.tiltX, milk.tiltZ, milk.squash]) expect(s.value).toBeCloseTo(0, 3);
  expect(milk.swell.value).toBeCloseTo(1, 3);
});

test("a flick too quick for a single frame still lands where the finger let go", () => {
  const world = createWorld();
  stepWorld(world, [{ type: "grab", id: "milk" }, { type: "move", x: -2, z: 1.2 }, { type: "release" }]);
  for (let step = 0; step < 600; step++) stepWorld(world, []);
  const milk = world.items.find((i) => i.id === "milk");
  expect(milk?.x.value).toBeCloseTo(-2, 2);
  expect(milk?.z.value).toBeCloseTo(1.2, 2);
});

test("something caught while it slides drops where it was caught", () => {
  const world = createWorld();
  const milk = world.items.find((i) => i.id === "milk");
  if (!milk) throw new Error("no milk");
  stepWorld(world, [{ type: "grab", id: "milk" }, { type: "move", x: -2, z: 1.2 }, { type: "release" }]);
  for (let step = 0; step < 10; step++) stepWorld(world, []);
  const caught = milk.z.value;
  expect(caught).toBeLessThan(0.6);
  stepWorld(world, [{ type: "grab", id: "milk" }, { type: "release" }]);
  for (let step = 0; step < 600; step++) stepWorld(world, []);
  expect(milk.z.value).toBeCloseTo(caught, 2);
});

test("nothing can be left hidden, wherever things are dropped", () => {
  const world = createWorld();
  for (let x = -3; x <= 3; x += 0.25) {
    for (let z = -2; z <= 1.5; z += 0.25) {
      for (const { id } of world.items) {
        stepWorld(world, [{ type: "grab", id }, { type: "move", x, z }, { type: "release" }]);
        const solids = world.items.map(solid);
        for (const item of solids) {
          const others = solids.filter((o) => o !== item);
          expect(visibleShare(item, others)).toBeGreaterThanOrEqual(0.4);
        }
      }
    }
  }
});
