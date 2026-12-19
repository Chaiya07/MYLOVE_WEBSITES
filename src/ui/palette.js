export const PALETTE = Object.freeze({
  bg: Object.freeze({ cold: '#0c0e13', warm: '#1d1612' }),
  surface: Object.freeze({ cold: '#151821', warm: '#2a201a' }),
  'surface-2': Object.freeze({ cold: '#1d212b', warm: '#36291f' }),
  ink: Object.freeze({ cold: '#e8eaee', warm: '#f4e7d6' }),
  'ink-soft': Object.freeze({ cold: '#a0a7b3', warm: '#c6b09a' }),
  'ink-muted': Object.freeze({ cold: '#7a8291', warm: '#9a8573' }),
  accent: Object.freeze({ cold: '#8fb4d9', warm: '#e9a95f' }),
});

export function mixHex(cold, warm, progress) {
  if (!/^#[\da-f]{6}$/i.test(cold) || !/^#[\da-f]{6}$/i.test(warm)) {
    throw new TypeError('Colors must be six-digit hex values.');
  }
  if (!Number.isFinite(progress)) throw new TypeError('Progress must be finite.');
  const amount = Math.max(0, Math.min(1, progress));
  const coldChannels = cold.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16));
  const warmChannels = warm.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16));
  return `#${coldChannels.map((channel, index) => (
    Math.round(channel + (warmChannels[index] - channel) * amount)
      .toString(16)
      .padStart(2, '0')
  )).join('')}`;
}

export function withAlpha(hex, alpha) {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new TypeError('Color must be a six-digit hex value.');
  if (!Number.isFinite(alpha)) throw new TypeError('Alpha must be finite.');
  const channels = hex.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16));
  const opacity = Math.max(0, Math.min(1, alpha));
  return `rgba(${channels.join(', ')}, ${opacity})`;
}

export function getPalette(progress) {
  const amount = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const colors = Object.fromEntries(
    Object.entries(PALETTE).map(([name, stops]) => [name, mixHex(stops.cold, stops.warm, amount)]),
  );
  return {
    ...colors,
    hairline: withAlpha(colors.ink, 0.1),
    bar: mixHex(colors.bg, colors.ink, 0.3),
    'viewer-backdrop': withAlpha(colors.bg, 0.88),
  };
}

export function setPaletteSources(element) {
  for (const [name, stops] of Object.entries(PALETTE)) {
    element.style.setProperty(`--palette-${name}-cold`, stops.cold);
    element.style.setProperty(`--palette-${name}-warm`, stops.warm);
  }
}

export function applyPalette(element, progress) {
  for (const [name, value] of Object.entries(getPalette(progress))) {
    element.style.setProperty(`--${name}`, value);
  }
}
