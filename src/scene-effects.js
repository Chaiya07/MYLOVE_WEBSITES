import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { content } from "./content.js";

const svgNamespace = "http://www.w3.org/2000/svg";

function stopTweens(tweens) {
  for (const tween of tweens) {
    tween.scrollTrigger?.kill();
    tween.kill();
  }
}

function onReducedMotion(query, callback) {
  const listener = (event) => {
    if (event.matches) {
      callback();
    }
  };
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function createSceneArt(section, className) {
  const art = document.createElement("div");
  art.className = `scene-art ${className}`;
  art.setAttribute("aria-hidden", "true");
  section.prepend(art);
  return art;
}

function animateParallax(section, variant, reducedMotionQuery) {
  const art = createSceneArt(section, `scene-art--${variant}`);
  const layerValues =
    variant === "snow"
      ? [
          { fromY: 28, toY: -20, fromOpacity: 0.15, toOpacity: 0.45 },
          { fromY: 62, toY: -42, fromOpacity: 0.1, toOpacity: 0.3 }
        ]
      : [
          { fromY: -24, toY: 22, fromOpacity: 0.12, toOpacity: 0.4 },
          { fromY: -58, toY: 36, fromOpacity: 0.08, toOpacity: 0.28 }
        ];
  const layers = layerValues.map((_, index) => {
    const layer = document.createElement("span");
    layer.className = `scene-parallax-layer scene-parallax-layer--${index + 1}`;
    art.append(layer);
    return layer;
  });

  if (reducedMotionQuery.matches) {
    return () => art.remove();
  }

  const tweens = layers.map((layer, index) => {
    const values = layerValues[index];
    return gsap.fromTo(
      layer,
      { y: values.fromY, opacity: values.fromOpacity },
      {
        y: values.toY,
        opacity: values.toOpacity,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: true
        }
      }
    );
  });

  const removeMotionListener = onReducedMotion(reducedMotionQuery, () => {
    stopTweens(tweens);
    gsap.set(layers, { clearProps: "transform,opacity" });
  });

  return () => {
    removeMotionListener();
    stopTweens(tweens);
    art.remove();
  };
}

function animateLines(section, reducedMotionQuery) {
  if (reducedMotionQuery.matches) {
    return () => {};
  }

  const lines = Array.from(section.querySelectorAll(".section__text"));
  if (lines.length === 0) {
    return () => {};
  }

  const tween = gsap.fromTo(
    lines,
    { y: 18, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      stagger: 0.22,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top 78%",
        end: "center 32%",
        scrub: 0.5
      }
    }
  );

  const removeMotionListener = onReducedMotion(reducedMotionQuery, () => {
    stopTweens([tween]);
    gsap.set(lines, { clearProps: "opacity,transform" });
  });

  return () => {
    removeMotionListener();
    stopTweens([tween]);
    gsap.set(lines, { clearProps: "opacity,transform" });
  };
}

function createJellyfish(className) {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("jellyfish", ...className.split(/\s+/).filter(Boolean));
  svg.setAttribute("viewBox", "0 0 120 140");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const bell = document.createElementNS(svgNamespace, "path");
  bell.classList.add("jellyfish__bell");
  bell.setAttribute("d", "M18 67a42 42 0 0 1 84 0v8H18z");
  svg.append(bell);

  const tentacles = [
    "M32 77c-8 15 8 22 0 39",
    "M48 77c-5 17 6 23 1 43",
    "M64 77c5 14-5 25 1 43",
    "M80 77c8 15-8 22 0 39",
    "M94 77c5 13-4 20 1 32"
  ];
  for (const pathData of tentacles) {
    const path = document.createElementNS(svgNamespace, "path");
    path.classList.add("jellyfish__tentacle");
    path.setAttribute("d", pathData);
    svg.append(path);
  }

  return svg;
}

