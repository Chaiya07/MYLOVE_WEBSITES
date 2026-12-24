import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "./content.js";
import { getGalleryPhotoPose } from "./gallery-motion.js";
import { mountOceanLayer } from "./ocean-world.js";

const svgNamespace = "http://www.w3.org/2000/svg";
const sceneMediaQueries = {
  mobile: "(max-width: 767px)",
  desktop: "(min-width: 768px)",
  reducedMotion: "(prefers-reduced-motion: reduce)"
};
let gradientId = 0;

function svgNode(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function createSvg(className, viewBox = "0 0 1440 900") {
  const svg = svgNode("svg", { viewBox, preserveAspectRatio: "xMidYMid slice" });
  svg.classList.add(...className.split(/\s+/).filter(Boolean));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  return svg;
}

function addRadialGradient(svg, color, opacity = 0.6) {
  const id = `scene-glow-${gradientId++}`;
  const gradient = svgNode("radialGradient", { id });
  gradient.append(
    svgNode("stop", {
      offset: "0%",
      "stop-color": color,
      "stop-opacity": opacity
    }),
    svgNode("stop", {
      offset: "100%",
      "stop-color": color,
      "stop-opacity": 0
    })
  );
  const defs = svgNode("defs");
  defs.append(gradient);
  svg.prepend(defs);
  return `url(#${id})`;
}

function addLinearGradient(svg, color, opacity = 0.2) {
  const id = `scene-ray-${gradientId++}`;
  const gradient = svgNode("linearGradient", {
    id,
    x1: "0%",
    y1: "0%",
    x2: "0%",
    y2: "100%"
  });
  gradient.append(
    svgNode("stop", {
      offset: "0%",
      "stop-color": color,
      "stop-opacity": opacity
    }),
    svgNode("stop", {
      offset: "100%",
      "stop-color": color,
      "stop-opacity": 0
    })
  );
  const defs = svgNode("defs");
  defs.append(gradient);
  svg.prepend(defs);
  return `url(#${id})`;
}

function addPath(svg, d, fill, opacity = 1, className = "") {
  const path = svgNode("path", { d, fill, opacity });
  if (className) {
    path.classList.add(className);
  }
  svg.append(path);
  return path;
}

function addCircle(svg, cx, cy, r, fill, opacity = 1) {
  const circle = svgNode("circle", { cx, cy, r, fill, opacity });
  svg.append(circle);
  return circle;
}

function addRect(svg, x, y, width, height, fill, rx = 0, opacity = 1) {
  const rect = svgNode("rect", { x, y, width, height, fill, rx, opacity });
  svg.append(rect);
  return rect;
}

function createSceneArt(section, variant) {
  section.classList.add(`scene--${variant}`);
  const art = document.createElement("div");
  art.className = `scene-art scene-art--${variant}`;
  art.setAttribute("aria-hidden", "true");
  const layers = ["far", "middle", "near"].map((depth) => {
    const layer = createSvg(`scene-art__layer scene-art__layer--${depth}`);
    art.append(layer);
    return layer;
  });
  section.prepend(art);
  return { art, layers };
}

function withSceneMedia(section, setup) {
  const media = gsap.matchMedia(section);
  media.add(sceneMediaQueries, (context) => setup(context.conditions));
  return () => media.revert();
}

function animateDepth(section, layers, conditions, intensity = 1) {
  if (conditions.reducedMotion) {
    return;
  }
  const base = conditions.mobile ? 18 : 32;
  const depths = [0.3, 0.68, 1];
  for (let index = 0; index < layers.length; index += 1) {
    const distance = base * depths[index] * intensity;
    gsap.fromTo(
      layers[index],
      { y: distance, opacity: 0.76 },
      {
        y: -distance,
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
          invalidateOnRefresh: true
        }
      }
    );
  }
}

function animateTextLines(section, conditions) {
  if (conditions.reducedMotion) {
    return;
  }
  const lines = Array.from(section.querySelectorAll(".section__text"));
  for (const line of lines) {
    gsap.fromTo(
      line,
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: line,
          start: "top 96%",
          end: "top 76%",
          scrub: 1,
          invalidateOnRefresh: true
        }
      }
    );
  }
}

function addPine(svg, x, y, width, height, color, opacity = 1) {
  const trunk = x + width / 2;
  return addPath(
    svg,
    `M${trunk} ${y}  ${x + width} ${y + height * 0.68} ${x + width * 0.68} ${y + height * 0.68} ${x + width * 0.94} ${y + height} ${x + width * 0.06} ${y + height} ${x + width * 0.32} ${y + height * 0.68} ${x} ${y + height * 0.68}Z`,
    color,
    opacity
  );
}

