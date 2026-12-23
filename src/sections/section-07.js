import { animateSection } from "./animate-section.js";
import { createSection } from "./create-section.js";

export function mountSection(data, index) {
  const element = createSection(data, index);
  const cleanup = animateSection(element, { scale: 1.04 });
  return { element, cleanup };
}
