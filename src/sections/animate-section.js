import { gsap } from "gsap";

export function animateSection(section, from) {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotionQuery.matches) {
    return () => {};
  }

  const content = section.querySelector(".section__content");
  const tween = gsap.fromTo(
    content,
    {
      opacity: 0,
      x: from.x ?? 0,
      y: from.y ?? 0,
      scale: from.scale ?? 1
    },
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top 88%",
        end: "center 48%",
        scrub: 0.6
      }
    }
  );

  function handleReducedMotionChange(event) {
    if (!event.matches) {
      return;
    }
    tween.scrollTrigger?.kill();
    tween.kill();
    content.style.opacity = "1";
    content.style.transform = "none";
  }

  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

  return () => {
    reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
    tween.scrollTrigger?.kill();
    tween.kill();
  };
}
