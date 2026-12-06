/**
 * Tiny in-page sounds and voice for the break window. No files, no network:
 * tones are synthesised with Web Audio, speech uses the OS voice (speechSynthesis).
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** A soft two-note bell. `kind` "start" rises, "end" falls. */
export function bell(kind: 'start' | 'end' | 'done' = 'end'): void {
  const ac = audio();
  if (!ac) return;
  const notes = kind === 'start' ? [523.25, 659.25] : kind === 'end' ? [659.25, 523.25] : [523.25, 659.25, 783.99];
  const t0 = ac.currentTime + 0.02;
  notes.forEach((f, i) => {
    const t = t0 + i * 0.16;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 1);
  });
}

export function speak(text: string): void {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1;
    u.volume = 0.9;
    const voices = synth.getVoices();
    const en = voices.find((v) => /en[-_]/i.test(v.lang) && /natural|online|google/i.test(v.name)) ?? voices.find((v) => /^en/i.test(v.lang));
    if (en) u.voice = en;
    synth.speak(u);
  } catch {
    // voice not available
  }
}

export function stopSpeaking(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // ignore
  }
}
