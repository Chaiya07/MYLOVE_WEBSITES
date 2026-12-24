import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { startOptionalPlayback } from "./audio-playback.js";
import { content } from "./content.js";
import { createParticleLayer } from "./particles.js";
import { createAdaptiveQuality, getInitialQuality } from "./adaptive-quality.js";
import { animateStoryScenes } from "./scene-effects.js";
import { mountSection as mountSection1 } from "./sections/section-01.js";
import { mountSection as mountSection2 } from "./sections/section-02.js";
import { mountSection as mountSection3 } from "./sections/section-03.js";
import { mountSection as mountSection4 } from "./sections/section-04.js";
import { mountSection as mountSection5 } from "./sections/section-05.js";
import { mountSection as mountSection6 } from "./sections/section-06.js";
import { mountSection as mountSection7 } from "./sections/section-07.js";
import { mountSection as mountSection8 } from "./sections/section-08.js";
import { mountSection as mountSection9 } from "./sections/section-09.js";
import { createSunriseWorld } from "./sunrise-world.js";
import { positionTransitionLight } from "./transition-light.js";
import "./style.css";

gsap.registerPlugin(ScrollTrigger);

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(pointer: fine)");

const sectionModules = [
  mountSection1,
  mountSection2,
  mountSection3,
  mountSection4,
  mountSection5,
  mountSection6,
  mountSection7,
  mountSection8,
  mountSection9
];

if (content.sections.length !== sectionModules.length) {
  throw new Error("The story content and section modules must contain nine entries.");
}

const app = document.querySelector("#app");
const page = document.createElement("div");
page.className = "page-shell";

const worldBackground = document.createElement("div");
worldBackground.className = "world-background";
worldBackground.setAttribute("aria-hidden", "true");
const oceanBackground = document.createElement("div");
oceanBackground.className = "world-background__ocean";
worldBackground.append(oceanBackground);
const actorsLayer = document.createElement("div");
actorsLayer.className = "actors-layer";
actorsLayer.setAttribute("aria-hidden", "true");

const skipLink = document.createElement("a");
skipLink.className = "skip-link";
skipLink.href = "#story";
skipLink.textContent = content.ui.skipLink;

const christmasLights = document.createElement("div");
christmasLights.className = "christmas-lights";
christmasLights.setAttribute("aria-hidden", "true");
const lightBulbs = Array.from({ length: 8 }, () => {
  const bulb = document.createElement("span");
  bulb.className = "christmas-light";
  christmasLights.append(bulb);
  return bulb;
});

const svgNamespace = "http://www.w3.org/2000/svg";
const travellingStar = document.createElementNS(svgNamespace, "svg");
travellingStar.classList.add("travelling-star");
travellingStar.setAttribute("viewBox", "0 0 24 24");
travellingStar.setAttribute("aria-hidden", "true");
travellingStar.setAttribute("focusable", "false");
const starShape = document.createElementNS(svgNamespace, "path");
starShape.setAttribute(
  "d",
  "M12 1.5 14.9 8.4 22.3 9 16.7 13.8 18.4 21 12 17.2 5.6 21 7.3 13.8 1.7 9 9.1 8.4Z"
);
const starTrail = document.createElementNS(svgNamespace, "path");
starTrail.classList.add("travelling-star__trail");
starTrail.setAttribute("d", "M8 18C5 21 3 21 1.5 20M8 14C5 16 3 16 1.5 15");
travellingStar.append(starTrail, starShape);
const setStarY = gsap.quickSetter(travellingStar, "y", "px");

const opening = document.createElement("div");
opening.className = "opening-screen";
opening.setAttribute("role", "dialog");
opening.setAttribute("aria-modal", "true");

const openingPanel = document.createElement("div");
openingPanel.className = "opening-panel";

