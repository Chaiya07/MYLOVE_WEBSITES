import assert from "node:assert/strict";
import test from "node:test";
import {
  canvasPixelRatio,
  createSnowflake,
  getDeepParticleAppearance,
  getDeepParticleMotion,
  getParticleAppearance,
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

test("particle appearance blends from bubbles to sunrise petals", () => {
  assert.deepEqual(getParticleAppearance(0, 0), {
    snowAlpha: 1,
    bubbleAlpha: 0,
    petalAlpha: 0
  });
  assert.deepEqual(getParticleAppearance(1, 0), {
    snowAlpha: 0,
    bubbleAlpha: 1,
    petalAlpha: 0
  });
  assert.deepEqual(getParticleAppearance(0, 1), {
    snowAlpha: 0,
    bubbleAlpha: 0,
    petalAlpha: 1
  });
  assert.deepEqual(getParticleAppearance(0.7, 0.4), {
    snowAlpha: 0.18000000000000002,
    bubbleAlpha: 0.42,
    petalAlpha: 0.4
  });
});

test("particle density and canvas resolution stay within device limits", () => {
  assert.equal(particleCountForWidth(390), 32);
  assert.ok(particleCountForWidth(390) <= 48);
  assert.equal(particleCountForWidth(1280), 64);
  assert.ok(particleCountForWidth(1280) <= 80);
  assert.equal(canvasPixelRatio(3), 1.5);
  assert.equal(canvasPixelRatio(0), 1);
});

test("snowflakes have three depth sizes and drift sideways", () => {
  const depths = [0, 1, 2].map((depth) => ({
    near: createSnowflake(depth, () => 0),
    far: createSnowflake(depth, () => 1)
  }));

  assert.deepEqual(
    depths.map(({ near }) => near.snowRadius),
    [1, 2.5, 4]
  );
  assert.deepEqual(
    depths.map(({ far }) => far.snowRadius),
    [1.5, 3, 4.5]
  );
  for (const { near, far } of depths) {
    assert.ok(near.snowRadius * 2 >= 2);
    assert.ok(far.snowRadius * 2 <= 9);
    assert.ok(near.horizontalDrift < 0);
    assert.ok(far.horizontalDrift > 0);
    assert.ok(far.sway > 0);
  }
});

test("snowflake depth rejects unsupported layers", () => {
  assert.throws(() => createSnowflake(3), RangeError);
});

test("deep particle motion and appearance blend snow -> bubbles -> plankton -> snow", () => {
  assert.deepEqual(getDeepParticleAppearance(0, 0, 0), {
    snowAlpha: 1,
    bubbleAlpha: 0,
    planktonAlpha: 0,
    petalAlpha: 0
  });
  assert.deepEqual(getDeepParticleAppearance(1, 0, 0), {
    snowAlpha: 0,
    bubbleAlpha: 1,
    planktonAlpha: 0,
    petalAlpha: 0
  });
  assert.deepEqual(getDeepParticleAppearance(1, 0, 1), {
    snowAlpha: 0,
    bubbleAlpha: 0,
    planktonAlpha: 1,
    petalAlpha: 0
  });
  assert.deepEqual(getDeepParticleAppearance(0, 0, 0.5), {
    snowAlpha: 0.5,
    bubbleAlpha: 0,
    planktonAlpha: 0.5,
    petalAlpha: 0
  });
  assert.ok(Math.abs(getDeepParticleMotion(1, 1).verticalDirection) < 0.2);
});
