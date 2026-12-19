// เสียงเริ่มได้หลังผู้ใช้แตะเท่านั้น (นโยบายของเบราว์เซอร์ โดยเฉพาะ iOS)

const BASE = `${import.meta.env ? import.meta.env.BASE_URL : '/'}audio/`;
const THEME_SRC = `${BASE}theme.mp3`;
const SFX_NAMES = new Set(['open', 'recover', 'choice', 'hold', 'secret']);

let el = null;
let muted = false;
let themeFadeTimer = 0;
const sfxCache = new Map();
const activeSfx = new Set();
let audioUnavailable = false;

function safeCreateAudio(src) {
  try {
    if (typeof Audio === 'undefined') return null;
    return new Audio(src);
  } catch {
    return null;
  }
}

function fadeThemeIn() {
  if (!el || muted) return;
  clearInterval(themeFadeTimer);
  el.volume = 0;
  const started = performance.now();
  themeFadeTimer = setInterval(() => {
    try {
      if (!el) {
        clearInterval(themeFadeTimer);
        return;
      }
      const progress = Math.min(1, (performance.now() - started) / 2000);
      el.volume = 0.5 * progress;
      if (progress >= 1) clearInterval(themeFadeTimer);
    } catch {
      clearInterval(themeFadeTimer);
      el = null;
    }
  }, 40);
}

function playElement(audioElement) {
  if (!audioElement || muted) return false;
  try {
    const result = audioElement.play();
    return result || true;
  } catch {
    // ไม่มีเสียงหรือไฟล์เล่นไม่ได้ ก็ให้เว็บทำงานต่อ
    return false;
  }
}

export const audio = {
  /** เรียกจาก event ของการแตะเท่านั้น */
  start() {
    if (el || audioUnavailable) return;
    el = safeCreateAudio(THEME_SRC);
    if (!el) {
      audioUnavailable = true;
      return;
    }
    try {
      el.loop = true;
      el.volume = 0;
      el.muted = muted;
      el.addEventListener('error', () => {
        if (el) el = null;
        clearInterval(themeFadeTimer);
      }, { once: true });
      const current = el;
      const result = playElement(current);
      if (result?.catch) {
        result.catch(() => {
          if (el === current) el = null;
          clearInterval(themeFadeTimer);
        });
      } else if (result === false) {
        el = null;
        return;
      }
      fadeThemeIn();
    } catch {
      el = null;
    }
  },
  sfx(name) {
    if (muted || !SFX_NAMES.has(name)) return;
    if (activeSfx.size >= 3) return;
    let sound = sfxCache.get(name);
    if (!sound) {
      sound = safeCreateAudio(`${BASE}sfx/${name}.mp3`);
      if (!sound) return;
      sfxCache.set(name, sound);
    }
    if (!sound || sound.readyState === 0 && sound.error) return;
    try {
      if (typeof sound.cloneNode === 'function') {
        const clone = sound.cloneNode();
        clone.volume = 0.35;
        clone.muted = muted;
        activeSfx.add(clone);
        const release = () => activeSfx.delete(clone);
        clone.addEventListener('ended', release, { once: true });
        clone.addEventListener('error', release, { once: true });
        const result = playElement(clone);
        if (result?.catch) result.catch(release);
        else if (result === false) release();
      }
    } catch {
      // ลูกเล่นเสียงขาดไม่ได้ทำให้เว็บหยุด
    }
  },
  toggleMute() {
    muted = !muted;
    try {
      if (el) el.muted = muted;
    } catch {
      el = null;
    }
    if (muted) {
      for (const sound of activeSfx) {
        try { sound.pause(); } catch {}
      }
      activeSfx.clear();
    }
    return muted;
  },
  get muted() {
    return muted;
  },
};
