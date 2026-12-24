import assert from "node:assert/strict";
import test from "node:test";
import { getGalleryPhotoPose } from "../src/gallery-motion.js";

test("gallery cards alternate from opposite screen edges and settle nearly straight", () => {
  const poses = [0, 1, 2, 3].map((index) => getGalleryPhotoPose(index, 390));
  assert.deepEqual(
    poses.map(({ entryX }) => entryX),
    [-195, 195, -195, 195]
  );
  assert.deepEqual(
    poses.map(({ entryRotation }) => entryRotation),
    [-24, 26, -22, 28]
  );
  assert.deepEqual(
    poses.map(({ settledRotation }) => settledRotation),
    [-2, 2, -1.5, 1.5]
  );
});

test("gallery card pose rejects invalid inputs", () => {
  assert.throws(() => getGalleryPhotoPose(-1, 390), RangeError);
  assert.throws(() => getGalleryPhotoPose(0.5, 390), RangeError);
  assert.throws(() => getGalleryPhotoPose(0, 0), RangeError);
});