const envelopeStage = document.createElement("div");
envelopeStage.className = "envelope-stage";
envelopeStage.setAttribute("aria-hidden", "true");
const envelopeGlow = document.createElement("span");
envelopeGlow.className = "envelope-glow";
const envelopeArt = document.createElementNS(svgNamespace, "svg");
envelopeArt.classList.add("envelope-art");
envelopeArt.setAttribute("viewBox", "0 0 360 260");
envelopeArt.setAttribute("focusable", "false");
const envelopeLetter = document.createElementNS(svgNamespace, "rect");
envelopeLetter.classList.add("envelope-art__letter");
envelopeLetter.setAttribute("x", "78");
envelopeLetter.setAttribute("y", "46");
envelopeLetter.setAttribute("width", "204");
envelopeLetter.setAttribute("height", "166");
envelopeLetter.setAttribute("rx", "8");
const letterLines = document.createElementNS(svgNamespace, "path");
letterLines.classList.add("envelope-art__lines");
letterLines.setAttribute("d", "M115 102h130M115 127h130M115 152h88");
const envelopeBody = document.createElementNS(svgNamespace, "path");
envelopeBody.classList.add("envelope-art__body");
envelopeBody.setAttribute("d", "M34 108 180 209l146-101v112a16 16 0 0 1-16 16H50a16 16 0 0 1-16-16Z");
const envelopeFlap = document.createElementNS(svgNamespace, "path");
envelopeFlap.classList.add("envelope-art__flap");
envelopeFlap.setAttribute("d", "M34 108 180 20l146 88-146 101Z");
const envelopeSeal = document.createElementNS(svgNamespace, "circle");
envelopeSeal.classList.add("envelope-art__seal");
envelopeSeal.setAttribute("cx", "180");
envelopeSeal.setAttribute("cy", "114");
envelopeSeal.setAttribute("r", "22");
const sealStar = document.createElementNS(svgNamespace, "path");
sealStar.classList.add("envelope-art__seal-star");
sealStar.setAttribute("d", "m180 99 4.5 10.5 11.5 1-8.7 7.4 2.5 11.2-9.8-6-9.8 6 2.5-11.2-8.7-7.4 11.5-1Z");
envelopeArt.append(
  envelopeLetter,
  letterLines,
  envelopeBody,
  envelopeFlap,
  envelopeSeal,
  sealStar
);
envelopeStage.append(envelopeGlow, envelopeArt);

opening.id = "opening-dialog";
opening.setAttribute("aria-labelledby", "opening-address");

const openingAddress = document.createElement("p");
openingAddress.className = "opening-address";
openingAddress.id = "opening-address";
openingAddress.textContent = content.ui.openingAddress;

const beginButton = document.createElement("button");
beginButton.className = "control-button begin-button";
beginButton.type = "button";
beginButton.textContent = content.ui.begin;

openingPanel.append(envelopeStage, openingAddress, beginButton);

const controls = document.createElement("div");
controls.className = "site-controls";

const muteButton = document.createElement("button");
muteButton.className = "control-button mute-button";
muteButton.type = "button";
muteButton.textContent = content.ui.mute;
muteButton.setAttribute("aria-pressed", "false");
muteButton.setAttribute("aria-label", content.ui.mute);

const audioStatus = document.createElement("p");
audioStatus.className = "audio-status";
audioStatus.setAttribute("role", "status");
audioStatus.setAttribute("aria-live", "polite");

controls.append(muteButton, audioStatus);
opening.append(openingPanel, controls);

const story = document.createElement("main");
story.className = "story";
story.id = "story";
story.tabIndex = -1;
story.inert = true;

const mountedSections = content.sections.map((sectionData, index) =>
  sectionModules[index](sectionData, index)
);
story.append(...mountedSections.map((mounted) => mounted.element));
const questionData = content.sections.find((section) => section.choices?.length);
if (!questionData) {
  throw new Error("The story is missing its final question.");
}
const questionSection = story.querySelector(
  `[aria-labelledby="${questionData.id}-heading"]`
);
if (!questionSection) {
  throw new Error("The final question section is missing from the story.");
}
const answerButtons = Array.from(questionSection.querySelectorAll("[data-response-target]"));
if (answerButtons.length !== 2) {
  throw new Error("The final question must have exactly two answer buttons.");
}

