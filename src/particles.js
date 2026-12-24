import gsap from "gsap";

const clampProgress = (value) => Math.min(1, Math.max(0, value));

export function particleCountForWidth(width) {
  return width <= 767 ? 32 : 64;
}

export function canvasPixelRatio(devicePixelRatio) {
  return Math.min(Math.max(devicePixelRatio || 1, 1), 1.5);
}

export function getParticleMotion(progress) {
  const bubbleMix = clampProgress(progress);
  return {
    bubbleMix,
    verticalDirection: Math.cos(bubbleMix * Math.PI)
  };
}

export function getParticleAppearance(bubbleProgress, petalProgress) {
  const bubbleMix = clampProgress(bubbleProgress);
  const petalMix = clampProgress(petalProgress);
  return {
    snowAlpha: (1 - bubbleMix) * (1 - petalMix),
    bubbleAlpha: bubbleMix * (1 - petalMix),
    petalAlpha: petalMix
  };
}

export function getDeepParticleMotion(bubbleProgress, planktonProgress = 0) {
  const bubbleMix = clampProgress(bubbleProgress);
  const planktonMix = clampProgress(planktonProgress);
  return {
    bubbleMix,
    planktonMix,
    verticalDirection: Math.cos(bubbleMix * Math.PI) * (1 - planktonMix * 0.88)
  };
}

export function getDeepParticleAppearance(
  bubbleProgress,
  petalProgress,
  planktonProgress = 0
) {
  const bubbleMix = clampProgress(bubbleProgress);
  const petalMix = clampProgress(petalProgress);
  const planktonMix = clampProgress(planktonProgress);
  const nightMix = 1 - petalMix;
  const nonPlankton = 1 - planktonMix;
  return {
    snowAlpha: (1 - bubbleMix) * nonPlankton * nightMix,
    bubbleAlpha: bubbleMix * nonPlankton * nightMix,
    planktonAlpha: planktonMix * nightMix,
    petalAlpha: petalMix
  };
}

const snowDepths = [
  { radius: [1, 1.5], speed: [0.3, 0.55], maxDrift: 0.18, sway: 0.12, opacity: 0.44 },
  { radius: [2.5, 3], speed: [0.55, 0.85], maxDrift: 0.32, sway: 0.2, opacity: 0.68 },
  { radius: [4, 4.5], speed: [0.85, 1.25], maxDrift: 0.52, sway: 0.32, opacity: 0.9 }
];

export function createSnowflake(depth, random = Math.random) {
  const layer = snowDepths[depth];
  if (!layer) {
    throw new RangeError("Snowflake depth must be between 0 and 2.");
  }

  return {
    depth,
    snowRadius: layer.radius[0] + random() * (layer.radius[1] - layer.radius[0]),
    speed: layer.speed[0] + random() * (layer.speed[1] - layer.speed[0]),
    horizontalDrift: (random() - 0.5) * layer.maxDrift,
    sway: random() * layer.sway,
    phase: random() * Math.PI * 2,
    opacity: layer.opacity
  };
}

