import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  VSMShadowMap,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { BOWL, EYE, TABLE } from "../sim/landing.ts";
import type { Item, World } from "../sim/world.ts";

const VISIBLE_HALF_WIDTH = 3.9;
const VISIBLE_HALF_HEIGHT = 2.8;
// The counter runs past the screen on three sides; TABLE is the part things can be put on.
const COUNTER = { width: 40, depth: 14, back: TABLE.back - 0.4 };

function solid(geometry: BufferGeometry, color: number) {
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function bowl() {
  const group = new Group();
  const outside = solid(new CylinderGeometry(BOWL.radius, BOWL.radius * 0.6, BOWL.height, 16), 0xb9b4c0);
  outside.position.y = BOWL.height / 2;
  const inside = solid(new CylinderGeometry(BOWL.radius * 0.86, BOWL.radius * 0.86, 0.02, 16), 0x8d8797);
  inside.position.y = BOWL.height;
  group.add(outside, inside);
  group.position.set(BOWL.x, 0, BOWL.z);
  return group;
}

function lights() {
  const sun = new DirectionalLight(0xfff4e0, 2.6);
  sun.position.set(-4, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5 });
  return [sun, new HemisphereLight(0xffffff, 0xcbbfd6, 1.5)];
}

function itemMesh({ id, size }: Item) {
  const mesh = solid(new RoundedBoxGeometry(size.width, size.height, size.depth, 1, 0.12), 0xa29cab);
  // Scaling and tilting pivot on the base, so a squashed item stays on the table.
  mesh.geometry.translate(0, size.height / 2, 0);
  mesh.name = id;
  return mesh;
}

export function createKitchen(world: World) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  // The default PCF shadows leave everything unlit on the iPadOS simulator.
  renderer.shadowMap.type = VSMShadowMap;
  const scene = new Scene();
  scene.background = new Color(0xf6efe2);
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, EYE.y, EYE.z);
  camera.lookAt(0, 0.7, -0.9);

  const table = solid(new BoxGeometry(COUNTER.width, 0.5, COUNTER.depth), 0xd9d3dc);
  table.position.set(0, -0.25, COUNTER.back + COUNTER.depth / 2);
  const mixingBowl = bowl();
  const items = new Map(world.items.map((i) => [i.id, itemMesh(i)]));
  scene.add(table, mixingBowl, ...lights(), ...items.values());

  return {
    canvas: renderer.domElement,
    camera,
    touchable: [...items.values(), ...mixingBowl.children],
    resize(width: number, height: number) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, height);
      camera.aspect = width / height;
      const distance = camera.position.length();
      const halfHeight = Math.max(VISIBLE_HALF_HEIGHT, VISIBLE_HALF_WIDTH / camera.aspect);
      camera.fov = (Math.atan(halfHeight / distance) * 360) / Math.PI;
      camera.updateProjectionMatrix();
    },
    draw() {
      for (const i of world.items) {
        const mesh = items.get(i.id);
        if (!mesh) continue;
        const tall = Math.max(0.4, 1 + i.squash.value);
        const wide = 1 / Math.sqrt(tall);
        mesh.position.set(i.x.value, i.y.value, i.z.value);
        mesh.rotation.set(i.tiltX.value, 0, i.tiltZ.value);
        mesh.scale.set(wide, tall, wide).multiplyScalar(i.swell.value);
      }
      renderer.render(scene, camera);
    },
  };
}
