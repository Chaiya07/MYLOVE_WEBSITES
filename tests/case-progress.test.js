import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CaseProgress } from '../src/ui/case-progress.js';

const pageIds = ['food', 'memory'];
const evidenceIds = ['food-clue', 'memory-clue'];
const slotIds = ['slot-a', 'slot-b'];

function fakeStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

function createProgress(storage = fakeStorage()) {
  return new CaseProgress({ pageIds, evidenceIds, slotIds, storage });
}

test('หน้าและหลักฐานได้ครั้งเดียว แม้เรียก complete ซ้ำ', () => {
  const progress = createProgress();
  assert.equal(progress.completePage('food', ['food-clue']), true);
  assert.equal(progress.completePage('food', ['food-clue']), false);
  assert.equal(progress.hasCompletedPage('food'), true);
  assert.deepEqual(progress.evidenceIdsCollected(), ['food-clue']);
});

test('ไม่รับ page หรือ evidence id ที่ไม่มีในข้อมูล', () => {
  const progress = createProgress();
  assert.equal(progress.completePage('unknown', ['food-clue']), false);
  assert.equal(progress.completePage('food', ['missing-clue']), true);
  assert.deepEqual(progress.evidenceIdsCollected(), []);
  assert.equal(progress.placeEvidence('slot-a', 'missing-clue'), false);
});

test('การ์ดอ้างถึงหลักฐานโดยไม่เอาออกจากกระเป๋า และถอดหรือเปลี่ยนได้', () => {
  const progress = createProgress();
  progress.completePage('food', ['food-clue', 'memory-clue']);
  assert.equal(progress.placeEvidence('slot-a', 'food-clue'), true);
  assert.equal(progress.hasEvidence('food-clue'), true);
  assert.equal(progress.placementFor('slot-a'), 'food-clue');
  assert.equal(progress.placeEvidence('slot-a', 'memory-clue'), true);
  assert.equal(progress.removeEvidence('slot-a'), true);
  assert.equal(progress.placementFor('slot-a'), null);
  assert.equal(progress.hasEvidence('food-clue'), true);
});

test('โหลดสถานะ session เดิมโดยกรอง id ที่ถูกลบจากข้อมูล', () => {
  const storage = fakeStorage();
  const first = createProgress(storage);
  first.completePage('food', ['food-clue']);
  first.placeEvidence('slot-a', 'food-clue');

  const restored = new CaseProgress({
    pageIds: ['food'],
    evidenceIds: ['food-clue'],
    slotIds: ['slot-a'],
    storage,
  });
  assert.equal(restored.hasCompletedPage('food'), true);
  assert.equal(restored.placementFor('slot-a'), 'food-clue');
  assert.equal(restored.hasCompletedPage('memory'), false);
});

test('สถานะ JSON ที่เสียไม่ทำให้หน้าเล่นต่อไม่ได้', () => {
  const storage = fakeStorage();
  storage.setItem('mylove.case-progress.v1', '{broken');
  const progress = createProgress(storage);
  assert.deepEqual(progress.evidenceIdsCollected(), []);
  assert.equal(progress.placementFor('slot-a'), null);
});
