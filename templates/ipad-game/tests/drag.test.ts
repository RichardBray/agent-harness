import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, webkit, type Browser, type Page } from "playwright";
import { bundle } from "../scripts/bundle.ts";

let dist: string;
const VIEW = { width: 1180, height: 820 };
const allBrowsers = [
  { name: "webkit", launch: () => webkit.launch() },
  { name: "chromium", launch: () => chromium.launch({ args: ["--enable-unsafe-swiftshader"] }) },
];

const only = Bun.env.TEST_BROWSER;
const browsers = allBrowsers.filter((b) => only === undefined || b.name === only);
if (browsers.length === 0) throw new Error(`Unknown TEST_BROWSER: ${only}`);

let server: ReturnType<typeof serve>;

const serve = () =>
  Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      return new Response(Bun.file(`${dist}${pathname === "/" ? "/index.html" : pathname}`));
    },
  });

beforeAll(async () => {
  dist = await mkdtemp(join(tmpdir(), "__SLUG__-"));
  await bundle(dist);
  server = serve();
});
afterAll(async () => {
  try {
    await server.stop(true);
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});

const milk = (page: Page) =>
  page.evaluate(() => {
    const hook = globalThis.gameForTests;
    const item = hook?.world.items.find((i) => i.id === "milk");
    if (!hook || !item) throw new Error("no milk");
    return {
      held: hook.world.held,
      x: item.x.value,
      y: item.y.value,
      swell: item.swell.value,
      tilt: Math.abs(item.tiltZ.value),
      screen: hook.toScreen(item.x.value, item.y.value + item.size.height / 2, item.z.value),
    };
  });

/** Moves the game clock by hand, so a slow machine sees the same moment as a fast one. */
const wait = (page: Page, seconds: number) =>
  page.evaluate((s) => globalThis.gameForTests?.advance(s), seconds);
const draw = (page: Page) => page.evaluate(() => globalThis.gameForTests?.draw());

const held = (page: Page) => page.evaluate(() => globalThis.gameForTests?.world.held);

/** Where a point on an item's front shows on screen, measured from the middle of its base. */
const onScreen = (page: Page, id: string, right: number, up: number) =>
  page.evaluate(
    (p) => {
      const hook = globalThis.gameForTests;
      const item = hook?.world.items.find((i) => i.id === p.id);
      if (!hook || !item) throw new Error(`no ${p.id}`);
      return hook.toScreen(item.x.value + p.right, p.up, item.z.value + item.size.depth / 2);
    },
    { id, right, up },
  );

async function dragTo(page: Page, id: string, x: number, z: number) {
  const from = await onScreen(page, id, 0, 0.2);
  const to = await page.evaluate(
    (p) => {
      const hook = globalThis.gameForTests;
      const item = hook?.world.items.find((i) => i.id === p.id);
      if (!hook || !item) throw new Error(`no ${p.id}`);
      return hook.toScreen(p.x, 0.2, p.z + item.size.depth / 2);
    },
    { id, x, z },
  );
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await wait(page, 0.01);
  expect(await held(page)).toBe(id);
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
  await wait(page, 2);
  await draw(page);
  const now = await onScreen(page, id, 0, 0.2);
  expect(Math.hypot(now.x - from.x, now.y - from.y)).toBeGreaterThan(100);
}

const touch = (page: Page, type: string, pointerId: number, x: number, y: number) =>
  page.evaluate(
    (t) => {
      const canvas = document.querySelector("canvas");
      if (!canvas) throw new Error("no canvas");
      canvas.dispatchEvent(
        new PointerEvent(t.type, { pointerId: t.pointerId, clientX: t.x, clientY: t.y, bubbles: true }),
      );
    },
    { type, pointerId, x, y },
  );

for (const { name, launch } of browsers) {
  describe(name, () => {
    let browser: Browser;
    let page: Page;
    const errors: string[] = [];

    beforeAll(async () => {
      browser = await launch();
    }, 60_000);
    afterAll(() => browser.close());

    beforeEach(async () => {
      errors.length = 0;
      page = await browser.newPage({ viewport: VIEW });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`${server.url.href}?test`);
      await page.waitForFunction(() => (globalThis.gameForTests?.world.step ?? 0) > 5);
    }, 30_000);
    afterEach(async () => {
      await page.close();
      expect(errors).toEqual([]);
    });

    const shot = async (label: string) => {
      await draw(page);
      await page.screenshot({ path: `tests/shots/${name}-${label}.png` });
    };

    test("nothing can be selected, or the iPad brings up its magnifying glass", async () => {
      const selectable = await page.evaluate(
        () =>
          [...document.querySelectorAll("body, body *")].filter(
            (one) => getComputedStyle(one).webkitUserSelect !== "none",
          ).length,
      );
      expect(selectable).toBe(0);
    }, 30_000);

    test("the privacy policy opens for a grown-up, and not for a wrong answer", async () => {
      await page.getByRole("button", { name: "Grown-ups" }).click();
      const corner = page.getByRole("dialog", { name: "Grown-ups" });
      const policy = corner.getByRole("heading", { name: "Privacy policy" });
      const type = async (answer: string) => {
        for (const digit of answer) await corner.getByRole("button", { name: digit, exact: true }).click();
      };
      await type("99");
      expect(await policy.isVisible()).toBe(false);
      const [a = 0, b = 0] = (await corner.locator(".sum").innerText()).match(/\d+/g)?.map(Number) ?? [];
      await type(String(a * b));
      expect(await policy.isVisible()).toBe(true);
      await shot("0-grown-ups");
      await corner.getByRole("button", { name: "Close" }).click();
      expect(await corner.isVisible()).toBe(false);
    }, 30_000);

    test("the live game picks up and drops the milk", async () => {
      const { screen } = await milk(page);
      await page.mouse.move(screen.x, screen.y);
      await page.mouse.down();
      await page.waitForFunction(() => globalThis.gameForTests?.world.held === "milk");
      await page.mouse.up();
      await page.waitForFunction(() => globalThis.gameForTests?.world.held === null);
    }, 30_000);

    test("the milk swells and leans when dragged, then stays where it was dropped", async () => {
      await wait(page, 0);
      await shot("1-start");
      const start = await milk(page);
      await page.mouse.move(start.screen.x, start.screen.y);
      await page.mouse.down();
      await wait(page, 0.4);
      const lifted = await milk(page);
      expect(lifted.held).toBe("milk");
      expect(lifted.y).toBeGreaterThan(0.4);
      expect(lifted.swell).toBeGreaterThan(1.05);

      let lean = 0;
      for (let i = 1; i <= 12; i++) {
        await page.mouse.move(start.screen.x + i * 12, start.screen.y + i * 9);
        await wait(page, 0.016);
        lean = Math.max(lean, (await milk(page)).tilt);
        if (i === 6) await shot("2-dragging");
      }
      expect(lean).toBeGreaterThan(0.03);
      await page.mouse.up();
      await wait(page, 1.5);
      const dropped = await milk(page);
      expect(dropped.held).toBeNull();
      expect(dropped.x).toBeGreaterThan(start.x + 0.4);
      expect(dropped.y).toBe(0);
      expect(dropped.swell).toBeCloseTo(1, 1);
      await shot("3-dropped");
    }, 30_000);

    test("eggs dropped behind the milk and the bowl can still be picked up", async () => {
      await wait(page, 0);
      await draw(page);
      await dragTo(page, "milk", 0, 0.75);
      await dragTo(page, "eggs", -1.75, -1);
      await shot("4-eggs-behind");
      let picked = 0;
      const spots = [-0.4, -0.2, 0, 0.2, 0.4].flatMap((x) => [0.15, 0.4].map((y) => ({ x, y })));
      for (const { x, y } of spots) {
        const at = await onScreen(page, "eggs", x, y);
        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
        await wait(page, 0.01);
        if ((await held(page)) === "eggs") picked++;
        await page.mouse.up();
        await wait(page, 1);
        await draw(page);
      }
      expect(picked / spots.length).toBeGreaterThanOrEqual(0.4);
    }, 60_000);

    test("touching the bowl doesn't pick up what stands behind it", async () => {
      await wait(page, 0);
      await draw(page);
      await dragTo(page, "milk", 0, -1.7);
      const rim = await page.evaluate(() => globalThis.gameForTests?.toScreen(0, 0.84, -0.98));
      if (!rim) throw new Error("no kitchen");
      await page.mouse.move(rim.x, rim.y);
      await page.mouse.down();
      await wait(page, 0.1);
      expect(await held(page)).toBeNull();
      await page.mouse.up();
    }, 30_000);

    test("a flick lands where the finger lifted, not at its last move", async () => {
      const start = await milk(page);
      await page.mouse.move(start.screen.x, start.screen.y);
      await page.mouse.down();
      await wait(page, 0.1);
      const mouse = 1;
      await touch(page, "pointerup", mouse, start.screen.x + 150, start.screen.y + 100);
      await wait(page, 1.5);
      const dropped = await milk(page);
      expect(dropped.held).toBeNull();
      expect(dropped.x).toBeGreaterThan(start.x + 0.4);
    }, 30_000);

    test("a second finger can't steal or drop what the first is holding", async () => {
      const { screen } = await milk(page);
      await page.mouse.move(screen.x, screen.y);
      await page.mouse.down();
      await touch(page, "pointerdown", 99, 900, 400);
      await touch(page, "pointermove", 99, 200, 700);
      await touch(page, "pointerup", 99, 200, 700);
      await wait(page, 0.1);
      expect((await milk(page)).held).toBe("milk");
      await page.mouse.up();
      await wait(page, 0.1);
      expect((await milk(page)).held).toBeNull();
    }, 30_000);
  });
}
