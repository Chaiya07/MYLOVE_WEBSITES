import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { startOptionalPlayback } from "./audio-playback.js";
import { content } from "./content.js";
import { createParticleLayer } from "./particles.js";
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
travellingStar.append(starShape);
const setStarY = gsap.quickSetter(travellingStar, "y", "px");

const opening = document.createElement("div");
opening.className = "opening-screen";
opening.setAttribute("role", "dialog");
opening.setAttribute("aria-modal", "true");

const openingPanel = document.createElement("div");
openingPanel.className = "opening-panel";

const envelopeIcon = document.createElementNS(svgNamespace, "svg");
envelopeIcon.classList.add("envelope-icon");
envelopeIcon.setAttribute("viewBox", "0 0 24 18");
envelopeIcon.setAttribute("aria-hidden", "true");
const envelopeShape = document.createElementNS(svgNamespace, "path");
envelopeShape.setAttribute("d", "M2 2h20v14H2zM2 3l10 8 10-8");
envelopeIcon.append(envelopeShape);

const openingHeading = document.createElement("h1");
openingHeading.className = "opening-heading";
openingHeading.textContent = content.ui.openingHeading;
opening.id = "opening-dialog";
opening.setAttribute("aria-labelledby", "opening-heading");
openingHeading.id = "opening-heading";

const openingAddress = document.createElement("p");
openingAddress.className = "opening-address";
openingAddress.textContent = content.ui.openingAddress;

const beginButton = document.createElement("button");
beginButton.className = "control-button begin-button";
beginButton.type = "button";
beginButton.textContent = content.ui.begin;

openingPanel.append(envelopeIcon, openingHeading, openingAddress, beginButton);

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

page.append(skipLink, story, opening, christmasLights, travellingStar);
app.append(page);

const audio = new Audio(content.audio.source);
audio.loop = true;
audio.preload = "none";
audio.volume = content.audio.volume;

let audioStarted = false;
let isMuted = false;
let starHasMetJellyfish = false;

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
  page.append(controls);
  opening.hidden = true;
  story.inert = false;
  story.focus();
  playAudio();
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
  if (!choiceButton || !story.contains(choiceButton)) {
    return;
  }

  const responseId = choiceButton.dataset.responseTarget;
  const responses = Array.from(story.querySelectorAll("[data-response]"));
  const selectedResponse = responses.find(
    (response) => response.dataset.response === responseId
  );
  if (!selectedResponse) {
    throw new Error(`No story response configured for "${responseId}".`);
  }

  for (const response of responses) {
    response.hidden = response !== selectedResponse;
  }
  for (const button of story.querySelectorAll("[data-response-target]")) {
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
        button.textContent = content.ui.copied;
        button.setAttribute("aria-label", content.ui.copied);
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
story.addEventListener("click", handleStoryChoice);
story.addEventListener("click", handleCopyAction);
beginButton.focus();

const cleanupCallbacks = mountedSections.map((mounted) => mounted.cleanup);
const storyEffects = animateStoryScenes(
  mountedSections.map((mounted) => mounted.element),
  reducedMotionQuery,
  travellingStar
);
cleanupCallbacks.push(() => storyEffects.cleanup());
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

const particleLayer = createParticleLayer();
cleanupCallbacks.push(() => particleLayer.destroy());

function updateScrollDecorations(trigger) {
  particleLayer.setProgress(trigger.progress);
  if (!reducedMotionQuery.matches && !starHasMetJellyfish) {
    setStarY(trigger.progress * Math.max(0, window.innerHeight - 128));
  }
}

const progressTrigger = ScrollTrigger.create({
  start: 0,
  end: () => ScrollTrigger.maxScroll(window),
  onUpdate: updateScrollDecorations,
  onRefresh: updateScrollDecorations
});
cleanupCallbacks.push(() => progressTrigger.kill());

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
  for (const callback of cleanupCallbacks) {
    callback();
  }
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
}

window.addEventListener("pagehide", screenCleanup, { once: true });
