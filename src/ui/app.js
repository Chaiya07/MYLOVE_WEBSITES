import { ChatEngine } from '../engine/chat-engine.js';
import { GameState } from '../engine/state.js';
import { audio } from '../engine/audio.js';
import { doors, doorIds, story, finale, secret, vn, casePages, evidence } from '../data/index.js';
import { createProgressStorage } from './progress-storage.js';
import { createAtmosphere } from './atmosphere.js';
import { CaseProgress } from './case-progress.js';
import { applyPalette, setPaletteSources } from './palette.js';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

if (import.meta.env.DEV) import('./dev.css');

const sessionStorageAdapter = createProgressStorage({ getStorage: () => globalThis.sessionStorage });
const state = new GameState(doorIds, sessionStorageAdapter);
const casePageData = Array.isArray(casePages.pages) ? casePages.pages : [];
const evidenceData = Array.isArray(evidence.items) ? evidence.items : [];
const boardSlotData = Array.isArray(casePages.boardSlots) ? casePages.boardSlots : [];
const caseProgress = new CaseProgress({
  pageIds: casePageData.map((page) => page.id),
  evidenceIds: evidenceData.map((item) => item.id),
  slotIds: boardSlotData.map((slot) => slot.id),
  storage: sessionStorageAdapter,
});
const root = document.getElementById('app');
const supportsColorMix = (() => {
  try {
    return typeof CSS !== 'undefined' && CSS.supports('color', 'color-mix(in srgb, red, blue)');
  } catch {
    return false;
  }
})();
setPaletteSources(document.documentElement);
function safeMatchMedia(query) {
  try {
    if (typeof window.matchMedia !== 'function') return { matches: false };
    const result = window.matchMedia(query);
    return result && typeof result.matches === 'boolean' ? result : { matches: false };
  } catch {
    return { matches: false };
  }
}
const reduceMotion = safeMatchMedia('(prefers-reduced-motion: reduce)').matches;
const isDev = import.meta.env.DEV && new URLSearchParams(location.search).has('dev');
let screenCleanup = null;
let recentlyCompletedDoorId = null;
let recentlyCompletedWarmth = null;
const wideQuery = safeMatchMedia('(min-width: 900px)');
const finePointer = safeMatchMedia('(hover: hover) and (pointer: fine)').matches;
let transitioning = false;
let warmthTween = null;
const shownWarmth = { value: 0 };

// ---------- ตัวช่วย ----------

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(c));
  }
  return el;
}

async function waitForBootFonts() {
  try {
    if (!document.fonts?.ready) return;
    await Promise.race([
      Promise.all([
        document.fonts.load('400 16px "Noto Sans Thai"', 'กู้คืน'),
        document.fonts.load('500 16px "Noto Sans Thai"', 'กู้คืน'),
        document.fonts.ready,
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // ไม่มี Font Loading API ก็เริ่มฉากบูตได้ตามปกติ
  }
}

function safeVibrate(duration) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(duration);
    }
  } catch {
    // Haptics are optional.
  }
}

function safeSfx(name) {
  try {
    audio.sfx?.(name);
  } catch {
    // Sound effects are optional.
  }
}

function createOptionalCanvas(className) {
  try {
    return h('canvas', { class: className, 'aria-hidden': 'true' });
  } catch {
    return null;
  }
}

function startAtmosphere(canvas, preset, options) {
  if (!canvas) return null;
  let atmosphere = null;
  try {
    atmosphere = createAtmosphere(canvas, preset, options);
    atmosphere.start();
    return atmosphere;
  } catch {
    try { atmosphere?.destroy(); } catch {}
    try { canvas.remove(); } catch {}
    return null;
  }
}

function stopAtmosphere(atmosphere) {
  try {
    atmosphere?.destroy();
  } catch {
    // Atmosphere cleanup must not interrupt screen navigation.
  }
}

function atmosphereLimit(mobileMax, desktopFloor = 44) {
  if (!wideQuery.matches) return mobileMax;
  const byArea = Math.ceil((window.innerWidth * window.innerHeight) / 24000);
  return Math.min(80, Math.max(desktopFloor, byArea));
}

function formatProgress(label, value) {
  return label ? `${label}: ${value}%` : `${value}%`;
}

function paintWarmth(warmth) {
  const percent = `${Math.round(warmth * 100)}%`;
  root.style.setProperty('--w', warmth.toFixed(2));
  root.style.setProperty('--p', percent);
  document.documentElement.style.setProperty('--p', percent);
  if (!supportsColorMix) applyPalette(document.documentElement, warmth);
}

function applyWarmth() {
  if (warmthTween) {
    warmthTween.kill();
    warmthTween = null;
  }
  document.documentElement.classList.remove('is-warming');
  shownWarmth.value = state.warmth();
  paintWarmth(shownWarmth.value);
}

function warmUp() {
  // ห้องอุ่นขึ้นให้เห็นจริงตอนผู้ใช้อ่านข้อความสุดท้ายของประตู
  const target = state.warmth();
  if (reduceMotion || Math.abs(target - shownWarmth.value) < 0.001) {
    applyWarmth();
    return;
  }
  if (warmthTween) warmthTween.kill();
  document.documentElement.classList.add('is-warming'); // ปิด transition ของพื้นหลังชั่วคราวเพื่อไม่ให้ซ้อนกับ tween
  warmthTween = gsap.to(shownWarmth, {
    value: target,
    duration: 1.8,
    ease: 'power1.inOut',
    onUpdate: () => paintWarmth(shownWarmth.value),
    onComplete: () => {
      warmthTween = null;
      document.documentElement.classList.remove('is-warming');
    },
  });
}

// เปลี่ยนฉากแบบจางออก-จางเข้า (ถ้าลดการเคลื่อนไหวก็ตัดทันที)
function go(build) {
  if (transitioning) return;
  const current = root.firstElementChild;
  if (reduceMotion || !current) {
    build();
    return;
  }
  transitioning = true;
  current.classList.add('is-leaving');
  window.setTimeout(() => {
    try {
      build();
    } finally {
      transitioning = false;
    }
    const next = root.firstElementChild;
    if (!next) return;
    next.classList.add('is-entering');
    void next.offsetWidth;
    requestAnimationFrame(() => next.classList.remove('is-entering'));
  }, 260);
}

function show(screen) {
  if (screenCleanup) {
    screenCleanup();
    screenCleanup = null;
  }
  root.replaceChildren(screen);
  if (isDev) root.append(devPanel());
  applyWarmth();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function devPanel() {
  return h(
    'div',
    { class: 'dev' },
    h('button', { onclick: () => vnScreen() }, 'vn'),
    h('button', { onclick: () => caseFileScreen() }, 'case file'),
    h('button', { onclick: () => hall(true) }, 'hall'),
    h('button', { onclick: () => { state.unlockAll(); hall(true); } }, 'unlock all'),
    h('button', { onclick: () => { state.reset(); caseProgress.reset(); boot(); } }, 'reset'),
    h('button', { onclick: () => finaleScreen() }, 'finale'),
    h('button', { onclick: () => secretCodeScreen() }, 'secret'),
  );
}

function typeLines(container, lines, done, { pause = 350, onUpdate = () => {}, lineClass = () => '' } = {}) {
  const lineClassName = (index) => ['type-line', lineClass(index)].filter(Boolean).join(' ');
  // พิมพ์ทีละบรรทัด ถ้าผู้ใช้ตั้งลดการเคลื่อนไหวก็แสดงทันที
  let i = 0;
  let paragraph = null;
  let timer = 0;
  let cancelled = false;
  let completed = false;

  const finish = () => {
    if (cancelled || completed) return;
    completed = true;
    if (done) done();
  };

  const step = () => {
    if (cancelled || completed) return;
    if (i >= lines.length) return finish();
    paragraph = h('p', { class: lineClassName(i) });
    container.append(paragraph);
    const text = lines[i++];
    if (reduceMotion) {
      paragraph.textContent = text;
      onUpdate(paragraph);
      if (i < lines.length) timer = setTimeout(step, pause);
      else finish();
      return;
    }
    let n = 0;
    const tick = () => {
      if (cancelled || completed) return;
      paragraph.textContent = text.slice(0, ++n);
      onUpdate(paragraph);
      if (n < text.length) timer = setTimeout(tick, 28);
      else if (i < lines.length) timer = setTimeout(step, pause);
      else finish();
    };
    tick();
  };
  step();

  return {
    skip() {
      if (cancelled || completed) return;
      clearTimeout(timer);
      if (paragraph && i > 0) paragraph.textContent = lines[i - 1];
      while (i < lines.length) {
        paragraph = h('p', { class: lineClassName(i) });
        paragraph.textContent = lines[i++];
        container.append(paragraph);
      }
      if (paragraph) onUpdate(paragraph);
      finish();
    },
    cancel() {
      cancelled = true;
      clearTimeout(timer);
    },
  };
}

// ---------- ฉาก 0: บูต ----------

function boot() {
  if (!Array.isArray(vn.scenes) || vn.scenes.length === 0) {
    const lines = h('div', { class: 'boot-lines', 'aria-live': 'polite' });
    const screen = h('main', { class: 'screen boot' }, lines);
    show(screen);
    waitForBootFonts().then(() => typeLines(lines, story.boot.lines, () => {
      screen.append(h('button', {
        class: 'cta',
        type: 'button',
        onclick: () => go(() => hall(false)),
      }, story.boot.startLabel));
    }));
    return;
  }
  vnScreen();
}

function vnScreen() {
  const vnUi = vn.ui || {};
  const scenes = Array.isArray(vn.scenes) ? vn.scenes : [];
  if (scenes.length === 0) {
    boot();
    return;
  }
  const background = h('div', { class: 'vn-background', 'aria-hidden': 'true' });
  const shadow = h('div', { class: 'vn-shadow', 'aria-hidden': 'true' });
  const speaker = h('p', { class: 'vn-speaker' });
  const line = h('p', { class: 'vn-line', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const next = h('button', { class: 'cta vn-next', type: 'button' });
  const dialogue = h('section', { class: 'vn-dialogue' }, speaker, line, next);
  const screen = h('main', { class: 'screen vn-screen' }, background, shadow, dialogue);
  show(screen);

  let sceneIndex = 0;
  let lineIndex = 0;
  let disposed = false;
  let audioStarted = false;
  let ending = false;
  let flashTimer = 0;
  let starAtmosphere = null;
  const render = () => {
    if (disposed) return;
    const scene = scenes[sceneIndex];
    const lines = Array.isArray(scene.lines) ? scene.lines : [];
    screen.dataset.setting = scene.setting || 'room';
    screen.classList.toggle('is-dissolving', scene.dissolves === true);
    if (scene.backgroundFile) {
      background.style.setProperty('--vn-image', `url("${import.meta.env.BASE_URL}${scene.backgroundFile}")`);
    } else {
      background.style.removeProperty('--vn-image');
    }
    if (scene.setting === 'shore' && !starAtmosphere && !reduceMotion) {
      const canvas = createOptionalCanvas('vn-stars');
      starAtmosphere = startAtmosphere(canvas, 'stars', { max: atmosphereLimit(32) });
      if (canvas && starAtmosphere) screen.prepend(canvas);
    }
    speaker.textContent = scene.speaker || vnUi.narratorLabel || '';
    line.textContent = lines[lineIndex] || '';
    const isLastLine = lineIndex >= lines.length - 1;
    const isLastScene = sceneIndex === scenes.length - 1;
    next.textContent = isLastLine && isLastScene
      ? vnUi.enterCaseLabel || story.boot.startLabel
      : vnUi.continueLabel || story.boot.startLabel;
    dialogue.classList.remove('is-updating');
    requestAnimationFrame(() => dialogue.classList.add('is-updating'));
  };
  const advance = () => {
    if (!audioStarted) {
      audio.start();
      audioStarted = true;
    }
    const scene = scenes[sceneIndex];
    const lines = Array.isArray(scene.lines) ? scene.lines : [];
    if (lineIndex < lines.length - 1) {
      lineIndex += 1;
      render();
      return;
    }
    if (sceneIndex < scenes.length - 1) {
      sceneIndex += 1;
      lineIndex = 0;
      render();
      return;
    }
    if (ending) return;
    ending = true;
    next.disabled = true;
    const flash = h('div', { class: 'vn-whiteout', 'aria-hidden': 'true' });
    screen.append(flash);
    requestAnimationFrame(() => flash.classList.add('is-active'));
    flashTimer = window.setTimeout(() => go(() => caseFileScreen()), reduceMotion ? 0 : 680);
  };
  next.addEventListener('click', advance);
  screenCleanup = () => {
    disposed = true;
    window.clearTimeout(flashTimer);
    stopAtmosphere(starAtmosphere);
  };
  waitForBootFonts().then(render);
}

// ---------- ฉาก 1: ทางเดินประตู ----------

function attachLens(image) {
  // เมาส์ส่องรูปที่ยังเบลอ: เห็นความชัดเฉพาะวงเล็กๆ ใต้เมาส์ (เฉพาะอุปกรณ์ที่มีเมาส์)
  const lens = { r: 0 };
  let lensTween = null;
  const paint = () => image.style.setProperty('--lens', `${lens.r}px`);
  const move = (event) => {
    const box = image.getBoundingClientRect();
    image.style.setProperty('--mx', `${event.clientX - box.left}px`);
    image.style.setProperty('--my', `${event.clientY - box.top}px`);
  };
  const to = (r, duration, ease) => {
    if (lensTween) lensTween.kill();
    lensTween = gsap.to(lens, { r, duration, ease, onUpdate: paint });
  };
  image.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    move(event);
    to(96, 0.35, 'power2.out');
  });
  image.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') move(event);
  });
  image.addEventListener('pointerleave', () => to(0, 0.3, 'power2.in'));
}

