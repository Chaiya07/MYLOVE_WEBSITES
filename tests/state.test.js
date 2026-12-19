import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/engine/state.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}

test('เปิดได้ตามลำดับเท่านั้น', () => {
  const s = new GameState(['a', 'b', 'c'], fakeStorage());
  assert.equal(s.isUnlocked('a'), true);
  assert.equal(s.isUnlocked('b'), false);
  assert.equal(s.complete('b'), false); // ข้ามบานไม่ได้
  assert.equal(s.complete('a'), true);
  assert.equal(s.isUnlocked('b'), true);
  assert.equal(s.complete('a'), false); // เปิดซ้ำไม่นับ
});

test('ความอุ่นเพิ่มตามประตูและจบเมื่อครบ', () => {
  const s = new GameState(['a', 'b'], fakeStorage());
  assert.equal(s.warmth(), 0);
  s.complete('a');
  assert.equal(s.warmth(), 0.5);
  s.complete('b');
  assert.equal(s.warmth(), 1);
  assert.equal(s.allDone(), true);
});

test('จำความคืบหน้าข้ามการโหลดใหม่ และกรอง id ที่ไม่มีแล้ว', () => {
  const st = fakeStorage();
  const s1 = new GameState(['a', 'b'], st);
  s1.complete('a');
  const s2 = new GameState(['a', 'b'], st);
  assert.deepEqual(s2.opened, ['a']);
  const s3 = new GameState(['b'], st); // เนื้อเรื่องถูกแก้ ประตู a หายไป
  assert.deepEqual(s3.opened, []);
});

test('ข้อมูลใน storage เสีย ก็ไม่พัง', () => {
  const st = fakeStorage();
  st.setItem('mylove.progress.v1', '{not json');
  assert.deepEqual(new GameState(['a'], st).opened, []);
});

test('reset ล้างความคืบหน้า', () => {
  const s = new GameState(['a'], fakeStorage());
  s.complete('a');
  s.markFinaleSeen();
  s.reset();
  assert.equal(s.warmth(), 0);
  assert.equal(s.finaleSeen, false);
});

test('เก็บ finaleSeen เพิ่มโดยไม่ทำให้ข้อมูล opened เก่าใช้ไม่ได้', () => {
  const st = fakeStorage();
  st.setItem('mylove.progress.v1', JSON.stringify({ opened: ['a'] }));
  const loaded = new GameState(['a', 'b'], st);
  assert.deepEqual(loaded.opened, ['a']);
  assert.equal(loaded.finaleSeen, false);
  assert.equal(loaded.markFinaleSeen(), true);
  assert.equal(loaded.markFinaleSeen(), false);
  assert.equal(new GameState(['a', 'b'], st).finaleSeen, true);
});
