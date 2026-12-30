import { createCorner } from "./corner.ts";
import { isBlocked, type Store } from "./store.ts";

const SAYS = {
  asking: "Asking the App Store…",
  offer: "Pay once and it's all yours. No subscriptions, no adverts.",
  thanks: "Thank you! Everything is open.",
  waiting: "We've asked. Everything opens as soon as a grown-up says yes.",
  nothing: "There's nothing to restore for this Apple account.",
  blocked: "This iPad doesn't allow purchases. A grown-up can change that in Settings, under Screen Time.",
  lost: "The App Store can't be reached right now. Please try again later.",
};

function wordsButton(words: string, className: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = words;
  return button;
}

/** VoiceOver reads it out again every time it is written, even when nothing changed. */
function write(on: HTMLElement, words: string) {
  if (on.textContent !== words) on.textContent = words;
}

/** Sells the full game behind the grown-ups' sum. `forSale` is a picture of everything in it. */
export function createShop(
  store: Store,
  { title, forSale, onOpen }: { title: string; forSale: HTMLElement; onOpen: () => void },
  gone: AbortSignal,
) {
  const page = document.createElement("article");
  page.className = "offer";
  page.tabIndex = 0;
  const heading = document.createElement("h2");
  heading.textContent = title;
  const words = document.createElement("p");
  words.setAttribute("role", "status");
  const buy = wordsButton("", "buy");
  const restore = wordsButton("Restore purchase", "restore");
  page.append(heading, forSale, words, buy, restore);
  const { corner, open } = createCorner("The full game", page);

  let says: keyof typeof SAYS = "offer";
  let price: string | null = null;
  let isPriceLost = false;
  let timesOpened = 0;
  /** Only one thing is asked of Apple at a time. */
  let isAsking = false;
  const message = (): keyof typeof SAYS => {
    if (store.isOwned()) return "thanks";
    // Said for each try, or VoiceOver keeps quiet when the answer is the same as last time.
    if (isAsking) return "asking";
    if (says !== "offer") return says;
    if (store.isWaiting()) return "waiting";
    return isPriceLost ? "lost" : "offer";
  };
  const draw = () => {
    const isOwned = store.isOwned();
    write(words, SAYS[message()]);
    write(buy, price === null ? "…" : `Buy for ${price}`);
    buy.hidden = restore.hidden = isOwned;
    buy.disabled = isAsking || price === null;
    restore.disabled = isAsking;
  };
  const ask = async (what: () => Promise<keyof typeof SAYS>) => {
    isAsking = true;
    draw();
    says = await what().catch((error: unknown) => (isBlocked(error) ? "blocked" : "lost"));
    isAsking = false;
    draw();
  };
  const askPrice = async () => {
    timesOpened += 1;
    const mine = timesOpened;
    price = null;
    isPriceLost = false;
    draw();
    const found = await store.price().catch(() => null);
    if (mine !== timesOpened) return;
    price = found;
    isPriceLost = found === null;
    draw();
  };
  buy.addEventListener("click", () => {
    void ask(async () => {
      await store.buy();
      return "offer";
    });
  });
  restore.addEventListener("click", () => {
    void ask(async () => ((await store.restore()).cancelled ? "offer" : "nothing"));
  });
  // The game stands still behind the shop, so a parent's yes has to be shown from here.
  store.onChange(draw, gone);
  document.body.append(corner);
  gone.addEventListener("abort", () => {
    corner.remove();
  });
  return {
    show() {
      onOpen();
      says = "offer";
      draw();
      open();
      void askPrice();
    },
    isOpen: () => corner.open,
  };
}
