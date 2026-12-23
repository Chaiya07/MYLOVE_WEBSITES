import assert from "node:assert/strict";
import test from "node:test";
import {
  canvasPixelRatio,
  getParticleMotion,
  particleCountForWidth
} from "../src/particles.js";

test("particle motion changes from falling snow to rising bubbles", () => {
  assert.deepEqual(getParticleMotion(0), {
    bubbleMix: 0,
    verticalDirection: 1
  });
  assert.deepEqual(getParticleMotion(1), {
    bubbleMix: 1,
    verticalDirection: -1
  });
});

test("particle motion clamps scroll progress and pauses during the morph midpoint", () => {
  assert.equal(getParticleMotion(-0.2).bubbleMix, 0);
  assert.equal(getParticleMotion(1.2).bubbleMix, 1);
  assert.ok(Math.abs(getParticleMotion(0.5).verticalDirection) < 1e-10);
});

test("particle density and canvas resolution stay within device limits", () => {
  assert.equal(particleCountForWidth(390), 32);
  assert.ok(particleCountForWidth(390) <= 48);
  assert.equal(particleCountForWidth(1280), 64);
  assert.ok(particleCountForWidth(1280) <= 80);
  assert.equal(canvasPixelRatio(3), 2);
  assert.equal(canvasPixelRatio(0), 1);
});