function corridorPhoto(photo, index, door, openPhoto, animateReveal) {
  const fileLabel = `unknown_${String(index + 1).padStart(2, '0')}.jpg`;
  const opened = state.isOpened(door.id);
  const src = `${import.meta.env.BASE_URL}${photo.file}`;
  const image = h(
    'div',
    { class: `memory-image${opened && !animateReveal ? ' is-revealed' : ''}` },
    h('img', {
      class: 'memory-image-blurred',
      src,
      alt: opened ? '' : photo.alt,
      'aria-hidden': opened ? 'true' : 'false',
      width: photo.width,
      height: photo.height,
      loading: index === 0 ? 'eager' : 'lazy',
      decoding: 'async',
    }),
    h('img', {
      class: 'memory-image-sharp',
      src,
      alt: '',
      'aria-hidden': 'true',
      width: photo.width,
      height: photo.height,
      loading: index === 0 ? 'eager' : 'lazy',
      decoding: 'async',
    }),
  );
  if (opened && animateReveal) {
    requestAnimationFrame(() => {
      if (image.isConnected) image.classList.add('is-revealed');
    });
  }
  if (!opened && finePointer && !reduceMotion) attachLens(image);
  const imageContent = opened
    ? h(
      'button',
      {
        class: 'memory-photo-trigger',
        type: 'button',
        'aria-label': story.ui?.openPhotoPrefix
          ? `${story.ui.openPhotoPrefix}: ${photo.alt}`
          : null,
        onclick: (event) => openPhoto(event.currentTarget, photo, src),
      },
      image,
    )
    : image;

  return h(
    'li',
    { class: `memory-entry memory-entry-${index + 1}` },
    h(
      'figure',
      { class: 'memory-file' },
      h('figcaption', { class: 'memory-file-name' }, fileLabel),
      imageContent,
    ),
  );
}

function corridorDoor({ id, scene }, index, onLocked) {
  const opened = state.isOpened(id);
  const unlocked = state.isUnlocked(id);
  const label = opened || unlocked
    ? h('span', { class: 'door-label' }, scene.doorLabel)
    : h(
      'span',
      {
        class: 'door-label door-label-hidden',
        role: 'img',
        'aria-label': story.hall.lockedDateAlt || null,
      },
      h('span', { class: 'bar' }),
      '/',
      h('span', { class: 'bar' }),
    );
  return h(
    'li',
    { class: `door-entry door-entry-${index + 1}` },
    h(
      'button',
      {
        class: `door ${opened ? 'opened' : ''} ${unlocked ? '' : 'locked'}`,
        'aria-disabled': unlocked ? null : 'true',
        onclick: (event) => {
          if (transitioning) return;
          if (!unlocked) {
            onLocked(event.currentTarget);
            return;
          }
          openDoor(id, event);
        },
      },
      label,
      h(
        'span',
        { class: 'door-state' },
        opened
          ? story.hall.openedDoorLabel || ''
          : unlocked
            ? story.hall.unlockedDoorLabel || ''
            : story.hall.lockedDoorLabel || '',
      ),
      h('span', { class: 'door-knob', 'aria-hidden': 'true' }),
    ),
  );
}

function openDoor(id, event) {
  if (transitioning) return;
  safeSfx('open');
  const entry = event.currentTarget.closest('.door-entry');
  const route = event.currentTarget.closest('.hall-route');
  if (!reduceMotion && entry && route) {
    entry.classList.add('is-chosen');
    route.classList.add('is-opening');
  }
  go(() => chat(id));
}

