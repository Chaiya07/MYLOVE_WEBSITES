import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const svgNamespace = "http://www.w3.org/2000/svg";

function svgNode(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function createSvg(className, viewBox) {
  const svg = svgNode("svg", {
    viewBox,
    preserveAspectRatio: "xMidYMid meet"
  });
  svg.classList.add(...className.split(/\s+/).filter(Boolean));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  return svg;
}

export function getOceanCreatureCounts(isMobile) {
  const scale = isMobile ? 0.5 : 1;
  return {
    diveFish: Math.max(2, Math.round(6 * scale)),
    memoriesFish: Math.max(2, Math.round(4 * scale)),
    stormFish: Math.max(1, Math.round(2 * scale)),
    likesFish: Math.max(1, Math.round(2 * scale)),
    schools: Math.max(1, Math.round(2 * scale)),
    schoolSize: isMobile ? 5 : 8,
    seaweed: Math.max(3, Math.round(6 * scale)),
    bubbleColumns: Math.max(2, Math.round(4 * scale)),
    bubblesPerColumn: isMobile ? 4 : 6,
    caustics: Math.max(2, Math.round(4 * scale))
  };
}

function createFishSvg({ variant = "reef", direction = 1, depth = "near" }) {
  const svg = createSvg(
    `ocean-fish ocean-fish--${variant} ocean-fish--${depth} ocean-fish--${direction > 0 ? "ltr" : "rtl"}`,
    "0 0 120 60"
  );
  const tail = svgNode("g", { class: "ocean-fish__tail" });
  const body = svgNode("g", { class: "ocean-fish__body" });

  if (variant === "angelfish") {
    tail.append(
      svgNode("path", {
        d: "M34 30 L8 14 Q18 30 8 46 Z",
        fill: "currentColor",
        opacity: "0.78"
      })
    );
    body.append(
      svgNode("path", {
        d: "M30 30 Q54 4 86 24 Q102 30 108 30 Q102 30 86 36 Q54 56 30 30 Z",
        fill: "currentColor"
      }),
      svgNode("path", {
        d: "M58 14 Q70 2 76 18 M58 46 Q70 58 76 42",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "3",
        "stroke-linecap": "round",
        opacity: "0.65"
      }),
      svgNode("circle", { cx: "88", cy: "26", r: "2.6", fill: "var(--deep-sea)" })
    );
  } else if (variant === "slim") {
    tail.append(
      svgNode("path", {
        d: "M28 30 L6 20 Q15 30 6 40 Z",
        fill: "currentColor",
        opacity: "0.76"
      })
    );
    body.append(
      svgNode("path", {
        d: "M24 30 Q56 14 96 26 L112 30 L96 34 Q56 46 24 30 Z",
        fill: "currentColor"
      }),
      svgNode("path", {
        d: "M52 21 L66 14 L68 23 Z",
        fill: "currentColor",
        opacity: "0.72"
      }),
      svgNode("circle", { cx: "94", cy: "28", r: "2.2", fill: "var(--deep-sea)" })
    );
  } else {
    tail.append(
      svgNode("path", {
        d: "M32 30 L10 16 Q19 30 10 44 Z",
        fill: "currentColor",
        opacity: "0.8"
      })
    );
    body.append(
      svgNode("path", {
        d: "M28 30 Q52 10 88 22 Q104 28 108 30 Q104 32 88 38 Q52 50 28 30 Z",
        fill: "currentColor"
      }),
      svgNode("path", {
        d: "M56 18 Q68 8 78 20 Z",
        fill: "currentColor",
        opacity: "0.7"
      }),
      svgNode("path", {
        d: "M64 36 Q72 44 76 34",
        fill: "none",
        stroke: "var(--paper)",
        "stroke-opacity": "0.28",
        "stroke-width": "2"
      }),
      svgNode("circle", { cx: "88", cy: "26", r: "2.6", fill: "var(--deep-sea)" })
    );
  }

  svg.append(tail, body);
  return { svg, tail };
}

function createWhaleSvg() {
  const svg = createSvg("ocean-whale", "0 0 420 150");
  const tail = svgNode("g", { class: "ocean-whale__tail" });
  tail.append(
    svgNode("path", {
      d: "M320 74 Q368 62 406 32 Q388 68 382 76 Q388 84 404 114 Q364 88 320 82 Z",
      fill: "currentColor"
    })
  );
  const body = svgNode("path", {
    d: "M18 82 Q24 44 96 36 Q190 26 286 58 Q318 68 332 76 Q312 88 264 96 Q178 112 96 108 Q46 106 18 82 Z",
    fill: "currentColor"
  });
  const belly = svgNode("path", {
    d: "M30 88 Q96 102 184 96 Q128 110 56 104 Q38 100 30 88 Z",
    fill: "var(--jelly-glow)",
    opacity: "0.14"
  });
  const fin = svgNode("path", {
    d: "M118 92 Q132 124 166 132 Q146 112 142 90 Z",
    fill: "currentColor"
  });
  const eye = svgNode("circle", {
    cx: "66",
    cy: "76",
    r: "2.8",
    fill: "var(--jelly-glow)",
    opacity: "0.55"
  });
  svg.append(tail, body, belly, fin, eye);
  return { svg, tail };
}

function createTurtleSvg() {
  const svg = createSvg("ocean-turtle", "0 0 180 110");
  const frontFlipper = svgNode("path", {
    class: "ocean-turtle__flipper",
    d: "M88 58 Q106 86 72 98 Q62 84 74 56 Z",
    fill: "currentColor",
    opacity: "0.86"
  });
  const backFlipper = svgNode("path", {
    d: "M36 62 Q18 76 14 66 Q24 54 42 52 Z",
    fill: "currentColor",
    opacity: "0.72"
  });
  const head = svgNode("path", {
    d: "M122 44 Q146 32 162 44 Q158 56 142 58 Q128 58 122 52 Z",
    fill: "currentColor"
  });
  const shell = svgNode("path", {
    d: "M34 56 Q52 20 96 22 Q128 24 134 50 Q120 66 82 68 Q46 68 34 56 Z",
    fill: "currentColor"
  });
  const ridge = svgNode("path", {
    d: "M52 46 Q82 32 118 42",
    fill: "none",
    stroke: "var(--jelly-glow)",
    "stroke-opacity": "0.28",
    "stroke-width": "3",
    "stroke-linecap": "round"
  });
  const eye = svgNode("circle", {
    cx: "149",
    cy: "45",
    r: "2.2",
    fill: "var(--deep-sea)"
  });
  svg.append(backFlipper, head, shell, ridge, frontFlipper, eye);
  return { svg, frontFlipper };
}

function createFishSchoolSvg(count, direction = 1) {
  const svg = createSvg(
    `ocean-school ocean-school--${direction > 0 ? "ltr" : "rtl"}`,
    "0 0 260 120"
  );
  const offsets = [
    [32, 54, 1],
    [62, 34, 0.85],
    [68, 72, 0.9],
    [104, 48, 1.05],
    [118, 84, 0.78],
    [152, 30, 0.82],
    [160, 62, 0.95],
    [206, 52, 0.88]
  ];
  for (let index = 0; index < Math.min(count, offsets.length); index += 1) {
    const [x, y, scale] = offsets[index];
    const fish = svgNode("g", {
      transform: `translate(${x} ${y}) scale(${scale})`
    });
    fish.append(
      svgNode("path", {
        d: "M0 0 Q10 -6 22 0 Q10 6 0 0 M0 0 L-8 -4 L-6 0 L-8 4 Z",
        fill: "currentColor",
        opacity: (0.42 + (index % 3) * 0.14).toFixed(2)
      })
    );
    svg.append(fish);
  }
  return svg;
}

function createCoralReefSvg(side) {
  const isLeft = side === "left";
  const svg = createSvg(
    `ocean-coral ocean-coral--${side}`,
    "0 0 320 180"
  );
  const transform = isLeft ? "" : "translate(320 0) scale(-1 1)";
  const group = svgNode("g", transform ? { transform } : {});
  group.append(
    svgNode("path", {
      d: "M0 180 V120 Q36 96 70 118 Q108 82 146 116 Q188 102 222 132 Q262 126 300 180 Z",
      fill: "var(--ocean-near)",
      opacity: "0.94"
    }),
    svgNode("path", {
      d: "M44 128 Q30 78 14 54 M44 128 Q48 72 64 46 M44 128 Q72 86 92 66 M36 94 Q20 82 8 88 M56 90 Q74 72 86 78",
      fill: "none",
      stroke: "var(--berry)",
      "stroke-width": "7",
      "stroke-linecap": "round",
      opacity: "0.52"
    }),
    svgNode("path", {
      d: "M128 136 Q116 98 108 78 M128 136 Q134 90 144 68 M128 136 Q152 104 166 90",
      fill: "none",
      stroke: "var(--candle-gold)",
      "stroke-width": "6",
      "stroke-linecap": "round",
      opacity: "0.42"
    }),
    svgNode("path", {
      d: "M172 152 Q188 122 214 128 Q232 132 238 156 Z",
      fill: "var(--ocean-mid)",
      opacity: "0.85"
    })
  );
  svg.append(group);
  return svg;
}

function createSeaweedSvg(variant = 0) {
  const paths = [
    "M20 220 Q6 176 24 134 Q38 92 14 48 Q8 28 20 8",
    "M20 220 Q34 180 16 140 Q2 96 26 52 Q34 32 18 12",
    "M20 220 Q10 168 30 120 Q42 78 18 32"
  ];
  const svg = createSvg("ocean-seaweed", "0 0 40 220");
  svg.append(
    svgNode("path", {
      d: paths[variant % paths.length],
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "7",
      "stroke-linecap": "round"
    })
  );
  return svg;
}

function createWavySurfaceSvg() {
  const svg = createSvg("ocean-surface", "0 0 1440 120");
  svg.setAttribute("preserveAspectRatio", "none");
  const defs = svgNode("defs");
  const grad = svgNode("linearGradient", {
    id: "ocean-surface-fade",
    x1: "0%",
    y1: "0%",
    x2: "0%",
    y2: "100%"
  });
  grad.append(
    svgNode("stop", { offset: "0%", "stop-color": "var(--jelly-glow)", "stop-opacity": "0.34" }),
    svgNode("stop", { offset: "55%", "stop-color": "var(--ocean-light)", "stop-opacity": "0.18" }),
    svgNode("stop", { offset: "100%", "stop-color": "var(--ocean-light)", "stop-opacity": "0" })
  );
  defs.append(grad);
  svg.append(
    defs,
    svgNode("path", {
      class: "ocean-surface__band",
      d: "M-40 36 Q140 8 320 36 T680 34 T1040 38 T1480 28 V120 H-40 Z",
      fill: "url(#ocean-surface-fade)"
    }),
    svgNode("path", {
      class: "ocean-surface__crest",
      d: "M-40 36 Q140 8 320 36 T680 34 T1040 38 T1480 28",
      fill: "none",
      stroke: "var(--jelly-glow)",
      "stroke-opacity": "0.42",
      "stroke-width": "2.5"
    })
  );
  return svg;
}

function createBubbleColumnElement(xPercent, bubbleCount, index) {
  const column = document.createElement("div");
  column.className = "ocean-bubble-column";
  column.style.left = `${xPercent}%`;
  const bubbles = [];
  for (let i = 0; i < bubbleCount; i += 1) {
    const bubble = document.createElement("span");
    bubble.className = "ocean-bubble";
    const size = 4 + ((i + index) % 4) * 2.5;
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${((i % 3) - 1) * 10}px`;
    bubble.style.opacity = `${0.25 + (i % 3) * 0.16}`;
    column.append(bubble);
    bubbles.push(bubble);
  }
  return { column, bubbles };
}

function createCausticsElement(count) {
  const container = document.createElement("div");
  container.className = "ocean-caustics";
  container.setAttribute("aria-hidden", "true");
  const bands = [];
  for (let i = 0; i < count; i += 1) {
    const band = document.createElement("span");
    band.className = "ocean-caustic";
    band.style.left = `${10 + (i * 80) / Math.max(count, 1)}%`;
    band.style.top = `${14 + (i % 2) * 22}%`;
    container.append(band);
    bands.push(band);
  }
  return { container, bands };
}

function createHeroJellyfishSvg(colorVariant = "cyan") {
  const svg = createSvg(
    `ocean-hero-jelly ocean-hero-jelly--${colorVariant}`,
    "0 0 180 250"
  );
  const glowId = `ocean-jelly-glow-${colorVariant}`;
  const defs = svgNode("defs");
  const grad = svgNode("radialGradient", { id: glowId, cx: "50%", cy: "36%", r: "52%" });
  grad.append(
    svgNode("stop", { offset: "0%", "stop-color": "currentColor", "stop-opacity": "0.62" }),
    svgNode("stop", { offset: "58%", "stop-color": "currentColor", "stop-opacity": "0.18" }),
    svgNode("stop", { offset: "100%", "stop-color": "currentColor", "stop-opacity": "0" })
  );
  defs.append(grad);
  svg.append(defs);

  const glow = svgNode("circle", {
    class: "ocean-hero-jelly__glow",
    cx: "90",
    cy: "82",
    r: "78",
    fill: `url(#${glowId})`
  });

  const tentaclesBack = svgNode("g", { class: "ocean-hero-jelly__tentacles ocean-hero-jelly__tentacles--back" });
  for (const d of [
    "M52 104 C40 138 62 162 46 206",
    "M78 108 C92 142 66 174 84 226",
    "M104 108 C90 146 116 176 98 228",
    "M128 104 C140 138 118 164 134 208"
  ]) {
    tentaclesBack.append(
      svgNode("path", {
        d,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.6",
        "stroke-linecap": "round",
        opacity: "0.42"
      })
    );
  }

  const tentaclesMid = svgNode("g", { class: "ocean-hero-jelly__tentacles ocean-hero-jelly__tentacles--mid" });
  for (const d of [
    "M44 102 C28 134 52 168 38 198",
    "M68 106 C56 144 82 172 64 218",
    "M90 110 C104 148 76 184 92 236",
    "M114 106 C126 144 100 172 118 218",
    "M136 102 C152 134 128 168 142 198"
  ]) {
    tentaclesMid.append(
      svgNode("path", {
        d,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "3.2",
        "stroke-linecap": "round",
        opacity: "0.68"
      })
    );
  }

  const tentaclesFront = svgNode("g", { class: "ocean-hero-jelly__tentacles ocean-hero-jelly__tentacles--front" });
  for (const d of [
    "M60 106 C48 136 70 154 58 188",
    "M90 108 C78 136 102 158 88 194",
    "M120 106 C132 136 110 154 122 188"
  ]) {
    tentaclesFront.append(
      svgNode("path", {
        d,
        fill: "none",
        stroke: "var(--paper)",
        "stroke-opacity": "0.62",
        "stroke-width": "2.2",
        "stroke-linecap": "round"
      })
    );
  }

  const bell = svgNode("g", { class: "ocean-hero-jelly__bell" });
  bell.append(
    svgNode("path", {
      d: "M34 96 C34 44 60 22 90 22 C120 22 146 44 146 96 C130 108 110 100 90 108 C70 100 50 108 34 96 Z",
      fill: "currentColor",
      opacity: "0.34"
    }),
    svgNode("path", {
      d: "M48 92 C48 54 68 36 90 36 C112 36 132 54 132 92 C118 99 104 94 90 100 C76 94 62 99 48 92 Z",
      fill: "currentColor",
      opacity: "0.52"
    }),
    svgNode("path", {
      d: "M34 96 C34 44 60 22 90 22 C120 22 146 44 146 96",
      fill: "none",
      stroke: "var(--paper)",
      "stroke-opacity": "0.7",
      "stroke-width": "2.5"
    }),
    svgNode("path", {
      d: "M64 46 Q90 34 116 46",
      fill: "none",
      stroke: "var(--paper)",
      "stroke-opacity": "0.5",
      "stroke-width": "3",
      "stroke-linecap": "round"
    })
  );

  svg.append(glow, tentaclesBack, tentaclesMid, tentaclesFront, bell);
  return { svg, glow, bell, tentaclesBack, tentaclesMid, tentaclesFront };
}

function animateHeroJellyfish(loops, section, jelly, options) {
  const { duration, delay, driftX, riseY } = options;
  const trigger = {
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    toggleActions: "play pause resume pause"
  };

  const propulse = gsap.timeline({ repeat: -1, delay, scrollTrigger: trigger });
  propulse
    .to(jelly.bell, {
      scaleX: 0.9,
      scaleY: 1.09,
      transformOrigin: "center bottom",
      duration: duration * 0.34,
      ease: "power2.in"
    }, 0)
    .to(jelly.svg, {
      y: -riseY,
      x: driftX,
      duration: duration * 0.48,
      ease: "power2.out"
    }, duration * 0.12)
    .to(jelly.bell, {
      scaleX: 1.05,
      scaleY: 0.94,
      transformOrigin: "center bottom",
      duration: duration * 0.66,
      ease: "sine.inOut"
    }, duration * 0.34)
    .to(jelly.svg, {
      y: riseY * 0.25,
      x: -driftX * 0.5,
      duration: duration * 0.52,
      ease: "sine.inOut"
    }, duration * 0.48);
  loops.push(propulse);

  const glowPulse = gsap.to(jelly.glow, {
    scale: 1.18,
    opacity: 0.92,
    transformOrigin: "center",
    duration: duration * 0.52,
    repeat: -1,
    yoyo: true,
    delay,
    ease: "sine.inOut",
    scrollTrigger: trigger
  });
  loops.push(glowPulse);

  const tentacleLayers = [
    [jelly.tentaclesBack, 9, 0.36],
    [jelly.tentaclesMid, -11, 0.18],
    [jelly.tentaclesFront, 7, 0]
  ];
  tentacleLayers.forEach(([target, angle, layerDelay]) => {
    const wave = gsap.fromTo(
      target,
      { rotation: -angle, transformOrigin: "center top" },
      {
        rotation: angle,
        transformOrigin: "center top",
        duration: duration * 0.45,
        repeat: -1,
        yoyo: true,
        delay: delay + layerDelay,
        ease: "sine.inOut",
        scrollTrigger: trigger
      }
    );
    loops.push(wave);
  });
}

function addPausedLoop(loops, target, vars, section) {
  const tween = gsap.to(target, {
    ...vars,
    scrollTrigger: {
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      toggleActions: "play pause resume pause"
    }
  });
  loops.push(tween);
  return tween;
}

function scrubSwim(tweens, section, target, { direction, startY = 0, endY = 0, tail = null, start = "top bottom", end = "bottom top" }) {
  const swim = gsap.fromTo(
    target,
    {
      x: () => direction * -window.innerWidth * 0.72,
      y: startY,
      scaleX: direction > 0 ? 1 : -1
    },
    {
      x: () => direction * window.innerWidth * 0.72,
      y: endY,
      scaleX: direction > 0 ? 1 : -1,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start,
        end,
        scrub: 1,
        invalidateOnRefresh: true
      }
    }
  );
  tweens.push(swim);

  if (tail) {
    const wiggle = gsap.fromTo(
      tail,
      { rotation: -12, transformOrigin: "right center" },
      {
        rotation: 12,
        transformOrigin: "right center",
        repeat: 7,
        yoyo: true,
        ease: "sine.inOut",
        scrollTrigger: {
          trigger: section,
          start,
          end,
          scrub: 0.6,
          invalidateOnRefresh: true
        }
      }
    );
    tweens.push(wiggle);
  }
}

