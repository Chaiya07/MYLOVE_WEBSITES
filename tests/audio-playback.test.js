import assert from "node:assert/strict";
import test from "node:test";
import { startOptionalPlayback } from "../src/audio-playback.js";

test("missing audio reports a playback error without blocking the page", async () => {
  let started = false;
  let failed = false;

  startOptionalPlayback(
    { play: () => Promise.reject(new Error("audio file missing")) },
    () => {
      started = true;
    },
    () => {
      failed = true;
    }
  );

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(started, false);
  assert.equal(failed, true);
});

test("synchronous playback errors are reported instead of escaping", () => {
  let failed = false;

  assert.doesNotThrow(() => {
    startOptionalPlayback(
      { play: () => { throw new Error("audio unavailable"); } },
      () => {},
      () => {
        failed = true;
      }
    );
  });
  assert.equal(failed, true);
});