function finalDoor() {
  // ประตูบานสุดท้ายที่ปลายทางเดิน (แทนปุ่ม) แสงใต้บานสว่างขึ้นตามการเลื่อนเข้ามา
  let holdFrame = 0;
  let holdStarted = 0;
  let holdOpening = false;
  let pointerHolding = false;
  const holder = h('div', { class: 'finale-door-holder' });
  const button = h(
    'button',
    {
      class: 'door finale-door finale-link',
      type: 'button',
      'aria-label': story.hall.finalDoorLabel || null,
    },
    h('span', { class: 'door-label' }, story.hall.finalDoorLabel || ''),
    h('span', { class: 'door-knob', 'aria-hidden': 'true' }),
  );

  const resetHold = () => {
    pointerHolding = false;
    holdStarted = 0;
    holdOpening = false;
    cancelAnimationFrame(holdFrame);
    holdFrame = 0;
    button.style.setProperty('--hold', '0');
    button.classList.remove('is-holding');
  };
  const open = () => {
    if (transitioning || holdOpening) return;
    holdOpening = true;
    safeSfx('hold');
    cancelAnimationFrame(holdFrame);
    holdFrame = 0;
    button.classList.add('is-opening');
    go(finaleScreen);
  };
  const updateHold = (time) => {
    if (!pointerHolding) return;
    const progress = Math.min(1, (time - holdStarted) / 1200);
    button.style.setProperty('--hold', progress.toFixed(3));
    if (progress >= 1) {
      open();
      return;
    }
    holdFrame = requestAnimationFrame(updateHold);
  };

  button.addEventListener('pointerdown', (event) => {
    if (transitioning || holdOpening) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerHolding = true;
    holdStarted = performance.now();
    button.classList.add('is-holding');
    if (reduceMotion) open();
    else holdFrame = requestAnimationFrame(updateHold);
  });
  button.addEventListener('pointerup', resetHold);
  button.addEventListener('pointercancel', resetHold);
  button.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') resetHold();
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
  button.addEventListener('click', (event) => {
    if (event.detail === 0) open();
  });

  holder.append(button);
  if (story.hall.holdHint) {
    holder.append(h('p', { class: 'finale-door-hold-hint muted' }, story.hall.holdHint));
  }
  return holder;
}

function secretDoor() {
  if (!state.finaleSeen || !secret.doorLabel) return null;
  return h(
    'button',
    {
      class: 'door secret-door',
      type: 'button',
      onclick: () => {
        if (!transitioning) go(secretCodeScreen);
      },
    },
    h('span', { class: 'door-label' }, secret.doorLabel),
  );
}

function resumeCorridor(screen, lenis) {
  const target = state.allDone()
    ? screen.querySelector('.finale-link')
    : screen.querySelectorAll('.door')[Math.min(state.opened.length, doors.length - 1)];
  if (!target) return;
  window.scrollTo({
    top: window.scrollY + target.getBoundingClientRect().top - 24,
    behavior: 'auto',
  });
  if (lenis) lenis.resize();
}

function setupCorridorMotion(screen, restorePosition) {
  if (reduceMotion) {
    const resumeFrame = restorePosition
      ? requestAnimationFrame(() => resumeCorridor(screen, null))
      : 0;
    return () => cancelAnimationFrame(resumeFrame);
  }

  const lenis = new Lenis({ autoRaf: false, smoothWheel: true, syncTouch: true });
  const raf = (time) => lenis.raf(time * 1000);
  let filteredScrollVelocity = 0;
  let previousScrollPosition = window.scrollY;
  let previousScrollTime = performance.now();
  const updateScroll = () => {
    const now = performance.now();
    const position = lenis.animatedScroll;
    const elapsed = now - previousScrollTime;
    const velocity = elapsed > 0 ? ((position - previousScrollPosition) * 1000) / elapsed : 0;
    filteredScrollVelocity += (velocity - filteredScrollVelocity) * 0.24;
    previousScrollPosition = position;
    previousScrollTime = now;
    ScrollTrigger.update();
  };
  lenis.on('scroll', updateScroll);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const doorEntries = [...screen.querySelectorAll('.door-entry')];
  const memoryEntries = [...screen.querySelectorAll('.memory-entry')];
  const memoryFiles = memoryEntries.map((entry) => entry.querySelector('.memory-file'));
  const memoryImageLayers = memoryEntries.map((entry) => [...entry.querySelectorAll('.memory-image img')]);
  const tiltStates = [];
  const settleTilts = [];
  let snowCleanup = () => {};
  if (!state.allDone()) {
    const snowCanvas = createOptionalCanvas('corridor-snow');
    const atmosphere = startAtmosphere(snowCanvas, 'snow', {
      max: atmosphereLimit(48),
    });
    if (snowCanvas && atmosphere) {
      screen.prepend(snowCanvas);
      snowCleanup = () => stopAtmosphere(atmosphere);
    }
  }

  // ประตู: ค่อยๆ ปรากฏพร้อมยกขึ้นเล็กน้อย (ท่าเดียวกันทุกบาน)
  doorEntries.forEach((entry) => {
    gsap.fromTo(
      entry,
      { y: 16, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.72,
        ease: 'power2.out',
        scrollTrigger: { trigger: entry, start: 'top 88%', once: true },
      },
    );
  });

  // ความทรงจำ: ค่อยๆ ชัดขึ้น และลอยช้ากว่าประตู (parallax ชั้นเดียวที่มีความหมาย)
  memoryEntries.forEach((entry, index) => {
    gsap.fromTo(
      entry,
      { y: 8, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.64,
        ease: 'power2.out',
        scrollTrigger: { trigger: entry, start: 'top 88%', once: true },
      },
    );
    if (memoryImageLayers[index].length) {
      gsap.fromTo(
        memoryImageLayers[index],
        { yPercent: 5 },
        {
          yPercent: -5,
          ease: 'none',
          scrollTrigger: { trigger: entry, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    }
    const card = memoryFiles[index];
    const tiltState = { x: 0, roll: 0 };
    tiltStates.push(tiltState);
    const renderTilt = () => {
      card.style.transform = `perspective(900px) rotateX(${tiltState.x}deg) rotate(${tiltState.roll}deg)`;
    };
    renderTilt();
    let settleTween = null;
    const settle = () => {
      settleTween?.kill();
      settleTween = gsap.to(tiltState, {
        x: 0,
        roll: 0,
        duration: 0.24,
        ease: 'power2.out',
        onUpdate: renderTilt,
        onComplete: () => { settleTween = null; },
      });
    };
    settleTilts.push(settle);
    ScrollTrigger.create({
      trigger: entry,
      start: 'top 70%',
      end: 'bottom 30%',
      onToggle: ({ isActive }) => entry.classList.toggle('is-focused', isActive),
      onUpdate: () => {
        const velocity = Math.abs(filteredScrollVelocity) < 12 ? 0 : filteredScrollVelocity;
        const x = gsap.utils.clamp(-1.25, 1.25, -velocity * 0.006);
        const angle = gsap.utils.clamp(-0.35, 0.35, velocity * 0.0015);
        settleTween?.kill();
        settleTween = null;
        tiltState.x = x;
        tiltState.roll = angle;
        renderTilt();
      },
    });
  });
  const settleAllTilts = () => {
    filteredScrollVelocity = 0;
    settleTilts.forEach((settle) => settle());
  };
  ScrollTrigger.addEventListener('scrollEnd', settleAllTilts);

  // เส้นด้ายความทรงจำ: เส้นบางข้างทางเดินที่เติมสีตามการเลื่อน
  const route = screen.querySelector('.hall-route');
  if (route) {
    gsap.fromTo(
      route,
      { '--thread': 0 },
      {
        '--thread': 1,
        ease: 'none',
        scrollTrigger: { trigger: route, start: 'top 70%', end: 'bottom 70%', scrub: true },
      },
    );
  }
  // แสงใต้ประตูบานสุดท้ายสว่างขึ้นเมื่อเลื่อนเข้าใกล้
  const finalDoorEl = screen.querySelector('.finale-door');
  if (finalDoorEl) {
    gsap.fromTo(
      finalDoorEl,
      { '--lit': 0 },
      {
        '--lit': 1,
        ease: 'none',
        scrollTrigger: { trigger: finalDoorEl, start: 'top 95%', end: 'center 55%', scrub: true },
      },
    );
  }

  let resumeFrame = 0;
  ScrollTrigger.refresh();
  if (restorePosition) {
    resumeFrame = requestAnimationFrame(() => {
      resumeCorridor(screen, lenis);
    });
  }

  return () => {
    cancelAnimationFrame(resumeFrame);
    snowCleanup();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    gsap.killTweensOf([
      ...doorEntries,
      ...memoryEntries,
      ...memoryFiles,
      ...memoryImageLayers.flat(),
      ...tiltStates,
      route,
      finalDoorEl,
    ].filter(Boolean));
    ScrollTrigger.removeEventListener('scrollEnd', settleAllTilts);
    gsap.ticker.remove(raf);
    lenis.off('scroll', updateScroll);
    lenis.destroy();
    gsap.ticker.lagSmoothing(500, 33);
  };
}

function hall(restorePosition = false) {
  const fullPhoto = h('img', { class: 'photo-viewer-image', alt: '', decoding: 'async' });
  const progressLabel = story.hall.progressLabel || '';
  const finalProgress = Math.round(state.warmth() * 100);
  const progress = h('p', {
    class: 'hall-progress',
    'aria-label': formatProgress(progressLabel, finalProgress),
    'aria-live': 'off',
  }, formatProgress(progressLabel, finalProgress));
  const lockedStatus = h('p', {
    class: 'locked-hint',
    role: 'status',
    'aria-live': 'polite',
    hidden: true,
  });
  const transientTimers = new Set();
  const shakeTimers = new Map();
  let statusTimer = 0;
  let progressFrame = 0;
  const trackTimeout = (callback, delay) => {
    const timer = window.setTimeout(() => {
      transientTimers.delete(timer);
      callback();
    }, delay);
    transientTimers.add(timer);
    return timer;
  };
  const clearTrackedTimeout = (timer) => {
    if (!timer) return;
    window.clearTimeout(timer);
    transientTimers.delete(timer);
  };
  const showLockedHint = (button) => {
    if (!reduceMotion) {
      const previousTimer = shakeTimers.get(button);
      clearTrackedTimeout(previousTimer);
      button.classList.remove('is-locked-shaking');
      void button.offsetWidth;
      button.classList.add('is-locked-shaking');
      shakeTimers.set(button, trackTimeout(() => {
        button.classList.remove('is-locked-shaking');
        shakeTimers.delete(button);
      }, 360));
    }
    if (!story.hall.lockedHint) return;
    clearTrackedTimeout(statusTimer);
    lockedStatus.hidden = true;
    lockedStatus.textContent = story.hall.lockedHint;
    lockedStatus.hidden = false;
    statusTimer = trackTimeout(() => {
      lockedStatus.hidden = true;
      statusTimer = 0;
    }, 2400);
  };

  const progressStartWarmth = recentlyCompletedWarmth;
  recentlyCompletedWarmth = null;
  if (progressStartWarmth !== null && !reduceMotion) {
    const startValue = Math.round(progressStartWarmth * 100);
    const startTime = performance.now();
    progress.textContent = formatProgress(progressLabel, startValue);
    const updateProgress = (time) => {
      const amount = Math.min(1, (time - startTime) / 1000);
      const eased = 1 - ((1 - amount) ** 3);
      const value = Math.round(startValue + (finalProgress - startValue) * eased);
      progress.textContent = formatProgress(progressLabel, value);
      if (amount < 1) progressFrame = requestAnimationFrame(updateProgress);
      else progressFrame = 0;
    };
    progressFrame = requestAnimationFrame(updateProgress);
  }

  let lastPhotoTrigger = null;
  const photoPanel = h(
    'div',
    { class: 'photo-viewer-panel' },
    h(
      'button',
      { class: 'photo-viewer-close', type: 'button', onclick: () => closePhoto() },
      story.ui?.photoCloseLabel || '',
    ),
    fullPhoto,
  );
  const photoDialog = h(
    'dialog',
    { class: 'photo-viewer', 'aria-label': story.ui?.photoViewerLabel || null },
    photoPanel,
  );
  const nativePhotoDialog = typeof photoDialog.showModal === 'function';
  const closePhoto = () => {
    if (!photoDialog.hasAttribute('open')) return;
    if (nativePhotoDialog && typeof photoDialog.close === 'function') {
      photoDialog.close();
      return;
    }
    photoDialog.removeAttribute('open');
    photoDialog.classList.remove('is-fallback-open');
    photoDialog.dispatchEvent(new Event('close'));
  };
  const openPhoto = (trigger, photo, src) => {
    lastPhotoTrigger = trigger;
    fullPhoto.src = src;
    fullPhoto.alt = photo.alt;
    if (nativePhotoDialog) {
      photoDialog.showModal();
    } else {
      photoDialog.setAttribute('role', 'dialog');
      photoDialog.setAttribute('aria-modal', 'true');
      photoDialog.setAttribute('open', '');
      photoDialog.classList.add('is-fallback-open');
      photoDialog.querySelector('.photo-viewer-close').focus({ preventScroll: true });
    }
    requestAnimationFrame(() => {
      if (photoDialog.hasAttribute('open')) photoDialog.classList.add('is-visible');
    });
  };
  photoDialog.addEventListener('click', (event) => {
    if (event.target === photoDialog || event.target === photoPanel) closePhoto();
  });
  photoDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePhoto();
    }
  });
  photoDialog.addEventListener('close', () => {
    photoDialog.classList.remove('is-visible');
    fullPhoto.removeAttribute('src');
    fullPhoto.alt = '';
    if (lastPhotoTrigger?.isConnected) lastPhotoTrigger.focus({ preventScroll: true });
    lastPhotoTrigger = null;
  });

  const route = h('ol', { class: 'hall-route' });
  doors.forEach((door, index) => {
    route.append(corridorDoor(door, index, showLockedHint));
    const photo = story.photos && story.photos[index];
    if (photo) {
      route.append(
        corridorPhoto(photo, index, door, openPhoto, door.id === recentlyCompletedDoorId),
      );
    }
  });
  recentlyCompletedDoorId = null;

  const screen = h(
    'main',
    { class: 'screen hall-scroll' },
    h(
      'div',
      { class: 'hall-content' },
      h('h1', {}, story.hall.title),
      progress,
      h('p', { class: 'hall-hint muted' }, story.hall.hint),
      route,
      state.allDone() ? finalDoor() : null,
      secretDoor(),
      muteButton(),
    ),
    photoDialog,
    lockedStatus,
  );
  show(screen);
  const shouldRestore = restorePosition || state.opened.length > 0;
  const motionCleanup = setupCorridorMotion(screen, shouldRestore);
  screenCleanup = () => {
    motionCleanup();
    cancelAnimationFrame(progressFrame);
    transientTimers.forEach((timer) => window.clearTimeout(timer));
    transientTimers.clear();
  };
}