function mountSnowNight(section, conditions) {
  const { art, layers } = createSceneArt(section, "snow");
  const viewBox = conditions.mobile ? "820 0 500 900" : "0 0 1440 900";
  layers.forEach((layer) => layer.setAttribute("viewBox", viewBox));
  const [far, middle, near] = layers;
  const moonGlow = addRadialGradient(far, "var(--jelly-glow)", 0.32);
  const glowCircle = addCircle(far, 1080, 208, 160, moonGlow);
  const moon = addCircle(far, 1080, 208, 76, "var(--paper)");
  if (conditions.mobile) {
    glowCircle.setAttribute("cx", "1180");
    glowCircle.setAttribute("cy", "90");
    moon.setAttribute("cx", "1180");
    moon.setAttribute("cy", "90");
  }
  for (const [x, y, radius] of [
    [190, 160, 3],
    [350, 270, 2],
    [510, 125, 2.5],
    [750, 205, 2],
    [890, 120, 3],
    [1220, 360, 2],
    [1310, 170, 2.5],
    [640, 330, 2]
  ]) {
    addCircle(far, x, y, radius, "var(--paper)", 0.82);
  }
  addPath(
    far,
    "M0 610 Q220 420 470 590 T940 560 T1440 570 V900 H0Z",
    "var(--pine-far)"
  );
  for (const [x, y, width, height] of [
    [0, 370, 190, 350],
    [210, 420, 210, 370],
    [900, 390, 210, 380],
    [1190, 345, 250, 430]
  ]) {
    addPine(far, x, y, width, height, "var(--pine-far)", 0.8);
  }
  const cabinGlow = addRadialGradient(middle, "var(--candle-gold)", 0.55);
  addCircle(middle, 1155, 614, 120, cabinGlow);
  addPath(
    middle,
    "M0 686 Q245 560 500 680 T1030 650 T1440 680 V900 H0Z",
    "var(--pine-mid)"
  );
  addPath(middle, "M920 665 1090 535 1260 665Z", "var(--cabin-roof)");
  addRect(middle, 968, 662, 246, 140, "var(--cabin)");
  addRect(middle, 1088, 704, 54, 78, "var(--candle-gold)", 4);
  for (const [x, y, width, height] of [
    [95, 520, 210, 360],
    [390, 560, 180, 330],
    [740, 510, 220, 390],
    [1280, 500, 220, 400]
  ]) {
    addPine(middle, x, y, width, height, "var(--pine-mid)");
  }
  addPath(
    near,
    "M0 772 Q260 652 570 758 T1110 744 T1440 756 V900 H0Z",
    "var(--pine-near)"
  );
  for (const [x, y, width, height] of [
    [-80, 520, 300, 440],
    [240, 650, 250, 360],
    [660, 610, 260, 390],
    [1130, 590, 330, 420]
  ]) {
    addPine(near, x, y, width, height, "var(--pine-near)");
  }
  animateTextLines(section, conditions);
  animateDepth(section, layers, conditions, 1.1);

  return () => art.remove();
}

function mountDive(section, conditions) {
  const { art, layers } = createSceneArt(section, "dive");
  const [far, middle, near] = layers;
  const farGlow = addRadialGradient(far, "var(--jelly-glow)", 0.26);
  addCircle(far, 1130, 170, 300, farGlow);
  const rays = [];
  for (const [x, width] of [[350, 90], [610, 130], [950, 82]]) {
    const gradient = addLinearGradient(far, "var(--jelly-glow)", 0.24);
    const ray = svgNode("path", {
      d: `M${x} 0h${width}l${width * 1.9} 640h-${width * 0.8}Z`,
      fill: gradient,
      opacity: 0.8
    });
    far.append(ray);
    rays.push(ray);
  }
  addPath(
    far,
    "M0 640 Q250 570 500 640 T1000 640 T1500 630 V900 H0Z",
    "var(--ocean-light)"
  );
  addPath(
    middle,
    "M-30 600 Q210 510 470 590 T940 596 T1470 570 V900 H-30Z",
    "var(--ocean-mid)",
    0.88,
    "dive-wave"
  );
  addPath(
    near,
    "M-40 730 Q170 650 390 720 T830 720 T1240 700 T1510 720 V920 H-40Z",
    "var(--ocean-near)",
    0.95,
    "dive-wave"
  );
  const wave = art.querySelector(".dive-wave");
  animateTextLines(section, conditions);
  if (!conditions.reducedMotion) {
    gsap.fromTo(
      wave,
      { y: 250, opacity: 0.18 },
      {
        y: -180,
        opacity: 0.92,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "center center",
          scrub: 1
        }
      }
    );
    rays.forEach((ray, index) => {
      gsap.fromTo(
        ray,
        { rotation: index % 2 === 0 ? -4 : 4 },
        {
          rotation: index % 2 === 0 ? 4 : -4,
          transformOrigin: "top center",
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1
          }
        }
      );
    });
  }
  const cleanOcean = mountOceanLayer(section, "dive", conditions);
  animateDepth(section, layers, conditions, 1.5);
  return () => {
    cleanOcean();
    art.remove();
  };
}

function createMemoryObject(kind) {
  const object = createSvg(`memory-object memory-object--${kind}`, "0 0 120 120");
  if (kind === "book") {
    addPath(object, "M16 24 Q42 14 60 30 V98 Q40 84 16 94Z", "var(--paper)");
    addPath(object, "M60 30 Q82 14 104 24 V94 Q82 84 60 98Z", "var(--candle-gold)");
    addPath(object, "M60 30 V98", "none");
  } else if (kind === "film") {
    addCircle(object, 60, 60, 42, "var(--berry)");
    addCircle(object, 60, 60, 24, "var(--night-sky)");
    for (const [x, y] of [[60, 34], [60, 86], [34, 60], [86, 60]]) {
      addCircle(object, x, y, 7, "var(--paper)");
    }
  } else if (kind === "gamepad") {
    addPath(
      object,
      "M24 42 Q30 31 42 34 H78 Q91 31 97 44 L105 75 Q109 96 93 92 L76 78 H44 L27 92 Q11 96 15 75Z",
      "var(--jelly-glow)"
    );
    addPath(object, "M38 49 V67 M29 58 H47", "var(--deep-sea)");
    addCircle(object, 78, 54, 4, "var(--berry)");
    addCircle(object, 89, 64, 4, "var(--candle-gold)");
  } else {
    addPath(
      object,
      "M77 16 Q102 24 90 43 L50 86 37 73 74 29Z",
      "var(--candle-gold)"
    );
    addPath(object, "M34 75 50 90 28 108 15 95Z", "var(--berry)");
    addCircle(object, 86, 24, 8, "var(--paper)");
  }
  return object;
}

