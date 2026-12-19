// ความคืบหน้าของเธอ: เปิดประตูไปกี่บาน และ "ความอุ่น" ของห้อง (0 = เย็นสุด, 1 = อุ่นสุด)
// เก็บใน localStorage ของเครื่องเธอเอง ปิดเว็บแล้วกลับมาก็ต่อจากเดิม

const KEY = 'mylove.progress.v1';

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

export class GameState {
  /**
   * @param {string[]} doorIds  ลำดับประตูตามเนื้อเรื่อง
   * @param {Storage} [storage] ใส่ของปลอมได้ตอนเทส
   */
  constructor(doorIds, storage) {
    this.doorIds = [...doorIds];
    this.storage = storage || globalThis.localStorage || memoryStorage();
    const data = this._load();
    this.opened = data.opened;
    this.finaleSeen = data.finaleSeen;
  }

  _load() {
    try {
      const raw = this.storage.getItem(KEY);
      if (!raw) return { opened: [], finaleSeen: false };
      const data = JSON.parse(raw);
      const list = Array.isArray(data.opened) ? data.opened : [];
      return {
        opened: list.filter((id) => this.doorIds.includes(id)),
        finaleSeen: data.finaleSeen === true,
      };
    } catch {
      return { opened: [], finaleSeen: false };
    }
  }

  _save() {
    try {
      this.storage.setItem(KEY, JSON.stringify({
        opened: this.opened,
        finaleSeen: this.finaleSeen,
      }));
    } catch {
      // เก็บไม่ได้ (เช่น private mode) ก็เล่นต่อได้ แค่ไม่จำ
    }
  }

  isOpened(id) {
    return this.opened.includes(id);
  }

  /** ประตูเปิดได้เมื่อเป็นบานแรก หรือบานก่อนหน้าเปิดแล้ว */
  isUnlocked(id) {
    const i = this.doorIds.indexOf(id);
    if (i < 0) return false;
    return i === 0 || this.isOpened(this.doorIds[i - 1]);
  }

  /** ผ่านประตูแล้ว คืน true ถ้าเพิ่งเปิดครั้งแรก */
  complete(id) {
    if (!this.isUnlocked(id) || this.isOpened(id)) return false;
    this.opened.push(id);
    this._save();
    return true;
  }

  warmth() {
    if (this.doorIds.length === 0) return 0;
    return this.opened.length / this.doorIds.length;
  }

  allDone() {
    return this.doorIds.length > 0 && this.opened.length === this.doorIds.length;
  }

  markFinaleSeen() {
    if (this.finaleSeen) return false;
    this.finaleSeen = true;
    this._save();
    return true;
  }

  // เครื่องมือสำหรับโหมด dev เท่านั้น
  unlockAll() {
    this.opened = [...this.doorIds];
    this._save();
  }

  reset() {
    this.opened = [];
    this.finaleSeen = false;
    try {
      this.storage.removeItem(KEY);
    } catch {
      /* ไม่เป็นไร */
    }
  }
}
