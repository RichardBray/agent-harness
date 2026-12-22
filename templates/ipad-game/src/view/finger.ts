import { Plane, Raycaster, Vector2, Vector3, type Camera, type Object3D } from "three";
import type { Input, World } from "../sim/world.ts";

type Drag = { pointer: number; plane: Plane; offsetX: number; offsetZ: number };

/** Turns one finger into game input. Other fingers are ignored until it lifts. */
export function listenToFinger(
  canvas: HTMLCanvasElement,
  camera: Camera,
  touchable: Object3D[],
  world: World,
  send: (input: Input) => void,
) {
  const ray = new Raycaster();
  const hit = new Vector3();
  let drag: Drag | null = null;

  const aim = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1;
    const y = 1 - ((e.clientY - box.top) / box.height) * 2;
    ray.setFromCamera(new Vector2(x, y), camera);
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (drag) return;
    aim(e);
    const touched = ray.intersectObjects(touchable, false)[0];
    const item = world.items.find((i) => i.id === touched?.object.name);
    if (!touched || !item) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      pointer: e.pointerId,
      plane: new Plane(new Vector3(0, 1, 0), -touched.point.y),
      offsetX: item.x.value - touched.point.x,
      offsetZ: item.z.value - touched.point.z,
    };
    send({ type: "grab", id: item.id });
  });

  const follow = (e: PointerEvent) => {
    if (drag?.pointer !== e.pointerId) return;
    aim(e);
    if (!ray.ray.intersectPlane(drag.plane, hit)) return;
    send({ type: "move", x: hit.x + drag.offsetX, z: hit.z + drag.offsetZ });
  };
  canvas.addEventListener("pointermove", follow);
  // A quick flick can lift somewhere no move event reported. A cancel's position isn't reliable.
  canvas.addEventListener("pointerup", follow);

  // iPadOS cancels touches for its own gestures, so a cancel has to drop the item too.
  for (const end of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(end, (e) => {
      if (drag?.pointer !== e.pointerId) return;
      drag = null;
      send({ type: "release" });
    });
  }
}
