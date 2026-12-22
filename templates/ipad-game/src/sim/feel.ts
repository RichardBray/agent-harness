export type SpringFeel = { stiffness: number; damping: number };

export const feel = {
  follow: { stiffness: 260, damping: 24 },
  lift: { stiffness: 180, damping: 17 },
  swell: { stiffness: 240, damping: 13 },
  tilt: { stiffness: 130, damping: 11 },
  squash: { stiffness: 320, damping: 13 },
  slide: { stiffness: 90, damping: 16 },
  liftHeight: 0.7,
  heldSize: 1.1,
  tiltPerSpeed: 0.05,
  maxTilt: 0.38,
  gravity: 22,
  squashPerSpeed: 1.4,
  bounce: 0.18,
  minBounceSpeed: 1.2,
} satisfies Record<string, SpringFeel | number>;
