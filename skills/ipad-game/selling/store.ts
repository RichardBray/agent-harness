import { Capacitor, registerPlugin } from "@capacitor/core";

/** Apple's side of the shop, in ios/App/App/Store.swift. */
type Till = {
  owned: () => Promise<{ owned: boolean }>;
  /** As Apple writes it for the country the iPad's account is in. */
  price: () => Promise<{ price: string }>;
  /** `waiting` when a parent has been asked and hasn't answered yet. */
  buy: () => Promise<{ waiting: boolean }>;
  restore: () => Promise<{ cancelled: boolean }>;
  /** Bought on another iPad, refunded, or allowed by a parent a while after it was asked for. */
  watch: (options: object, heard: () => void) => Promise<string>;
};

/** What Store.swift answers when Screen Time is in the way. */
const BLOCKED = "BLOCKED";
export const isBlocked = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === BLOCKED;

/** Outside the iPad everything is open, unless a test asks for the shop with `?shop=locked`, `?shop=blocked` where nothing may be bought, or `?shop=ask` where a parent has to say yes. */
function createPretend(): Till {
  const shop = new URLSearchParams(location.search).get("shop");
  let owned = shop === null;
  return {
    owned: async () => ({ owned }),
    price: async () => ({ price: "$2.99" }),
    async buy() {
      if (shop === "blocked") throw Object.assign(new Error(), { code: BLOCKED });
      if (shop === "ask") return { waiting: true };
      owned = true;
      return { waiting: false };
    },
    restore: async () => ({ cancelled: false }),
    async watch(_, heard) {
      addEventListener("parent-says-yes", () => {
        owned = true;
        heard();
      });
      return "";
    },
  };
}

/** Whether the full game has been bought. Until Apple has said so, it hasn't. */
export function createStore() {
  const till = Capacitor.isNativePlatform() ? registerPlugin<Till>("Store") : createPretend();
  let isOwned = false;
  /** A parent has been asked. Apple never says when the answer is no, so this lasts until the game starts again. */
  let isWaiting = false;
  let asked = 0;
  const changes = new EventTarget();
  /** Asked again after anything happens, as answers can come out of order: only the newest question's counts. */
  const lookAgain = async () => {
    asked += 1;
    const mine = asked;
    const { owned } = await till.owned();
    if (mine !== asked) return;
    isOwned = owned;
    if (owned) isWaiting = false;
    changes.dispatchEvent(new Event("change"));
  };
  const look = () => {
    lookAgain().catch(() => null);
  };
  till.watch({}, look).catch(() => null);
  look();
  return {
    isOwned: () => isOwned,
    isWaiting: () => isWaiting,
    onChange(heard: () => void, signal: AbortSignal) {
      changes.addEventListener("change", heard, { signal });
    },
    price: async () => (await till.price()).price,
    async buy() {
      if ((await till.buy()).waiting) isWaiting = true;
      await lookAgain();
    },
    async restore() {
      const { cancelled } = await till.restore();
      await lookAgain();
      return { cancelled };
    },
  };
}
export type Store = ReturnType<typeof createStore>;
