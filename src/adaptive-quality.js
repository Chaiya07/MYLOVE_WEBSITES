export const SLOW_FRAME_MS = 22;
export const SLOW_WINDOW_MS = 2000;

export function getInitialQuality({ isTouch = false, hardwareConcurrency = 8 } = {}) {
  if (isTouch || (hardwareConcurrency > 0 && hardwareConcurrency <= 4)) {
    return "low";
  }
  return "high";
}

export function createAdaptiveQuality({ initialQuality, onStepDown }) {
  let quality = initialQuality;
  let slowElapsedMs = 0;
  let sampleSum = 0;
  let sampleCount = 0;

  return {
    getQuality() {
      return quality;
    },
    recordFrame(deltaMs) {
      if (quality === "low" || !Number.isFinite(deltaMs) || deltaMs <= 0) {
        return quality;
      }
      // Ignore tab-switch spikes (> 250ms)
      if (deltaMs > 250) {
        slowElapsedMs = 0;
        sampleSum = 0;
        sampleCount = 0;
        return quality;
      }
      sampleSum += deltaMs;
      sampleCount += 1;
      slowElapsedMs += deltaMs;
      if (slowElapsedMs >= SLOW_WINDOW_MS) {
        const avg = sampleSum / Math.max(sampleCount, 1);
        if (avg > SLOW_FRAME_MS) {
          quality = "low";
          onStepDown?.(quality);
        }
        slowElapsedMs = 0;
        sampleSum = 0;
        sampleCount = 0;
      }
      return quality;
    }
  };
}
