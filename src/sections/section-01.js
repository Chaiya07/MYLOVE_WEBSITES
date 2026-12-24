import { createSection } from "./create-section.js";

export function mountSection(data, index) {
  const element = createSection(data, index);
  const content = element.querySelector(".section__content");
  if (content) {
    const banner = document.createElement("p");
    banner.className = "story-christmas-banner";
    banner.textContent = "สุขสันต์วันคริสต์มาส";
    content.prepend(banner);
  }
  return { element, cleanup() {} };
}