function mountMemories(section, conditions) {
  const { art, layers } = createSceneArt(section, "memories");
  addCircle(
    layers[0],
    1190,
    180,
    270,
    addRadialGradient(layers[0], "var(--candle-gold)", 0.2)
  );
  addCircle(
    layers[1],
    250,
    260,
    180,
    addRadialGradient(layers[1], "var(--jelly-glow)", 0.16)
  );
  addPath(
    layers[2],
    "M0 770 Q260 700 510 770 T1020 770 T1500 760",
    "none",
    0.22,
    "memory-current"
  );
  const objects = ["book", "film", "gamepad", "brush"].map(createMemoryObject);
  art.append(...objects);
  const cleans = withSceneMedia(section, (media) => {
    const cleanOcean = mountOceanLayer(section, "memories", media);
    animateTextLines(section, media);
    if (media.reducedMotion) {
      gsap.set(objects, { opacity: 1 });
      return cleanOcean;
    }
    const sides = media.mobile ? [86, -86, 68, -68] : [180, -180, 150, -150];
    objects.forEach((object, index) => {
      const startY = index % 2 === 0 ? 74 : -66;
      gsap.fromTo(
        object,
        { x: sides[index], y: startY, rotation: index % 2 ? -18 : 18, opacity: 0 },
        {
          keyframes: [
            {
              x: sides[index] * 0.42,
              y: startY * 0.2 + (index % 2 ? 12 : -12),
              rotation: index % 2 ? -8 : 8,
              opacity: 0.58,
              duration: 0.46,
              ease: "none"
            },
            {
              x: 0,
              y: 0,
              rotation: index % 2 ? 7 : -7,
              opacity: 0.92,
              duration: 0.54,
              ease: "none"
            }
          ],
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 90%",
            end: "center 32%",
            scrub: 1,
            invalidateOnRefresh: true
          },
          delay: index * 0.12
        }
      );
    });
    animateDepth(section, layers, media, 0.75);
    return cleanOcean;
  });
  return () => {
    cleans();
    art.remove();
  };
}

function mountStorm(section, conditions) {
  const { art, layers } = createSceneArt(section, "storm");
  const [far, middle, near] = layers;
  addPath(
    far,
    "M-80 570 Q160 470 380 550 T820 540 T1250 570 T1520 520 V900 H-80Z",
    "var(--ocean-light)",
    0.36
  );
  addPath(
    middle,
    "M-50 640 Q170 500 390 625 T830 610 T1240 650 T1500 590 V900 H-50Z",
    "var(--ocean-mid)",
    0.64,
    "storm-wave"
  );
  addPath(
    near,
    "M-60 730 Q150 560 370 710 T790 690 T1190 720 T1500 670 V920 H-60Z",
    "var(--ocean-near)",
    0.88,
    "storm-wave"
  );
  const lantern = createSvg("storm-lantern", "0 0 120 160");
  const lanternGlow = addRadialGradient(lantern, "var(--candle-gold)", 0.5);
  addCircle(lantern, 60, 78, 56, lanternGlow);
  addPath(lantern, "M34 38h52l-5 78H39Z", "var(--lantern-glass)");
  addPath(lantern, "M28 37h64v9H28zM39 116h43v8H39z", "var(--candle-gold)");
  addPath(lantern, "M45 37v-13h30v13", "none");
  art.append(lantern);
  animateTextLines(section, conditions);
  const clean = withSceneMedia(section, (media) => {
    const cleanOcean = mountOceanLayer(section, "storm", media);
    if (media.reducedMotion) {
      gsap.set(lantern, { opacity: 1 });
      return cleanOcean;
    }
    const waves = Array.from(art.querySelectorAll(".storm-wave"));
    waves.forEach((wave, index) => {
      gsap.fromTo(
        wave,
        { y: 92 + index * 42 },
        {
          y: -64 - index * 26,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "center center",
            scrub: 1
          }
        }
      );
    });
    gsap.fromTo(
      lantern,
      { y: 44, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          end: "center 38%",
          scrub: 1
        }
      }
    );
    animateDepth(section, layers, media, 1.25);
    return cleanOcean;
  });
  return () => {
    clean();
    art.remove();
  };
}

function createJellyfish(className) {
  const jellyfish = createSvg(`jellyfish ${className}`, "0 0 120 140");
  const glow = addRadialGradient(jellyfish, "var(--jelly-glow)", 0.6);
  addCircle(jellyfish, 60, 57, 52, glow);
  const bell = svgNode("path", {
    d: "M18 68a42 42 0 0 1 84 0v8H18z",
    fill: "var(--jelly-glow)",
    opacity: 0.82
  });
  const outline = svgNode("path", {
    d: "M20 68a40 40 0 0 1 80 0",
    fill: "none",
    stroke: "var(--paper)",
    "stroke-opacity": 0.66,
    "stroke-width": 2
  });
  jellyfish.append(bell, outline);
  for (const pathData of [
    "M32 78c-8 15 8 22 0 39",
    "M48 78c-5 17 6 23 1 43",
    "M64 78c5 14-5 25 1 43",
    "M80 78c8 15-8 22 0 39",
    "M94 78c5 13-4 20 1 32"
  ]) {
    jellyfish.append(
      svgNode("path", {
        d: pathData,
        fill: "none",
        stroke: "var(--jelly-glow)",
        "stroke-width": 3,
        "stroke-linecap": "round"
      })
    );
  }
  return jellyfish;
}

