// STARWARD SURVEY — synthesised audio.
// One job: small chimes and blips from the browser's own oscillator.
// No audio files, no network, and silence until the player interacts.

let audioContext = null;

function ensureAudio() {
  if (audioContext) return audioContext;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  } catch (err) {
    audioContext = null;
  }
  return audioContext;
}

function playTone(freq, startAt, duration, volume, type) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startAt);
    osc.stop(ctx.currentTime + startAt + duration + 0.05);
  } catch (err) {
    // Audio is decoration; a failure must never break the game.
  }
}

function playSurveyChime() {
  // A rising two-note chime when a survey lands.
  playTone(523.25, 0, 0.35, 0.12, "sine");
  playTone(783.99, 0.12, 0.5, 0.10, "sine");
  playTone(1046.5, 0.24, 0.6, 0.07, "triangle");
}

function playScanBlip() {
  playTone(880, 0, 0.18, 0.07, "sine");
  playTone(659.25, 0.09, 0.22, 0.05, "sine");
}

function playWarningBuzz() {
  playTone(196, 0, 0.25, 0.09, "square");
  playTone(185, 0.2, 0.3, 0.08, "square");
}
