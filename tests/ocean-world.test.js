import assert from "node:assert/strict";
import test from "node:test";
import { getOceanCreatureCounts } from "../src/ocean-world.js";

test("ocean creature counts are halved on mobile", () => {
  const desktop = getOceanCreatureCounts(false);
  const mobile = getOceanCreatureCounts(true);

  assert.equal(mobile.diveFish, desktop.diveFish / 2);
  assert.equal(mobile.memoriesFish, desktop.memoriesFish / 2);
  assert.equal(mobile.stormFish, desktop.stormFish / 2);
  assert.equal(mobile.likesFish, desktop.likesFish / 2);
  assert.equal(mobile.schools, desktop.schools / 2);
  assert.equal(mobile.seaweed, desktop.seaweed / 2);
  assert.equal(mobile.bubbleColumns, desktop.bubbleColumns / 2);
  assert.equal(mobile.caustics, desktop.caustics / 2);
  assert.ok(mobile.schoolSize < desktop.schoolSize);
  assert.ok(mobile.bubblesPerColumn < desktop.bubblesPerColumn);
});
