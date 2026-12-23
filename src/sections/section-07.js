import { createSection } from "./create-section.js";

export function mountSection(data, index) {
  return { element: createSection(data, index), cleanup() {} };
}