function mountLikes(section) {
  const { art, layers } = createSceneArt(section, "likes");
  addCircle(
    layers[0],
    1140,
    220,
    290,
    addRadialGradient(layers[0], "var(--jelly-glow)", 0.2)
  );
  addCircle(layers[1], 240, 700, 4, "var(--candle-gold)", 0.72);
  addCircle(layers[2], 1270, 620, 3, "var(--paper)", 0.62);
  const items = Array.from(section.querySelectorAll(".section__list-item"));
  for (const [index, item] of items.entries()) {
    const jellyfish = createJellyfish(`like-jellyfish like-jellyfish--${index + 1}`);
    item.prepend(jellyfish);
  }
  const clean = withSceneMedia(section, (conditions) => {
    const cleanOcean = mountOceanLayer(section, "likes", conditions);
    animateDepth(section, layers, conditions, 0.55);
    if (conditions.reducedMotion) {
      gsap.set(items, { opacity: 1 });
      return cleanOcean;
    }
    items.forEach((item, index) => {
      const sign = index % 2 === 0 ? -1 : 1;
      gsap.fromTo(
        item,
        { x: sign * (conditions.mobile ? 22 : 34), opacity: 0 },
        {
          x: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: item,
            start: "top 96%",
            end: "top 76%",
            scrub: 1
          }
        }
      );
      const jellyfish = item.querySelector(".like-jellyfish");
      gsap.fromTo(
        jellyfish,
        { y: sign * 18, rotation: sign * 12, opacity: 0.18 },
        {
          y: 0,
          rotation: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: item,
            start: "top 88%",
            end: "top 61%",
            scrub: 1
          }
        }
      );
    });
    return cleanOcean;
  });
  return () => {
    clean();
    items.forEach((item) => item.querySelector(".like-jellyfish")?.remove());
    art.remove();
  };
}

function mountGallery(section, conditions) {
  const { art, layers } = createSceneArt(section, "gallery");
  addCircle(
    layers[0],
    720,
    390,
    360,
    addRadialGradient(layers[0], "var(--jelly-glow)", 0.18)
  );
  addCircle(layers[1], 210, 250, 3, "var(--paper)", 0.74);
  addCircle(layers[1], 1220, 190, 4, "var(--candle-gold)", 0.72);
  addCircle(layers[2], 1120, 710, 3, "var(--jelly-glow)", 0.62);
  const gallery = section.querySelector(".polaroid-gallery");
  const blocks = Array.from(gallery.querySelectorAll(".polaroid-block"));
  const cards = blocks.map((block) => block.querySelector(".polaroid"));
  const gather = gallery.querySelector(".polaroid-gather");
  const gatheredCards = Array.from(gather.querySelectorAll(".polaroid"));
  const glow = gather.querySelector(".gallery-glow");
  const clean = withSceneMedia(section, (media) => {
    cards.forEach((card) => card.setAttribute("aria-hidden", "false"));
    if (media.reducedMotion) {
      gsap.set(cards, { clearProps: "transform,opacity", opacity: 1 });
      gsap.set(gatheredCards, {
        x: (index) => (index - (gatheredCards.length - 1) / 2) * 14,
        y: 0,
        rotation: (index) => -9 + index * 6,
        opacity: 1
      });
      gsap.set(glow, { scale: 1, opacity: 0.72 });
      animateDepth(section, layers, media, 0.2);
      return;
    }

    animateDepth(section, layers, media, 0.2);
    const cardTweens = blocks.map((block, index) => {
      const card = cards[index];
      const pose = getGalleryPhotoPose(index, window.innerWidth);
      return gsap.fromTo(
        card,
        {
          x: () => getGalleryPhotoPose(index, window.innerWidth).entryX,
          rotation: pose.entryRotation,
          opacity: 1
        },
        {
          x: 0,
          rotation: pose.settledRotation,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: block,
            start: "top bottom",
            end: "center center",
            scrub: 1,
            invalidateOnRefresh: true
          }
        }
      );
    });
    const gatherTween = gsap.fromTo(
      gatheredCards,
      {
        x: (index) => (index % 2 === 0 ? -1 : 1) * window.innerWidth * 0.32,
        y: 45,
        rotation: (index) =>
          (index % 2 === 0 ? -1 : 1) * (20 + index * 2),
        opacity: 0
      },
      {
        x: (index) => (index - (gatheredCards.length - 1) / 2) * 14,
        y: 0,
        rotation: (index) => -9 + index * 6,
        opacity: 1,
        ease: "none",
        scrollTrigger: {
          trigger: gather,
          start: "top bottom",
          end: "center center",
          scrub: 1,
          invalidateOnRefresh: true
        }
      }
    );
    const glowTween = gsap.fromTo(
      glow,
      { scale: 0.62, opacity: 0 },
      {
        scale: 1.12,
        opacity: 0.88,
        ease: "none",
        scrollTrigger: {
          trigger: gather,
          start: "top bottom",
          end: "center center",
          scrub: 1,
          invalidateOnRefresh: true
        }
      }
    );
    return () => {
      cardTweens.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
      gatherTween.scrollTrigger?.kill();
      gatherTween.kill();
      glowTween.scrollTrigger?.kill();
      glowTween.kill();
    };
  });
  return () => {
    clean();
    art.remove();
  };
}

function createSantaSleigh() {
  const svg = createSvg("santa-sleigh", "0 0 720 330");
  const trailGlow = addRadialGradient(svg, "var(--candle-gold)", 0.26);
  addCircle(svg, 305, 132, 180, trailGlow);
  for (const [x, y, scale] of [
    [56, 104, 0.72],
    [160, 82, 0.88],
    [274, 63, 1]
  ]) {
    const deer = svgNode("g", { transform: `translate(${x} ${y}) scale(${scale})` });
    addPath(
      deer,
      "M0 45 Q16 25 48 31 L74 45 98 40 110 49 101 55 82 55 70 70 64 100 56 100 55 64 34 61 28 98 20 98 20 59 4 56Z",
      "var(--reindeer)"
    );
    addPath(
      deer,
      "M11 33 2 17 -6 13 M4 22 -9 24 M20 31 14 12 7 5 M15 19 2 12",
      "none",
      1,
      "santa-sleigh__antlers"
    );
    addCircle(deer, 8, 39, 4, "var(--berry)");
    addCircle(deer, 10, 37, 1.4, "var(--paper)");
    svg.append(deer);
  }
  addPath(
    svg,
    "M25 161 Q160 146 318 139 T485 140",
    "none",
    0.8,
    "santa-sleigh__harness"
  );
  addPath(
    svg,
    "M8 148 Q142 110 270 130 T390 140",
    "none",
    1,
    "santa-sleigh__trail"
  );
  addPath(svg, "M398 177h205c-10 37-40 58-85 59h-67c-33-2-51-23-53-59Z", "var(--berry)");
  addPath(svg, "M427 173c3-47 35-73 76-68 34 4 52 29 53 68l-11 17h-118Z", "var(--santa-coat)");
  addCircle(svg, 489, 126, 19, "var(--santa-skin)");
  addPath(svg, "M470 133q19-20 39 0l-4 31q-18 20-34 0Z", "var(--paper)");
  addPath(svg, "M465 115q18-35 58-16l15 20-65 6Z", "var(--berry)");
  addCircle(svg, 535, 104, 8, "var(--paper)");
  addPath(svg, "M455 145q-30 4-43 36", "none", 1, "santa-sleigh__harness");
  addCircle(svg, 415, 183, 9, "var(--candle-gold)");
  addPath(svg, "M396 239q92 31 180 1", "none", 1, "santa-sleigh__runner");
  addPath(svg, "M565 114q28-26 50 2l-10 45q-26 16-43-4Z", "var(--berry)");
  for (const [x, y, radius] of [[335, 74, 4], [375, 124, 6], [318, 196, 3], [364, 233, 4]]) {
    addCircle(svg, x, y, radius, "var(--candle-gold)", 0.8);
  }
  return svg;
}

