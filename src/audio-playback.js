export function startOptionalPlayback(audio, onStarted, onError) {
  let playback;
  try {
    playback = audio.play();
  } catch {
    onError();
    return;
  }

  if (playback && typeof playback.then === "function") {
    playback.then(onStarted, onError);
    return;
  }

  onStarted();
}
