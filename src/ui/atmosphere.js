const PRESETS = new Set(['stars', 'fireflies', 'rain', 'snow', 'none']);
const MIN_PARTICLES = 8;
const MAX_MOBILE_PARTICLES = 48;
const MAX_WIDE_PARTICLES = 80;

export function getAllowedParticleCount(max, isWide = false) {
  const viewportLimit = isWide ? MAX_WIDE_PARTICLES : MAX_MOBILE_PARTICLES;
  const requested = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : viewportLimit;
  return Math.min(requested, viewportLimit);
}

export function reduceParticleCount(count) {
  const current = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return Math.max(MIN_PARTICLES, Math.floor(current / 2));
}

function inactiveAtmosphere(canvas) {
  return {
    start() {},
    stop() {},
    setIntensity() {},
    burst() {},
    destroy() {
      canvas?.remove();
    },
  };
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function mediaMatches(query) {
  try {
    if (typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(query)?.matches === true;
  } catch {
    return false;
  }
}

function reduceMotionActive() {
  return mediaMatches('(prefers-reduced-motion: reduce)');
}

export function createAtmosphere(canvas, preset, { max, edgesOnly = false } = {}) {
  if (!PRESETS.has(preset)) throw new RangeError(`Unknown atmosphere preset: ${preset}`);
  if (preset === 'none' || reduceMotionActive()) {
    canvas?.remove();
    return inactiveAtmosphere(null);
  }
  if (!canvas) throw new TypeError('An atmosphere canvas is required.');

  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) {
    throw new Error('Unable to create the atmosphere canvas context.');
  }

  const isWide = mediaMatches('(min-width: 900px)');
  const allowedCount = getAllowedParticleCount(max, isWide);
  let particleLimit = allowedCount;
  let intensity = 1;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let frame = 0;
  let lastFrame = 0;
  let requested = false;
  let active = false;
  let frameTimes = [];
  let lastReduction = -Infinity;
  let ink = getComputedStyle(document.body).color;
  const burstParticles = [];

  const randomX = () => {
    if (!edgesOnly || preset !== 'snow') return Math.random() * width;
    const edgeWidth = Math.min(22, width * 0.06);
    return Math.random() < 0.5
      ? Math.random() * edgeWidth
      : width - Math.random() * edgeWidth;
  };

  const createParticle = () => ({
    x: randomX(),
    y: Math.random() * height,
    size: preset === 'snow'
      ? randomBetween(1, 3)
      : preset === 'rain'
        ? randomBetween(0.5, 1.2)
        : randomBetween(0.7, 1.8),
    alpha: preset === 'snow'
      ? randomBetween(0.25, 0.55)
      : randomBetween(0.2, 0.55),
    phase: Math.random() * Math.PI * 2,
    phaseY: Math.random() * Math.PI * 2,
    speed: preset === 'snow' ? randomBetween(4, 8) : randomBetween(140, 220),
    sway: edgesOnly ? 0 : randomBetween(3, 9),
  });
  const particles = Array.from({ length: allowedCount }, createParticle);

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink = getComputedStyle(document.body).color;
  };

  const pauseFrame = () => {
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    frameTimes = [];
  };

  const draw = (time) => {
    if (!active) return;
    if (lastFrame) {
      frameTimes.push(time - lastFrame);
      if (frameTimes.length > 60) frameTimes.shift();
      const average = frameTimes.length === 60
        ? frameTimes.reduce((sum, duration) => sum + duration, 0) / frameTimes.length
        : 0;
      if (average > 28 && particleLimit > MIN_PARTICLES && time - lastReduction >= 2000) {
        particleLimit = reduceParticleCount(particleLimit);
        lastReduction = time;
      }
    }

    const delta = lastFrame ? Math.min((time - lastFrame) / 1000, 0.1) : 0;
    lastFrame = time;
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.strokeStyle = ink;
    for (let index = burstParticles.length - 1; index >= 0; index -= 1) {
      const particle = burstParticles[index];
      particle.age += delta;
      particle.vy += 260 * delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      context.globalAlpha = particle.alpha;
      context.fillRect(particle.x, particle.y, particle.size, particle.size);
      if (particle.y > height + 8 || particle.age > 3.5) burstParticles.splice(index, 1);
    }
    const burstCount = burstParticles.length;
    const normalLimit = Math.max(
      8,
      Math.min(particleLimit, allowedCount - burstCount),
    );
    const visibleCount = Math.min(normalLimit, Math.floor(allowedCount * intensity));

    for (let index = 0; index < visibleCount; index += 1) {
      const particle = particles[index];
      context.globalAlpha = particle.alpha;

      if (preset === 'stars') {
        context.beginPath();
        context.arc(
          particle.x,
          particle.y,
          particle.size,
          0,
          Math.PI * 2,
        );
        context.globalAlpha = Math.max(
          0.2,
          Math.min(0.55, context.globalAlpha * (0.62 + 0.38 * Math.sin(time / 4200 + particle.phase))),
        );
        context.fill();
      } else if (preset === 'fireflies') {
        const x = particle.x + Math.sin(time / 3600 + particle.phase) * particle.sway;
        const y = particle.y + Math.sin(time / 4700 + particle.phaseY) * particle.sway;
        context.beginPath();
        context.arc(x, y, particle.size, 0, Math.PI * 2);
        context.fill();
      } else if (preset === 'rain') {
        particle.y += particle.speed * delta;
        particle.x -= particle.speed * 0.22 * delta;
        if (particle.y > height) {
          particle.y = -10;
          particle.x = Math.random() * width;
        }
        context.lineWidth = particle.size;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(particle.x - 4, particle.y + 10);
        context.stroke();
      } else {
        particle.y += particle.speed * delta;
        particle.x += Math.sin(time / 1800 + particle.phase) * particle.sway * delta;
        if (particle.y > height) {
          particle.y = -particle.size;
          particle.x = randomX();
        }
        context.fillRect(particle.x, particle.y, particle.size, particle.size);
      }
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  const runFrame = () => {
    if (active || !requested || document.hidden) return;
    active = true;
    frame = requestAnimationFrame(draw);
  };

  const onVisibilityChange = () => {
    if (document.hidden) pauseFrame();
    else runFrame();
  };

  const start = () => {
    requested = true;
    runFrame();
  };
  const stop = () => {
    requested = false;
    pauseFrame();
  };
  const setIntensity = (value) => {
    if (!Number.isFinite(value)) throw new TypeError('Atmosphere intensity must be a finite number.');
    intensity = Math.max(0, Math.min(1, value));
  };
  const burst = (x, y) => {
    if (preset !== 'snow' || reduceMotionActive()) return;
    const burstCount = 10 + Math.floor(Math.random() * 5);
    for (let index = 0; index < burstCount; index += 1) {
      if (burstParticles.length >= 14) burstParticles.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = randomBetween(90, 170);
      burstParticles.push({
        x: Number.isFinite(x) ? x : width / 2,
        y: Number.isFinite(y) ? y : height / 2,
        vx: Math.cos(angle) * speed,
        vy: -randomBetween(130, 230),
        size: randomBetween(1, 3),
        alpha: randomBetween(0.25, 0.55),
        age: 0,
      });
    }
  };
  const destroy = () => {
    stop();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    canvas.width = 0;
    canvas.height = 0;
    canvas.remove();
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  return { start, stop, setIntensity, burst, destroy };
}