function createGiftBox(className = "gift-box__decoration") {
  const box = document.createElement("span");
  box.className = className;
  box.setAttribute("aria-hidden", "true");
  const body = document.createElement("span");
  body.className = "gift-box__body";
  const ribbon = document.createElement("span");
  ribbon.className = "gift-box__ribbon";
  const lid = document.createElement("span");
  lid.className = "gift-box__lid";
  const bow = document.createElement("span");
  bow.className = "gift-box__bow";
  box.append(body, ribbon, lid, bow);
  return { box, lid, ribbon, bow };
}

function mountSanta(section, actorsLayer) {
  const { art, layers } = createSceneArt(section, "santa");
  addCircle(
    layers[0],
    1020,
    170,
    260,
    addRadialGradient(layers[0], "var(--candle-gold)", 0.17)
  );
  for (const [x, y, radius] of [[130, 200, 3], [470, 320, 4], [1130, 270, 3]]) {
    addCircle(layers[1], x, y, radius, "var(--paper)", 0.68);
  }
  addPath(
    layers[2],
    "M0 795 Q310 730 590 790 T1150 780 T1500 790",
    "var(--ocean-near)",
    0.5
  );
  const sleigh = createSantaSleigh();
  const { box: fallingGift } = createGiftBox("gift-box__decoration gift-box__falling");
  art.append(sleigh);
  actorsLayer.append(fallingGift);
  const clean = withSceneMedia(section, (conditions) => {
    animateTextLines(section, conditions);
    if (conditions.reducedMotion) {
      gsap.set(sleigh, { opacity: 1 });
      gsap.set(fallingGift, { opacity: 0 });
      const giftVisibility = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => gsap.set(fallingGift, { opacity: self.isActive ? 1 : 0 }),
        onRefresh: (self) => gsap.set(fallingGift, { opacity: self.isActive ? 1 : 0 })
      });
      return () => giftVisibility.kill();
    }
    animateDepth(section, layers, conditions, 0.55);
    const flight = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: 1,
        invalidateOnRefresh: true
      }
    });
    flight.fromTo(
      sleigh,
      { x: () => -window.innerWidth * 1.15, y: 120, rotation: 7, opacity: 0.35 },
      {
        x: () => -window.innerWidth * 0.18,
        y: -48,
        rotation: -4,
        opacity: 1,
        duration: 0.42,
        ease: "none"
      },
      0
    );
    flight.to(
      sleigh,
      {
        x: () => window.innerWidth * 0.35,
        y: 18,
        rotation: 3,
        duration: 0.3,
        ease: "none"
      },
      0.42
    );
    flight.to(
      sleigh,
      {
        x: () => window.innerWidth * 1.2,
        y: 138,
        rotation: 7,
        opacity: 0.32,
        duration: 0.28,
        ease: "none"
      },
      0.72
    );
    flight.fromTo(
      fallingGift,
      { y: -90, rotation: -16, opacity: 0 },
      { y: 220, rotation: 13, opacity: 1, duration: 0.42, ease: "none" },
      0.45
    );
    flight.to(fallingGift, { y: 450, rotation: -8, duration: 0.32, ease: "none" }, 0.87);
    flight.to(fallingGift, { rotation: 2, duration: 0.18, ease: "none" }, 1.19);
    return () => {
      flight.scrollTrigger?.kill();
      flight.kill();
    };
  });
  return () => {
    clean();
    art.remove();
    fallingGift.remove();
  };
}

function createFinalPhoto(photo, index) {
  const frame = document.createElement("figure");
  frame.className = `ending-polaroid ending-polaroid--${index + 1}`;
  const placeholder = document.createElement("span");
  placeholder.className = "ending-polaroid__placeholder";
  const image = document.createElement("img");
  image.className = "ending-polaroid__image";
  image.alt = photo.alt;
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("load", () => {
    placeholder.hidden = true;
    image.classList.add("is-loaded");
  });
  image.addEventListener("error", () => {
    image.hidden = true;
  });
  image.src = photo.src;
  frame.append(placeholder, image);
  return frame;
}

function createHeart() {
  const heart = createSvg("finale-heart", "0 0 48 48");
  addPath(
    heart,
    "M24 42 6 25C-5 12 12 1 24 15 36 1 53 12 42 25Z",
    "var(--berry)"
  );
  return heart;
}

function createConfetti(index) {
  const confetti = document.createElement("span");
  confetti.className = `finale-confetti finale-confetti--${(index % 4) + 1}`;
  confetti.setAttribute("aria-hidden", "true");
  confetti.style.left = `${(index * 37) % 100}%`;
  confetti.style.top = `${(index * 19) % 24}%`;
  return confetti;
}

