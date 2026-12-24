import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const svgNamespace = "http://www.w3.org/2000/svg";

function svgElement(name, className, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  if (className) {
    element.classList.add(...className.split(" "));
  }
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

function addPath(parent, path, className, fill = "none") {
  const element = svgElement("path", className, { d: path, fill });
  parent.append(element);
  return element;
}

function addCircle(parent, cx, cy, radius, className, fill = "none") {
  const element = svgElement("circle", className, {
    cx,
    cy,
    r: radius,
    fill
  });
  parent.append(element);
  return element;
}

function addLine(parent, x1, y1, x2, y2, className) {
  const element = svgElement("line", className, { x1, y1, x2, y2 });
  parent.append(element);
  return element;
}

function createArt(className, viewBox = "0 0 1440 900") {
  const art = svgElement("svg", `sunrise-art ${className}`, {
    viewBox,
    preserveAspectRatio: "none",
    "aria-hidden": "true",
    focusable: "false"
  });
  return art;
}

function createSun(x, y, className = "sunrise-sun") {
  const group = svgElement("g", className, {
    transform: `translate(${x} ${y})`
  });
  const rays = svgElement("g", "sunrise-sun__rays");
  for (let index = 0; index < 12; index += 1) {
    const angle = index * 30;
    addLine(rays, 0, -112, 0, -154, "sunrise-sun__ray").setAttribute(
      "transform",
      `rotate(${angle})`
    );
  }
  const disc = addCircle(group, 0, 0, 88, "sunrise-sun__disc", "var(--sunrise-sun)");
  group.append(rays, disc);
  return group;
}

function createCloud(x, y, scale = 1, className = "sunrise-cloud") {
  const group = svgElement("g", className, {
    transform: `translate(${x} ${y}) scale(${scale})`
  });
  addPath(
    group,
    "M-94 16c0-25 20-45 45-45 10-31 55-38 76-13 27-13 58 6 57 36 25 0 40 17 40 39H-94Z",
    "sunrise-cloud__shape",
    "var(--sunrise-cloud)"
  );
  return group;
}

function createSparkle(x, y, size = 1) {
  const group = svgElement("g", "sunrise-sparkle", {
    transform: `translate(${x} ${y}) scale(${size})`
  });
  addPath(
    group,
    "M0-10 2.8-2.8 10 0 2.8 2.8 0 10-2.8 2.8-10 0-2.8-2.8Z",
    "sunrise-sparkle__shape",
    "var(--sunrise-star)"
  );
  return group;
}

function createBird(x, y, scale = 1, direction = 1) {
  const group = svgElement("g", "sunrise-bird", {
    transform: `translate(${x} ${y}) scale(${scale * direction} ${scale})`
  });
  addPath(
    group,
    "M-34 8q16-24 34 0 18-24 34 0",
    "sunrise-bird__wing"
  );
  return group;
}

function createFlower(x, y, kind, index) {
  const group = svgElement("g", `sunrise-flower sunrise-flower--${kind}`, {
    transform: `translate(${x} ${y})`,
    "data-bloom-index": index
  });
  addPath(
    group,
    "M0 0C-5-26 5-48 0-74M-2-28q-27-18-35-4 19 24 35 15M2-44q25-20 36-7-18 25-36 18",
    "sunrise-flower__stem"
  );
  const head = svgElement("g", "sunrise-flower__head", {
    transform: "translate(0 -76)"
  });
  if (kind === "sunflower") {
    for (let petal = 0; petal < 10; petal += 1) {
      const ellipse = svgElement("ellipse", "sunrise-flower__petal", {
        cx: 0,
        cy: -14,
        rx: 7,
        ry: 15,
        transform: `rotate(${petal * 36})`
      });
      head.append(ellipse);
    }
    addCircle(head, 0, 0, 12, "sunrise-flower__center", "var(--sunrise-sun)");
  } else {
    addPath(
      head,
      "M0 0C-34-11-28-46-15-54-8-40-3-39 0-37 3-39 8-40 15-54 28-46 34-11 0 0Z",
      "sunrise-flower__tulip"
    );
  }
  group.append(head);
  return group;
}

function createHotAirBalloon() {
  const group = svgElement("g", "sunrise-balloon");
  addPath(
    group,
    "M0-106c-61-5-92 47-74 93 15 38 49 54 74 59 25-5 59-21 74-59 18-46-13-98-74-93Z",
    "sunrise-balloon__envelope",
    "var(--sunrise-balloon)"
  );
  addPath(group, "M-30 38 30 38 18 67-18 67Z", "sunrise-balloon__basket");
  addLine(group, -42, 19, -25, 44, "sunrise-balloon__rope");
  addLine(group, 42, 19, 25, 44, "sunrise-balloon__rope");
  addPath(group, "M-34-53Q0-28 34-53", "sunrise-balloon__stripe");
  return group;
}

function createButterfly(x, y, scale = 1) {
  const group = svgElement("g", "sunrise-butterfly", {
    transform: `translate(${x} ${y}) scale(${scale})`
  });
  addPath(
    group,
    "M0 0C-13-29-44-26-30-3-22 9-10 9 0 0ZM0 0C13-29 44-26 30-3 22 9 10 9 0 0Z",
    "sunrise-butterfly__wings",
    "var(--sunrise-butterfly)"
  );
  addLine(group, 0, -2, 0, 12, "sunrise-butterfly__body");
  return group;
}

function createSmoke() {
  const group = svgElement("g", "sunrise-smoke");
  for (const [x, y, radius] of [[0, 0, 12], [11, -30, 15], [-8, -64, 18]]) {
    addCircle(group, x, y, radius, "sunrise-smoke__puff", "var(--sunrise-cloud)");
  }
  return group;
}

function createJellyfishBalloon() {
  const group = svgElement("g", "sunrise-jellyfish-balloon");
  addPath(
    group,
    "M-62-10c0-45 28-76 62-76s62 31 62 76c0 13-13 23-62 23S-62 3-62-10Z",
    "sunrise-jellyfish-balloon__bell",
    "var(--sunrise-jelly)"
  );
  for (const x of [-42, -14, 14, 42]) {
    addPath(
      group,
      `M${x} 13q-16 27 0 50t0 48`,
      "sunrise-jellyfish-balloon__tentacle"
    );
  }
  addPath(
    group,
    "M-25 112v24h50v-24M-25 136q25 10 50 0",
    "sunrise-jellyfish-balloon__basket"
  );
  return group;
}

function createStar() {
  return svgElement("path", "sunrise-ending-star", {
    d: "m0-31 8 21 23 2L13 7l5 23L0 18-18 30l5-23-18-15 23-2Z",
    fill: "var(--sunrise-star)"
  });
}

export function getSunriseMeadowCounts(isMobile) {
  return {
    dandelions: isMobile ? 3 : 6,
    tufts: isMobile ? 8 : 16,
    seeds: isMobile ? 7 : 14,
    pollen: isMobile ? 9 : 18
  };
}

function createDandelion(x, y, scale = 1, index = 0) {
  const group = svgElement("g", "sunrise-dandelion", {
    transform: `translate(${x} ${y}) scale(${scale})`,
    "data-dandelion-index": index
  });
  addPath(
    group,
    "M0 0 C-6 -46 6 -92 -2 -148",
    "sunrise-dandelion__stem"
  );
  addPath(
    group,
    "M-2 -20 Q-28 -36 -38 -18 Q-18 -8 -2 -12 Z M-1 -30 Q26 -46 38 -26 Q18 -14 -1 -20 Z",
    "sunrise-dandelion__leaf",
    "var(--sunrise-leaf)"
  );
  const head = svgElement("g", "sunrise-dandelion__head", {
    transform: "translate(-2 -152)"
  });
  addCircle(head, 0, 0, 34, "sunrise-dandelion__halo", "var(--sunrise-cloud)");
  for (let spoke = 0; spoke < 14; spoke += 1) {
    const angle = spoke * (360 / 14);
    const spokeGroup = svgElement("g", "sunrise-dandelion__spoke", {
      transform: `rotate(${angle})`
    });
    addLine(spokeGroup, 0, -6, 0, -30, "sunrise-dandelion__ray");
    addCircle(spokeGroup, 0, -32, 3.2, "sunrise-dandelion__tuft", "var(--sunrise-paper)");
    head.append(spokeGroup);
  }
  addCircle(head, 0, 0, 8, "sunrise-dandelion__core", "var(--sunrise-flower-yellow)");
  group.append(head);
  return group;
}

function createDandelionSeed(x, y, scale = 1) {
  const group = svgElement("g", "sunrise-seed", {
    transform: `translate(${x} ${y}) scale(${scale})`
  });
  addLine(group, 0, 12, 0, -6, "sunrise-seed__stalk");
  addPath(
    group,
    "M0 -6 L-12 -18 M0 -6 L-6 -21 M0 -6 L0 -22 M0 -6 L6 -21 M0 -6 L12 -18",
    "sunrise-seed__plume"
  );
  addCircle(group, 0, 13, 2.8, "sunrise-seed__tip", "var(--sunrise-basket)");
  return group;
}

function createMeadowTuft(x, y, kind = "grass", scale = 1) {
  const group = svgElement("g", `sunrise-meadow-tuft sunrise-meadow-tuft--${kind}`, {
    transform: `translate(${x} ${y}) scale(${scale})`
  });
  addPath(
    group,
    "M-20 0 Q-16 -38 -28 -68 M-6 0 Q-8 -44 2 -78 M8 0 Q16 -36 28 -64 M0 0 Q-2 -24 12 -46",
    "sunrise-meadow-tuft__blades"
  );
  if (kind === "daisy") {
    const head = svgElement("g", "sunrise-meadow-tuft__flower", {
      transform: "translate(2 -80)"
    });
    for (let i = 0; i < 8; i += 1) {
      head.append(
        svgElement("ellipse", "sunrise-meadow-tuft__petal", {
          cx: 0,
          cy: -9,
          rx: 4.5,
          ry: 9,
          transform: `rotate(${i * 45})`
        })
      );
    }
    addCircle(head, 0, 0, 5.5, "sunrise-meadow-tuft__center", "var(--sunrise-flower-yellow)");
    group.append(head);
  } else if (kind === "bud") {
    addCircle(group, -24, -66, 6, "sunrise-meadow-tuft__bud", "var(--sunrise-heading)");
    addCircle(group, 22, -62, 5, "sunrise-meadow-tuft__bud", "var(--sunrise-petal)");
  }
  return group;
}

function createPollenDot(x, y, radius = 3.5) {
  return addCircle(
    svgElement("g", "sunrise-pollen"),
    x,
    y,
    radius,
    "sunrise-pollen__dot",
    "var(--sunrise-sun)"
  ).parentElement;
}

function createHeroArt(isMobile) {
  const art = createArt("sunrise-art--hero");
  const sparkles = (isMobile
    ? [[460, 180, 0.6], [690, 370, 0.46], [1320, 455, 0.5], [900, 132, 0.42]]
    : [
        [460, 180, 0.6],
        [690, 370, 0.46],
        [1320, 455, 0.5],
        [900, 132, 0.42],
        [210, 440, 0.44],
        [1150, 320, 0.38],
        [585, 520, 0.35],
        [1410, 170, 0.48]
      ]
  ).map(([x, y, size]) => createSparkle(x, y, size));
  art.append(
    createSun(1190, 172, "sunrise-sun sunrise-sun--hero"),
    createCloud(285, 206, 0.76, "sunrise-cloud sunrise-cloud--hero"),
    createCloud(840, 310, 0.56, "sunrise-cloud sunrise-cloud--hero"),
    ...sparkles
  );
  const smoke = createSmoke();
  smoke.setAttribute("transform", "translate(1100 555)");
  const heroSideDandelions = isMobile
    ? [createDandelion(110, 905, 0.72, 0)]
    : [createDandelion(95, 905, 0.85, 0), createDandelion(1345, 905, 0.8, 1)];
  art.append(smoke, ...heroSideDandelions);
  return art;
}

function createFallingPetal(x, y, rotation = 0) {
  return svgElement("path", "sunrise-falling-petal", {
    d: "M0-16C-20-12-23 2 0 18 23 2 20-12 0-16Z",
    fill: "var(--sunrise-petal)",
    transform: `translate(${x} ${y}) rotate(${rotation})`
  });
}

function createGardenArt(isMobile) {
  const art = createArt("sunrise-art--garden");
  const meadowCounts = getSunriseMeadowCounts(isMobile);
  addPath(
    art,
    "M0 430Q220 340 460 420T900 398T1440 422V900H0Z",
    "sunrise-hill sunrise-hill--far",
    "var(--sunrise-hill-far)"
  );
  addPath(
    art,
    "M0 545Q260 445 540 545T1000 505T1440 532V900H0Z",
    "sunrise-hill sunrise-hill--near",
    "var(--sunrise-hill-near)"
  );
  addPath(
    art,
    "M0 735Q320 670 680 735T1440 705V900H0Z",
    "sunrise-hill sunrise-hill--meadow",
    "var(--sunrise-pine-mid)"
  );
  const flowerPositions = [
    [90, 870, "tulip"],
    [210, 830, "sunflower"],
    [340, 875, "tulip"],
    [530, 845, "sunflower"],
    [730, 880, "tulip"],
    [910, 845, "sunflower"],
    [1110, 875, "tulip"],
    [1280, 830, "sunflower"],
    [1390, 870, "tulip"]
  ];
  const selectedFlowers = isMobile
    ? [flowerPositions[0], flowerPositions[2], flowerPositions[4], flowerPositions[6], flowerPositions[8]]
    : flowerPositions;
  selectedFlowers.forEach(([x, y, kind], index) => {
    art.append(createFlower(x, y, kind, index));
  });
  const tuftSpecs = Array.from({ length: meadowCounts.tufts }, (_, index) => {
    const spread = (index + 0.5) / meadowCounts.tufts;
    const x = Math.round(spread * 1440);
    const edgeLift = Math.pow(Math.abs(spread - 0.5) * 2, 1.8) * 140;
    const y = Math.round(892 - edgeLift - (index % 2) * 22);
    const kind = index % 3 === 0 ? "daisy" : index % 3 === 1 ? "bud" : "grass";
    const scale = 0.78 + (index % 3) * 0.16;
    return createMeadowTuft(x, y, kind, scale);
  });
  const dandelionSpecs = [
    [140, 860, 1.24],
    [1300, 845, 1.2],
    [410, 815, 0.96],
    [1040, 825, 1.05],
    [680, 800, 0.88],
    [260, 770, 0.82]
  ].slice(0, meadowCounts.dandelions);
  const dandelions = dandelionSpecs.map(([x, y, scale], index) =>
    createDandelion(x, y, scale, index)
  );
  const seeds = Array.from({ length: meadowCounts.seeds }, (_, index) => {
    const base = dandelionSpecs[index % dandelionSpecs.length];
    return createDandelionSeed(
      base[0] + ((index % 3) - 1) * 18,
      base[1] - 150 * base[2],
      0.7 + (index % 3) * 0.18
    );
  });
  const pollen = Array.from({ length: meadowCounts.pollen }, (_, index) =>
    createPollenDot(
      80 + ((index * 137) % 1280),
      210 + ((index * 91) % 620),
      2.6 + (index % 3) * 1.1
    )
  );
  const birds = isMobile
    ? [
        createBird(300, 290, 0.72, 1),
        createBird(1030, 260, 0.86, -1)
      ]
    : [
    createBird(250, 290, 0.72, 1),
    createBird(335, 325, 0.56, 1),
    createBird(1050, 260, 0.86, -1)
      ];
  const balloon = createHotAirBalloon();
  balloon.setAttribute("transform", "translate(1180 515) scale(.92)");
  const butterflies = isMobile
    ? [createButterfly(725, 450, 0.82)]
    : [
        createButterfly(725, 450, 0.82),
        createButterfly(520, 385, 0.66),
        createButterfly(910, 495, 0.72)
      ];
  const fallingPetals = Array.from({ length: isMobile ? 4 : 8 }, (_, index) =>
    createFallingPetal(160 + index * 155, 250 + (index % 3) * 95, index * 31)
  );
  const sparkles = Array.from({ length: isMobile ? 3 : 6 }, (_, index) =>
    createSparkle(180 + index * 205, 190 + (index % 2) * 115, 0.38 + (index % 2) * 0.12)
  );
  const smoke = createSmoke();
  smoke.setAttribute("transform", "translate(990 365)");
  art.append(
    ...tuftSpecs,
    ...dandelions,
    ...birds,
    balloon,
    ...butterflies,
    ...seeds,
    ...pollen,
    ...fallingPetals,
    ...sparkles,
    smoke
  );
  return {
    art,
    birds,
    balloon,
    butterflies,
    fallingPetals,
    sparkles,
    flowers: Array.from(art.querySelectorAll(".sunrise-flower")),
    dandelions,
    seeds,
    pollen,
    smoke
  };
}

function createEndingArt(isMobile) {
  const art = createArt("sunrise-art--ending");
  addPath(
    art,
    "M0 600Q230 500 460 590T900 560T1440 585V900H0Z",
    "sunrise-hill sunrise-hill--far",
    "var(--sunrise-hill-far)"
  );
  addPath(
    art,
    "M0 690Q270 590 550 680T1020 650T1440 675V900H0Z",
    "sunrise-hill sunrise-hill--near",
    "var(--sunrise-hill-near)"
  );
  const sun = createSun(1110, 215, "sunrise-sun sunrise-sun--ending");
  const balloon = createJellyfishBalloon();
  balloon.setAttribute("transform", "translate(770 470) scale(1.12)");
  const star = createStar();
  star.setAttribute("transform", "translate(930 416) scale(1.1)");
  const birds = isMobile
    ? [createBird(310, 345, 0.8, 1)]
    : [createBird(270, 345, 0.8, 1), createBird(390, 385, 0.58, 1)];
  const butterfly = createButterfly(1140, 525, 0.82);
  const fallingPetals = Array.from({ length: isMobile ? 3 : 6 }, (_, index) =>
    createFallingPetal(170 + index * 210, 300 + (index % 3) * 85, index * 37)
  );
  const sparkles = Array.from({ length: isMobile ? 3 : 5 }, (_, index) =>
    createSparkle(250 + index * 240, 200 + (index % 2) * 120, 0.38 + (index % 2) * 0.1)
  );
  art.append(sun, balloon, star, ...birds, butterfly, ...fallingPetals, ...sparkles);
  return { art, sun, balloon, star, birds, butterfly, fallingPetals };
}

export function createSunriseWorld(questionSection, villageArt, reducedMotionQuery) {
  const isMobile = window.matchMedia("(max-width: 767px)").matches;
  const rootStyle = document.documentElement.style;
  const root = document.documentElement;
  const paletteMap = [
    ["--paper", "--sunrise-paper"],
    ["--paper-muted", "--sunrise-paper-muted"],
    ["--pine-far", "--sunrise-pine-far"],
    ["--pine-mid", "--sunrise-pine-mid"],
    ["--pine-near", "--sunrise-pine-near"],
    ["--cabin", "--sunrise-cabin"],
    ["--cabin-roof", "--sunrise-cabin-roof"]
  ];
  const originalPalette = new Map(
    paletteMap.map(([target]) => [target, rootStyle.getPropertyValue(target)])
  );
  const world = document.createElement("main");
  world.id = "sunrise-world";
  world.className = "sunrise-world";
  world.tabIndex = -1;
  world.hidden = true;
  world.inert = true;

  const heroArt = createHeroArt(isMobile);
  const garden = document.createElement("section");
  garden.className = "sunrise-scene sunrise-scene--garden";
  garden.setAttribute("aria-hidden", "true");
  const gardenElements = createGardenArt(isMobile);
  garden.append(gardenElements.art);

  const ending = document.createElement("section");
  ending.className = "sunrise-scene sunrise-scene--ending";
  const endingElements = createEndingArt(isMobile);

  const specialFrame = document.createElement("figure");
  specialFrame.className = "sunrise-special-frame";
  const specialHalo = document.createElement("span");
  specialHalo.className = "sunrise-special-frame__halo";
  specialHalo.setAttribute("aria-hidden", "true");
  const specialCard = document.createElement("div");
  specialCard.className = "sunrise-special-frame__card";
  const specialImg = document.createElement("img");
  specialImg.className = "sunrise-special-frame__image";
  specialImg.src = "/images/special-drawing.jpg";
  specialImg.alt = "ภาพวาดพิเศษของเรา";
  specialImg.loading = "lazy";
  specialImg.decoding = "async";
  specialImg.addEventListener("error", () => {
    specialFrame.hidden = true;
  });
  const specialBadge = document.createElement("span");
  specialBadge.className = "sunrise-special-frame__badge";
  specialBadge.setAttribute("aria-hidden", "true");
  specialBadge.textContent = "✦";
  specialCard.append(specialBadge, specialImg);
  specialFrame.append(specialHalo, specialCard);

  ending.append(endingElements.art, specialFrame);

  if (villageArt) {
    villageArt.classList.add("sunrise-world__village");
    villageArt.querySelectorAll("[style]").forEach((element) => {
      element.removeAttribute("style");
    });
    villageArt.querySelectorAll(".scene-art__layer").forEach((layer) => {
      layer.setAttribute("viewBox", "0 0 1440 900");
    });
    questionSection.prepend(villageArt);
  }
  const deepArt = Array.from(questionSection.children).find(
    (child) => child.classList.contains("scene-art") && child !== villageArt
  );
  deepArt?.classList.add("sunrise-world__deep-art");
  questionSection.classList.add("sunrise-world__question");
  questionSection.append(heroArt);
  world.append(questionSection, garden, ending);

  const heroSun = heroArt.querySelector(".sunrise-sun--hero");
  const heroRays = heroArt.querySelector(".sunrise-sun__rays");
  const clouds = Array.from(heroArt.querySelectorAll(".sunrise-cloud"));
  const hills = Array.from(world.querySelectorAll(".sunrise-hill"));
  const flowers = gardenElements.flowers;
  const questionContent = questionSection.querySelector(".section__content");
  const butterflies = Array.from(world.querySelectorAll(".sunrise-butterfly"));
  const fallingPetals = Array.from(world.querySelectorAll(".sunrise-falling-petal"));
  const sparkles = Array.from(world.querySelectorAll(".sunrise-sparkle"));
  let scrollTimeline = null;
  let rayTween = null;
  let ambientLoops = [];
  let particleLayerRef = null;
  let activated = false;
  let destroyed = false;
  const viewportResize = () => {
    const viewBox = window.matchMedia("(max-width: 767px)").matches
      ? "820 0 500 900"
      : "0 0 1440 900";
    villageArt?.querySelectorAll(".scene-art__layer").forEach((layer) => {
      layer.setAttribute("viewBox", viewBox);
    });
  };

  function setStill(particleLayer) {
    particleLayerRef = particleLayer;
    gsap.set([
      heroSun,
      heroRays,
      ...clouds,
      ...hills,
      ...flowers,
      ...butterflies,
      ...fallingPetals,
      ...sparkles
    ], {
      clearProps: "transform,opacity"
    });
    gsap.set(questionContent, { clearProps: "transform,opacity" });
    gsap.set(specialFrame, { clearProps: "transform,opacity" });
    particleLayer.setSunriseProgress(1);
  }

  function addIntroTimeline(timeline, particleLayer, position = 0) {
    particleLayerRef = particleLayer;
    const petalState = { progress: 0 };
    gsap.set(
      [heroSun, ...clouds, ...hills, ...flowers, ...butterflies, ...fallingPetals, ...sparkles],
      { opacity: 0 }
    );
    gsap.set(heroSun, { y: 150, scale: 0.72, transformOrigin: "center" });
    gsap.set(heroRays, { rotation: -18, scale: 0.72, transformOrigin: "center" });
    gsap.set(hills, { y: 96 });
    gsap.set(flowers, { scale: 0.05, transformOrigin: "center bottom" });
    gsap.set([...butterflies, ...fallingPetals], { scale: 0.6, transformOrigin: "center" });
    gsap.set(sparkles, { scale: 0.4, transformOrigin: "center" });
    gsap.set(questionContent, { y: 18, opacity: 0 });
    particleLayer.setSunriseProgress(0);

    timeline
      .to(heroSun, { y: 0, scale: 1, opacity: 1, duration: 1.1, ease: "power2.out" }, position)
      .to(heroRays, { rotation: 0, scale: 1, opacity: 1, duration: 1.4, ease: "power1.out" }, position)
      .to(clouds, { x: 0, opacity: 1, duration: 1.2, stagger: 0.12, ease: "power2.out" }, position + 0.08)
      .to(hills, { y: 0, opacity: 1, duration: 0.9, stagger: 0.14, ease: "power2.out" }, position + 0.12)
      .to(flowers, { scale: 1, opacity: 1, duration: 0.48, stagger: 0.09, ease: "back.out(1.6)" }, position + 0.34)
      .to(
        [...butterflies, ...fallingPetals],
        {
          scale: 1,
          opacity: 1,
          duration: 0.55,
          stagger: { each: 0.02, from: "random" },
          ease: "power2.out"
        },
        position + 0.58
      )
      .to(
        sparkles,
        {
          scale: 1,
          opacity: 0.84,
          duration: 0.4,
          stagger: { each: 0.025, from: "random" },
          ease: "power2.out"
        },
        position + 0.35
      )
      .to(petalState, {
        progress: 1,
        duration: 1.7,
        ease: "none",
        onUpdate: () => particleLayer.setSunriseProgress(petalState.progress)
      }, position);
  }

  function clearScrollEffects() {
    scrollTimeline?.scrollTrigger?.kill();
    scrollTimeline?.kill();
    scrollTimeline = null;
    rayTween?.scrollTrigger?.kill();
    rayTween?.kill();
    rayTween = null;
    ambientLoops.forEach((loop) => {
      loop.scrollTrigger?.kill();
      loop.kill();
    });
    ambientLoops = [];
  }

  function mountScrollEffects() {
    if (destroyed || reducedMotionQuery.matches || scrollTimeline) {
      return;
    }
    scrollTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: world,
        start: "top top",
        end: "bottom bottom",
        scrub: 1,
        invalidateOnRefresh: true
      }
    });
    scrollTimeline
      .fromTo(
        gardenElements.birds,
        { x: () => -window.innerWidth * 0.2 },
        { x: () => window.innerWidth * 0.45, duration: 1, ease: "none" },
        0
      )
      .fromTo(
        gardenElements.balloon,
        { x: window.innerWidth * 0.16, y: 70 },
        { x: -window.innerWidth * 0.12, y: -70, duration: 1, ease: "none" },
        0.15
      )
      .fromTo(
        gardenElements.butterflies,
        { x: -window.innerWidth * 0.12, y: 40 },
        { x: window.innerWidth * 0.12, y: -55, duration: 1, ease: "none" },
        0.25
      )
      .fromTo(
        gardenElements.smoke,
        { y: 0, opacity: 0.68 },
        { y: -72, opacity: 0, duration: 0.45, ease: "none" },
        0.12
      )
      .fromTo(
        gardenElements.flowers.map((flower) => flower.querySelector(".sunrise-flower__head")),
        { scale: 0.82 },
        { scale: 1.08, duration: 0.5, stagger: 0.04, ease: "none" },
        0.28
      )
      .fromTo(
        gardenElements.fallingPetals,
        { y: -70, opacity: 0.2 },
        { y: 80, opacity: 0.8, duration: 0.4, stagger: 0.04, ease: "none" },
        0.35
      )
      .fromTo(
        endingElements.birds,
        { x: window.innerWidth * 0.36 },
        { x: -window.innerWidth * 0.2, duration: 1, ease: "none" },
        0.56
      )
      .fromTo(
        endingElements.balloon,
        { x: -90, y: 85 },
        { x: 90, y: -62, duration: 1, ease: "none" },
        0.62
      )
      .fromTo(
        endingElements.fallingPetals,
        { y: -80, opacity: 0.16 },
        { y: 70, opacity: 0.78, duration: 0.3, stagger: 0.04, ease: "none" },
        0.7
      )
      .fromTo(
        specialFrame,
        { y: 54, scale: 0.92, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.28, ease: "power2.out" },
        0.72
      )
      .fromTo(
        gardenElements.seeds,
        { y: 0, x: 0, rotation: 0, opacity: 0 },
        {
          y: (index) => -360 - (index % 4) * 110,
          x: (index) => (index % 2 === 0 ? 1 : -1) * (140 + (index % 3) * 85),
          rotation: (index) => (index % 2 === 0 ? 1 : -1) * (120 + (index % 4) * 45),
          opacity: 0.92,
          duration: 0.78,
          stagger: { each: 0.025, from: "start" },
          ease: "none"
        },
        0.12
      );

    gardenElements.dandelions.forEach((dandelion, index) => {
      ambientLoops.push(
        gsap.to(dandelion, {
          rotation: index % 2 === 0 ? 4.5 : -4.5,
          transformOrigin: "center bottom",
          duration: 3.1 + (index % 3) * 0.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          scrollTrigger: {
            trigger: garden,
            start: "top bottom",
            end: "bottom top",
            toggleActions: "play pause resume pause"
          }
        })
      );
    });

    gardenElements.pollen.forEach((dot, index) => {
      ambientLoops.push(
        gsap.fromTo(
          dot,
          { y: 20, opacity: 0.18 },
          {
            y: -150 - (index % 4) * 35,
            x: (index % 2 === 0 ? 1 : -1) * 24,
            opacity: 0.85,
            duration: 4.4 + (index % 4) * 0.7,
            delay: (index % 5) * 0.35,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
            scrollTrigger: {
              trigger: garden,
              start: "top bottom",
              end: "bottom top",
              toggleActions: "play pause resume pause"
            }
          }
        )
      );
    });

    rayTween = gsap.to([heroRays, endingElements.sun.querySelector(".sunrise-sun__rays")], {
      rotation: 360,
      duration: 32,
      repeat: -1,
      ease: "none",
      scrollTrigger: {
        trigger: world,
        start: "top bottom",
        end: "bottom top",
        toggleActions: "play pause resume pause"
      }
    });
  }

  function handleMotionPreferenceChange(event) {
    if (event.matches) {
      clearScrollEffects();
      if (particleLayerRef) {
        setStill(particleLayerRef);
      }
    } else if (activated) {
      mountScrollEffects();
    }
  }

  function activate() {
    if (activated || destroyed) {
      return;
    }
    activated = true;
    for (const [target, source] of paletteMap) {
      rootStyle.setProperty(
        target,
        getComputedStyle(root).getPropertyValue(source).trim()
      );
    }
    viewportResize();
    window.addEventListener("resize", viewportResize, { passive: true });
    reducedMotionQuery.addEventListener("change", handleMotionPreferenceChange);
    mountScrollEffects();
  }

  function cleanup() {
    if (destroyed) {
      return;
    }
    destroyed = true;
    window.removeEventListener("resize", viewportResize);
    reducedMotionQuery.removeEventListener("change", handleMotionPreferenceChange);
    clearScrollEffects();
    for (const [target, value] of originalPalette) {
      if (value) {
        rootStyle.setProperty(target, value);
      } else {
        rootStyle.removeProperty(target);
      }
    }
    heroArt.remove();
    villageArt?.remove();
    world.remove();
  }

  return {
    element: world,
    addIntroTimeline,
    activate,
    setStill,
    cleanup
  };
}
