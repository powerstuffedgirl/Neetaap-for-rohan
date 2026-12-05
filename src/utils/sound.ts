// Synthesizes crisp 8-bit chiptune square-wave dopamine sound effects via Web Audio API.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playChipNote(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'square'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMicroHit(enabled: boolean, comboCount = 1) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Classic 8-bit coin pickup blip (B5 -> E6), pitch rises subtly with combo
  const pitchScale = 1 + Math.min(comboCount, 12) * 0.03;
  playChipNote(ctx, 987.77 * pitchScale, 0, 0.075, 0.065, 'square');
  playChipNote(ctx, 1318.51 * pitchScale, 0.065, 0.16, 0.065, 'square');
}

export function playQuestComplete(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // 8-bit RPG quest clear arpeggio (C5 - E5 - G5 - C6)
  playChipNote(ctx, 523.25, 0, 0.09, 0.07, 'square');
  playChipNote(ctx, 659.25, 0.075, 0.09, 0.07, 'square');
  playChipNote(ctx, 783.99, 0.15, 0.09, 0.07, 'square');
  playChipNote(ctx, 1046.5, 0.225, 0.28, 0.075, 'square');
}

export function playLevelUpFanfare(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Triumphant 16-bit RPG Level-Up melody
  const notes: [number, number, number][] = [
    [523.25, 0.0, 0.09],
    [659.25, 0.085, 0.09],
    [783.99, 0.17, 0.09],
    [1046.5, 0.255, 0.11],
    [987.77, 0.36, 0.08],
    [1046.5, 0.44, 0.34],
  ];
  notes.forEach(([freq, offset, dur]) => {
    playChipNote(ctx, freq, offset, dur, 0.075, 'square');
    playChipNote(ctx, freq / 2, offset, dur, 0.05, 'triangle');
  });
}

export function playSoftMiss(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Retro descending square-wave miss buzz
  playChipNote(ctx, 220, 0, 0.1, 0.06, 'sawtooth');
  playChipNote(ctx, 165, 0.09, 0.16, 0.055, 'sawtooth');
}