function createLantern(index) {
  const lantern = document.createElement("span");
  lantern.className = `finale-lantern finale-lantern--${index + 1}`;
  lantern.setAttribute("aria-hidden", "true");
  const light = document.createElement("span");
  light.className = "finale-lantern__light";
  lantern.append(light);
  return lantern;
}

function mountFinale(finaleSection, travellingStar, reducedMotionQuery) {
  const { art, layers } = createSceneArt(finaleSection, "finale");
  art.removeAttribute("aria-hidden");
  const deepGlow = addRadialGradient(layers[0], "var(--jelly-glow)", 0.18);
  addCircle(layers[0], 730, 430, 420, deepGlow);
  addCircle(layers[1], 180, 200, 3, "var(--candle-gold)", 0.75);
  addCircle(layers[1], 1260, 340, 4, "var(--jelly-glow)", 0.68);
  addPath(
    layers[2],
    "M0 810 Q280 720 540 805 T1050 780 T1480 800",
    "var(--ocean-near)",
    0.42
  );
  const jellyfish = createJellyfish("finale-jellyfish");
  const lanterns = Array.from({ length: 12 }, (_, index) => createLantern(index));
  const hearts = Array.from({ length: 7 }, () => createHeart());
  const confetti = Array.from({ length: 16 }, (_, index) => createConfetti(index));
  hearts.forEach((heart, index) => heart.classList.add(`finale-heart--${index + 1}`));
  const photos = (content.sections.find((scene) => scene.endingPhotos)?.endingPhotos ?? [])
    .map(createFinalPhoto);
  art.append(jellyfish, ...lanterns, ...hearts, ...confetti, ...photos);
  finaleSection.prepend(art);

  let celebration = null;
  let celebrated = false;

  function starMeetingPosition() {
    const jellyBounds = jellyfish.getBoundingClientRect();
    const starBounds = travellingStar.getBoundingClientRect();
    const currentX = Number(gsap.getProperty(travellingStar, "x")) || 0;
    const currentY = Number(gsap.getProperty(travellingStar, "y")) || 0;
    return {
      x:
        currentX +
        jellyBounds.left +
        jellyBounds.width / 2 -
        (starBounds.left + starBounds.width / 2),
      y:
        currentY +
        jellyBounds.top +
        jellyBounds.height / 2 -
        (starBounds.top + starBounds.height / 2)
    };
  }

  function setCelebrationStill() {
    gsap.set(jellyfish, { opacity: 1 });
    gsap.set(travellingStar, { ...starMeetingPosition(), scale: 1.55 });
    gsap.set(lanterns, { y: 0, opacity: 0.9 });
    gsap.set(hearts, { y: 0, opacity: 0.8 });
    gsap.set(confetti, { y: 0, opacity: 0.72 });
    gsap.set(photos, { opacity: 1, x: 0 });
  }

  function celebrateYes() {
    if (celebrated) {
      return;
    }
    celebrated = true;
    if (reducedMotionQuery.matches) {
      setCelebrationStill();
      return;
    }
    const starPosition = starMeetingPosition();
    celebration = gsap.timeline();
    celebration
      .to(jellyfish, { opacity: 1, duration: 0.35, ease: "power1.out" })
      .to(
        travellingStar,
        {
          ...starPosition,
          scale: 1.55,
          duration: 1.15,
          ease: "power2.inOut"
        },
        "-=0.12"
      )
      .fromTo(
        lanterns,
        { y: window.innerHeight * 0.56, opacity: 0, rotation: -8 },
        {
          y: -window.innerHeight * 0.58,
          opacity: 0.92,
          rotation: 8,
          duration: 2.2,
          stagger: { each: 0.08, from: "random" },
          ease: "none"
        },
        "-=0.2"
      )
      .fromTo(
        hearts,
        { y: window.innerHeight * 0.36, opacity: 0, scale: 0.7 },
        {
          y: -window.innerHeight * 0.45,
          opacity: 0.86,
          scale: 1,
          duration: 1.8,
          stagger: 0.12,
          ease: "none"
        },
        "<"
      )
      .fromTo(
        confetti,
        { y: -window.innerHeight * 0.5, opacity: 0, rotation: -35, scale: 0.7 },
        {
          y: window.innerHeight * 0.56,
          opacity: 0.9,
          rotation: 175,
          scale: 1,
          duration: 1.9,
          stagger: { each: 0.035, from: "random" },
          ease: "none"
        },
        "-=0.25"
      );
    if (photos[0]) {
      celebration.fromTo(
        photos[0],
        { x: -140, rotation: -18, opacity: 0 },
        { x: -42, rotation: -8, opacity: 1, duration: 0.72, ease: "power2.out" },
        "-=1.1"
      );
    }
    if (photos[1]) {
      celebration.fromTo(
        photos[1],
        { x: 140, rotation: 18, opacity: 0 },
        { x: 42, rotation: 8, opacity: 1, duration: 0.72, ease: "power2.out" },
        "<"
      );
    }
  }

  function cancelYesCelebration() {
    celebration?.kill();
    celebration = null;
    celebrated = false;
    gsap.set([jellyfish, ...lanterns, ...hearts, ...confetti, ...photos], {
      clearProps: "transform,opacity"
    });
    gsap.set(travellingStar, { clearProps: "transform" });
  }

  const clean = withSceneMedia(finaleSection, (conditions) => {
    animateDepth(finaleSection, layers, conditions, 0.3);
    if (conditions.reducedMotion && celebrated) {
      setCelebrationStill();
    }
    return () => {
      if (!conditions.reducedMotion || !celebrated) {
        celebration?.kill();
      }
    };
  });
  return {
    celebrateYes,
    cancelYesCelebration,
    cleanup() {
      clean();
      celebration?.kill();
      art.remove();
    }
  };
}