function caseFileScreen(restoreScroll = 0) {
  const ui = casePages.ui || {};
  const evidenceById = new Map(evidenceData.map((item) => [item.id, item]));
  const boardGrid = h('div', { class: 'case-board-grid' });
  const pageContainer = h('div', { class: 'case-pages' });
  const evidenceStatus = h('p', {
    class: 'case-evidence-status',
    role: 'status',
    'aria-live': 'polite',
  });
  const board = h(
    'section',
    { class: 'case-board', 'aria-labelledby': 'case-board-heading' },
    h('h2', { id: 'case-board-heading' }, ui.boardTitle),
    boardGrid,
  );
  const intro = h(
    'header',
    { class: 'case-file-header' },
    h('h1', {}, ui.caseTitle),
    h('p', { class: 'muted' }, ui.caseIntro),
  );
  const content = h('div', { class: 'case-file-content' }, intro, board, evidenceStatus, pageContainer);
  const screen = h('main', { class: 'screen case-file' }, content);
  let activeSlotId = null;
  let selectedEvidenceId = null;
  let returnFocus = null;
  let evidenceTimer = 0;
  let resumeFrame = 0;
  let lenis = null;
  let lenisRaf = null;
  const revealTriggers = [];
  const pageStatuses = new Map();
  const snowCanvas = !reduceMotion ? createOptionalCanvas('case-snow') : null;
  const snowAtmosphere = snowCanvas
    ? startAtmosphere(snowCanvas, 'snow', { max: atmosphereLimit(48) })
    : null;
  if (snowCanvas && snowAtmosphere) screen.prepend(snowCanvas);

  const closeButton = h(
    'button',
    { class: 'evidence-drawer-close', type: 'button', onclick: closeDrawer },
    ui.inventoryClose,
  );
  const inventoryTitle = h('h2', { id: 'evidence-drawer-title' }, ui.inventoryTitle);
  const inventoryHint = h('p', { id: 'evidence-drawer-hint', class: 'muted' }, ui.inventoryHint);
  const inventoryList = h('div', { class: 'evidence-inventory-list' });
  const selectionStatus = h('p', { class: 'evidence-selection', 'aria-live': 'polite' });
  const addButton = h('button', {
    class: 'evidence-add',
    type: 'button',
    disabled: true,
    onclick: addSelectedEvidence,
  }, ui.addEvidence);
  const removeButton = h('button', {
    class: 'evidence-remove',
    type: 'button',
    hidden: true,
    onclick: removePlacedEvidence,
  }, ui.removeEvidence);
  const drawer = h(
    'dialog',
    {
      class: 'evidence-drawer',
      'aria-labelledby': 'evidence-drawer-title',
      'aria-describedby': 'evidence-drawer-hint',
    },
    closeButton,
    inventoryTitle,
    inventoryHint,
    inventoryList,
    selectionStatus,
    addButton,
    removeButton,
  );
  screen.append(drawer);

  function showEvidenceStatus(text) {
    evidenceStatus.textContent = text || '';
    window.clearTimeout(evidenceTimer);
    if (text) {
      evidenceTimer = window.setTimeout(() => {
        evidenceStatus.textContent = '';
      }, 2600);
    }
  }

  function completePage(page) {
    const changed = caseProgress.completePage(page.id, page.evidenceIds);
    const status = pageStatuses.get(page.id);
    if (status && caseProgress.hasCompletedPage(page.id)) status.textContent = ui.pageComplete;
    if (changed) {
      showEvidenceStatus(ui.evidenceFound);
      renderBoard();
    }
  }

  function renderBoard() {
    boardGrid.replaceChildren(...boardSlotData.map((slot) => {
      const evidenceId = caseProgress.placementFor(slot.id);
      const item = evidenceById.get(evidenceId);
      const slotButton = h(
        'button',
        {
          class: `case-board-slot${item ? ' has-evidence' : ''}`,
          type: 'button',
          'data-case-slot': slot.id,
          'aria-label': `${slot.title}. ${item ? item.title : ui.slotOpen}`,
          onclick: (event) => openDrawer(slot.id, event.currentTarget),
          ondragover: (event) => event.preventDefault(),
          ondrop: (event) => {
            event.preventDefault();
            const draggedId = event.dataTransfer?.getData('text/plain');
            if (caseProgress.placeEvidence(slot.id, draggedId)) {
              renderBoard();
              showEvidenceStatus(ui.evidencePlaced);
            }
          },
        },
        h('span', { class: 'case-board-slot-title' }, slot.title),
        h('span', { class: 'case-board-slot-prompt' }, item ? item.title : ui.slotEmpty),
        h('span', { class: 'case-board-slot-detail' }, slot.prompt),
      );
      return slotButton;
    }));
  }

  function refreshInventory() {
    const collected = caseProgress.evidenceIdsCollected();
    inventoryList.replaceChildren();
    if (collected.length === 0) {
      inventoryList.append(h('p', { class: 'muted' }, ui.inventoryEmpty));
    }
    collected.forEach((evidenceId) => {
      const item = evidenceById.get(evidenceId);
      if (!item) return;
      const button = h(
        'button',
        {
          class: `evidence-item${selectedEvidenceId === evidenceId ? ' is-selected' : ''}`,
          type: 'button',
          draggable: 'true',
          'aria-pressed': selectedEvidenceId === evidenceId ? 'true' : 'false',
          onclick: () => {
            selectedEvidenceId = evidenceId;
            selectionStatus.textContent = item.title;
            refreshInventory();
          },
          ondragstart: (event) => {
            if (!event.dataTransfer) return;
            event.dataTransfer.setData('text/plain', evidenceId);
            event.dataTransfer.effectAllowed = 'copy';
          },
        },
        h('strong', {}, item.title),
        h('span', {}, item.description),
      );
      inventoryList.append(button);
    });
    const placed = activeSlotId ? caseProgress.placementFor(activeSlotId) : null;
    addButton.disabled = !selectedEvidenceId || !activeSlotId;
    removeButton.hidden = !placed;
    selectionStatus.textContent = selectedEvidenceId
      ? evidenceById.get(selectedEvidenceId)?.title || ''
      : '';
  }

  function openDrawer(slotId, trigger) {
    activeSlotId = slotId;
    selectedEvidenceId = caseProgress.placementFor(slotId);
    returnFocus = trigger;
    refreshInventory();
    if (drawer.open) return;
    try {
      if (wideQuery.matches && typeof drawer.show === 'function') drawer.show();
      else if (typeof drawer.showModal === 'function') drawer.showModal();
      else drawer.setAttribute('open', '');
    } catch {
      drawer.setAttribute('open', '');
    }
    drawer.classList.add('is-open');
    closeButton.focus({ preventScroll: true });
  }

  function closeDrawer() {
    if (drawer.open && typeof drawer.close === 'function') drawer.close();
    else drawer.removeAttribute('open');
    drawer.classList.remove('is-open');
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }

  function addSelectedEvidence() {
    if (!activeSlotId || !selectedEvidenceId) return;
    const slotId = activeSlotId;
    if (!caseProgress.placeEvidence(slotId, selectedEvidenceId)) return;
    renderBoard();
    showEvidenceStatus(ui.evidencePlaced);
    closeDrawer();
    screen.querySelector(`[data-case-slot="${slotId}"]`)?.focus({ preventScroll: true });
  }

  function removePlacedEvidence() {
    if (!activeSlotId || !caseProgress.removeEvidence(activeSlotId)) return;
    selectedEvidenceId = null;
    renderBoard();
    refreshInventory();
    showEvidenceStatus(ui.evidenceRemoved);
  }

  function renderImages(page, figureClass = '') {
    const images = page.images || (page.image ? [page.image] : []);
    return images.map((image) => h(
      'figure',
      { class: `case-page-figure ${figureClass}`.trim() },
      h('img', {
        src: `${import.meta.env.BASE_URL}${image.file}`,
        alt: image.alt || '',
        loading: 'lazy',
        decoding: 'async',
      }),
      image.caption ? h('figcaption', {}, image.caption) : null,
    ));
  }

  function renderReconstruction(page) {
    const config = casePages.reconstruction || {};
    const required = Array.isArray(config.requiredEvidenceIds)
      ? config.requiredEvidenceIds
      : [];
    const ready = required.length > 0 && required.every((id) => caseProgress.hasEvidence(id));
    let order = Array.isArray(config.initialOrder) ? [...config.initialOrder] : [];
    const list = h('ol', { class: 'reconstruction-order', 'aria-label': ui.orderTitle });
    const feedback = h('p', { class: 'reconstruction-feedback', role: 'status', 'aria-live': 'polite' });
    const checkButton = h('button', {
      class: 'case-action',
      type: 'button',
      disabled: !ready,
      onclick: () => {
        if (!Array.isArray(required) || !required.every((id) => caseProgress.hasEvidence(id))) {
          feedback.textContent = ui.orderLocked || '';
          return;
        }
        if (Array.isArray(config.answerOrder) && order.every((id, index) => id === config.answerOrder[index])) {
          completePage(page);
          feedback.textContent = ui.orderCorrect || '';
          finishButton.hidden = false;
        } else {
          feedback.textContent = ui.orderWrong || '';
        }
      },
    }, ui.checkOrder || '');
    const finishButton = h('button', {
      class: 'cta case-finale-link',
      type: 'button',
      hidden: !caseProgress.hasCompletedPage(page.id),
      onclick: () => {
        const scrollTop = window.scrollY;
        go(() => finaleScreen(() => caseFileScreen(scrollTop)));
      },
    }, ui.completionLabel);

    const renderOrder = () => {
      list.replaceChildren(...order.map((evidenceId, index) => {
        const item = evidenceById.get(evidenceId);
        const earlier = h('button', {
          class: 'order-move',
          type: 'button',
          disabled: index === 0,
          'aria-label': ui.moveEarlier,
          onclick: () => {
            if (index === 0) return;
            [order[index - 1], order[index]] = [order[index], order[index - 1]];
            renderOrder();
          },
        }, ui.moveEarlier);
        const later = h('button', {
          class: 'order-move',
          type: 'button',
          disabled: index === order.length - 1,
          'aria-label': ui.moveLater,
          onclick: () => {
            if (index >= order.length - 1) return;
            [order[index + 1], order[index]] = [order[index], order[index + 1]];
            renderOrder();
          },
        }, ui.moveLater);
        return h(
          'li',
          { class: 'reconstruction-item' },
          h('span', { class: 'reconstruction-item-title' }, item?.title || ''),
          h('span', { class: 'reconstruction-controls' }, earlier, later),
        );
      }));
    };
    renderOrder();
    if (!ready) feedback.textContent = ui.orderLocked || '';
    const puzzle = h(
      'div',
      { class: `reconstruction-panel${ready ? '' : ' is-locked'}` },
      h('h3', {}, ui.orderTitle),
      h('p', {}, ui.orderPrompt),
      list,
      checkButton,
      feedback,
      finishButton,
    );
    return puzzle;
  }

  function renderPage(page) {
    const status = h('p', {
      class: 'case-page-status',
      role: 'status',
      'aria-live': 'polite',
    }, caseProgress.hasCompletedPage(page.id) ? ui.pageComplete : '');
    pageStatuses.set(page.id, status);
    const section = h(
      'section',
      {
        class: `case-page case-page-${page.kind} reveal-${page.reveal || 'rise'}`,
        id: `case-page-${page.id}`,
        'data-case-page': page.id,
        'aria-labelledby': `case-page-title-${page.id}`,
      },
      h('header', { class: 'case-page-header' },
        h('h2', { id: `case-page-title-${page.id}` }, page.title),
      ),
      ...(page.description || []).map((text) => h('p', { class: 'case-page-copy' }, text)),
    );

    if (page.images?.length) section.append(...renderImages(page));
    if (page.image) {
      const figure = renderImages(
        page,
        `case-dossier-figure ${caseProgress.hasCompletedPage(page.id) ? 'is-restored' : 'is-obscured'}`,
      )[0];
      section.append(figure);
      const inspect = h('button', {
        class: 'case-action',
        type: 'button',
        disabled: caseProgress.hasCompletedPage(page.id),
        onclick: () => {
          figure.classList.remove('is-obscured');
          figure.classList.add('is-restored');
          completePage(page);
          inspect.textContent = page.inspectDoneLabel || ui.pageComplete || '';
          inspect.disabled = true;
        },
      }, caseProgress.hasCompletedPage(page.id)
        ? page.inspectDoneLabel || ui.pageComplete || ''
        : page.inspectLabel || ui.inspectPhoto || '');
      section.append(inspect);
    }
    if (page.kind === 'memory') {
      const door = doors.find((item) => item.id === page.doorId);
      const unlocked = state.isUnlocked(page.doorId);
      const memoryButton = h('button', {
        class: 'case-action memory-open',
        type: 'button',
        'aria-disabled': unlocked ? 'false' : 'true',
        onclick: () => {
          if (!unlocked) {
            status.textContent = ui.lockedMemory;
            return;
          }
          const scrollTop = window.scrollY;
          go(() => chat(page.doorId, {
            casePage: page,
            returnTo: () => caseFileScreen(scrollTop),
            returnLabel: ui.boardReturn,
          }));
        },
      }, state.isOpened(page.doorId) ? ui.readMemoryAgain : ui.readMemory);
      if (!door) memoryButton.disabled = true;
      section.append(memoryButton);
    }
    if (page.kind === 'reconstruction' && casePages.reconstruction) {
      section.append(renderReconstruction(page));
    }
    section.append(status);
    return section;
  }

  function handlePageVisibility(page, element) {
    element.classList.add('is-revealed');
    if (page.completion === 'scroll') completePage(page);
  }

  drawer.addEventListener('close', () => {
    drawer.classList.remove('is-open');
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
    }
  });

  pageContainer.append(...casePageData.map(renderPage));
  content.append(h('a', { class: 'case-back-to-board', href: '#case-board-heading' }, ui.boardReturn));
  renderBoard();
  show(screen);

  if (!reduceMotion) {
    lenis = new Lenis({ autoRaf: false, smoothWheel: true, syncTouch: true });
    lenisRaf = (time) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);
  }

  casePageData.forEach((page) => {
    const element = screen.querySelector(`[data-case-page="${page.id}"]`);
    if (!element) return;
    const enter = () => handlePageVisibility(page, element);
    if (reduceMotion) {
      ScrollTrigger.create({ trigger: element, start: 'top 78%', once: true, onEnter: enter });
    } else {
      const from = page.reveal === 'drift'
        ? { x: 24, opacity: 0 }
        : page.reveal === 'quiet'
          ? { opacity: 0 }
          : { y: 22, opacity: 0 };
      const tween = gsap.fromTo(element, from, {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 0.72,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 78%', once: true, onEnter: enter },
      });
      revealTriggers.push(tween.scrollTrigger);
    }
  });
  ScrollTrigger.refresh();
  if (restoreScroll > 0) {
    resumeFrame = requestAnimationFrame(() => {
      window.scrollTo({ top: restoreScroll, behavior: 'instant' });
      lenis?.resize();
      ScrollTrigger.refresh();
    });
  }

  screenCleanup = () => {
    window.clearTimeout(evidenceTimer);
    cancelAnimationFrame(resumeFrame);
    revealTriggers.forEach((trigger) => trigger?.kill());
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    if (lenis && lenisRaf) {
      gsap.ticker.remove(lenisRaf);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    }
    stopAtmosphere(snowAtmosphere);
    if (drawer.open && typeof drawer.close === 'function') drawer.close();
  };
}

