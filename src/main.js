import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { content } from "./content.js";
import { createParticleLayer } from "./particles.js";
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

const opening = document.createElement("div");
opening.className = "opening-screen";
opening.setAttribute("role", "dialog");
opening.setAttribute("aria-modal", "true");

const openingPanel = document.createElement("div");
openingPanel.className = "opening-panel";

const openingHeading = document.createElement("h1");
openingHeading.className = "opening-heading";
openingHeading.textContent = content.ui.openingHeading;
opening.id = "opening-dialog";
opening.setAttribute("aria-labelledby", "opening-heading");
openingHeading.id = "opening-heading";

const openingPlaceholder = document.createElement("p");
openingPlaceholder.className = "opening-placeholder";
openingPlaceholder.textContent = content.ui.openingPlaceholder;

const beginButton = document.createElement("button");
beginButton.className = "control-button begin-button";
beginButton.type = "button";
beginButton.textContent = content.ui.begin;

openingPanel.append(openingHeading, openingPlaceholder, beginButton);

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

page.append(skipLink, story, opening);
app.append(page);

const audio = new Audio(content.audio.source);
audio.loop = true;
audio.preload = "none";
audio.volume = content.audio.volume;

let audioStarted = false;
let isMuted = false;

function showAudioError() {
  audioStatus.textContent = content.ui.audioError;
}

function playAudio() {
  audio.play().then(
    () => {
      audioStarted = true;
      audioStatus.textContent = "";
    },
    () => {
      showAudioError();
    }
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

beginButton.addEventListener("click", handleBegin);
muteButton.addEventListener("click", handleMuteToggle);
audio.addEventListener("error", showAudioError);
beginButton.focus();

const cleanupCallbacks = mountedSections.map((mounted) => mounted.cleanup);
const particleLayer = createParticleLayer();
cleanupCallbacks.push(() => particleLayer.destroy());

const progressTrigger = ScrollTrigger.create({
  start: 0,
  end: () => ScrollTrigger.maxScroll(window),
  onUpdate: (trigger) => particleLayer.setProgress(trigger.progress),
  onRefresh: (trigger) => particleLayer.setProgress(trigger.progress)
});
cleanupCallbacks.push(() => progressTrigger.kill());

let lenis = null;
let lenisTick = null;
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(pointer: fine)");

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
  audio.pause();
  for (const callback of cleanupCallbacks) {
    callback();
  }
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
}

window.addEventListener("pagehide", screenCleanup, { once: true });