function mountGiftOpening(section, finaleSection, reducedMotionQuery, transition) {
  const { art: sceneArt, layers } = createSceneArt(section, "gift");
  addCircle(
    layers[0],
    730,
    260,
    320,
    addRadialGradient(layers[0], "var(--candle-gold)", 0.12)
  );
  addPath(
    layers[2],
    "M0 830 Q280 750 560 825 T1100 820 T1480 830",
    "var(--ocean-near)",
    0.4
  );
  const contentContainer = section.querySelector(".section__content");
  const art = document.createElement("div");
  art.className = "gift-opening-art";
  art.setAttribute("aria-hidden", "true");
  const glow = document.createElement("span");
  glow.className = "gift-opening__glow";
  const giftButton = document.createElement("button");
  giftButton.className = "gift-box gift-opening__button";
  giftButton.type = "button";
  giftButton.setAttribute("aria-label", content.ui.openGift);
  giftButton.setAttribute("aria-pressed", "false");
  const { box, lid, ribbon } = createGiftBox("gift-box__decoration");
  giftButton.append(box);
  const jellyfish = [
    createJellyfish("gift-opening__jellyfish gift-opening__jellyfish--one"),
    createJellyfish("gift-opening__jellyfish gift-opening__jellyfish--two")
  ];
  const sparkles = Array.from({ length: 10 }, (_, index) => {
    const sparkle = document.createElement("span");
    sparkle.className = `gift-opening__sparkle gift-opening__sparkle--${index + 1}`;
    sparkle.setAttribute("aria-hidden", "true");
    return sparkle;
  });
  const rays = Array.from({ length: 8 }, () => {
    const ray = document.createElement("span");
    ray.className = "gift-opening__ray";
    ray.setAttribute("aria-hidden", "true");
    return ray;
  });
  art.append(glow, ...rays, ...jellyfish, ...sparkles);
  contentContainer.append(giftButton, art);
  gsap.set(glow, { scale: 0.78, opacity: 0.22 });

  const questionContent = finaleSection.querySelector(".section__content");
  finaleSection.classList.add("finale-locked");
  finaleSection.inert = true;
  finaleSection.setAttribute("aria-hidden", "true");
  let opened = false;
  let timeline = null;
  let idleShake = null;

  function unlockQuestion() {
    finaleSection.classList.remove("finale-locked");
    finaleSection.inert = false;
    finaleSection.setAttribute("aria-hidden", "false");
  }

  function finishOpeningWithoutMotion() {
    timeline?.kill();
    timeline = null;
    giftButton.classList.add("is-open");
    giftButton.setAttribute("aria-pressed", "true");
    giftButton.setAttribute("aria-label", content.ui.giftOpened);
    gsap.set(lid, { y: -28, rotation: -22, transformOrigin: "left bottom" });
    gsap.set(ribbon, { opacity: 0, scale: 0.2 });
    gsap.set(glow, { scale: 1.4, opacity: 0.9 });
    gsap.set(jellyfish, { y: -112, opacity: 1 });
    gsap.set(sparkles, { y: -90, opacity: 1 });
    gsap.set(rays, { opacity: 0 });
    gsap.set(transition.transitionLight, { clearProps: "transform,opacity" });
    transition.particleLayer.setSuction(null);
    transition.activateSunriseWorld();
    transition.getSunriseWorld().setStill(transition.particleLayer);
    gsap.set(questionContent, { clearProps: "opacity,transform" });
    unlockQuestion();
  }

  function handleGiftClick() {
    if (opened) {
      return;
    }
    opened = true;
    idleShake?.scrollTrigger?.kill();
    idleShake?.kill();
    idleShake = null;
    giftButton.classList.add("is-open");
    giftButton.disabled = true;
    giftButton.setAttribute("aria-pressed", "true");
    giftButton.setAttribute("aria-label", content.ui.giftOpened);
    if (reducedMotionQuery.matches) {
      finishOpeningWithoutMotion();
      return;
    }

    const bounds = giftButton.getBoundingClientRect();
    const sectionBounds = section.getBoundingClientRect();
    const lightX = bounds.left + bounds.width / 2;
    const lightY = bounds.top + bounds.height * 0.32;
    const coverScale = transition.setTransitionLightOrigin(lightX, lightY);
    gsap.set(rays, {
      x: lightX - sectionBounds.left,
      y: lightY - sectionBounds.top,
      rotation: (index) => index * 45,
      scaleY: 0.08,
      opacity: 0,
      transformOrigin: "center bottom"
    });
    gsap.set(questionContent, { y: 18, opacity: 0 });
    transition.particleLayer.setSuction({ x: lightX, y: lightY });
    const sunriseWorld = transition.getSunriseWorld();
    timeline = gsap.timeline({
      onComplete: () => {
        timeline = null;
        transition.particleLayer.setSuction(null);
      }
    });
    timeline
      .to(giftButton, {
        scaleX: 1.04,
        scaleY: 0.9,
        rotation: -1.5,
        duration: 0.12,
        ease: "power2.in"
      }, 0)
      .to(giftButton, {
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        duration: 0.32,
        ease: "elastic.out(1, 0.45)"
      }, 0.12)
      .to(glow, { scale: 1.12, opacity: 0.72, duration: 0.8, ease: "power1.out" }, 0)
      .to(ribbon, {
        scale: 0.1,
        rotation: 55,
        opacity: 0,
        transformOrigin: "center",
        duration: 0.4,
        ease: "power2.in"
      }, 0.6)
      .to(
        lid,
        {
          y: -72,
          x: 26,
          rotation: -38,
          transformOrigin: "left bottom",
          duration: 0.62,
          ease: "power3.out"
        },
        0.6
      )
      .to(rays, {
        scaleY: 1,
        opacity: 0.86,
        rotation: "+=45",
        duration: 0.62,
        stagger: 0.025,
        ease: "power2.out"
      }, 0.62)
      .to(
        jellyfish,
        {
          y: -118,
          opacity: 1,
          rotation: (index) => (index === 0 ? -8 : 8),
          duration: 0.82,
          stagger: 0.15,
          ease: "power2.out"
        },
        0.82
      )
      .to(
        sparkles,
        {
          y: (index) => -76 - (index % 4) * 22,
          opacity: 1,
          scale: 1,
          duration: 0.78,
          stagger: 0.045,
          ease: "power2.out"
        },
        0.82
      )
      .to(giftButton, { opacity: 0, duration: 1.3, ease: "power1.in" }, 1.1)
      .to(rays, { opacity: 0, duration: 0.62, ease: "power1.out" }, 1.1)
      .to(transition.transitionLight, {
        scale: coverScale,
        opacity: 1,
        duration: 1.3,
        ease: "power2.in"
      }, 1.1)
      .call(() => {
        transition.particleLayer.setSuction(null);
        transition.activateSunriseWorld();
      }, [], 2.4)
      .to(transition.transitionLight, {
        opacity: 0,
        duration: 1.7,
        ease: "power1.out"
      }, 2.8)
      .call(unlockQuestion, [], 4)
      .to(questionContent, {
        y: 0,
        opacity: 1,
        duration: 0.5,
        ease: "power2.out"
      }, 4);
    sunriseWorld.addIntroTimeline(timeline, transition.particleLayer, 2.8);
  }

  giftButton.addEventListener("click", handleGiftClick);
  const media = gsap.matchMedia(section);
  media.add(sceneMediaQueries, (context) => {
    let pin = null;
    animateTextLines(section, context.conditions);
    animateDepth(section, layers, context.conditions, 0.35);
    if (!context.conditions.reducedMotion) {
      idleShake = gsap.to(giftButton, {
        rotation: 1.2,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          toggleActions: "play pause resume pause"
        }
      });
      pin = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () => `+=${window.innerHeight * (context.conditions.mobile ? 0.85 : 0.72)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true
      });
    } else if (opened) {
      finishOpeningWithoutMotion();
    }
    return () => {
      pin?.kill();
      idleShake?.scrollTrigger?.kill();
      idleShake?.kill();
    };
  });
  const handleReducedMotionChange = (event) => {
    if (event.matches && opened) {
      finishOpeningWithoutMotion();
    }
  };
  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

  return () => {
    giftButton.removeEventListener("click", handleGiftClick);
    reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
    media.revert();
    timeline?.kill();
    transition.particleLayer.setSuction(null);
    art.remove();
    sceneArt.remove();
    giftButton.remove();
    finaleSection.classList.remove("finale-locked");
    finaleSection.inert = false;
    finaleSection.removeAttribute("aria-hidden");
  };
}

function mountSceneEffects(
  sections,
  reducedMotionQuery,
  travellingStar,
  actorsLayer,
  transition
) {
  const scenesByName = new Map(
    sections.map((section) => [section.dataset.scene, section])
  );
  const cleanups = [];
  const find = (name) => {
    const section = scenesByName.get(name);
    if (!section) {
      throw new Error(`Cannot find story scene "${name}".`);
    }
    return section;
  };

  const snow = find("คืนหิมะตก");
  cleanups.push(withSceneMedia(snow, mountSnowNight.bind(null, snow)));

  const dive = find("ดำลงทะเล");
  cleanups.push(withSceneMedia(dive, (conditions) => mountDive(dive, conditions)));

  const memories = find("คืนของเรา");
  cleanups.push(mountMemories(memories));

  const storm = find("วันที่ยาก");
  cleanups.push(withSceneMedia(storm, (conditions) => mountStorm(storm, conditions)));

  const likes = find("สิ่งที่ผมชอบในตัวเธอ");
  cleanups.push(mountLikes(likes));

  const gallery = find("แกลเลอรี");
  cleanups.push(mountGallery(gallery));

  const santa = find("ซานต้า");
  cleanups.push(mountSanta(santa, actorsLayer));

  const finaleData = content.sections.find((scene) => scene.choices?.length);
  if (!finaleData) {
    throw new Error("The story is missing its final question.");
  }
  const finaleSection = find(finaleData.heading);
  const finaleEffects = mountFinale(finaleSection, travellingStar, reducedMotionQuery);
  cleanups.push(() => finaleEffects.cleanup());

  const gift = find("เปิดกล่อง");
  cleanups.push(mountGiftOpening(gift, finaleSection, reducedMotionQuery, transition));

  return {
    celebrateYes: () => finaleEffects.celebrateYes(),
    cancelYesCelebration: () => finaleEffects.cancelYesCelebration(),
    cleanup() {
      for (const cleanup of cleanups.reverse()) {
        cleanup();
      }
      cleanups.length = 0;
    }
  };
}

const effectsBySceneName = new Map([
  ["คืนหิมะตก", { kind: "moonlit-forest", mount: mountSnowNight }],
  ["ดำลงทะเล", { kind: "rising-wave", mount: mountDive }],
  ["คืนของเรา", { kind: "memory-drift", mount: mountMemories }],
  ["วันที่ยาก", { kind: "storm-to-calm", mount: mountStorm }],
  ["สิ่งที่ผมชอบในตัวเธอ", { kind: "jellyfish-lines", mount: mountLikes }],
  ["แกลเลอรี", { kind: "photo-flow", mount: mountGallery }],
  ["ซานต้า", { kind: "sleigh-arc", mount: mountSanta }],
  ["เปิดกล่อง", { kind: "pinned-gift", mount: mountGiftOpening }],
  ["มีโช เป็นแฟนกับผมนะ", { kind: "lantern-finale", mount: mountFinale }]
]);

export function getSceneEffectKind(sceneName) {
  return effectsBySceneName.get(sceneName)?.kind ?? null;
}

export function animateStoryScenes(
  sections,
  reducedMotionQuery,
  travellingStar,
  actorsLayer,
  transition
) {
  return mountSceneEffects(
    sections,
    reducedMotionQuery,
    travellingStar,
    actorsLayer,
    transition
  );
}
