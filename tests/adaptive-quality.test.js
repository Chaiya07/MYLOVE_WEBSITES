import assert from "node:assert/strict";
import test from "node:test";
import {
  createAdaptiveQuality,
  getInitialQuality
} from "../src/adaptive-quality.js";

test("initial quality starts low on touch or low-core devices", () => {
  assert.equal(getInitialQuality({ isTouch: true, hardwareConcurrency: 8 }), "low");
  assert.equal(getInitialQuality({ isTouch: false, hardwareConcurrency: 4 }), "low");
  assert.equal(getInitialQuality({ isTouch: false, hardwareConcurrency: 8 }), "high");
});

test("adaptive quality steps down once after 2s of slow frames and never steps back up", () => {
  let transitions = 0;
  const monitor = createAdaptiveQuality({
    initialQuality: "high",
    onStepDown: () => {
      transitions += 1;
    }
  });

  // 2s of fast 16ms frames keeps quality high
  for (let i = 0; i < 126; i += 1) {
    monitor.recordFrame(16);
  }
  assert.equal(monitor.getQuality(), "high");
  assert.equal(transitions, 0);

  // 2s of slow 28ms frames steps down once
  for (let i = 0; i < 72; i += 1) {
    monitor.recordFrame(28);
  }
  assert.equal(monitor.getQuality(), "low");
  assert.equal(transitions, 1);

  // Even fast frames afterwards never step back up
  for (let i = 0; i < 200; i += 1) {
    monitor.recordFrame(8);
  }
  assert.equal(monitor.getQuality(), "low");
  assert.equal(transitions, 1);
});