export function mountOceanLayer(section, variant, conditions) {
  const layer = document.createElement("div");
  layer.className = `ocean-layer ocean-layer--${variant}`;
  layer.setAttribute("aria-hidden", "true");
  section.append(layer);

  const counts = getOceanCreatureCounts(conditions.mobile);
  const tweens = [];
  const loops = [];

  if (variant === "dive") {
    const surface = createWavySurfaceSvg();
    layer.append(surface);
    if (!conditions.reducedMotion) {
      addPausedLoop(
        loops,
        surface,
        {
          xPercent: -3,
          duration: 4.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut"
        },
        section
      );
    }

    const { container: causticsEl, bands } = createCausticsElement(counts.caustics);
    layer.append(causticsEl);
    if (!conditions.reducedMotion) {
      bands.forEach((band, index) => {
        addPausedLoop(
          loops,
          band,
          {
            x: index % 2 === 0 ? 36 : -36,
            opacity: 0.24,
            duration: 4 + index * 0.6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
          },
          section
        );
      });
    }

    const fishSpecs = [
      { variant: "reef", direction: 1, depth: "near", top: "24%" },
      { variant: "slim", direction: -1, depth: "far", top: "38%" },
      { variant: "angelfish", direction: 1, depth: "mid", top: "54%" },
      { variant: "reef", direction: -1, depth: "near", top: "68%" },
      { variant: "slim", direction: 1, depth: "far", top: "46%" },
      { variant: "angelfish", direction: -1, depth: "mid", top: "80%" }
    ].slice(0, counts.diveFish);

    fishSpecs.forEach((spec, index) => {
      const { svg, tail } = createFishSvg(spec);
      svg.style.top = spec.top;
      layer.append(svg);
      if (conditions.reducedMotion) {
        gsap.set(svg, { x: (index % 2 === 0 ? -1 : 1) * 18, opacity: 0.45 });
      } else {
        scrubSwim(tweens, section, svg, {
          direction: spec.direction,
          startY: (index % 2 === 0 ? 1 : -1) * 14,
          endY: (index % 2 === 0 ? -1 : 1) * 18,
          tail
        });
      }
    });

    const leftCoral = createCoralReefSvg("left");
    const rightCoral = createCoralReefSvg("right");
    layer.append(leftCoral, rightCoral);

    const cyanJelly = createHeroJellyfishSvg("cyan");
    layer.append(cyanJelly.svg);
    if (conditions.reducedMotion) {
      gsap.set(cyanJelly.svg, { opacity: 0.72 });
    } else {
      animateHeroJellyfish(loops, section, cyanJelly, {
        duration: 4.8,
        delay: 0,
        driftX: conditions.mobile ? 10 : 20,
        riseY: conditions.mobile ? 18 : 30
      });
    }
  }

  if (variant === "memories") {
    const { svg: whale, tail: whaleTail } = createWhaleSvg();
    whale.style.top = "18%";
    layer.append(whale);
    if (conditions.reducedMotion) {
      gsap.set(whale, { opacity: 0.3 });
    } else {
      scrubSwim(tweens, section, whale, {
        direction: -1,
        startY: 16,
        endY: -22,
        tail: whaleTail
      });
    }

    const { svg: turtle, frontFlipper } = createTurtleSvg();
    turtle.style.top = "66%";
    layer.append(turtle);
    if (conditions.reducedMotion) {
      gsap.set(turtle, { opacity: 0.5 });
    } else {
      scrubSwim(tweens, section, turtle, {
        direction: 1,
        startY: 20,
        endY: -26
      });
      addPausedLoop(
        loops,
        frontFlipper,
        {
          rotation: -14,
          transformOrigin: "center top",
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut"
        },
        section
      );
    }

    for (let i = 0; i < counts.schools; i += 1) {
      const direction = i % 2 === 0 ? 1 : -1;
      const school = createFishSchoolSvg(counts.schoolSize, direction);
      school.style.top = i === 0 ? "34%" : "78%";
      layer.append(school);
      if (conditions.reducedMotion) {
        gsap.set(school, { opacity: 0.42 });
      } else {
        scrubSwim(tweens, section, school, { direction });
      }
    }

    const fishSpecs = [
      { variant: "slim", direction: 1, depth: "far", top: "28%" },
      { variant: "angelfish", direction: -1, depth: "near", top: "52%" },
      { variant: "reef", direction: 1, depth: "mid", top: "74%" },
      { variant: "slim", direction: -1, depth: "far", top: "86%" }
    ].slice(0, counts.memoriesFish);

    fishSpecs.forEach((spec) => {
      const { svg, tail } = createFishSvg(spec);
      svg.style.top = spec.top;
      layer.append(svg);
      if (conditions.reducedMotion) {
        gsap.set(svg, { opacity: 0.42 });
      } else {
        scrubSwim(tweens, section, svg, { direction: spec.direction, tail });
      }
    });

    const violetJelly = createHeroJellyfishSvg("violet");
    layer.append(violetJelly.svg);
    if (conditions.reducedMotion) {
      gsap.set(violetJelly.svg, { opacity: 0.7 });
    } else {
      animateHeroJellyfish(loops, section, violetJelly, {
        duration: 5.4,
        delay: 0.6,
        driftX: conditions.mobile ? -12 : -24,
        riseY: conditions.mobile ? 22 : 34
      });
    }
  }

  if (variant === "storm") {
    const { container: causticsEl, bands } = createCausticsElement(
      Math.max(2, counts.caustics - 1)
    );
    layer.append(causticsEl);
    if (!conditions.reducedMotion) {
      bands.forEach((band, index) => {
        addPausedLoop(
          loops,
          band,
          {
            x: index % 2 === 0 ? 28 : -28,
            opacity: 0.16,
            duration: 5 + index * 0.7,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
          },
          section
        );
      });
    }

    const fishSpecs = [
      { variant: "reef", direction: -1, depth: "far", top: "30%" },
      { variant: "slim", direction: 1, depth: "mid", top: "62%" }
    ].slice(0, counts.stormFish);

    fishSpecs.forEach((spec) => {
      const { svg, tail } = createFishSvg(spec);
      svg.style.top = spec.top;
      layer.append(svg);
      if (conditions.reducedMotion) {
        gsap.set(svg, { opacity: 0.35 });
      } else {
        scrubSwim(tweens, section, svg, { direction: spec.direction, tail });
      }
    });

    const pinkJelly = createHeroJellyfishSvg("pink");
    layer.append(pinkJelly.svg);
    if (conditions.reducedMotion) {
      gsap.set(pinkJelly.svg, { opacity: 0.7 });
    } else {
      animateHeroJellyfish(loops, section, pinkJelly, {
        duration: 4.5,
        delay: 0.3,
        driftX: conditions.mobile ? 10 : 18,
        riseY: conditions.mobile ? 20 : 32
      });
    }
  }

  if (variant === "likes") {
    const fishSpecs = [
      { variant: "angelfish", direction: 1, depth: "far", top: "24%" },
      { variant: "reef", direction: -1, depth: "far", top: "68%" }
    ].slice(0, counts.likesFish);

    fishSpecs.forEach((spec) => {
      const { svg, tail } = createFishSvg(spec);
      svg.style.top = spec.top;
      layer.append(svg);
      if (conditions.reducedMotion) {
        gsap.set(svg, { opacity: 0.3 });
      } else {
        scrubSwim(tweens, section, svg, { direction: spec.direction, tail });
      }
    });

    const leftCoral = createCoralReefSvg("left");
    const rightCoral = createCoralReefSvg("right");
    layer.append(leftCoral, rightCoral);

    const cyanJelly = createHeroJellyfishSvg("cyan");
    layer.append(cyanJelly.svg);
    if (conditions.reducedMotion) {
      gsap.set(cyanJelly.svg, { opacity: 0.72 });
    } else {
      animateHeroJellyfish(loops, section, cyanJelly, {
        duration: 4.8,
        delay: 0,
        driftX: conditions.mobile ? 10 : 20,
        riseY: conditions.mobile ? 18 : 30
      });
    }
  }

  if (variant === "dive" || variant === "likes") {
    const positions = [6, 14, 86, 94, 24, 76].slice(0, counts.seaweed);
    positions.forEach((leftPercent, index) => {
      const weed = createSeaweedSvg(index);
      weed.style.left = `${leftPercent}%`;
      layer.append(weed);
      if (!conditions.reducedMotion) {
        addPausedLoop(
          loops,
          weed,
          {
            rotation: index % 2 === 0 ? 7 : -7,
            transformOrigin: "bottom center",
            duration: 3.2 + (index % 3) * 0.6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
          },
          section
        );
      }
    });
  }

  if (variant === "dive" || variant === "memories" || variant === "likes") {
    const colPositions = [12, 34, 68, 88].slice(0, counts.bubbleColumns);
    colPositions.forEach((leftPercent, index) => {
      const { column, bubbles } = createBubbleColumnElement(
        leftPercent,
        counts.bubblesPerColumn,
        index
      );
      layer.append(column);
      if (!conditions.reducedMotion) {
        bubbles.forEach((bubble, bubbleIndex) => {
          gsap.set(bubble, { y: bubbleIndex * 34 });
          addPausedLoop(
            loops,
            bubble,
            {
              y: -180 - bubbleIndex * 24,
              opacity: 0,
              duration: 4.2 + (bubbleIndex % 3) * 0.9,
              delay: bubbleIndex * 0.45,
              repeat: -1,
              ease: "none"
            },
            section
          );
        });
      }
    });
  }

  return () => {
    tweens.forEach((tween) => {
      tween.scrollTrigger?.kill();
      tween.kill();
    });
    loops.forEach((loop) => {
      loop.scrollTrigger?.kill();
      loop.kill();
    });
    layer.remove();
  };
}
