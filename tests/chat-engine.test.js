import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ChatEngine, validateScene } from '../src/engine/chat-engine.js';

const doorsDir = new URL('../src/data/doors/', import.meta.url);
const scenes = readdirSync(doorsDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, scene: JSON.parse(readFileSync(new URL(f, doorsDir), 'utf8')) }));

test('ทุกไฟล์ฉากใน src/data/doors ผ่านการตรวจ', () => {
  assert.ok(scenes.length > 0);
  for (const { f, scene } of scenes) {
    assert.deepEqual(validateScene(scene), [], `${f} ไม่ผ่าน`);
  }
});

test('ตรวจเจอฉากที่ผิดรูปแบบ', () => {
  const errs = validateScene({
    id: 'x',
    doorLabel: '01/01',
    messages: [{ from: 'nobody', text: 'a' }, { from: 'choice', options: [{ text: 'a' }] }, { from: 'him', text: '' }],
  });
  assert.equal(errs.length, 3);
  assert.ok(errs[0].includes('messages[0]'));
  assert.ok(errs[1].includes('messages[1]'));
  assert.ok(errs[2].includes('messages[2]'));
  assert.throws(() => new ChatEngine({ id: 'bad', messages: [] }));
});

test('ตรวจค่า ambient และ effect ที่กำหนด พร้อมยอมรับเมื่อไม่มีฟิลด์ใหม่', () => {
  const optionalFieldsScene = {
    id: 'optional',
    doorLabel: '01/01',
    messages: [{ from: 'him', text: 'hello' }],
  };
  assert.deepEqual(validateScene(optionalFieldsScene), []);
  assert.deepEqual(validateScene({
    ...optionalFieldsScene,
    ambient: 'stars',
    messages: [
      { from: 'choice', options: [
        { text: 'one', reply: { text: 'one reply' } },
        { text: 'two', reply: { text: 'two reply' }, effect: 'shake' },
      ] },
    ],
  }), []);
  const errors = validateScene({
    ...optionalFieldsScene,
    ambient: 'glow',
    messages: [
      { from: 'choice', options: [
        { text: 'one', reply: { text: 'one reply' }, effect: 'spin' },
        { text: 'two', reply: { text: 'two reply' } },
      ] },
    ],
  });
  assert.equal(errors.length, 2);
  assert.match(errors[0], /ambient/);
  assert.match(errors[1], /effect/);
});

test('ข้อมูลตัวอย่างกำหนดบรรยากาศให้แต่ละประตูและเอฟเฟกต์ให้คำตอบแบบดื้อ', () => {
  const ambientByDoor = Object.fromEntries(scenes.map(({ scene }) => [scene.id, scene.ambient]));
  assert.deepEqual(ambientByDoor, {
    'door-1': 'stars',
    'door-2': 'rain',
    'door-3': 'fireflies',
  });
  const naughtyChoice = scenes
    .flatMap(({ scene }) => scene.messages)
    .filter((message) => message.from === 'choice')
    .flatMap((message) => message.options)
    .find((option) => option.text.includes('ดื้อ'));
  assert.equal(naughtyChoice.effect, 'shake');
});

test('เล่นจนจบ: ข้อความ, ตัวเลือก, คำตอบ, then', () => {
  const scene = JSON.parse(readFileSync(new URL('door-1.json', doorsDir), 'utf8'));
  const engine = new ChatEngine(scene);
  const seen = [];
  let guard = 0;
  while (guard++ < 100) {
    const ev = engine.next();
    if (ev.type === 'message') seen.push(ev.message.text);
    else if (ev.type === 'choice') {
      assert.equal(engine.next().type, 'waiting'); // ยังไปต่อไม่ได้ถ้าไม่เลือก
      engine.choose(1); // เลือกแบบดื้อ ซึ่งมี then
    } else if (ev.type === 'end') break;
  }
  assert.ok(engine.done);
  assert.ok(seen.includes('[ตัวอย่าง] คำตอบของเธอแบบดื้อ'));
  assert.ok(seen.includes('[ตัวอย่าง] เขาตอบรับความดื้อนั้นอย่างอ่อนโยน'));
  assert.equal(seen.at(-1), '[ตัวอย่าง] ข้อความปิดประตูบานแรก');
});

test('choose โดยไม่มีตัวเลือกรออยู่ต้อง error', () => {
  const engine = new ChatEngine({ id: 'a', doorLabel: 'a', messages: [{ from: 'him', text: 'hi' }] });
  assert.throws(() => engine.choose(0));
});

test('นับข้อความที่ถูกขีดดำ', () => {
  const scene = JSON.parse(readFileSync(new URL('door-1.json', doorsDir), 'utf8'));
  assert.equal(new ChatEngine(scene).redactedCount(), 1);
});
