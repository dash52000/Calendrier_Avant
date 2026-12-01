// Synthèse audio festive et ambiance feu de cheminée via Web Audio API

let sharedAudioCtx: AudioContext | null = null;
let crackleGainNode: GainNode | null = null;
let crackleSourceNode: AudioBufferSourceNode | null = null;
let cracklePopTimer: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

/**
 * Démarre un léger crépitement de cheminée en arrière-plan (bruit brun filtré + petits éclats).
 */
export function startFireplaceCrackle(): void {
  const ctx = getAudioContext();
  if (!ctx || crackleSourceNode) return;

  try {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Bruit brun doux pour le souffle chaleureux des flammes
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.05;

    source.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
    source.start();

    crackleSourceNode = source;
    crackleGainNode = masterGain;

    // Petits crépitements aléatoires de bûches
    const schedulePop = () => {
      if (!crackleSourceNode || !sharedAudioCtx) return;
      if (sharedAudioCtx.state === 'running') {
        const popCtx = sharedAudioCtx;
        const now = popCtx.currentTime;
        const popLen = Math.floor(popCtx.sampleRate * 0.018);
        const popBuf = popCtx.createBuffer(1, popLen, popCtx.sampleRate);
        const popData = popBuf.getChannelData(0);
        for (let i = 0; i < popLen; i++) {
          popData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (popLen * 0.28));
        }

        const popSrc = popCtx.createBufferSource();
        popSrc.buffer = popBuf;

        const bp = popCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400 + Math.random() * 1900;
        bp.Q.value = 1.8;

        const popGain = popCtx.createGain();
        popGain.gain.value = 0.02 + Math.random() * 0.035;

        popSrc.connect(bp);
        bp.connect(popGain);
        popGain.connect(popCtx.destination);
        popSrc.start(now);
      }

      cracklePopTimer = window.setTimeout(schedulePop, 180 + Math.random() * 680);
    };

    cracklePopTimer = window.setTimeout(schedulePop, 300);
  } catch {
    // Ignore si l'autoplay audio est bloqué avant interaction
  }
}

export function stopFireplaceCrackle(): void {
  if (cracklePopTimer !== null) {
    window.clearTimeout(cracklePopTimer);
    cracklePopTimer = null;
  }
  if (crackleSourceNode) {
    try {
      crackleSourceNode.stop();
      crackleSourceNode.disconnect();
    } catch {
      // ignore
    }
    crackleSourceNode = null;
  }
  if (crackleGainNode) {
    try {
      crackleGainNode.disconnect();
    } catch {
      // ignore
    }
    crackleGainNode = null;
  }
}

/**
 * Doux carillon hivernal (accord célesta) lors de l'ouverture d'une surprise.
 */
export function playFestiveChime(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.065, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 1.2);
  });
}

/**
 * Petit tintement cristallin discret lorsqu'une case verrouillée est touchée.
 */
export function playLockedFrostTap(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(1320, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.035, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.2);
}

/**
 * Son de validation solennelle pour un bon privilège.
 */
export function playVoucherValidated(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [587.33, 880, 1174.66];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}