page.append(
  worldBackground,
  skipLink,
  story,
  actorsLayer,
  opening,
  christmasLights,
  travellingStar
);
app.append(page);
const transitionLight = document.createElement("div");
transitionLight.className = "transition-light";
transitionLight.setAttribute("aria-hidden", "true");
transitionLight.setAttribute("inert", "");
document.body.append(transitionLight);

function setTransitionLightOrigin(x, y) {
  const point = positionTransitionLight(x, y, window.innerWidth, window.innerHeight);
  gsap.set(transitionLight, {
    x: point.x,
    y: point.y,
    scale: point.scale,
    opacity: point.opacity
  });
  return point.coverScale;
}

function resetTransitionLight() {
  gsap.set(transitionLight, { clearProps: "transform,opacity" });
}

let sunriseWorldController = null;
let sunriseActive = false;

function activateSunriseWorld() {
  if (sunriseActive) {
    return;
  }
  if (!sunriseWorldController) {
    throw new Error("The sunrise world must be mounted before the gift is opened.");
  }
  sunriseActive = true;
  page.classList.add("is-sunrise");
  story.hidden = true;
  story.inert = true;
  sunriseWorldController.element.hidden = false;
  sunriseWorldController.element.inert = false;
  skipLink.href = "#sunrise-world";
  setStarY(0);
  resetScrollPosition();
  for (const trigger of ScrollTrigger.getAll()) {
    if (trigger !== progressTrigger) {
      trigger.kill(false);
    }
  }
  if (sceneObserver) {
    for (const mounted of mountedSections) {
      if (story.contains(mounted.element)) {
        sceneObserver.unobserve(mounted.element);
      }
    }
  }
  cachedMetrics = null;
  sunriseWorldController.activate();
  ScrollTrigger.refresh();
}

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

const audio = new Audio(content.audio.source);
audio.loop = true;
audio.preload = "none";
audio.volume = content.audio.volume;

let audioStarted = false;
let isMuted = false;
let starHasMetJellyfish = false;
let openingStarted = false;
let openingTimeline = null;

function showAudioError() {
  audioStatus.textContent = content.ui.audioError;
}

function playAudio() {
  startOptionalPlayback(
    audio,
    () => {
      audioStarted = true;
      audioStatus.textContent = "";
    },
    showAudioError
  );
}