export function createParticleLayer(actorsLayer) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return {
      setProgress() {},
      setPlanktonProgress() {},
      setMeteorActive() {},
      setSuction() {},
      setSunriseProgress() {},
      destroy() {}
    };
  }
  if (!actorsLayer) {
    throw new Error("The particle layer requires a fixed actors container.");
  }

  const canvas = document.createElement("canvas");
  canvas.className = "particle-layer";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("focusable", "false");
  const context = canvas.getContext("2d", { alpha: true });

  if (!context) {
    throw new Error("A 2D canvas context is required for the particle layer.");
  }

  actorsLayer.append(canvas);

  const snowColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--snow-color")
    .trim();
  const bubbleColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--bubble-color")
    .trim();
  const meteorColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--candle-gold")
    .trim();
  const petalColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--sunrise-petal")
    .trim();

  function createGlowSprite(color, size = 32) {
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const sCtx = sprite.getContext("2d");
    if (!sCtx) {
      return null;
    }
    const half = size / 2;
    const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, color);
    grad.addColorStop(0.32, color);
    grad.addColorStop(1, "transparent");
    sCtx.fillStyle = grad;
    sCtx.beginPath();
    sCtx.arc(half, half, half, 0, Math.PI * 2);
    sCtx.fill();
    return sprite;
  }

  const snowSprite = createGlowSprite(snowColor, 16);
  const planktonWarmSprite = createGlowSprite(meteorColor, 24);
  const planktonCoolSprite = createGlowSprite(bubbleColor, 24);
  let width = 0;
  let height = 0;
  let progress = 0;
  let planktonProgress = 0;
  let sunriseProgress = 0;
  let suctionPoint = null;
  let particles = [];
  const meteors = [];
  let meteorActive = false;
  let nextMeteorAt = 0;
  let tickerCallback = null;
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
      particles = Array.from({ length: count }, (_, index) => {
        const depth = Math.floor(Math.random() * snowDepths.length);
        return {
          ...createSnowflake(depth),
          x: Math.random() * width,
          y: Math.random() * height,
          bubbleRadius: 2.5 + Math.random() * 2.5,
          planktonRadius: 0.8 + Math.random() * 1.1,
          planktonWarm: index % 5 === 0
        };
      });
    } else if (previousWidth > 0 && previousHeight > 0) {
      for (const particle of particles) {
        particle.x *= width / previousWidth;
        particle.y *= height / previousHeight;
      }
    }
  }

  function drawMeteors(now) {
    if (!meteorActive) {
      meteors.length = 0;
      nextMeteorAt = 0;
      return;
    }

    if (now >= nextMeteorAt) {
      if (meteors.length < 2) {
        meteors.push({
          x: width * (0.24 + Math.random() * 0.82),
          y: Math.random() * height * 0.44,
          length: 48 + Math.random() * 78,
          duration: 760 + Math.random() * 780,
          startedAt: now
        });
      }
      nextMeteorAt = now + 950 + Math.random() * 1400;
    }

    for (let index = meteors.length - 1; index >= 0; index -= 1) {
      const meteor = meteors[index];
      const progress = (now - meteor.startedAt) / meteor.duration;
      if (progress >= 1) {
        meteors.splice(index, 1);
        continue;
      }

      const travel = meteor.length * progress;
      const headX = meteor.x + travel;
      const headY = meteor.y + travel * 0.62;
      context.beginPath();
      context.moveTo(headX, headY);
      context.lineTo(headX - meteor.length, headY - meteor.length * 0.62);
      context.strokeStyle = meteorColor;
      context.lineWidth = 1.5;
      context.globalAlpha = Math.sin(progress * Math.PI) * 0.84;
      context.stroke();
    }
  }

  function draw() {
    if (destroyed || document.hidden) {
      return;
    }
    const now = performance.now();

    const { bubbleMix, planktonMix, verticalDirection } = getDeepParticleMotion(
      progress,
      planktonProgress
    );
    const appearance = getDeepParticleAppearance(
      bubbleMix,
      sunriseProgress,
      planktonMix
    );
    context.clearRect(0, 0, width, height);

    for (const particle of particles) {
      const baseRadius =
        particle.snowRadius +
        (particle.bubbleRadius - particle.snowRadius) * bubbleMix;
      const radius =
        baseRadius + (particle.planktonRadius - baseRadius) * planktonMix;
      particle.y += particle.speed * verticalDirection;
      particle.x +=
        particle.horizontalDrift +
        Math.sin(now * 0.001 + particle.phase) * particle.sway;
      if (suctionPoint) {
        particle.x += (suctionPoint.x - particle.x) * 0.045;
        particle.y += (suctionPoint.y - particle.y) * 0.045;
      }

      if (verticalDirection > 0 && particle.y > height + radius) {
        particle.y = -radius;
      } else if (verticalDirection < 0 && particle.y < -radius) {
        particle.y = height + radius;
      }
      if (particle.x > width + radius) {
        particle.x = -radius;
      } else if (particle.x < -radius) {
        particle.x = width + radius;
      }

      if (appearance.snowAlpha > 0.005 || appearance.bubbleAlpha > 0.005) {
        if (appearance.snowAlpha > 0.005) {
          context.globalAlpha = particle.opacity * appearance.snowAlpha;
          if (snowSprite) {
            const drawSize = radius * 2.8;
            context.drawImage(
              snowSprite,
              particle.x - drawSize / 2,
              particle.y - drawSize / 2,
              drawSize,
              drawSize
            );
          } else {
            context.beginPath();
            context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
            context.fillStyle = snowColor;
            context.fill();
          }
        }
        if (appearance.bubbleAlpha > 0.005) {
          context.beginPath();
          context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
          context.strokeStyle = bubbleColor;
          context.lineWidth = 1;
          context.globalAlpha = appearance.bubbleAlpha * 0.8;
          context.stroke();
        }
      }

      if (appearance.planktonAlpha > 0.005) {
        const pulse = 0.62 + 0.38 * Math.sin(now * 0.0024 + particle.phase);
        const sprite = particle.planktonWarm ? planktonWarmSprite : planktonCoolSprite;
        context.globalAlpha = appearance.planktonAlpha * pulse * 0.9;
        if (sprite) {
          const drawSize = radius * 6.2;
          context.drawImage(
            sprite,
            particle.x - drawSize / 2,
            particle.y - drawSize / 2,
            drawSize,
            drawSize
          );
        } else {
          context.fillStyle = particle.planktonWarm ? meteorColor : bubbleColor;
          context.beginPath();
          context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
          context.fill();
        }
      }

      if (appearance.petalAlpha > 0.005) {
        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(now * 0.001 + particle.phase);
        context.beginPath();
        context.ellipse(0, 0, radius * 1.7, Math.max(1, radius * 0.68), 0, 0, Math.PI * 2);
        context.fillStyle = petalColor;
        context.globalAlpha = appearance.petalAlpha * particle.opacity;
        context.fill();
        context.restore();
      }
    }

    drawMeteors(now);
    context.globalAlpha = 1;
  }

  function start() {
    if (destroyed || document.hidden || tickerCallback) {
      return;
    }
    tickerCallback = draw;
    gsap.ticker.add(tickerCallback);
  }

  function stop() {
    if (!tickerCallback) {
      return;
    }
    gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      stop();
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
    stop();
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
    setPlanktonProgress(value) {
      planktonProgress = clampProgress(value);
    },
    setMeteorActive(value) {
      if (meteorActive === Boolean(value)) {
        return;
      }
      meteorActive = Boolean(value);
      meteors.length = 0;
      nextMeteorAt = meteorActive ? performance.now() + 300 : 0;
    },
    setSuction(point) {
      if (!point && suctionPoint) {
        particles.forEach((particle) => {
          particle.x = Math.random() * width;
          particle.y = Math.random() * height;
        });
      }
      suctionPoint = point;
    },
    setSunriseProgress(value) {
      sunriseProgress = clampProgress(value);
    },
    setLowQuality(enabled) {
      if (enabled && particles.length > 24) {
        particles = particles.slice(0, Math.max(18, Math.floor(particles.length * 0.55)));
      }
    },
    destroy
  };
}
