let context;
let master;
let musicTimer;
let musicStep = 0;

function audio() {
  if (context) return context;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = 0.1;
  master.connect(context.destination);
  return context;
}

function tone(frequency, duration, waveform = 'sine', volume = 0.15, endFrequency = frequency) {
  const ctx = audio();
  if (!ctx || ctx.state !== 'running') return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime;
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function playMusicStep() {
  const notes = [220, 277.18, 329.63, 277.18, 196, 246.94, 293.66, 246.94];
  tone(notes[musicStep % notes.length], 0.32, 'triangle', 0.12);
  if (musicStep % 2 === 0) tone(notes[musicStep % notes.length] / 2, 0.5, 'sine', 0.08);
  musicStep++;
  musicTimer = window.setTimeout(playMusicStep, 420);
}

export function unlockAudio() {
  const ctx = audio();
  if (!ctx) return;
  ctx.resume().then(() => {
    if (!musicTimer) playMusicStep();
  }).catch(() => {});
}

export function playSound(name) {
  switch (name) {
    case 'boost': tone(100, 0.24, 'sawtooth', 0.35, 520); break;
    case 'track': tone(620, 0.07, 'triangle', 0.25, 420); break;
    case 'erase': tone(360, 0.09, 'square', 0.16, 150); break;
    case 'clear':
      tone(440, 0.16, 'triangle', 0.22, 220);
      tone(330, 0.2, 'sine', 0.15, 165);
      break;
  }
}