function muteButton() {
  const labels = story.controls;
  const b = h(
    'button',
    {
      class: 'mute',
      'aria-label': labels.muteLabel,
      onclick: () => {
        b.textContent = audio.toggleMute() ? labels.soundOff : labels.soundOn;
      },
    },
    audio.muted ? labels.soundOff : labels.soundOn,
  );
  return b;
}

// ---------- ฉากประตู: แชท ----------

function redactedNode(text, registerCleanup = () => {}) {
  // แถบกว้างตามความยาวข้อความ (ตัวอักษรไทยกว้างประมาณ 0.6em)
  const chars = Math.max(4, Math.min(text.length, 28));
  const wrapper = h('span', { class: 'redacted-wrap' });
  const el = h(
    'span',
    {
      class: 'redacted',
      role: 'button',
      tabindex: '0',
      'aria-pressed': 'false',
      'aria-label': story.ui?.redactedLabel || null,
    },
  );
  el.style.setProperty('--chars', chars);
  let moved = 0;
  let last = null;
  let timer = 0;
  let revealed = false;
  const clearHoldTimer = () => {
    window.clearTimeout(timer);
    timer = 0;
  };
  registerCleanup(clearHoldTimer);

  const scatterPixels = () => {
    if (reduceMotion) return;
    const count = 18;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const distance = 18 + (i % 4) * 7;
      const pixel = h('span', { class: 'recovery-pixel', 'aria-hidden': 'true' });
      pixel.style.left = `${(i / (count - 1)) * 100}%`;
      pixel.style.top = `${50 + Math.sin(angle) * 18}%`;
      pixel.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      pixel.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      wrapper.append(pixel);
      pixel.addEventListener('animationend', () => pixel.remove(), { once: true });
    }
  };

  const reveal = () => {
    if (revealed) return;
    revealed = true;
    clearHoldTimer();
    scatterPixels();
    el.textContent = text;
    el.classList.add('revealed');
    el.setAttribute('aria-pressed', 'true');
    if (story.ui?.recoveredTextPrefix) {
      el.setAttribute('aria-label', `${story.ui.recoveredTextPrefix} ${text}`);
    } else {
      el.removeAttribute('aria-label');
    }
    el.dispatchEvent(new CustomEvent('recovered', { bubbles: true }));
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    last = { x: e.clientX, y: e.clientY };
    moved = 0;
    clearHoldTimer();
    timer = window.setTimeout(reveal, 600);
  });
  el.addEventListener('pointermove', (e) => {
    if (!last || revealed) return;
    moved += Math.hypot(e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
    if (moved > 70) reveal();
  });
  const cancel = () => { last = null; clearHoldTimer(); };
  el.addEventListener('pointerup', cancel);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); }
  });
  wrapper.append(el);
  return wrapper;
}