function createSantaSleigh() {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("santa-sleigh");
  svg.setAttribute("viewBox", "0 0 360 180");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const paths = [
    ["sleigh-runner", "M40 137c36 24 101 20 140 2 21-10 37-24 49-42"],
    ["sleigh-body", "M57 93h157c-8 31-28 52-67 54H96c-24-1-37-19-39-54Z"],
    ["sleigh-front", "M214 93c38 2 51-18 48-43-2-18-15-29-31-32"],
    ["santa-coat", "M177 86c3-31 23-48 51-46 19 1 32 17 33 43l-9 17h-68Z"],
    ["santa-face", "M203 53a13 13 0 1 1 26 0a13 13 0 0 1-26 0Z"],
    ["santa-beard", "M190 61c13-11 35-10 49 0l-4 29c-15 18-31 13-42-1Z"],
    ["santa-hat", "M185 46c10-23 33-31 52-20l15 15-51 8Z"],
    ["santa-hat-trim", "M184 49l68-9"],
    ["santa-arm", "M218 74c-19-2-35 8-43 22"],
    ["santa-sack", "M246 47c14-16 36-12 39 6 2 16-10 32-27 37"],
    ["sleigh-gift-ribbon", "M111 96v49m-25-36h50"]
  ];

  for (const [className, pathData] of paths) {
    const path = document.createElementNS(svgNamespace, "path");
    path.classList.add("santa-sleigh__shape", `santa-sleigh__${className}`);
    path.setAttribute("d", pathData);
    svg.append(path);
  }

  const pom = document.createElementNS(svgNamespace, "circle");
  pom.classList.add("santa-sleigh__pom");
  pom.setAttribute("cx", "254");
  pom.setAttribute("cy", "26");
  pom.setAttribute("r", "6");
  svg.append(pom);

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
  return { box, lid };
}

function mountSantaSleigh(section, reducedMotionQuery) {
  const art = createSceneArt(section, "scene-art--santa");
  const sleigh = createSantaSleigh();
  const { box: fallingGift } = createGiftBox("gift-box__decoration gift-box__falling");
  art.append(sleigh, fallingGift);

  if (reducedMotionQuery.matches) {
    gsap.set(sleigh, { x: 0, opacity: 1 });
    gsap.set(fallingGift, { y: 0, opacity: 1 });
    return () => art.remove();
  }

  const ride = gsap.fromTo(
    sleigh,
    { x: () => -window.innerWidth * 1.2, opacity: 0.6 },
    {
      x: () => window.innerWidth * 1.2,
      opacity: 1,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        invalidateOnRefresh: true
      }
    }
  );
  const drop = gsap.fromTo(
    fallingGift,
    { y: -110, opacity: 0, rotation: -12 },
    {
      y: 760,
      opacity: 1,
      rotation: 0,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "center 65%",
        end: "bottom 45%",
        scrub: true
      }
    }
  );

  const removeMotionListener = onReducedMotion(reducedMotionQuery, () => {
    stopTweens([ride, drop]);
    gsap.set(sleigh, { clearProps: "transform,opacity" });
    gsap.set(fallingGift, { y: 0, opacity: 1, rotation: 0 });
  });

  return () => {
    removeMotionListener();
    stopTweens([ride, drop]);
    art.remove();
  };
}

