import type { SpringFeel } from "./feel.ts";

export type Spring = { value: number; velocity: number };

export const spring = (value: number): Spring => ({ value, velocity: 0 });

export function stepSpring(s: Spring, target: number, { stiffness, damping }: SpringFeel, dt: number) {
  s.velocity += ((target - s.value) * stiffness - s.velocity * damping) * dt;
  s.value += s.velocity * dt;
}
