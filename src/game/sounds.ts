import { store } from './store'

const MUTED_KEY = 'skyarcade.muted'
/** How loud everything is, from 0 to 1. */
const VOLUME = 0.7

type Tone = { from: number; to?: number; ms: number; volume: number; delay?: number; wave?: OscillatorType }
type Noise = { from: number; to: number; ms: number; volume: number; delay?: number; fadeInMs?: number }

/** Makes sounds from scratch, so there are no audio files. `out` is where they are sent. */
class Synth {
  private ctx: BaseAudioContext
  private out: AudioNode

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx
    this.out = out
  }

  /** A beep that slides from one pitch to another. Pitches are in hertz: higher numbers sound higher. */
  tone({ from, to = from, ms, volume, delay = 0, wave = 'square' }: Tone) {
    const start = this.ctx.currentTime + delay / 1000
    const end = start + ms / 1000
    const beep = new OscillatorNode(this.ctx, { type: wave, frequency: from })
    beep.frequency.setValueAtTime(from, start)
    beep.frequency.exponentialRampToValueAtTime(to, end)
    beep.connect(this.fade(start, end, volume, 5))
    beep.start(start)
    beep.stop(end)
  }

  /** A hiss for explosions, thunder and engines. A lower number sounds more like a rumble. */
  noise({ from, to, ms, volume, delay = 0, fadeInMs = 5 }: Noise) {
    const start = this.ctx.currentTime + delay / 1000
    const end = start + ms / 1000
    const hiss = new AudioBufferSourceNode(this.ctx, { buffer: noiseFor(this.ctx), loop: true })
    const muffle = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: from })
    muffle.frequency.setValueAtTime(from, start)
    muffle.frequency.exponentialRampToValueAtTime(to, end)
    hiss.connect(muffle).connect(this.fade(start, end, volume, fadeInMs))
    hiss.start(start)
    hiss.stop(end)
  }

  /** Several beeps, one after another. */
  tune(pitches: number[], gapMs: number, ms: number, volume: number, wave?: OscillatorType) {
    pitches.forEach((from, i) => this.tone({ from, ms, volume, wave, delay: i * gapMs }))
  }

  /** Swells in, then dies away. Without this, sounds start and end with a click. */
  private fade(start: number, end: number, volume: number, fadeInMs: number) {
    const gain = new GainNode(this.ctx, { gain: 0.0001 })
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, Math.min(end, start + fadeInMs / 1000))
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    gain.connect(this.out)
    return gain
  }
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()

/** One second of random noise, made once and reused. */
function noiseFor(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noiseBuffers.set(ctx, buffer)
  }
  return buffer
}

// Notes used in the tunes, in hertz.
const [C4, E4, G4, C5, D5, E5, G5, A5, C6, E6, G6] = [262, 330, 392, 523, 587, 659, 784, 880, 1047, 1319, 1568]
/** Climbs as a streak grows. These notes sound good in any order. */
const STREAK_NOTES = [C4, 294, E4, G4, 440, C5, D5, E5, G5, A5, C6]