function bubble(message, registerCleanup) {
  const body = message.redacted ? redactedNode(message.text, registerCleanup) : message.text;
  return h('div', { class: `msg from-${message.from}` }, body);
}

function chat(doorId, options = {}) {
  const door = doors.find((d) => d.id === doorId);
  const engine = new ChatEngine(door.scene);
  const ambientCanvas = door.scene.ambient && door.scene.ambient !== 'none' && !reduceMotion
    ? createOptionalCanvas('chat-atmosphere')
    : null;
  const log = h('div', { class: 'log', 'aria-live': 'polite' });
  const choices = h('div', { class: 'choices' });
  const tapHint = h('p', { class: 'tap-hint muted' }, story.ui?.chatTapHint || '');
  const screen = h(
    'main',
    { class: 'screen chat' },
    ambientCanvas,
    h('header', {}, h('span', { class: 'door-label' }, door.scene.doorLabel), h('span', { class: 'muted' }, door.scene.title || '')),
    log,
    choices,
    tapHint,
  );
  show(screen);
  const atmosphere = ambientCanvas
    ? startAtmosphere(ambientCanvas, door.scene.ambient, { max: atmosphereLimit(28) })
    : null;

  let typingTimer = 0;
  let typingEvent = null;
  let typingNode = null;
  const recoveredMessages = new Set();
  const redactedCleanups = new Set();
  let recoveredLineShown = false;

  const scrollDown = () => log.lastElementChild && log.lastElementChild.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' });

  const maybeShowRecoveredLine = () => {
    if (recoveredLineShown || !door.scene.recoveredLine || recoveredMessages.size === 0) return;
    if (engine.pending || engine.queue.some((item) => item.from === 'choice')) return;
    const total = engine.redactedCount();
    if (total === 0 || recoveredMessages.size < total) return;
    recoveredLineShown = true;
    log.append(h('div', { class: 'msg from-system recovered-line' }, door.scene.recoveredLine));
    scrollDown();
  };

  const onRecovered = (event) => {
    recoveredMessages.add(event.target);
    safeVibrate(12);
    safeSfx('recover');
    maybeShowRecoveredLine();
  };
  screen.addEventListener('recovered', onRecovered);

  screenCleanup = () => {
    window.clearTimeout(typingTimer);
    typingEvent = null;
    typingNode = null;
    redactedCleanups.forEach((cleanup) => cleanup());
    redactedCleanups.clear();
    screen.removeEventListener('recovered', onRecovered);
    stopAtmosphere(atmosphere);
  };

  function render(ev) {
    if (ev.type === 'message') {
      log.append(bubble(ev.message, (cleanup) => redactedCleanups.add(cleanup)));
      scrollDown();
    } else if (ev.type === 'choice') {
      tapHint.hidden = true;
      choices.replaceChildren(
        ...ev.options.map((o, i) =>
          h('button', {
            class: 'choice',
            onclick: () => {
              choices.replaceChildren();
              const picked = engine.choose(i);
              safeSfx('choice');
              const effect = !reduceMotion && picked.effect ? ` effect-${picked.effect}` : '';
              log.append(h('div', { class: `msg from-her chosen${effect}` }, picked.text));
              tapHint.hidden = false;
              maybeShowRecoveredLine();
              scrollDown();
            },
          }, o.text),
        ),
      );
    } else if (ev.type === 'end') {
      tapHint.hidden = true;
      screen.removeEventListener('click', onTap);
      const previousWarmth = state.warmth();
      const first = state.complete(doorId);
      if (first) {
        recentlyCompletedDoorId = doorId;
        recentlyCompletedWarmth = previousWarmth;
      }
      if (options.casePage) {
        caseProgress.completePage(options.casePage.id, options.casePage.evidenceIds);
      }
      warmUp(); // ห้องอุ่นขึ้นหลังผ่านประตู ให้เห็นค่อยๆ เปลี่ยน
      screen.append(h(
        'button',
        {
          class: 'cta',
          onclick: () => go(() => options.returnTo ? options.returnTo() : hall(true)),
        },
        options.returnLabel || finale.returnLabel || '',
      ));
    }
  }

  function flushTyping() {
    if (!typingEvent) return;
    window.clearTimeout(typingTimer);
    typingNode?.remove();
    const ev = typingEvent;
    typingEvent = null;
    typingNode = null;
    render(ev);
  }

  function advance() {
    if (typingEvent) {
      flushTyping(); // แตะระหว่างรอ = ข้ามไปอ่านเลย
      return;
    }
    const ev = engine.next();
    if (ev.type === 'message' && ev.message.from === 'him' && !reduceMotion && log.children.length > 0) {
      typingEvent = ev;
      typingNode = h(
        'div',
        { class: 'msg from-him typing', 'aria-hidden': 'true' },
        h('span', { class: 'dot' }),
        h('span', { class: 'dot' }),
        h('span', { class: 'dot' }),
      );
      log.append(typingNode);
      scrollDown();
      typingTimer = window.setTimeout(flushTyping, Math.min(900, 380 + ev.message.text.length * 8));
      return;
    }
    render(ev);
  }

  function onTap(e) {
    if (e.target.closest('button, .redacted, .choices')) return;
    advance();
  }
  screen.addEventListener('click', onTap);
  advance(); // แสดงข้อความแรกทันที
}