function mountGiftOpening(section, finaleSection, reducedMotionQuery) {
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
  const { box, lid } = createGiftBox("gift-box__decoration");
  giftButton.append(box);

  const jellyfish = [
    createJellyfish("gift-opening__jellyfish gift-opening__jellyfish--one"),
    createJellyfish("gift-opening__jellyfish gift-opening__jellyfish--two")
  ];
  const sparkles = Array.from({ length: 8 }, (_, index) => {
    const sparkle = document.createElement("span");
    sparkle.className = `gift-opening__sparkle gift-opening__sparkle--${index + 1}`;
    sparkle.setAttribute("aria-hidden", "true");
    return sparkle;
  });

  art.append(glow, ...jellyfish, ...sparkles);
  contentContainer.append(giftButton, art);

  const finaleContent = finaleSection.querySelector(".section__content");
  finaleSection.classList.add("finale-locked");
  finaleSection.inert = true;
  finaleSection.setAttribute("aria-hidden", "true");

  let opened = false;
  let timeline = null;
  let questionTween = null;
  let questionScrollTimeout = null;

  function revealQuestion() {
    finaleSection.classList.remove("finale-locked");
    finaleSection.inert = false;
    finaleSection.setAttribute("aria-hidden", "false");

    if (reducedMotionQuery.matches) {
      gsap.set(finaleContent, { clearProps: "opacity,transform" });
    } else {
      questionTween = gsap.fromTo(
        finaleContent,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: "power2.out" }
      );
    }

    questionScrollTimeout = window.setTimeout(() => {
      questionScrollTimeout = null;
      ScrollTrigger.refresh();
      finaleSection.scrollIntoView({ block: "start", behavior: "auto" });
    }, reducedMotionQuery.matches ? 0 : 550);
  }

  function finishOpeningWithoutMotion() {
    timeline?.kill();
    timeline = null;
    giftButton.classList.add("is-open");
    giftButton.setAttribute("aria-pressed", "true");
    giftButton.setAttribute("aria-label", content.ui.giftOpened);
    gsap.set(lid, { y: -20, rotation: -18, transformOrigin: "left bottom" });
    gsap.set(glow, { scale: 1.4, opacity: 0.9 });
    gsap.set(jellyfish, { y: -110, opacity: 1 });
    gsap.set(sparkles, { y: -85, opacity: 1 });
    revealQuestion();
  }

  function handleGiftClick() {
    if (opened) {
      return;
    }
    opened = true;
    giftButton.classList.add("is-open");
    giftButton.setAttribute("aria-pressed", "true");
    giftButton.setAttribute("aria-label", content.ui.giftOpened);

    if (reducedMotionQuery.matches) {
      finishOpeningWithoutMotion();
      return;
    }

    timeline = gsap.timeline({
      onComplete: () => {
        timeline = null;
        revealQuestion();
      }
    });
    timeline
      .to(lid, {
        y: -24,
        rotation: -22,
        transformOrigin: "left bottom",
        duration: 0.5,
        ease: "power2.out"
      })
      .to(
        glow,
        { scale: 1.5, opacity: 0.95, duration: 0.45, ease: "power1.out" },
        "-=0.12"
      )
      .to(
        jellyfish,
        {
          y: -120,
          opacity: 1,
          rotation: (index) => (index === 0 ? -8 : 8),
          duration: 0.8,
          stagger: 0.18,
          ease: "power2.out"
        },
        "-=0.1"
      )
      .to(
        sparkles,
        {
          y: (index) => -70 - (index % 3) * 25,
          opacity: 1,
          scale: 1,
          duration: 0.75,
          stagger: 0.045,
          ease: "power2.out"
        },
        "-=0.52"
      );
  }

  function handleReducedMotionChange(event) {
    if (event.matches && opened && timeline) {
      finishOpeningWithoutMotion();
    }
  }

  giftButton.addEventListener("click", handleGiftClick);
  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

  return () => {
    giftButton.removeEventListener("click", handleGiftClick);
    reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
    timeline?.kill();
    questionTween?.kill();
    if (questionScrollTimeout !== null) {
      window.clearTimeout(questionScrollTimeout);
    }
    art.remove();
    giftButton.remove();
    finaleSection.classList.remove("finale-locked");
    finaleSection.inert = false;
    finaleSection.removeAttribute("aria-hidden");
  };
}

