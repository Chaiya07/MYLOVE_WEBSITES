import { ChatEngine } from '../engine/chat-engine.js';
import { GameState } from '../engine/state.js';
import { audio } from '../engine/audio.js';
import { doors, doorIds, story, finale } from '../data/index.js';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const state = new GameState(doorIds);
const root = document.getElementById('app');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDev = new URLSearchParams(location.search).has('dev');
let screenCleanup = null;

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
  root.style.setProperty('--w', warmth.toFixed(2));
  const photoWarmth = Number(root.style.getPropertyValue('--w'));
  const photoState = photoWarmth < 0.01
    ? { blur: 8, saturation: 0.58, tint: 0.42 }
    : photoWarmth < 0.5
      ? { blur: 5, saturation: 0.72, tint: 0.28 }
      : photoWarmth < 1
        ? { blur: 2, saturation: 0.88, tint: 0.14 }
        : { blur: 0, saturation: 1, tint: 0 };
  root.style.setProperty('--p', `${Math.round(warmth * 100)}%`);
  root.style.setProperty('--photo-blur', `${photoState.blur}px`);
  root.style.setProperty('--photo-saturation', photoState.saturation);
  root.style.setProperty('--photo-tint-opacity', photoState.tint);
  document.documentElement.style.setProperty('--p', `${Math.round(warmth * 100)}%`);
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

function typeLines(container, lines, done) {
  // พิมพ์ทีละบรรทัด ถ้าผู้ใช้ตั้งลดการเคลื่อนไหวก็แสดงทันที
  let i = 0;
  const step = () => {
    if (i >= lines.length) return done && done();
    const p = h('p', { class: 'term-line' });
    container.append(p);
    const text = lines[i++];
    if (reduceMotion) {
      p.textContent = text;
      return step();
    }
    let n = 0;
    const tick = () => {
      p.textContent = text.slice(0, ++n);
      if (n < text.length) setTimeout(tick, 28);
      else setTimeout(step, 350);
    };
    tick();
  };
  step();
}

// ---------- ฉาก 0: บูต ----------