// ---------- ฉากสุดท้าย: ห้องเงียบและจดหมาย ----------

function finaleScreen(returnTo = () => hall(true)) {
  const contentClass = finale.finalePhoto?.file
    ? 'finale-content'
    : 'finale-content is-photo-less';
  const content = h('div', { class: contentClass });
  const screen = h('main', { class: 'screen finale' }, content);
  show(screen);
  state.markFinaleSeen();
  root.style.setProperty('--w', '1');
  root.style.setProperty('--p', '100%');
  document.documentElement.style.setProperty('--p', '100%');

  let disposed = false;
  let typing = false;
  let typeController = null;
  let scrollFrame = 0;
  let snowCleanup = () => {};
  let snowAtmosphere = null;
  const timers = new Set();
  const frames = new Set();
  const lines = [...finale.letter, finale.signature];

  const later = (callback, delay) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!disposed) callback();
    }, delay);
    timers.add(timer);
    return timer;
  };

  const requestFrame = (callback) => {
    const frame = requestAnimationFrame(() => {
      frames.delete(frame);
      if (!disposed) callback();
    });
    frames.add(frame);
    return frame;
  };

  const scrollLatestLine = (line) => {
    if (!line || scrollFrame) return;
    scrollFrame = requestFrame(() => {
      scrollFrame = 0;
      if (!line.isConnected) return;
      const bottom = line.getBoundingClientRect().bottom;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      if (bottom > viewportHeight - 24) {
        line.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  };

  const showReturnButton = () => {
    const button = h(
      'button',
      { class: 'cta finale-return', onclick: () => go(returnTo) },
      finale.returnLabel || story.hall.title || '',
    );
    content.append(button);
    later(() => {
      button.classList.add('is-visible');
      const bottom = button.getBoundingClientRect().bottom;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      if (bottom > viewportHeight - 24) {
        button.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }, 0);
  };

  const startLetter = () => {
    if (disposed || content.querySelector('.letter')) return;
    const accessibleCopy = h(
      'div',
      { class: 'visually-hidden' },
      ...lines.map((line) => h('p', {}, line)),
    );
    const typedCopy = h('div', { class: 'letter-typed', 'aria-hidden': 'true' });
    const letter = h('section', { class: 'letter', 'aria-label': finale.fileReveal || '' }, accessibleCopy, typedCopy);
    content.append(letter, muteButton());
    typing = true;
    typeController = typeLines(
      typedCopy,
      lines,
      () => {
        typing = false;
        typeController = null;
        later(showReturnButton, 4000);
      },
      {
        pause: 900,
        onUpdate: scrollLatestLine,
        lineClass: (index) => (index === lines.length - 1 ? 'is-signature' : index === lines.length - 2 ? 'is-closing' : ''),
      },
    );
  };

  const onScreenClick = (event) => {
    if (event.target.closest('button')) return;
    if (typing) {
      typeController?.skip();
      return;
    }
    if (reduceMotion || !snowAtmosphere) return;
    const point = event.clientX && event.clientY
      ? { x: event.clientX, y: event.clientY }
      : null;
    try {
      snowAtmosphere.burst(point?.x, point?.y);
    } catch {
      // A failed burst does not affect the letter.
    }
  };
  screen.addEventListener('click', onScreenClick);

  const startPhoto = () => {
    const photo = finale.finalePhoto;
    if (!photo?.file) {
      startLetter();
      return;
    }

    const initialCaption = h(
      'span',
      { class: 'unknown', 'aria-hidden': 'false' },
      photo.initialLabel || photo.alt || '',
    );
    const finalCaption = h(
      'span',
      { class: 'revealed', 'aria-hidden': 'true' },
      finale.fileReveal || '',
    );
    const caption = h(
      'figcaption',
      { class: 'finale-photo-caption', 'aria-live': 'polite' },
      initialCaption,
      finalCaption,
    );
    const image = h('img', {
      class: 'finale-photo',
      src: `${import.meta.env.BASE_URL}${photo.file}`,
      alt: photo.alt || '',
      width: photo.width,
      height: photo.height,
      loading: 'eager',
      decoding: 'async',
    });
    const photoProgress = h('p', {
      class: 'finale-progress',
      'aria-label': formatProgress(story.hall.progressLabel, 100),
      'aria-live': 'off',
    }, '100%');
    const glow = h('div', { class: 'finale-glow', 'aria-hidden': 'true' });
    const figure = h('figure', { class: 'finale-photo-stage' }, glow, image, photoProgress, caption);
    content.append(figure);

    let revealed = false;
    const revealPhoto = () => {
      if (revealed || disposed) return;
      revealed = true;
      requestFrame(() => figure.classList.add('is-visible'));
      if (!reduceMotion) {
        const canvas = createOptionalCanvas('finale-snow');
        const atmosphere = startAtmosphere(canvas, 'snow', { max: atmosphereLimit(48) });
        if (canvas && atmosphere) {
          screen.prepend(canvas);
          snowAtmosphere = atmosphere;
          snowCleanup = () => stopAtmosphere(atmosphere);
        }
      }
      later(() => {
        figure.classList.add('name-revealed');
        initialCaption.setAttribute('aria-hidden', 'true');
        finalCaption.setAttribute('aria-hidden', 'false');
      }, 800);
      later(startLetter, reduceMotion ? 500 : 1400);
    };

    image.addEventListener('load', revealPhoto, { once: true });
    image.addEventListener('error', () => {
      if (revealed || disposed) return;
      revealed = true;
      console.error(`Unable to load finale photo: ${image.src}`);
      figure.remove();
      later(startLetter, 0);
    }, { once: true });

    if (image.complete) {
      if (image.naturalWidth > 0) revealPhoto();
      else {
        revealed = true;
        console.error(`Unable to load finale photo: ${image.src}`);
        figure.remove();
        later(startLetter, 0);
      }
    }
  };

  later(startPhoto, 2500);

  screenCleanup = () => {
    disposed = true;
    timers.forEach((timer) => clearTimeout(timer));
    frames.forEach((frame) => cancelAnimationFrame(frame));
    typeController?.cancel();
    snowCleanup();
    screen.removeEventListener('click', onScreenClick);
  };
}

function secretCodeScreen() {
  let entered = '';
  let wrongTimer = 0;
  const digits = h(
    'div',
    {
      class: 'secret-code-digits',
      'aria-label': secret.ui?.digitsLabel || secret.hint || null,
      'aria-live': 'polite',
    },
  );
  const keypad = h('div', { class: 'secret-keypad', 'aria-label': secret.hint || '' });
  const panel = h('section', { class: 'secret-code-panel' });
  const screen = h(
    'main',
    { class: 'screen secret-code' },
    h('div', { class: 'secret-code-content' }, h('p', { class: 'secret-hint muted' }, secret.hint || ''), digits, panel),
  );
  show(screen);

  const updateDigits = () => {
    digits.replaceChildren();
    for (let index = 0; index < 4; index += 1) {
      digits.append(h('span', { class: 'secret-code-digit' }, entered[index] || ''));
    }
  };
  const clearWithShake = () => {
    panel.classList.remove('is-wrong');
    void panel.offsetWidth;
    panel.classList.add('is-wrong');
    safeVibrate(20);
    entered = '';
    updateDigits();
    wrongTimer = window.setTimeout(() => panel.classList.remove('is-wrong'), 420);
  };
  const pressDigit = (digit) => {
    if (transitioning || entered.length >= 4) return;
    entered += digit;
    updateDigits();
    safeVibrate(8);
    if (entered.length === 4) {
      if (Array.isArray(secret.codes) && secret.codes.includes(entered)) {
        safeSfx('secret');
        go(secretRoomScreen);
      } else {
        clearWithShake();
      }
    }
  };

  for (let row = 1; row <= 9; row += 1) {
    keypad.append(h(
      'button',
      {
        class: 'secret-key',
        type: 'button',
        'aria-label': String(row),
        onclick: () => pressDigit(String(row)),
      },
      String(row),
    ));
  }
  keypad.append(h(
    'button',
    { class: 'secret-key secret-key-zero', type: 'button', 'aria-label': '0', onclick: () => pressDigit('0') },
    '0',
  ));
  panel.append(digits, keypad);

  const onKeyDown = (event) => {
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      pressDigit(event.key);
    }
  };
  window.addEventListener('keydown', onKeyDown);
  screenCleanup = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.clearTimeout(wrongTimer);
  };
  updateDigits();
}

function secretRoomScreen() {
  const content = h('div', { class: 'secret-room-content' });
  const screen = h('main', { class: 'screen secret-room' }, content);
  show(screen);

  let disposed = false;
  let frame = 0;
  let startTime = 0;
  let scatterUntil = 0;
  let reassembleStart = 0;
  let particles = [];
  let letterCanvas = null;
  let nameAction = null;
  let buildTargets = null;
  let resizeHandler = null;
  let lineController = null;

  if (reduceMotion) {
    content.append(h('h1', { class: 'secret-name' }, secret.name || ''));
  } else {
    letterCanvas = createOptionalCanvas('secret-name-canvas');
    if (letterCanvas) {
      nameAction = h(
        'button',
        { class: 'secret-name-action', type: 'button', 'aria-label': secret.name || '' },
        letterCanvas,
      );
      content.append(h('h1', { class: 'visually-hidden' }, secret.name || ''), nameAction);
    } else {
      content.append(h('h1', { class: 'secret-name' }, secret.name || ''));
    }
  }

  const typed = h('div', { class: 'secret-lines', 'aria-live': 'polite' });
  const returnButton = h(
    'button',
    { class: 'cta secret-return', type: 'button', onclick: () => go(() => hall(true)) },
    story.hall.title || '',
  );
  content.append(typed);

  const startLineTyping = () => {
    lineController = typeLines(typed, Array.isArray(secret.lines) ? secret.lines : [], () => {
      content.append(returnButton);
    }, { pause: 900 });
  };

  const showStaticName = () => {
    if (!content.querySelector('.secret-name')) {
      content.prepend(h('h1', { class: 'secret-name' }, secret.name || ''));
    }
    if (letterCanvas) {
      cancelAnimationFrame(frame);
      nameAction?.remove();
      letterCanvas = null;
      nameAction = null;
    }
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  };

  if (!reduceMotion && letterCanvas) {
    let context = null;
    let offscreen = null;
    let offContext = null;
    try {
      context = letterCanvas.getContext('2d', { alpha: true });
      offscreen = document.createElement('canvas');
      offContext = offscreen.getContext('2d', { alpha: true });
    } catch {
      showStaticName();
    }

    if (!context || !offContext) showStaticName();

    buildTargets = () => {
      const width = wideQuery.matches
        ? Math.min(window.innerWidth * 0.92, 2200)
        : Math.min(window.innerWidth - 40, 560);
      const height = wideQuery.matches
        ? Math.min(360, Math.max(220, window.innerHeight * 0.34))
        : Math.min(220, Math.max(160, window.innerHeight * 0.24));
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      letterCanvas.width = Math.round(width * ratio);
      letterCanvas.height = Math.round(height * ratio);
      letterCanvas.style.width = `${width}px`;
      letterCanvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      offscreen.width = Math.ceil(width);
      offscreen.height = Math.ceil(height);
      let fontSize = wideQuery.matches
        ? Math.min(220, Math.max(100, window.innerWidth * 0.09))
        : 96;
      offContext.clearRect(0, 0, width, height);
      offContext.textAlign = 'center';
      offContext.textBaseline = 'middle';
      offContext.fillStyle = '#fff';
      do {
        fontSize -= 2;
        offContext.font = `700 ${fontSize}px "Noto Sans Thai", sans-serif`;
      } while (fontSize > 32 && offContext.measureText(secret.name || '').width > width - 32);
      offContext.fillText(secret.name || '', width / 2, height / 2);

      const pixels = offContext.getImageData(0, 0, Math.ceil(width), Math.ceil(height)).data;
      const candidates = [];
      for (let y = 2; y < height - 2; y += 3) {
        for (let x = 2; x < width - 2; x += 3) {
          if (pixels[(y * Math.ceil(width) + x) * 4 + 3] > 128) candidates.push({ x, y });
        }
      }
      const targetCount = Math.min(220, candidates.length);
      if (!targetCount) throw new Error('Name glyph has no canvas pixels');
      particles = [];
      for (let index = 0; index < targetCount; index += 1) {
        const candidate = candidates[Math.floor((index * candidates.length) / targetCount)];
        const startX = Math.random() * width;
        const startY = Math.random() * height;
        particles.push({
          x: startX,
          y: startY,
          sx: startX,
          sy: startY,
          tx: candidate.x,
          ty: candidate.y,
          vx: 0,
          vy: 0,
        });
      }
      startTime = performance.now();
      reassembleStart = startTime;
      scatterUntil = 0;
    };

    const ease = (value) => 1 - ((1 - value) ** 3);
    const drawName = (time) => {
      if (disposed) return;
      try {
        const width = parseFloat(letterCanvas.style.width);
        const height = parseFloat(letterCanvas.style.height);
        context.clearRect(0, 0, width, height);
        context.fillStyle = getComputedStyle(document.body).color;

        for (const particle of particles) {
          if (particle.sx === 0 && particle.sy === 0) {
            particle.sx = particle.x;
            particle.sy = particle.y;
          }
          if (scatterUntil && time < scatterUntil) {
            particle.vx += (Math.random() - 0.5) * 0.8;
            particle.vy += (Math.random() - 0.5) * 0.8;
            particle.x += particle.vx;
            particle.y += particle.vy;
          } else if (reassembleStart) {
            const progress = Math.min(1, (time - reassembleStart) / 2500);
            const amount = ease(progress);
            particle.x = particle.sx + (particle.tx - particle.sx) * amount;
            particle.y = particle.sy + (particle.ty - particle.sy) * amount;
            if (progress >= 1) reassembleStart = 0;
          } else {
            const progress = Math.min(1, (time - startTime) / 2500);
            const amount = ease(progress);
            particle.x = particle.sx + (particle.tx - particle.sx) * amount;
            particle.y = particle.sy + (particle.ty - particle.sy) * amount;
          }
          context.globalAlpha = 0.35 + 0.2 * Math.min(1, (time - startTime) / 2500);
          context.beginPath();
          context.arc(particle.x, particle.y, 1.25, 0, Math.PI * 2);
          context.fill();
        }
        context.globalAlpha = 1;
        frame = requestAnimationFrame(drawName);
      } catch {
        showStaticName();
      }
    };

    const scatterAndReassemble = () => {
      scatterUntil = performance.now() + 650;
      reassembleStart = scatterUntil;
      for (const particle of particles) {
        particle.sx = particle.x;
        particle.sy = particle.y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        particle.vx = Math.cos(angle) * speed;
        particle.vy = Math.sin(angle) * speed;
      }
    };

    const onNameKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        scatterAndReassemble();
      }
    };
    resizeHandler = () => {
      try {
        buildTargets();
      } catch {
        showStaticName();
      }
    };
    if (letterCanvas) {
      try {
        buildTargets();
      } catch {
        showStaticName();
      }
    }
    if (letterCanvas) {
      nameAction.addEventListener('click', scatterAndReassemble);
      nameAction.addEventListener('keydown', onNameKeyDown);
      frame = requestAnimationFrame(drawName);
      window.addEventListener('resize', resizeHandler, { passive: true });
    }
  }

  startLineTyping();

  screenCleanup = () => {
    disposed = true;
    lineController?.cancel();
    cancelAnimationFrame(frame);
    nameAction?.remove();
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  };
}

boot();