function mountFinaleEffects(finaleSection, travellingStar, reducedMotionQuery) {
  const art = createSceneArt(finaleSection, "scene-art--finale");
  const jellyfish = createJellyfish("finale-jellyfish");
  jellyfish.style.opacity = "0";
  art.append(jellyfish);

  const confetti = Array.from({ length: 28 }, (_, index) => {
    const piece = document.createElement("span");
    piece.className = `finale-confetti finale-confetti--${(index % 4) + 1}`;
    piece.setAttribute("aria-hidden", "true");
    piece.style.left = `${(index * 37) % 100}%`;
    piece.style.top = `${(index * 19) % 30}%`;
    art.append(piece);
    return piece;
  });

  let celebration = null;
  let celebrated = false;

  function starMeetingPosition() {
    const jellyBounds = jellyfish.getBoundingClientRect();
    const starBounds = travellingStar.getBoundingClientRect();
    const currentX = Number(gsap.getProperty(travellingStar, "x")) || 0;
    const currentY = Number(gsap.getProperty(travellingStar, "y")) || 0;
    return {
      x: currentX + jellyBounds.left + jellyBounds.width / 2 -
        (starBounds.left + starBounds.width / 2),
      y: currentY + jellyBounds.top + jellyBounds.height / 2 -
        (starBounds.top + starBounds.height / 2)
    };
  }

  function celebrateYes() {
    if (celebrated) {
      return;
    }
    celebrated = true;
    const starPosition = starMeetingPosition();
    if (reducedMotionQuery.matches) {
      gsap.set(jellyfish, { opacity: 1 });
      gsap.set(travellingStar, { ...starPosition, scale: 1.35 });
      gsap.set(confetti, { y: 0, opacity: 0.8 });
      return;
    }

    celebration = gsap.timeline();
    celebration
      .to(jellyfish, { opacity: 1, duration: 0.3, ease: "power1.out" })
      .to(
        travellingStar,
        {
          ...starPosition,
          scale: 1.35,
          duration: 1.1,
          ease: "power2.inOut"
        },
        "-=0.1"
      )
      .fromTo(
        confetti,
        { y: -window.innerHeight * 0.6, opacity: 0, rotation: -35, scale: 0.7 },
        {
          y: window.innerHeight * 0.55,
          opacity: (index) => (index % 3 === 0 ? 0 : 0.9),
          rotation: (index) => (index % 2 === 0 ? 175 : -175),
          scale: 1,
          duration: (index) => 1.8 + (index % 5) * 0.15,
          stagger: { each: 0.035, from: "random" },
          ease: "none"
        },
        "-=0.2"
      );
  }

  function cancelYesCelebration() {
    celebration?.kill();
    celebration = null;
    celebrated = false;
    gsap.set(confetti, { clearProps: "transform,opacity" });
    gsap.set(jellyfish, { opacity: 0 });
    gsap.set(travellingStar, { clearProps: "transform" });
  }

  function handleReducedMotionChange(event) {
    if (event.matches && celebration) {
      celebration.kill();
      celebration = null;
      gsap.set(confetti, { y: 0, opacity: 0.8 });
      gsap.set(jellyfish, { opacity: 1 });
      gsap.set(travellingStar, { ...starMeetingPosition(), scale: 1.35 });
    }
  }

  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

  return {
    celebrateYes,
    cancelYesCelebration,
    cleanup() {
      reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
      celebration?.kill();
      art.remove();
    }
  };
}

function addDriftingJellyfish(section, reducedMotionQuery) {
  const art = createSceneArt(section, "scene-art--drifting-jellyfish");
  const jellyfish = [
    createJellyfish("jellyfish--drift-one"),
    createJellyfish("jellyfish--drift-two"),
    createJellyfish("jellyfish--drift-three")
  ];
  art.append(...jellyfish);

  if (reducedMotionQuery.matches) {
    return () => art.remove();
  }

  const tweens = jellyfish.map((jelly, index) =>
    gsap.to(jelly, {
      x: index % 2 === 0 ? 22 : -18,
      y: index % 2 === 0 ? -16 : 20,
      rotation: index % 2 === 0 ? 6 : -5,
      duration: 3.2 + index * 0.4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        toggleActions: "play pause resume pause"
      }
    })
  );

  const removeMotionListener = onReducedMotion(reducedMotionQuery, () => {
    stopTweens(tweens);
    gsap.set(jellyfish, { clearProps: "transform" });
  });

  return () => {
    removeMotionListener();
    stopTweens(tweens);
    art.remove();
  };
}

