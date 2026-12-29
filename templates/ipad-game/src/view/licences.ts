import capacitor from "../../node_modules/@capacitor/core/LICENSE" with { type: "text" };
import three from "../../node_modules/three/LICENSE" with { type: "text" };

const USED = {
  "three.js": three,
  Capacitor: capacitor,
};

/** Each of these asks for its licence to come with whatever is made with it. */
export function createLicences() {
  const all = document.createElement("section");
  const title = document.createElement("h2");
  title.textContent = "Licences";
  all.append(title);
  for (const [name, words] of Object.entries(USED)) {
    const one = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = name;
    const text = document.createElement("p");
    text.className = "licence";
    text.textContent = words;
    one.append(summary, text);
    all.append(one);
  }
  return all;
}
