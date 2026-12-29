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

/** Outside the iPad everything is open, unless a test asks for the shop with `?shop=locked`. */
function createPretend(): Till {
  let owned = new URLSearchParams(location.search).get("shop") !== "locked";
  return {
    owned: async () => ({ owned }),
    price: async () => ({ price: "$2.99" }),
    async buy() {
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
  let asked = 0;
  const changes = new EventTarget();
  /** Asked again after anything happens, as answers can come out of order: only the newest question's counts. */
  const lookAgain = async () => {
    asked += 1;
    const mine = asked;
    const { owned } = await till.owned();
    if (mine !== asked) return;
    isOwned = owned;
    changes.dispatchEvent(new Event("change"));
  };
  const look = () => {
    lookAgain().catch(() => null);
  };
  till.watch({}, look).catch(() => null);
  look();
  return {
    isOwned: () => isOwned,
    onChange(heard: () => void, signal: AbortSignal) {
      changes.addEventListener("change", heard, { signal });
    },
    price: async () => (await till.price()).price,
    async buy() {
      const { waiting } = await till.buy();
      await lookAgain();
      return { waiting };
    },
    async restore() {
      const { cancelled } = await till.restore();
      await lookAgain();
      return { cancelled };
    },
  };
}
export type Store = ReturnType<typeof createStore>;
