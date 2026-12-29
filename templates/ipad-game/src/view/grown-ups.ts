import { version } from "../../package.json";
import policy from "../pages/privacy.html" with { type: "text" };
import { createCorner } from "./corner.ts";
import { createLicences } from "./licences.ts";

/** A corner for parents, with the privacy policy, which Apple wants in the game too, and the licences of what it's made with. */
export function createGrownUps() {
  const page = document.createElement("article");
  page.tabIndex = 0;
  const made = document.createElement("p");
  made.textContent = `Version ${version}`;
  page.append(
    ...(new DOMParser().parseFromString(policy, "text/html").querySelector("main")?.children ?? []),
    createLicences(),
    made,
  );
  const { corner, open } = createCorner("Grown-ups", page);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "grown-ups";
  button.textContent = "Grown-ups";
  button.addEventListener("click", open);
  document.body.append(button, corner);
}
