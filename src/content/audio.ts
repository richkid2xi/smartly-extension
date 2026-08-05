// Simple Web Audio API synthesizer for lightweight UI sounds
let audioCtx: AudioContext | null = null;

function getContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(freq: number, type: OscillatorType, duration: number, delay = 0, vol = 0.1) {
  const ctx = getContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  
  // Envelope
  gain.gain.setValueAtTime(0, ctx.currentTime + delay);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  // Resume context if suspended (needed for autoplay policies on first click)
  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration);
}

export function playHappySound() {
  // Bright, cheerful ascending chime (C E G C)
  playTone(523.25, 'sine', 0.4, 0, 0.15); // C5
  playTone(659.25, 'sine', 0.4, 0.08, 0.15); // E5
  playTone(783.99, 'sine', 0.4, 0.16, 0.15); // G5
  playTone(1046.50, 'sine', 0.6, 0.24, 0.15); // C6
}

export function playSadSound() {
  // Dull, disappointing descending boop
  playTone(349.23, 'triangle', 0.4, 0, 0.2); // F4
  playTone(311.13, 'triangle', 0.6, 0.2, 0.2); // Eb4
}
