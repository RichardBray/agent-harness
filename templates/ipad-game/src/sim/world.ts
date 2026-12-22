import { feel } from "./feel.ts";
import { freeSpot, onTable, type Point, type Solid } from "./landing.ts";
import { spring, stepSpring, type Spring } from "./spring.ts";

export const STEP = 1 / 120;

export type Item = {
  id: string;
  size: { width: number; height: number; depth: number };
  radius: number;
  rest: Point;
  x: Spring;
  y: Spring;
  z: Spring;
  tiltX: Spring;
  tiltZ: Spring;
  swell: Spring;
  squash: Spring;
};

export type World = { step: number; items: Item[]; held: string | null };

export type Input = { type: "grab"; id: string } | ({ type: "move" } & Point) | { type: "release" };

function item(id: string, x: number, z: number, width: number, height: number, depth: number): Item {
  return {
    id,
    size: { width, height, depth },
    radius: Math.hypot(width, depth) / 2,
    rest: { x, z },
    x: spring(x),
    y: spring(0),
    z: spring(z),
    tiltX: spring(0),
    tiltZ: spring(0),
    swell: spring(1),
    squash: spring(0),
  };
}

export const createWorld = (): World => ({
  step: 0,
  held: null,
  items: [
    item("milk", -2.4, 0, 0.8, 1.5, 0.8),
    item("flour", 2.4, -0.7, 1.05, 1.2, 0.75),
    item("eggs", 2.1, 1.1, 1.1, 0.5, 0.75),
  ],
});

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

export const solid = ({ rest, radius, size }: Item): Solid => ({
  ...rest,
  radius,
  halfWidth: size.width / 2,
  halfDepth: size.depth / 2,
  height: size.height,
});

function apply(world: World, input: Input) {
  if (input.type === "grab") {
    const grabbed = world.items.find((i) => i.id === input.id);
    if (world.held !== null || !grabbed) return;
    world.held = grabbed.id;
    grabbed.rest = onTable({ x: grabbed.x.value, z: grabbed.z.value }, grabbed.radius);
    return;
  }
  const held = world.items.find((i) => i.id === world.held);
  if (!held) return;
  if (input.type === "move") {
    held.rest = onTable(input, held.radius);
  } else {
    held.rest = freeSpot(solid(held), world.items.filter((i) => i !== held).map(solid));
    world.held = null;
  }
}

function fall(i: Item, dt: number) {
  if (i.y.value <= 0 && i.y.velocity === 0) return;
  i.y.velocity -= feel.gravity * dt;
  i.y.value += i.y.velocity * dt;
  if (i.y.value > 0) return;
  const speed = -i.y.velocity;
  i.y.value = 0;
  i.y.velocity = speed > feel.minBounceSpeed ? speed * feel.bounce : 0;
  i.squash.velocity -= speed * feel.squashPerSpeed;
}

function stepItem(i: Item, held: boolean, dt: number) {
  const path = held ? feel.follow : feel.slide;
  stepSpring(i.x, i.rest.x, path, dt);
  stepSpring(i.z, i.rest.z, path, dt);
  if (held) stepSpring(i.y, feel.liftHeight, feel.lift, dt);
  else fall(i, dt);
  const lean = held ? feel.tiltPerSpeed : 0;
  stepSpring(i.tiltZ, clamp(-i.x.velocity * lean, feel.maxTilt), feel.tilt, dt);
  stepSpring(i.tiltX, clamp(i.z.velocity * lean, feel.maxTilt), feel.tilt, dt);
  stepSpring(i.swell, held ? feel.heldSize : 1, feel.swell, dt);
  stepSpring(i.squash, 0, feel.squash, dt);
}

export function stepWorld(world: World, inputs: Input[]) {
  for (const input of inputs) apply(world, input);
  for (const i of world.items) stepItem(i, i.id === world.held, STEP);
  world.step++;
}
