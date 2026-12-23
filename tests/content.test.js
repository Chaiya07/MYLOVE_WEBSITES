import assert from "node:assert/strict";
import test from "node:test";
import { content } from "../src/content.js";

test("story content contains exactly nine placeholder-only sections", () => {
  assert.equal(content.sections.length, 9);
  assert.equal(new Set(content.sections.map((section) => section.id)).size, 9);
  assert.ok(content.sections.every((section) => section.body.startsWith("Placeholder")));
});
