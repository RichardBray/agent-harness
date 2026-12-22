export type Point = { x: number; z: number };
export type Solid = Point & { radius: number; halfWidth: number; halfDepth: number; height: number };

/** Where the player looks from. The view uses it too, so "hidden" means the same in both. */
export const EYE = { y: 5.6, z: 9.6 };
export const TABLE = { halfWidth: 3.4, back: -2.6, front: 1.8 };
export const BOWL = { x: 0, z: 0.1, radius: 1.15, height: 0.85 } as const;

const bowl: Solid = { ...BOWL, halfWidth: BOWL.radius, halfDepth: BOWL.radius };
const MIN_VISIBLE = 0.4;
const ACROSS = [-0.8, -0.4, 0, 0.4, 0.8];
const UP = [0.2, 0.6, 1];

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const onTable = (p: Point, radius: number): Point => ({
  x: between(p.x, radius - TABLE.halfWidth, TABLE.halfWidth - radius),
  z: between(p.z, TABLE.back + radius, TABLE.front - radius),
});

const overlaps = (a: Solid, b: Solid) => Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius;

/** Whether the line from the eye to a point behind `front` passes through it. */
function blocks(front: Solid, x: number, y: number, z: number) {
  if (front.z <= z) return false;
  const along = (EYE.z - front.z) / (EYE.z - z);
  const depth = front.halfDepth / (EYE.z - z);
  const farEdge = Math.min(1, along + depth);
  const entersAt = x * (along - depth) - front.x;
  const leavesAt = x * farEdge - front.x;
  const missesSide =
    Math.min(entersAt, leavesAt) >= front.halfWidth || Math.max(entersAt, leavesAt) <= -front.halfWidth;
  const sightHeight = EYE.y - (EYE.y - y) * farEdge;
  return !missesSide && sightHeight < front.height;
}

/** How much of `item` the player can see past everything else, from 0 to 1. */
export function visibleShare(item: Solid, others: Solid[]) {
  const inFront = [bowl, ...others];
  const seen = ACROSS.flatMap((across) =>
    UP.filter((up) => {
      const x = item.x + across * item.halfWidth;
      return !inFront.some((front) => blocks(front, x, up * item.height, item.z));
    }),
  );
  return seen.length / (ACROSS.length * UP.length);
}

/** The free spot nearest to where `dropped` was let go: not inside anything, and nothing out of sight. */
export function freeSpot(dropped: Solid, others: Solid[]): Point {
  const fits = (p: Point) => {
    const here = { ...dropped, ...p };
    if ([bowl, ...others].some((o) => overlaps(here, o))) return false;
    const all = [here, ...others];
    return all.every(
      (item) =>
        visibleShare(
          item,
          all.filter((o) => o !== item),
        ) >= MIN_VISIBLE,
    );
  };
  const start = onTable(dropped, dropped.radius);
  if (fits(start)) return start;
  for (let distance = 0.05; distance < TABLE.halfWidth * 2; distance += 0.05) {
    for (let turn = 0; turn < 32; turn++) {
      const angle = (turn / 32) * Math.PI * 2;
      const p = { x: start.x + Math.cos(angle) * distance, z: start.z + Math.sin(angle) * distance };
      const inside = onTable(p, dropped.radius);
      if (inside.x === p.x && inside.z === p.z && fits(p)) return p;
    }
  }
  return start;
}
