import test from 'node:test';
import assert from 'node:assert/strict';

class FakeAudio {
  static instances = [];
  static rejectPlayback = false;

  constructor(src) {
    this.src = src;
    this.listeners = new Map();
    this.volume = 1;
    this.muted = false;
    this.readyState = 0;
    this.error = null;
    this.paused = false;
    FakeAudio.instances.push(this);
  }

  cloneNode() {
    return new FakeAudio(this.src);
  }

  addEventListener(name, callback) {
    this.listeners.set(name, callback);
  }

  play() {
    return FakeAudio.rejectPlayback
      ? Promise.reject(new Error('Audio playback unavailable'))
      : Promise.resolve();
  }

  pause() {
    this.paused = true;
  }
}

test('sound effects are limited to three simultaneous plays and respect mute', async () => {
  const originalAudio = globalThis.Audio;
  globalThis.Audio = FakeAudio;
  FakeAudio.instances = [];

  try {
    const { audio } = await import('../src/engine/audio.js?audio-test');
    audio.sfx('open');
    audio.sfx('recover');
    audio.sfx('choice');
    audio.sfx('hold');

    const clones = FakeAudio.instances.filter((instance) => instance.listeners.has('ended'));
    assert.equal(clones.length, 3);
    assert.ok(clones.every((instance) => instance.volume === 0.35));

    audio.toggleMute();
    assert.ok(clones.every((instance) => instance.paused));
    audio.sfx('secret');
    assert.equal(FakeAudio.instances.length, 6);
    audio.toggleMute();
    FakeAudio.rejectPlayback = true;
    audio.sfx('secret');
    await new Promise((resolve) => setImmediate(resolve));
    audio.sfx('secret');
    assert.equal(FakeAudio.instances.filter((instance) => instance.listeners.has('ended')).length, 5);
  } finally {
    FakeAudio.rejectPlayback = false;
    if (originalAudio === undefined) delete globalThis.Audio;
    else globalThis.Audio = originalAudio;
  }
});
