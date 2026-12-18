import { ChatEngine } from '../engine/chat-engine.js';
import { GameState } from '../engine/state.js';
import { audio } from '../engine/audio.js';
import { doors, doorIds, story, finale } from '../data/index.js';
import { createProgressStorage } from './progress-storage.js';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

if (import.meta.env.DEV) import('./dev.css');

const state = new GameState(doorIds, createProgressStorage());
const root = document.getElementById('app');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDev = import.meta.env.DEV && new URLSearchParams(location.search).has('dev');
let screenCleanup = null;
let recentlyCompletedDoorId = null;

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

function applyWarmth() {
  const warmth = state.warmth();
  const percent = `${Math.round(warmth * 100)}%`;
  root.style.setProperty('--w', warmth.toFixed(2));
  root.style.setProperty('--p', percent);
  document.documentElement.style.setProperty('--p', percent);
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
    h('button', { onclick: () => hall(true) }, 'hall'),
    h('button', { onclick: () => { state.unlockAll(); hall(true); } }, 'unlock all'),
    h('button', { onclick: () => { state.reset(); boot(); } }, 'reset'),
    h('button', { onclick: () => finaleScreen() }, 'finale'),
  );
}

function typeLines(container, lines, done, { pause = 350, onUpdate = () => {} } = {}) {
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
    paragraph = h('p', { class: 'type-line' });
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
        paragraph = h('p', { class: 'type-line' });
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
  const lines = h('div', { class: 'boot-lines', 'aria-live': 'polite' });
  const screen = h('main', { class: 'screen boot' }, lines);
  show(screen);
  typeLines(lines, story.boot.lines, () => {
    const btn = h(
      'button',
      {
        class: 'cta',
        onclick: () => {
          audio.start(); // การแตะนี้คือสัญญาณที่เบราว์เซอร์ต้องการ
          hall(false);
        },
      },
      story.boot.startLabel,
    );
    screen.append(btn);
    btn.focus({ preventScroll: true });
  });
}

// ---------- ฉาก 1: ทางเดินประตู ----------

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
      loading: 'lazy',
      decoding: 'async',
    }),
    h('img', {
      class: 'memory-image-sharp',
      src,
      alt: '',
      'aria-hidden': 'true',
      width: photo.width,
      height: photo.height,
      loading: 'lazy',
      decoding: 'async',
    }),
  );
  if (opened && animateReveal) {
    requestAnimationFrame(() => {
      if (image.isConnected) image.classList.add('is-revealed');
    });
  }
  const imageContent = opened
    ? h(
      'button',
      {
        class: 'memory-photo-trigger',
        type: 'button',
        'aria-label': `เปิดภาพเต็ม: ${photo.alt}`,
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

function corridorDoor({ id, scene }, index) {
  const opened = state.isOpened(id);
  const unlocked = state.isUnlocked(id);
  const label = opened || unlocked
    ? h('span', { class: 'door-label' }, scene.doorLabel)
    : h(
      'span',
      { class: 'door-label door-label-hidden', role: 'img', 'aria-label': 'วันที่ถูกปิดบัง' },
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
        disabled: !unlocked,
        onclick: () => chat(id),
      },
      label,
      h('span', { class: 'door-state' }, opened ? 'เปิดแล้ว' : unlocked ? 'เปิดได้' : 'ล็อก'),
      h('span', { class: 'door-knob', 'aria-hidden': 'true' }),
    ),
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
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const doorEntries = [...screen.querySelectorAll('.door-entry')];
  const memoryEntries = [...screen.querySelectorAll('.memory-entry')];
  const memoryFiles = memoryEntries.map((entry) => entry.querySelector('.memory-file'));
  const clearTiltTimers = [];
  const tiltStates = [];
  let snowCleanup = () => {};
  if (!state.allDone()) {
    const snowCanvas = h('canvas', { class: 'corridor-snow', 'aria-hidden': 'true' });
    screen.prepend(snowCanvas);
    snowCleanup = createSnow(snowCanvas, { count: 14, edgesOnly: true });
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
    gsap.fromTo(
      memoryFiles[index],
      { yPercent: 5 },
      {
        yPercent: -5,
        ease: 'none',
        scrollTrigger: { trigger: entry, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
    const card = memoryFiles[index];
    gsap.set(card, { transformPerspective: 900 });
    const tiltState = { x: 0, roll: 0 };
    tiltStates.push(tiltState);
    const setRotationX = gsap.quickSetter(card, 'rotationX');
    const setRotation = gsap.quickSetter(card, 'rotation');
    const renderTilt = () => {
      setRotationX(tiltState.x);
      setRotation(tiltState.roll);
    };
    const tilt = gsap.quickTo(tiltState, 'x', {
      duration: 0.3,
      ease: 'power2.out',
      onUpdate: renderTilt,
    });
    const roll = gsap.quickTo(tiltState, 'roll', {
      duration: 0.34,
      ease: 'power2.out',
      onUpdate: renderTilt,
    });
    let settleTimer = 0;
    const scheduleSettle = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        tilt(0);
        roll(0);
      }, 120);
    };
    clearTiltTimers.push(() => window.clearTimeout(settleTimer));
    ScrollTrigger.create({
      trigger: entry,
      start: 'top 70%',
      end: 'bottom 30%',
      onToggle: ({ isActive }) => entry.classList.toggle('is-focused', isActive),
      onUpdate: (trigger) => {
        const velocity = trigger.getVelocity();
        tilt(gsap.utils.clamp(-2, 2, -velocity * 0.0025));
        roll(gsap.utils.clamp(-0.65, 0.65, velocity * 0.00035));
        scheduleSettle();
      },
      onLeave: scheduleSettle,
      onLeaveBack: scheduleSettle,
    });
  });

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
    gsap.killTweensOf([...doorEntries, ...memoryEntries, ...memoryFiles, ...tiltStates]);
    clearTiltTimers.forEach((clearTimer) => clearTimer());
    gsap.ticker.remove(raf);
    lenis.off('scroll', ScrollTrigger.update);
    lenis.destroy();
    gsap.ticker.lagSmoothing(500, 33);
  };
}