function handleBegin() {
  if (openingStarted) {
    return;
  }
  openingStarted = true;
  beginButton.disabled = true;
  resetScrollPosition();
  page.append(controls);
  playAudio();

  function finishOpening() {
    openingTimeline = null;
    opening.hidden = true;
    opening.style.opacity = "";
    story.inert = false;
    story.focus();
    resetTransitionLight();
    ScrollTrigger.refresh();
  }

  if (reducedMotionQuery.matches) {
    openingTimeline = gsap.to(opening, {
      opacity: 0,
      duration: 0.2,
      onComplete: finishOpening
    });
    return;
  }

  const sealBounds = envelopeSeal.getBoundingClientRect();
  const coverScale = setTransitionLightOrigin(
    sealBounds.left + sealBounds.width / 2,
    sealBounds.top + sealBounds.height / 2
  );
  gsap.set(story, { transformOrigin: "center top" });
  openingTimeline = gsap.timeline({ onComplete: finishOpening });
  openingTimeline
    .to(envelopeSeal, {
      scale: 0.58,
      rotation: 20,
      transformOrigin: "center",
      duration: 0.18,
      ease: "power2.in"
    })
    .to(
      envelopeFlap,
      {
        rotationX: -165,
        transformOrigin: "50% 0%",
        duration: 0.48,
        ease: "power2.inOut"
      },
      0.12
    )
    .to(
      envelopeLetter,
      { y: -54, rotation: -2, duration: 0.5, ease: "power2.out" },
      0.28
    )
    .to(
      letterLines,
      { y: -54, opacity: 0.15, duration: 0.5, ease: "power2.out" },
      0.28
    )
    .to(
      envelopeGlow,
      { scale: 5.2, opacity: 0.92, duration: 0.75, ease: "power2.in" },
      0.1
    )
    .to(
      transitionLight,
      { scale: coverScale, opacity: 1, duration: 0.82, ease: "power2.in" },
      0.42
    )
    .call(
      () => {
        opening.hidden = true;
        story.inert = false;
        gsap.set(story, { scale: 1.04 });
        story.focus();
        ScrollTrigger.refresh();
      },
      [],
      1.27
    )
    .to(
      transitionLight,
      { opacity: 0, duration: 0.96, ease: "power1.out" },
      1.62
    )
    .to(
      story,
      { scale: 1, duration: 0.96, ease: "power2.out" },
      1.62
    );
}
function handleMuteToggle() {
  isMuted = !isMuted;
  audio.muted = isMuted;
  const label = isMuted ? content.ui.unmute : content.ui.mute;
  muteButton.textContent = label;
  muteButton.setAttribute("aria-label", label);
  muteButton.setAttribute("aria-pressed", String(isMuted));

  if (audioStarted && !isMuted && audio.paused) {
    playAudio();
  }
}

function handleStoryChoice(event) {
  if (!(event.target instanceof Element)) {
    return;
  }

  const choiceButton = event.target.closest("button[data-response-target]");
  if (!choiceButton || !page.contains(choiceButton)) {
    return;
  }

  const responseId = choiceButton.dataset.responseTarget;
  const responses = Array.from(questionSection.querySelectorAll("[data-response]"));
  const selectedResponse = responses.find(
    (response) => response.dataset.response === responseId
  );
  if (!selectedResponse) {
    throw new Error(`No story response configured for "${responseId}".`);
  }

  for (const response of responses) {
    response.hidden = response !== selectedResponse;
  }
  for (const button of questionSection.querySelectorAll("[data-response-target]")) {
    button.setAttribute("aria-pressed", String(button === choiceButton));
  }

  const copyButton = questionSection.querySelector("[data-copy-text]");
  const copyStatus = questionSection.querySelector(".section__copy-status");
  if (responseId === "yes") {
    starHasMetJellyfish = true;
    copyButton.hidden = false;
    copyButton.textContent = questionData.copyActionLabel;
    copyButton.setAttribute("aria-label", questionData.copyActionLabel);
    copyStatus.textContent = "";
    storyEffects.celebrateYes();
  } else {
    starHasMetJellyfish = false;
    storyEffects.cancelYesCelebration();
    const maxScroll = ScrollTrigger.maxScroll(window);
    setStarY(
      maxScroll > 0
        ? (window.scrollY / maxScroll) * Math.max(0, window.innerHeight - 128)
        : 0
    );
    copyButton.hidden = true;
    copyStatus.textContent = "";
  }
}

function handleCopyAction(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("button[data-copy-text]");
  if (!button || !questionSection.contains(button)) {
    return;
  }

  const status = questionSection.querySelector(".section__copy-status");
  if (typeof navigator.clipboard?.writeText !== "function") {
    status.textContent = content.ui.copyError;
    return;
  }

  Promise.resolve()
    .then(() => navigator.clipboard.writeText(button.dataset.copyText))
    .then(
      () => {
        status.textContent = content.ui.copied;
      },
      () => {
        status.textContent = content.ui.copyError;
      }
    );
}