function lightJellyfish(section, reducedMotionQuery) {
  const art = createSceneArt(section, "scene-art--jellyfish-lights");
  const jellyfish = Array.from({ length: 5 }, (_, index) =>
    createJellyfish(`jellyfish--light-${index + 1}`)
  );
  art.append(...jellyfish);

  if (reducedMotionQuery.matches) {
    gsap.set(jellyfish, { opacity: 1 });
    return () => art.remove();
  }

  const tween = gsap.fromTo(
    jellyfish,
    { opacity: 0.18 },
    {
      opacity: 1,
      duration: 0.4,
      stagger: 0.22,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top 78%",
        end: "center 34%",
        scrub: true
      }
    }
  );

  const removeMotionListener = onReducedMotion(reducedMotionQuery, () => {
    stopTweens([tween]);
    gsap.set(jellyfish, { opacity: 1 });
  });

  return () => {
    removeMotionListener();
    stopTweens([tween]);
    art.remove();
  };
}

function enablePolaroidFlip(section) {
  const cards = Array.from(section.querySelectorAll(".polaroid"));
  const handleFlip = (event) => {
    const card = event.currentTarget;
    const isFlipped = card.classList.toggle("is-flipped");
    card.setAttribute("aria-pressed", String(isFlipped));
  };

  for (const card of cards) {
    card.addEventListener("click", handleFlip);
  }

  return () => {
    for (const card of cards) {
      card.removeEventListener("click", handleFlip);
    }
  };
}

const effectsBySceneName = new Map([
  [
    "คืนหิมะตก",
    {
      kind: "parallax",
      mount: (section, reducedMotionQuery) =>
        animateParallax(section, "snow", reducedMotionQuery)
    }
  ],
  ["ดำลงทะเล", { kind: "line-reveal", mount: animateLines }],
  ["คืนของเรา", { kind: "jellyfish-drift", mount: addDriftingJellyfish }],
  [
    "วันที่ยาก",
    {
      kind: "parallax",
      mount: (section, reducedMotionQuery) =>
        animateParallax(section, "storm", reducedMotionQuery)
    }
  ],
  ["สิ่งที่ผมชอบในตัวเธอ", { kind: "jellyfish-lighting", mount: lightJellyfish }],
  ["แกลเลอรี", { kind: "polaroid-flip", mount: enablePolaroidFlip }],
  ["ซานต้า", { kind: "sleigh-scroll", mount: mountSantaSleigh }],
  [
    "เปิดกล่อง",
    {
      kind: "gift-opening",
      mount: (section, reducedMotionQuery, context) =>
        mountGiftOpening(section, context.finaleSection, reducedMotionQuery)
    }
  ]
]);

export function getSceneEffectKind(sceneName) {
  return effectsBySceneName.get(sceneName)?.kind ?? null;
}

export function animateStoryScenes(sections, reducedMotionQuery, travellingStar) {
  const sectionsByName = new Map(
    sections.map((section) => [
      section.querySelector(".section__heading")?.textContent,
      section
    ])
  );
  const cleanups = [];
  const finaleHeading = content.sections.find((section) => section.choices?.length)?.heading;
  const finaleSection = sectionsByName.get(finaleHeading);
  if (!finaleSection) {
    throw new Error("Cannot find the final question scene.");
  }
  const context = { finaleSection };

  for (const [sceneName, effect] of effectsBySceneName) {
    const section = sectionsByName.get(sceneName);
    if (!section) {
      throw new Error(`Cannot find story scene "${sceneName}".`);
    }
    cleanups.push(effect.mount(section, reducedMotionQuery, context));
  }

  const finaleEffects = mountFinaleEffects(
    finaleSection,
    travellingStar,
    reducedMotionQuery
  );
  cleanups.push(() => finaleEffects.cleanup());

  function cleanupEffects() {
    for (const cleanup of cleanups.reverse()) {
      cleanup();
    }
    cleanups.length = 0;
  }

  return {
    celebrateYes: finaleEffects.celebrateYes,
    cancelYesCelebration: finaleEffects.cancelYesCelebration,
    cleanup: cleanupEffects
  };
}
