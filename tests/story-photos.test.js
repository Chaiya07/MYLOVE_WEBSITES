import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const story = JSON.parse(readFileSync(new URL('../src/data/story.json', import.meta.url), 'utf8'));

test('ภาพใน story มีไฟล์อยู่จริงและผ่านข้อจำกัดมือถือ', () => {
  assert.equal(story.photos.length, 5);
  for (const photo of story.photos) {
    const file = new URL(`../public/${photo.file}`, import.meta.url);
    assert.ok(photo.alt);
    assert.ok(photo.width > 0 && photo.height > 0);
    assert.ok(Math.max(photo.width, photo.height) <= 1200);
    assert.ok(statSync(file).size <= 200 * 1024, `${photo.file} เกิน 200KB`);
  }
});
