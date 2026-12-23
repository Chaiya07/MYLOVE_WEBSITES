const clampProgress = (value) => Math.min(1, Math.max(0, value));

export function particleCountForWidth(width) {
  return width <= 767 ? 32 : 64;
}

export function canvasPixelRatio(devicePixelRatio) {
  return Math.min(Math.max(devicePixelRatio || 1, 1), 2);
}

export function getParticleMotion(progress) {
  const bubbleMix = clampProgress(progress);
  return {
    bubbleMix,
    verticalDirection: Math.cos(bubbleMix * Math.PI)
  };
}

export function createParticleLayer() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { setProgress() {}, destroy() {} };
  }

  const canvas = document.createElement("canvas");
  canvas.className = "particle-layer";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("focusable", "false");
  const context = canvas.getContext("2d", { alpha: true });

  if (!context) {
    throw new Error("A 2D canvas context is required for the particle layer.");
  }

  document.body.append(canvas);

  const snowColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--snow-color")
    .trim();
  const bubbleColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--bubble-color")
    .trim();
  let width = 0;
  let height = 0;
  let progress = 0;
  let particles = [];
  let frameId = null;
  let destroyed = false;

  function resize() {
    const previousWidth = width;
    const previousHeight = height;
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = canvasPixelRatio(window.devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = particleCountForWidth(width);
    if (particles.length !== count) {
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.25 + Math.random() * 0.8,
        snowRadius: 1 + Math.random() * 1.6,
        bubbleRadius: 2.5 + Math.random() * 2.5
      }));
    } else if (previousWidth > 0 && previousHeight > 0) {
      for (const particle of particles) {
        particle.x *= width / previousWidth;
        particle.y *= height / previousHeight;
      }
    }
  }

  function draw() {
    if (destroyed || document.hidden) {
      frameId = null;
      return;
    }

    const { bubbleMix, verticalDirection } = getParticleMotion(progress);
    context.clearRect(0, 0, width, height);

    for (const particle of particles) {
      const radius =
        particle.snowRadius +
        (particle.bubbleRadius - particle.snowRadius) * bubbleMix;
      particle.y += particle.speed * verticalDirection;

      if (verticalDirection > 0 && particle.y > height + radius) {
        particle.y = -radius;
      } else if (verticalDirection < 0 && particle.y < -radius) {
        particle.y = height + radius;
      }

      context.beginPath();
      context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      context.fillStyle = snowColor;
      context.globalAlpha = 1 - bubbleMix;
      context.fill();

      if (bubbleMix > 0) {
        context.strokeStyle = bubbleColor;
        context.lineWidth = 1;
        context.globalAlpha = bubbleMix * 0.8;
        context.stroke();
      }
    }

    context.globalAlpha = 1;
    frameId = window.requestAnimationFrame(draw);
  }

  function start() {
    if (destroyed || document.hidden || frameId !== null) {
      return;
    }
    frameId = window.requestAnimationFrame(draw);
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      return;
    }
    start();
  }

  function handleResize() {
    resize();
  }

  function handleReducedMotionChange(event) {
    if (event.matches) {
      destroy();
    }
  }

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  reducedMotionQuery.addEventListener?.("change", handleReducedMotionChange);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("resize", handleResize, { passive: true });

  function destroy() {
    if (destroyed) {
      return;
    }
    destroyed = true;
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }
    reducedMotionQuery.removeEventListener?.("change", handleReducedMotionChange);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("resize", handleResize);
    canvas.remove();
  }

  resize();
  start();

  return {
    setProgress(value) {
      progress = clampProgress(value);
    },
    destroy
  };
}
