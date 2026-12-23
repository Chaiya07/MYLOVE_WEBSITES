import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { content } from "../src/content.js";

test("story content contains nine scenes and no placeholder copy", () => {
  assert.equal(content.sections.length, 9);
  assert.equal(new Set(content.sections.map((section) => section.id)).size, 9);
  assert.ok(
    content.sections.every((section) => {
      const text = [
        section.heading,
        ...(section.body ?? []),
        ...(section.items ?? [])
      ].join(" ");
      return !text.includes("Placeholder");
    })
  );
  assert.deepEqual(
    content.sections[8].choices.map((choice) => choice.response),
    content.sections[8].responses.map((response) => response.id)
  );
});

test("gallery image paths point to available files in public", () => {
  const gallery = content.sections.find((section) => section.heading === "แกลเลอรี");

  assert.equal(gallery.gallery.length, 4);
  assert.equal(gallery.gallery[3].src, "/images/ดาวน์โหลด.webp");
  for (const image of gallery.gallery) {
    assert.equal(
      existsSync(resolve(process.cwd(), "public", image.src.slice(1))),
      true,
      `${image.src} should exist`
    );
  }
  for (const photo of content.sections[8].endingPhotos) {
    assert.equal(
      existsSync(resolve(process.cwd(), "public", photo.src.slice(1))),
      true,
      `${photo.src} should exist`
    );
  }
});

test("optional background music is available at its configured public path", () => {
  assert.equal(
    existsSync(resolve(process.cwd(), "public", content.audio.source.slice(1))),
    true
  );
});
