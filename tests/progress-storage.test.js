import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/engine/state.js';
import { createProgressStorage } from '../src/ui/progress-storage.js';

test('เล่นต่อได้เมื่อ localStorage ใช้ไม่ได้', () => {
  const errors = [];
  const storage = createProgressStorage({
    getStorage() {
      throw new Error('Storage access denied');
    },
    onUnavailable: (error) => errors.push(error),
  });
  const state = new GameState(['a', 'b'], storage);

  assert.equal(state.complete('a'), true);
  assert.equal(new GameState(['a', 'b'], storage).isUnlocked('b'), true);
  assert.equal(state.complete('b'), true);
  assert.equal(state.allDone(), true);
  assert.equal(errors.length, 1);
});

test('สลับไปเก็บในหน่วยความจำเมื่อ localStorage โยนข้อผิดพลาด', () => {
  const errors = [];
  const storage = createProgressStorage({
    getStorage: () => ({
      getItem() { throw new Error('Storage read denied'); },
      setItem() { throw new Error('Storage write denied'); },
      removeItem() { throw new Error('Storage remove denied'); },
    }),
    onUnavailable: (error) => errors.push(error),
  });
  const state = new GameState(['a', 'b'], storage);

  assert.equal(state.complete('a'), true);
  assert.deepEqual(new GameState(['a', 'b'], storage).opened, ['a']);
  assert.equal(errors.length, 1);
});