beginButton.addEventListener("click", handleBegin);
muteButton.addEventListener("click", handleMuteToggle);
audio.addEventListener("error", showAudioError);
page.addEventListener("click", handleStoryChoice);
page.addEventListener("click", handleCopyAction);
beginButton.focus();

const cleanupCallbacks = mountedSections.map((mounted) => mounted.cleanup);
const particleLayer = createParticleLayer(actorsLayer);
cleanupCallbacks.push(() => particleLayer.destroy());

const isTouchDevice =
  window.matchMedia("(pointer: coarse)").matches ||
  (navigator.maxTouchPoints ?? 0) > 0;
const initialQuality = getInitialQuality({
  isTouch: isTouchDevice,
  hardwareConcurrency: navigator.hardwareConcurrency || 8
});
document.documentElement.dataset.quality = initialQuality;

const qualityMonitor = createAdaptiveQuality({
  initialQuality,
  onStepDown(nextQuality) {
    document.documentElement.dataset.quality = nextQuality;
    particleLayer.setLowQuality?.(true);
  }
});
if (initialQuality === "low") {
  particleLayer.setLowQuality?.(true);
}
const qualityTick = (_time, deltaMs) => {
  if (!document.hidden) {
    qualityMonitor.recordFrame(deltaMs);
  }
};
gsap.ticker.add(qualityTick);
cleanupCallbacks.push(() => gsap.ticker.remove(qualityTick));
const storyEffects = animateStoryScenes(
  mountedSections.map((mounted) => mounted.element),
  reducedMotionQuery,
  travellingStar,
  actorsLayer,
  {
    transitionLight,
    setTransitionLightOrigin,
    particleLayer,
    activateSunriseWorld,
    getSunriseWorld() {
      if (!sunriseWorldController) {
        throw new Error("The sunrise world must be mounted before the gift is opened.");
      }
      return sunriseWorldController;
    }
  }
);
cleanupCallbacks.push(() => storyEffects.cleanup());
const villageArt = mountedSections[0].element.querySelector(".scene-art");
if (!villageArt) {
  throw new Error('Cannot find the "คืนหิมะตก" artwork for the sunrise world.');
}
sunriseWorldController = createSunriseWorld(
  questionSection,
  villageArt.cloneNode(true),
  reducedMotionQuery
);
page.append(sunriseWorldController.element);
cleanupCallbacks.push(() => sunriseWorldController.cleanup());
let lightTween = null;
if (reducedMotionQuery.matches) {
  gsap.set(lightBulbs, { opacity: 1 });
} else {
  lightTween = gsap.fromTo(
    lightBulbs,
    { opacity: 0.2 },
    { opacity: 1, duration: 0.25, stagger: 0.18, ease: "none" }
  );
}

function handleDecorativeMotionChange(event) {
  if (event.matches) {
    lightTween?.kill();
    gsap.set(lightBulbs, { opacity: 1 });
    if (openingTimeline) {
      openingTimeline?.kill();
      openingTimeline = null;
      opening.hidden = true;
      opening.style.opacity = "";
      story.inert = false;
      gsap.set(story, { clearProps: "transform" });
      story.focus();
      resetTransitionLight();
      ScrollTrigger.refresh();
    }
    if (!starHasMetJellyfish) {
      setStarY(0);
    }
  }
}

reducedMotionQuery.addEventListener("change", handleDecorativeMotionChange);
cleanupCallbacks.push(() => {
  reducedMotionQuery.removeEventListener("change", handleDecorativeMotionChange);
  lightTween?.kill();
});

const diveSection = mountedSections.find(
  (mounted) => mounted.element.dataset.scene === "ดำลงทะเล"
)?.element;
if (!diveSection) {
  throw new Error('Cannot find the "ดำลงทะเล" scene for the particle transition.');
}
const likesSection = mountedSections.find(
  (mounted) => mounted.element.dataset.scene === "สิ่งที่ผมชอบในตัวมีโช"
)?.element;
if (!likesSection) {
  throw new Error('Cannot find the "สิ่งที่ผมชอบในตัวมีโช" scene for the plankton transition.');
}
const santaSection = mountedSections.find(
  (mounted) => mounted.element.dataset.scene === "ซานต้า"
)?.element;
if (!santaSection) {
  throw new Error('Cannot find the "ซานต้า" scene for the snow return.');
}