function hall(restorePosition = false) {
  const fullPhoto = h('img', { class: 'photo-viewer-image', alt: '', decoding: 'async' });
  let lastPhotoTrigger = null;
  const photoPanel = h(
    'div',
    { class: 'photo-viewer-panel' },
    h('button', { class: 'photo-viewer-close', type: 'button', onclick: () => photoDialog.close() }, 'ปิด'),
    fullPhoto,
  );
  const photoDialog = h(
    'dialog',
    { class: 'photo-viewer', 'aria-label': 'ภาพความทรงจำ' },
    photoPanel,
  );
  const openPhoto = (trigger, photo, src) => {
    lastPhotoTrigger = trigger;
    fullPhoto.src = src;
    fullPhoto.alt = photo.alt;
    photoDialog.showModal();
    requestAnimationFrame(() => {
      if (photoDialog.open) photoDialog.classList.add('is-visible');
    });
  };
  photoDialog.addEventListener('click', (event) => {
    if (event.target === photoDialog || event.target === photoPanel) photoDialog.close();
  });
  photoDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      photoDialog.close();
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
    route.append(corridorDoor(door, index));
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
      h('p', { class: 'hall-hint muted' }, story.hall.hint),
      route,
      state.allDone() ? h('button', { class: 'cta finale-link', onclick: finaleScreen }, 'บานสุดท้าย') : null,
      muteButton(),
    ),
    photoDialog,
  );
  show(screen);
  const shouldRestore = restorePosition || state.opened.length > 0;
  screenCleanup = setupCorridorMotion(screen, shouldRestore);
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

function redactedNode(text) {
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
      'aria-label': 'ข้อความที่ถูกลบ แตะค้างเพื่อกู้',
    },
  );
  el.style.setProperty('--chars', chars);
  let moved = 0;
  let last = null;
  let timer = null;
  let revealed = false;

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
      setTimeout(() => pixel.remove(), 750);
    }
  };

  const reveal = () => {
    if (revealed) return;
    revealed = true;
    clearTimeout(timer);
    scatterPixels();
    el.textContent = text;
    el.classList.add('revealed');
    el.setAttribute('aria-pressed', 'true');
    el.setAttribute('aria-label', `ข้อความที่กู้คืนแล้ว: ${text}`);
    el.dispatchEvent(new CustomEvent('recovered', { bubbles: true }));
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    last = { x: e.clientX, y: e.clientY };
    moved = 0;
    timer = setTimeout(reveal, 600);
  });
  el.addEventListener('pointermove', (e) => {
    if (!last || revealed) return;
    moved += Math.hypot(e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
    if (moved > 70) reveal();
  });
  const cancel = () => { last = null; clearTimeout(timer); };
  el.addEventListener('pointerup', cancel);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); }
  });
  wrapper.append(el);
  return wrapper;
}

function bubble(message) {
  const body = message.redacted ? redactedNode(message.text) : message.text;
  return h('div', { class: `msg from-${message.from}` }, body);
}

