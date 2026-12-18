// เสียงเริ่มได้หลังผู้ใช้แตะเท่านั้น (นโยบายของเบราว์เซอร์ โดยเฉพาะ iOS)
// ตอนนี้ยังไม่มีไฟล์เพลง: ใส่ไฟล์ที่ public/audio/theme.mp3 แล้วเสียงจะทำงานเอง

const SRC = `${import.meta.env ? import.meta.env.BASE_URL : '/'}audio/theme.mp3`;

let el = null;
let muted = false;

export const audio = {
  /** เรียกจาก event ของการแตะเท่านั้น */
  start() {
    if (el) return;
    el = new Audio(SRC);
    el.loop = true;
    el.volume = 0.5;
    el.muted = muted;
    el.play().catch(() => {
      // ไม่มีไฟล์หรือเล่นไม่ได้ ก็เงียบไป เว็บยังใช้ได้
      el = null;
    });
  },
  toggleMute() {
    muted = !muted;
    if (el) el.muted = muted;
    return muted;
  },
  get muted() {
    return muted;
  },
};
