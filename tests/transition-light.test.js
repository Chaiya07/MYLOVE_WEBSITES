import assert from "node:assert/strict";
import test from "node:test";
import { coverScaleForPoint, positionTransitionLight } from "../src/transition-light.js";

test("transition light covers the farthest viewport corner from its origin", () => {
  for (const [width, height, x, y] of [
    [390, 844, 195, 114],
    [1920, 1080, 960, 500],
    [390, 844, 12, 30]
  ]) {
    const scale = coverScaleForPoint(x, y, width, height);
    const farthestCorner = Math.max(
      Math.hypot(x, y),
      Math.hypot(width - x, y),
      Math.hypot(x, height - y),
      Math.hypot(width - x, height - y)
    );
    assert.ok(scale * Math.max(width, height) * 0.68 >= farthestCorner);
  }
});

test("transition light positions its center at the requested viewport point", () => {
  const light = positionTransitionLight(195, 422, 390, 844);
  assert.equal(light.x + 844, 195);
  assert.equal(light.y + 844, 422);
  assert.equal(light.opacity, 0);
  assert.ok(light.coverScale > 0);
});

test("transition light rejects invalid viewport geometry", () => {
  assert.throws(() => coverScaleForPoint(0, 0, 0, 844), RangeError);
  assert.throws(() => coverScaleForPoint(Number.NaN, 10, 390, 844), RangeError);
});