function chat(doorId) {
  const door = doors.find((d) => d.id === doorId);
  const engine = new ChatEngine(door.scene);
  const log = h('div', { class: 'log', 'aria-live': 'polite' });
  const choices = h('div', { class: 'choices' });
  const tapHint = h('p', { class: 'tap-hint muted' }, 'แตะเพื่ออ่านต่อ');
  const screen = h(
    'main',
    { class: 'screen chat' },
    h('header', {}, h('span', { class: 'door-label' }, door.scene.doorLabel), h('span', { class: 'muted' }, door.scene.title || '')),
    log,
    choices,
    tapHint,
  );
  show(screen);

  const scrollDown = () => log.lastElementChild && log.lastElementChild.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' });

  function advance() {
    const ev = engine.next();
    if (ev.type === 'message') {
      log.append(bubble(ev.message));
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
              log.append(h('div', { class: 'msg from-her chosen' }, picked.text));
              tapHint.hidden = false;
              scrollDown();
            },
          }, o.text),
        ),
      );
    } else if (ev.type === 'end') {
      tapHint.hidden = true;
      screen.removeEventListener('click', onTap);
      const first = state.complete(doorId);
      if (first) recentlyCompletedDoorId = doorId;
      applyWarmth(); // ห้องอุ่นขึ้นหลังผ่านประตู
      screen.append(h('button', { class: 'cta', onclick: () => hall(true) }, first ? 'กลับสู่ทางเดิน' : 'กลับ'));
    }
  }

  function onTap(e) {
    if (e.target.closest('button, .redacted, .choices')) return;
    advance();
  }
  screen.addEventListener('click', onTap);
  advance(); // แสดงข้อความแรกทันที
}

function createSnow(canvas, { count = 48, edgesOnly = false } = {}) {
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) {
    console.error('Unable to create the snow canvas context.');
    return () => {};
  }

  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let active = false;
  const randomX = () => {
    const currentWidth = width || window.innerWidth;
    if (!edgesOnly) return Math.random() * currentWidth;
    const edgeWidth = Math.min(22, currentWidth * 0.06);
    return Math.random() < 0.5
      ? Math.random() * edgeWidth
      : currentWidth - Math.random() * edgeWidth;
  };
  const flakes = Array.from({ length: count }, () => ({
    x: randomX(),
    y: Math.random() * window.innerHeight,
    size: 1 + Math.random() * 2,
    speed: 4 + Math.random() * 4,
  }));

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = (time) => {
    if (!active) return;
    const delta = lastFrame ? Math.min((time - lastFrame) / 1000, 0.1) : 0;
    lastFrame = time;
    context.clearRect(0, 0, width, height);
    context.fillStyle = getComputedStyle(document.body).color;
    context.globalAlpha = 0.4;
    for (const flake of flakes) {
      flake.y += flake.speed * delta;
      if (flake.y > height) {
        flake.y = -flake.size;
        flake.x = randomX();
      }
      context.fillRect(flake.x, flake.y, flake.size, flake.size);
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    } else if (!active) {
      active = true;
      frame = requestAnimationFrame(draw);
    }
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!document.hidden) {
    active = true;
    frame = requestAnimationFrame(draw);
  }

  return () => {
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    canvas.remove();
  };
}

// ---------- ฉากสุดท้าย: ห้องเงียบและจดหมาย ----------

function finaleScreen() {
  const content = h('div', { class: 'finale-content' });
  const screen = h('main', { class: 'screen finale' }, content);
  show(screen);
  root.style.setProperty('--w', '1');
  root.style.setProperty('--p', '100%');
  document.documentElement.style.setProperty('--p', '100%');

  let disposed = false;
  let typing = false;
  let typeController = null;
  let scrollFrame = 0;
  let snowCleanup = () => {};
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
      { class: 'cta finale-return', onclick: () => hall(true) },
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
      },
    );
  };

  const onScreenClick = (event) => {
    if (typing && !event.target.closest('button')) typeController?.skip();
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
    const figure = h('figure', { class: 'finale-photo-stage' }, image, caption);
    content.append(figure);

    let revealed = false;
    const revealPhoto = () => {
      if (revealed || disposed) return;
      revealed = true;
      requestFrame(() => figure.classList.add('is-visible'));
      if (!reduceMotion) {
        const canvas = h('canvas', { class: 'finale-snow', 'aria-hidden': 'true' });
        screen.prepend(canvas);
        snowCleanup = createSnow(canvas);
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

boot();