function createBootNoise(terminal) {
  const canvas = h('canvas', {
    class: 'boot-noise',
    width: '128',
    height: '128',
    'aria-hidden': 'true',
  });
  const context = canvas.getContext('2d', { alpha: true });
  let active = false;
  let frame = 0;
  let lastFrame = 0;

  const draw = () => {
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = getComputedStyle(terminal).color;
    const specks = 260 + Math.floor(Math.random() * 100);
    for (let i = 0; i < specks; i += 1) {
      context.globalAlpha = 0.08 + Math.random() * 0.2;
      context.fillRect(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128), 1, 1);
    }
    context.globalAlpha = 1;
  };

  const tick = (time) => {
    if (!active) return;
    if (time - lastFrame >= 1000 / 12) {
      draw();
      lastFrame = time;
    }
    frame = requestAnimationFrame(tick);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (active && !frame) {
      lastFrame = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  return {
    canvas,
    start() {
      draw();
      if (reduceMotion || !context) return;
      active = true;
      document.addEventListener('visibilitychange', onVisibilityChange);
      if (!document.hidden) frame = requestAnimationFrame(tick);
    },
    destroy() {
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}

function boot() {
  const term = h('div', { class: 'terminal', 'aria-live': 'polite' });
  const noise = createBootNoise(term);
  const screen = h('main', { class: 'screen boot' }, noise.canvas, term);
  show(screen);
  noise.start();
  screenCleanup = noise.destroy;
  typeLines(term, story.boot.lines, () => {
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

function corridorPhoto(photo, index) {
  const fileLabel = `unknown_${String(index + 1).padStart(2, '0')}.jpg`;
  return h(
    'li',
    { class: `memory-entry memory-entry-${index + 1}` },
    h(
      'figure',
      { class: 'memory-file' },
      h('figcaption', { class: 'memory-file-name' }, fileLabel),
      h('img', {
        src: `${import.meta.env.BASE_URL}${photo.file}`,
        alt: photo.alt,
        width: photo.width,
        height: photo.height,
        loading: 'lazy',
        decoding: 'async',
      }),
    ),
  );
}

function corridorDoor({ id, scene }, index) {
  const opened = state.isOpened(id);
  const unlocked = state.isUnlocked(id);
  const label = opened || unlocked ? scene.doorLabel : '██/██';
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
      h('span', { class: 'door-label' }, label),
      h('span', { class: 'door-state' }, opened ? 'เปิดแล้ว' : unlocked ? 'เปิดได้' : 'ล็อก'),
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

  const range = { trigger: screen, start: 'top top', end: 'bottom bottom', scrub: true };
  const backdrop = screen.querySelector('.hall-backdrop');
  const dust = screen.querySelector('.hall-dust');
  gsap.to(backdrop, { yPercent: -14, ease: 'none', scrollTrigger: { ...range } });
  gsap.to(dust, { yPercent: 28, ease: 'none', scrollTrigger: { ...range } });

  screen.querySelectorAll('.door-entry, .memory-entry').forEach((entry, index) => {
    const poses = [
      { x: 0, y: 38, scale: 1 },
      { x: -14, y: 0, scale: 0.96 },
      { x: 14, y: 18, scale: 0.94 },
    ];
    const from = poses[index % poses.length];
    gsap.fromTo(
      entry,
      { ...from, opacity: 0 },
      {
        x: 0,
        y: 0,
        scale: 1,
        opacity: 1,
        duration: 0.72,
        ease: 'power2.out',
        scrollTrigger: { trigger: entry, start: 'top 88%', once: true },
      },
    );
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
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    gsap.killTweensOf([backdrop, dust, ...screen.querySelectorAll('.door-entry, .memory-entry')]);
    gsap.ticker.remove(raf);
    lenis.off('scroll', ScrollTrigger.update);
    lenis.destroy();
    gsap.ticker.lagSmoothing(500, 33);
  };
}

function hall(restorePosition = false) {
  const route = h('ol', { class: 'hall-route' });
  doors.forEach((door, index) => {
    route.append(corridorDoor(door, index));
    const photo = story.photos && story.photos[index];
    if (photo) route.append(corridorPhoto(photo, index));
  });

  const screen = h(
    'main',
    { class: 'screen hall-scroll' },
    h('div', { class: 'hall-backdrop', 'aria-hidden': 'true' }),
    h('div', { class: 'hall-dust', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'hall-content' },
      h('h1', {}, story.hall.title),
      h('p', { class: 'hall-hint muted' }, story.hall.hint),
      route,
      state.allDone() ? h('button', { class: 'cta finale-link', onclick: finaleScreen }, 'บานสุดท้าย') : null,
      muteButton(),
    ),
  );
  show(screen);
  const shouldRestore = restorePosition || state.opened.length > 0;
  screenCleanup = setupCorridorMotion(screen, shouldRestore);
}

function muteButton() {
  const b = h(
    'button',
    {
      class: 'mute',
      'aria-label': 'เปิดหรือปิดเสียง',
      onclick: () => {
        b.textContent = audio.toggleMute() ? 'เสียง: ปิด' : 'เสียง: เปิด';
      },
    },
    audio.muted ? 'เสียง: ปิด' : 'เสียง: เปิด',
  );
  return b;
}

// ---------- ฉากประตู: แชท ----------

function redactedNode(text) {
  const mask = '█'.repeat(Math.max(4, Math.min(text.length, 24)));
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
    mask,
  );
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

// ---------- ฉากสุดท้าย (โครง) ----------

function finaleScreen() {
  const paper = h('div', { class: 'letter', 'aria-live': 'polite' });
  const screen = h(
    'main',
    { class: 'screen finale' },
    h('p', { class: 'file-reveal' }, finale.fileReveal),
    paper,
    muteButton(),
  );
  show(screen);
  // TODO P6: หิมะ จังหวะเงียบ และการค้างที่ประโยคสุดท้าย ไม่ fade หาย
  typeLines(paper, [...finale.letter, finale.signature], () => {
    screen.append(h('button', { class: 'cta', onclick: () => hall(true) }, 'กลับสู่ทางเดิน'));
  });
}

boot();
