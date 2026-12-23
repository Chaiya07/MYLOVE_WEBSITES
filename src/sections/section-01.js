import { animateSection } from "./animate-section.js";
import { createSection } from "./create-section.js";

export function mountSection(data, index) {
  const element = createSection(data, index);
  const cleanup = animateSection(element, { y: 28 });
  return { element, cleanup };
}