const skySceneNames = new Set([
  "คืนหิมะตก",
  "ซานต้า",
  questionData.heading
]);

let cachedMetrics = null;

function cacheSceneMetrics() {
  const vh = window.innerHeight;
  const scrollY = window.scrollY;
  const diveStart = diveSection.getBoundingClientRect().top + scrollY;
  const deepStart = likesSection.getBoundingClientRect().top + scrollY;
  const santaStart = santaSection.getBoundingClientRect().top + scrollY;
  const sceneBounds = mountedSections.map((mounted) => {
    const bounds = mounted.element.getBoundingClientRect();
    return {
      scene: mounted.element.dataset.scene,
      top: bounds.top + scrollY,
      bottom: bounds.bottom + scrollY
    };
  });
  cachedMetrics = {
    vh,
    transitionStart: diveStart - vh * 0.18,
    transitionLength: Math.max(vh * 1.05, 1),
    planktonStart: deepStart - vh * 0.35,
    planktonLength: Math.max(vh * 0.85, 1),
    seaToSnowStart: santaStart - vh * 0.25,
    seaToSnowLength: Math.max(vh * 0.82, 1),
    sceneBounds
  };
}

function updateScrollDecorations(trigger) {
  if (sunriseActive) {
    particleLayer.setProgress(0);
    particleLayer.setPlanktonProgress(0);
    particleLayer.setMeteorActive(false);
    oceanBackground.style.opacity = "0";
    return;
  }
  if (!cachedMetrics) {
    cacheSceneMetrics();
  }
  const scrollY = window.scrollY;
  const {
    vh,
    transitionStart,
    transitionLength,
    planktonStart,
    planktonLength,
    seaToSnowStart,
    seaToSnowLength,
    sceneBounds
  } = cachedMetrics;
  const snowToSea = Math.min(1, Math.max(0, (scrollY - transitionStart) / transitionLength));
  const bubblesToPlankton = Math.min(1, Math.max(0, (scrollY - planktonStart) / planktonLength));
  const seaToSnow = 1 - Math.min(1, Math.max(0, (scrollY - seaToSnowStart) / seaToSnowLength));
  const inReturnToSanta = scrollY >= seaToSnowStart;
  const bubbleProgress = inReturnToSanta ? 0 : snowToSea;
  const planktonProgress = inReturnToSanta ? seaToSnow : bubblesToPlankton;
  particleLayer.setProgress(bubbleProgress);
  particleLayer.setPlanktonProgress(planktonProgress);
  oceanBackground.style.opacity = String(trigger.progress);

  const viewportCenter = scrollY + vh / 2;
  const activeScene = sceneBounds.find(
    (entry) => entry.top <= viewportCenter && entry.bottom >= viewportCenter
  );
  particleLayer.setMeteorActive(skySceneNames.has(activeScene?.scene));

  if (!reducedMotionQuery.matches && !starHasMetJellyfish) {
    setStarY(trigger.progress * Math.max(0, vh - 128));
  }
}

const progressTrigger = ScrollTrigger.create({
  start: 0,
  end: () => ScrollTrigger.maxScroll(window),
  onUpdate: updateScrollDecorations,
  onRefresh: (trigger) => {
    cacheSceneMetrics();
    updateScrollDecorations(trigger);
  }
});
cleanupCallbacks.push(() => progressTrigger.kill());

