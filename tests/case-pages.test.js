import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';

const loadJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const casePages = loadJson('../src/data/case-pages.json');
const evidence = loadJson('../src/data/evidence.json');
const vn = loadJson('../src/data/vn.json');
const evidenceIds = new Set(evidence.items.map((item) => item.id));
const pageIds = new Set(casePages.pages.map((page) => page.id));
const slotIds = new Set(casePages.boardSlots.map((slot) => slot.id));

test('ข้อมูลหน้าใหม่อ้างถึงหลักฐานและช่องกระดานที่มีอยู่จริง', () => {
  assert.equal(pageIds.size, casePages.pages.length);
  assert.equal(slotIds.size, casePages.boardSlots.length);
  for (const page of casePages.pages) {
    assert.ok(Array.isArray(page.evidenceIds));
    for (const evidenceId of page.evidenceIds) {
      assert.ok(evidenceIds.has(evidenceId), `${page.id} refers to ${evidenceId}`);
    }
  }
  for (const evidenceId of casePages.reconstruction.requiredEvidenceIds) {
    assert.ok(evidenceIds.has(evidenceId));
  }
  for (const slot of casePages.boardSlots) assert.ok(slot.title && slot.prompt);
});

test('รูปตัวอย่างในหน้าและฉาก VN มีไฟล์อยู่จริง', () => {
  const imageFiles = [
    ...casePages.pages.flatMap((page) => [
      ...(page.images || []).map((image) => image.file),
      ...(page.image?.file ? [page.image.file] : []),
    ]),
    ...vn.scenes.map((scene) => scene.backgroundFile).filter(Boolean),
  ];
  for (const file of imageFiles) {
    assert.ok(existsSync(new URL(`../public/${file}`, import.meta.url)), file);
  }
});
