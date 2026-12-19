// ระบบแชท (ไม่แตะ DOM เลย เพื่อให้ทดสอบได้ด้วย node)
// รูปแบบข้อมูลดูที่ src/data/doors/*.json

const SPEAKERS = ['system', 'him', 'her'];
const AMBIENT_PRESETS = ['stars', 'fireflies', 'rain', 'snow', 'none'];
const CHOICE_EFFECTS = ['shake', 'bounce'];

/** ตรวจไฟล์ฉากแชท คืนรายการข้อผิดพลาด (ว่าง = ผ่าน) ภาษาไทยเพื่อให้ไชยยาอ่านออกเอง */
export function validateScene(scene) {
  const errors = [];
  if (!scene || typeof scene !== 'object') return ['ฉากต้องเป็น object'];
  for (const key of ['id', 'doorLabel']) {
    if (!scene[key]) errors.push(`ขาดฟิลด์ "${key}"`);
  }
  if (scene.ambient !== undefined && !AMBIENT_PRESETS.includes(scene.ambient)) {
    errors.push('"ambient" ต้องเป็น stars | fireflies | rain | snow | none');
  }
  if (scene.recoveredLine !== undefined && (typeof scene.recoveredLine !== 'string' || !scene.recoveredLine.trim())) {
    errors.push('"recoveredLine" ต้องเป็นข้อความที่ไม่ว่าง');
  }
  if (!Array.isArray(scene.messages) || scene.messages.length === 0) {
    errors.push('"messages" ต้องเป็น array ที่ไม่ว่าง');
    return errors;
  }
  scene.messages.forEach((m, i) => {
    const at = `messages[${i}]`;
    if (m.from === 'choice') {
      if (!Array.isArray(m.options) || m.options.length < 2) {
        errors.push(`${at}: choice ต้องมี options อย่างน้อย 2 ตัว`);
        return;
      }
      m.options.forEach((o, j) => {
        const oat = `${at}.options[${j}]`;
        if (!o.text) errors.push(`${oat}: ขาด "text"`);
        if (!o.reply || !o.reply.text) errors.push(`${oat}: ขาด "reply.text"`);
        if (o.effect !== undefined && !CHOICE_EFFECTS.includes(o.effect)) {
          errors.push(`${oat}: effect ต้องเป็น shake | bounce`);
        }
        if (o.reply && o.reply.from && !SPEAKERS.includes(o.reply.from)) {
          errors.push(`${oat}: reply.from ต้องเป็น system | him | her`);
        }
        if (o.then !== undefined && !Array.isArray(o.then)) {
          errors.push(`${oat}: "then" ต้องเป็น array`);
        }
      });
    } else {
      if (!SPEAKERS.includes(m.from)) {
        errors.push(`${at}: "from" ต้องเป็น system | him | her | choice`);
      }
      if (typeof m.text !== 'string' || !m.text.trim()) {
        errors.push(`${at}: ขาด "text"`);
      }
    }
  });
  return errors;
}

/**
 * ตัวเล่นแชท: เรียก next() ทีละครั้ง (ผู้เล่นแตะ) ได้เหตุการณ์กลับมา
 *  { type: 'message', message }
 *  { type: 'choice', options }     ต้องเรียก choose(i) ก่อนถึงจะไปต่อ
 *  { type: 'waiting' }             ยังไม่ได้เลือกตัวเลือก
 *  { type: 'end' }
 */
export class ChatEngine {
  constructor(scene) {
    const errors = validateScene(scene);
    if (errors.length) {
      throw new Error(`ฉาก "${scene && scene.id}" ไม่ถูกต้อง:\n- ${errors.join('\n- ')}`);
    }
    this.scene = scene;
    this.queue = scene.messages.map((m) => ({ ...m }));
    this.log = [];
    this.pending = null;
  }

  get done() {
    return this.pending === null && this.queue.length === 0;
  }

  next() {
    if (this.pending) return { type: 'waiting', options: this.pending.options };
    if (this.queue.length === 0) return { type: 'end' };
    const item = this.queue.shift();
    if (item.from === 'choice') {
      this.pending = item;
      return { type: 'choice', options: item.options };
    }
    this.log.push(item);
    return { type: 'message', message: item };
  }

  /** เลือกตัวเลือกที่ index แล้วแทรกคำตอบ (และ then) ไว้หน้าคิว */
  choose(index) {
    if (!this.pending) throw new Error('ไม่มีตัวเลือกที่รออยู่');
    const option = this.pending.options[index];
    if (!option) throw new Error(`ไม่มีตัวเลือกที่ ${index}`);
    this.pending = null;
    const reply = { from: 'her', ...option.reply };
    this.queue.unshift(reply, ...(option.then || []).map((m) => ({ ...m })));
    return option;
  }

  /** นับข้อความที่ถูกขีดดำ (เอาไว้แสดงความคืบหน้า "กู้แล้ว x/y") */
  redactedCount() {
    const all = [...this.log, ...this.queue];
    return all.filter((m) => m.redacted).length;
  }
}