/** Every sound in the arcade. `step` is only used by sounds that change, such as with the streak. */
export const SOUNDS = {
  press: (s) => s.tone({ from: 520, to: 780, ms: 70, volume: 0.2 }),
  key: (s) => s.tone({ from: 660, ms: 45, volume: 0.16 }),
  count: (s) => s.tone({ from: 440, ms: 160, volume: 0.22 }),
  launch: (s) => {
    s.noise({ from: 150, to: 900, ms: 4300, volume: 0.9, fadeInMs: 1200 })
    s.tone({ from: 42, to: 75, ms: 4300, volume: 0.4, wave: 'sawtooth' })
  },
  title: (s) => s.tune([C5, E5, G5, C6], 90, 320, 0.3, 'triangle'),
  thunder: (s) => {
    s.noise({ from: 6000, to: 500, ms: 220, volume: 0.8 })
    s.noise({ from: 500, to: 60, ms: 1300, volume: 1, delay: 40 })
  },
  early: (s) => s.tone({ from: 220, to: 110, ms: 280, volume: 0.22 }),
  miss: (s) => s.tone({ from: 170, to: 90, ms: 130, volume: 0.22 }),
  hit: (s, step) => {
    const note = STREAK_NOTES[Math.min(step, STREAK_NOTES.length - 1)]
    s.noise({ from: 3000, to: 400, ms: 140, volume: 0.35 })
    s.tone({ from: note, to: note * 1.5, ms: 120, volume: 0.18 })
  },
  racer: (s) => {
    s.noise({ from: 5000, to: 300, ms: 260, volume: 0.5 })
    s.tune([E5, A5, E6], 55, 110, 0.18)
  },
  zap: (s) => {
    s.noise({ from: 9000, to: 1500, ms: 170, volume: 0.4 })
    s.tone({ from: 1900, to: 160, ms: 200, volume: 0.18, wave: 'sawtooth' })
  },
  powerUp: (s) => s.tune([C5, E5, G5, C6, E6, G6], 60, 130, 0.2),
  escape: (s) => s.tone({ from: 600, to: 260, ms: 200, volume: 0.12, wave: 'sine' }),
  tick: (s) => s.tone({ from: 880, ms: 60, volume: 0.18 }),
  timeUp: (s) => s.tune([G5, E5, C5, G4], 150, 260, 0.26, 'triangle'),
  score: (s) => s.tune(Array.from({ length: 12 }, (_, i) => 300 + i * 60), 70, 50, 0.13),
  save: (s) => s.tune([E5, A5], 90, 170, 0.22),
  fanfare: (s) => {
    s.tune([G4, C5, E5, G5, E5, G5, C6], 120, 240, 0.24)
    s.tune([C4, C4, G4, C5, G4, C5, E5], 120, 240, 0.2, 'triangle')
  },
} satisfies Record<string, (synth: Synth, step: number) => void>

export type SoundName = keyof typeof SOUNDS

let ctx: AudioContext | undefined
let speakers: GainNode
let muted = store.getItem(MUTED_KEY) === 'yes'

/**
 * Lets the arcade make sound. Browsers stay silent until the player presses something,
 * so this listens for every press and starts (or restarts) the audio then.
 */
export function enableSounds(): void {
  const start = (event: Event) => {
    // Browsers don't let Escape start audio. Trying would leave sounds waiting, to all play at once later.
    if (event instanceof KeyboardEvent && event.key === 'Escape') return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        speakers = makeSpeakers(ctx)
        if (muted) speakers.gain.value = 0
      }
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    } catch {
      // No audio on this computer. The games still work without it.
    }
  }
  // "true" runs this before the game sees the press, so even the first press can make a sound.
  for (const event of ['mousedown', 'touchend', 'keydown']) window.addEventListener(event, start, true)
}

/** Sets the overall volume, and keeps many sounds at once from distorting. */
function makeSpeakers(ctx: BaseAudioContext): GainNode {
  const volume = new GainNode(ctx, { gain: VOLUME })
  volume.connect(new DynamicsCompressorNode(ctx)).connect(ctx.destination)
  return volume
}

/** Plays a sound, and returns a function that cuts it short. */
export function play(name: SoundName, step = 0): () => void {
  if (!ctx || muted) return () => {}
  const audio = ctx
  const gain = new GainNode(audio)
  gain.connect(speakers)
  SOUNDS[name](new Synth(audio, gain), step)
  return () => gain.gain.setTargetAtTime(0, audio.currentTime, 0.08)
}

export function isMuted(): boolean {
  return muted
}

export function toggleMuted(): void {
  muted = !muted
  // Turning the speakers down also silences anything already playing.
  if (ctx) speakers.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.02)
  try {
    store.setItem(MUTED_KEY, muted ? 'yes' : 'no')
  } catch {
    // Storage is full or blocked. The choice still holds until the page is reloaded.
  }
}

/** Works out how loud a sound gets without playing it, for tests. 1 is the most a speaker can do. */
export async function loudness(name: SoundName, step = 0): Promise<{ peak: number; atEnd: number }> {
  const seconds = 6
  const offline = new OfflineAudioContext(1, 44_100 * seconds, 44_100)
  const speakers = makeSpeakers(offline)
  // The compressor is quieter for its first moments, so wait until it has settled, as it has in a real game.
  void offline.suspend(0.5).then(() => {
    SOUNDS[name](new Synth(offline, speakers), step)
    return offline.resume()
  })
  const samples = (await offline.startRendering()).getChannelData(0)
  const most = (part: Float32Array) => part.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
  return { peak: most(samples), atEnd: most(samples.subarray(-4410)) }
}
