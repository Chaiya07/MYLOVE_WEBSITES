import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedParticleCount, reduceParticleCount } from '../src/ui/atmosphere.js';

test('อนุภาคถูกจำกัดตามขนาดจอและจำนวนที่ร้องขอ', () => {
  assert.equal(getAllowedParticleCount(120, false), 48);
  assert.equal(getAllowedParticleCount(120, true), 80);
  assert.equal(getAllowedParticleCount(24, false), 24);
  assert.equal(getAllowedParticleCount(-4, true), 0);
});

test('ลดจำนวนอนุภาคลงครึ่งหนึ่งแต่ไม่ต่ำกว่า 8', () => {
  assert.equal(reduceParticleCount(48), 24);
  assert.equal(reduceParticleCount(15), 8);
  assert.equal(reduceParticleCount(8), 8);
  assert.equal(reduceParticleCount(7), 8);
  assert.equal(reduceParticleCount(Number.NaN), 8);
});
