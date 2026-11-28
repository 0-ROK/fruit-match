// 짧은 효과음(Web Audio로 직접 합성)과 진동. 설정에서 각각 끌 수 있다.

type Cue = 'flip' | 'match' | 'mission' | 'mismatch' | 'star' | 'bug' | 'warn' | 'end' | 'tap';

const NOTES: Record<Cue, { f: number; t: number; d: number; type?: OscillatorType }[]> = {
  tap: [{ f: 660, t: 0, d: 0.05 }],
  flip: [{ f: 520, t: 0, d: 0.06, type: 'triangle' }],
  match: [{ f: 660, t: 0, d: 0.1 }, { f: 880, t: 0.09, d: 0.14 }],
  mission: [{ f: 660, t: 0, d: 0.09 }, { f: 880, t: 0.08, d: 0.09 }, { f: 1175, t: 0.16, d: 0.18 }],
  mismatch: [{ f: 330, t: 0, d: 0.12, type: 'triangle' }, { f: 294, t: 0.1, d: 0.14, type: 'triangle' }],
  star: [{ f: 988, t: 0, d: 0.08 }, { f: 1319, t: 0.07, d: 0.08 }, { f: 1568, t: 0.14, d: 0.16 }],
  bug: [{ f: 220, t: 0, d: 0.12, type: 'square' }, { f: 196, t: 0.1, d: 0.16, type: 'square' }],
  warn: [{ f: 784, t: 0, d: 0.08 }, { f: 784, t: 0.16, d: 0.08 }],
  end: [{ f: 523, t: 0, d: 0.12 }, { f: 659, t: 0.12, d: 0.12 }, { f: 784, t: 0.24, d: 0.12 }, { f: 1047, t: 0.36, d: 0.3 }],
};

const BUZZ: Partial<Record<Cue, number | number[]>> = {
  match: 30,
  mission: [30, 40, 30],
  bug: [60, 40, 60],
  warn: 40,
  end: [40, 60, 80],
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function play(cue: Cue, opts: { sound: boolean; vibration: boolean }): void {
  if (opts.sound) {
    const a = audio();
    if (a) {
      if (a.state === 'suspended') void a.resume();
      const now = a.currentTime;
      for (const n of NOTES[cue]) {
        const osc = a.createOscillator();
        const gain = a.createGain();
        osc.type = n.type ?? 'sine';
        osc.frequency.value = n.f;
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.18, now + n.t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(gain).connect(a.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      }
    }
  }
  const pattern = BUZZ[cue];
  // 사용자가 화면을 한 번이라도 누른 뒤에만 진동한다 (그 전에는 브라우저가 막는다).
  const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
  if (opts.vibration && pattern && activated && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* 진동을 지원하지 않는 기기 */
    }
  }
}
