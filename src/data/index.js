// รวมข้อมูลเนื้อเรื่องทั้งหมดไว้ที่เดียว
import story from './story.json';
import finale from './finale.json';
import secret from './secret.json';
import vn from './vn.json';
import casePages from './case-pages.json';
import evidence from './evidence.json';

const sceneModules = import.meta.glob('./doors/*.json', { eager: true });

function sceneFor(file) {
  const mod = sceneModules[`./doors/${file}.json`];
  if (!mod) throw new Error(`ไม่พบไฟล์ฉาก src/data/doors/${file}.json`);
  return mod.default;
}

export const doors = story.doors.map((d) => ({ id: d.id, scene: sceneFor(d.file) }));
export const doorIds = doors.map((d) => d.id);
export { story, finale, secret, vn, casePages, evidence };
