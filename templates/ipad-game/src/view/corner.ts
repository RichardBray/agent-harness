const between = (low: number, high: number) => low + Math.floor(Math.random() * (high - low + 1));

function button(name: string, words: string, press: () => void) {
  const made = document.createElement("button");
  made.type = "button";
  made.setAttribute("aria-label", name);
  made.textContent = words;
  made.addEventListener("click", press);
  return made;
}

/** A page for parents, behind a sum that small children can't do. Anything that sells or leaves the game belongs behind one. */
export function createCorner(name: string, page: HTMLElement) {
  const corner = document.createElement("dialog");
  corner.className = "corner";
  corner.setAttribute("aria-label", name);
  corner.tabIndex = -1;
  const close = button("Close", "✕", () => {
    corner.close();
  });
  close.className = "close";

  const gate = document.createElement("form");
  const ask = document.createElement("h2");
  ask.textContent = "Ask a grown-up";
  const sum = document.createElement("p");
  sum.className = "sum";
  const typed = document.createElement("output");
  const keys = document.createElement("div");
  keys.className = "keys";
  gate.append(ask, sum, typed, keys);
  corner.append(close, gate, page);

  let answer = "";
  const newSum = () => {
    // Every answer has two digits, so it's clear when it's finished.
    const [a, b] = [between(4, 9), between(3, 9)];
    answer = String(a * b);
    sum.textContent = `What is ${a} × ${b}?`;
    typed.value = "";
  };
  const type = (digit: string) => {
    typed.value += digit;
    if (typed.value.length < answer.length) return;
    if (typed.value !== answer) {
      newSum();
      return;
    }
    gate.hidden = true;
    page.hidden = false;
    page.scrollTop = 0;
    page.focus();
  };
  keys.append(
    ...Array.from("1234567890", (digit) =>
      button(digit, digit, () => {
        type(digit);
      }),
    ),
  );
  corner.addEventListener("keydown", ({ key }) => {
    if (page.hidden === true && /^\d$/.test(key)) type(key);
  });
  return {
    corner,
    open: () => {
      newSum();
      gate.hidden = false;
      page.hidden = true;
      corner.showModal();
      corner.focus();
    },
  };
}
