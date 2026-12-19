import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTE, getPalette, mixHex, withAlpha } from '../src/ui/palette.js';

const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

function linearChannel(value) {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [red, green, blue] = hex.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16));
  return (
    0.2126 * linearChannel(red)
    + 0.7152 * linearChannel(green)
    + 0.0722 * linearChannel(blue)
  );
}

function contrast(foreground, background) {
  const foregroundLight = luminance(foreground);
  const backgroundLight = luminance(background);
  return (Math.max(foregroundLight, backgroundLight) + 0.05)
    / (Math.min(foregroundLight, backgroundLight) + 0.05);
}

test('mixHex interpolates cold and warm endpoints and midpoint', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
});

test('alpha colors are clamped and remain CSS-compatible', () => {
  assert.equal(withAlpha('#123456', 0), 'rgba(18, 52, 86, 0)');
  assert.equal(withAlpha('#123456', 0.5), 'rgba(18, 52, 86, 0.5)');
  assert.equal(withAlpha('#123456', 1), 'rgba(18, 52, 86, 1)');
});

test('CSS palette variables use the single cold/warm source table', () => {
  for (const name of Object.keys(PALETTE)) {
    const declaration = new RegExp(
      `--${name}: color-mix\\(in srgb, var\\(--palette-${name}-cold\\), var\\(--palette-${name}-warm\\) var\\(--p\\)\\);`,
    );
    assert.match(css, declaration, `CSS must mix the ${name} palette stops`);
  }
  assert.match(css, /--hairline: color-mix\(in srgb, var\(--ink\) 10%, transparent\)/);
  assert.match(css, /--bar: color-mix\(in srgb, var\(--ink\) 30%, var\(--bg\)\)/);
});

test('foreground text colors retain WCAG AA contrast through the warmth range', () => {
  for (let step = 0; step <= 100; step += 1) {
    const palette = getPalette(step / 100);
    for (const foreground of ['ink', 'ink-soft', 'ink-muted', 'accent']) {
      for (const background of ['bg', 'surface']) {
        assert.ok(
          contrast(palette[foreground], palette[background]) >= 4.5,
          `${foreground} on ${background} at warmth ${step}%`,
        );
      }
    }
  }
});

test('viewport and feature fallbacks precede modern CSS declarations', () => {
  assert.match(css, /@supports not \(color: color-mix\(in srgb, red, blue\)\)/);
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = block[1].trim();
    const declarations = block[2];
    if (declarations.includes('min-height: 100dvh')) {
      assert.match(declarations, /min-height:\s*100vh;[\s\S]*min-height:\s*100dvh/);
    }
    if (declarations.includes('height: 100dvh')) {
      assert.match(declarations, /height:\s*100vh;[\s\S]*height:\s*100dvh/);
    }
    assert.ok(!selector.includes(':has('), 'Avoid unsupported :has selectors without a fallback');
  }
  assert.match(css, /-webkit-mask-image:[^;]+;[\s\S]*mask-image:[^;]+;/);
});