let sceneObserver = null;
if ("IntersectionObserver" in window) {
  sceneObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.dataset.offscreen = entry.isIntersecting ? "false" : "true";
      }
    },
    { rootMargin: "18% 0px 18% 0px" }
  );
  for (const mounted of mountedSections) {
    mounted.element.dataset.offscreen = "true";
    sceneObserver.observe(mounted.element);
  }
  if (sunriseWorldController?.element) {
    for (const child of sunriseWorldController.element.children) {
      sceneObserver.observe(child);
    }
  }
  cleanupCallbacks.push(() => {
    sceneObserver?.disconnect();
    sceneObserver = null;
  });
}

function handleTabVisibility() {
  if (document.hidden) {
    gsap.globalTimeline.pause();
  } else {
    gsap.globalTimeline.resume();
  }
}
document.addEventListener("visibilitychange", handleTabVisibility);
cleanupCallbacks.push(() => {
  document.removeEventListener("visibilitychange", handleTabVisibility);
});

let lenis = null;
let lenisTick = null;

function startLenis() {
  if (!finePointerQuery.matches || reducedMotionQuery.matches || lenis) {
    return;
  }
  lenis = new Lenis({ autoRaf: false });
  lenis.on("scroll", ScrollTrigger.update);
  lenisTick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(lenisTick);
}

function stopLenis() {
  if (!lenis) {
    return;
  }
  gsap.ticker.remove(lenisTick);
  lenis.destroy();
  lenis = null;
  lenisTick = null;
}

function updateLenisPreference() {
  if (finePointerQuery.matches && !reducedMotionQuery.matches) {
    startLenis();
  } else {
    stopLenis();
  }
}

reducedMotionQuery.addEventListener("change", updateLenisPreference);
finePointerQuery.addEventListener("change", updateLenisPreference);
updateLenisPreference();
cleanupCallbacks.push(() => {
  reducedMotionQuery.removeEventListener("change", updateLenisPreference);
  finePointerQuery.removeEventListener("change", updateLenisPreference);
  stopLenis();
});

function resetScrollPosition() {
  if (lenis) {
    lenis.scrollTo(0, { immediate: true });
  }
  window.scrollTo(0, 0);
  ScrollTrigger.update();
}

window.addEventListener("pageshow", resetScrollPosition, { once: true });
cleanupCallbacks.push(() => {
  window.removeEventListener("pageshow", resetScrollPosition);
});

ScrollTrigger.config({ ignoreMobileResize: true });

let lastViewportWidth = window.innerWidth;
function handleWidthResize() {
  if (window.innerWidth !== lastViewportWidth) {
    lastViewportWidth = window.innerWidth;
    cachedMetrics = null;
    ScrollTrigger.refresh();
  }
}
window.addEventListener("resize", handleWidthResize, { passive: true });
cleanupCallbacks.push(() => {
  window.removeEventListener("resize", handleWidthResize);
});

let refreshedAfterLoad = false;
function refreshOnceAfterAssets() {
  if (refreshedAfterLoad || cleanedUp) {
    return;
  }
  refreshedAfterLoad = true;
  cachedMetrics = null;
  ScrollTrigger.refresh();
}
window.addEventListener("load", refreshOnceAfterAssets, { once: true });
document.fonts?.ready.then(refreshOnceAfterAssets);
cleanupCallbacks.push(() => {
  window.removeEventListener("load", refreshOnceAfterAssets);
});

ScrollTrigger.refresh();

let cleanedUp = false;
function screenCleanup() {
  if (cleanedUp) {
    return;
  }
  cleanedUp = true;
  beginButton.removeEventListener("click", handleBegin);
  muteButton.removeEventListener("click", handleMuteToggle);
  audio.removeEventListener("error", showAudioError);
  story.removeEventListener("click", handleStoryChoice);
  story.removeEventListener("click", handleCopyAction);
  audio.pause();
  openingTimeline?.kill();
  transitionLight.remove();
  for (const callback of cleanupCallbacks) {
    callback();
  }
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
}

window.addEventListener("pagehide", screenCleanup, { once: true });
