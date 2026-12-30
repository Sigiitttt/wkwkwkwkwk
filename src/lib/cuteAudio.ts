/**
 * Cute procedural audio (Web Audio API, no files): a looping toy-box / marimba tune per theme plus
 * little sound effects (sparkle, puff, boing, giggle, neigh, pop, heart).
 *
 * Everything is synthesised, so the bundle stays tiny. A global mute flag is remembered in localStorage.
 */

export type CuteTheme = 'DRAGON' | 'UNICORN'
export type CuteSfx = 'sparkle' | 'puff' | 'boing' | 'giggle' | 'neigh' | 'pop' | 'heart' | 'shutter' | 'beep' | 'done'

// C major pentatonic across two octaves (C5 ... E6)
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]
const BASS_ROOTS = [130.81, 174.61, 196.0, 130.81] // C3 F3 G3 C3 (one per bar)

// Playful marimba tune for the dragon (indices into SCALE, -1 = rest)
const DRAGON_TUNE = [0, 2, 4, 2, 5, 4, 2, 0, 2, 4, 5, 7, 5, 4, 2, -1, 3, 4, 3, 1, 0, 1, 3, 4, 5, 3, 4, 2, 0, -1, 0, -1]
// Dreamy music-box lullaby for the unicorn
const UNICORN_TUNE = [4, -1, 5, -1, 7, -1, 5, 4, 2, -1, 4, -1, 5, -1, 2, -1, 3, -1, 4, -1, 5, 4, 3, -1, 2, -1, 0, -1, 2, -1, 4, -1]

const MIN_GAP: Record<CuteSfx, number> = {
  sparkle: 350,
  puff: 500,
  boing: 700,
  giggle: 1800,
  neigh: 2600,
  pop: 120,
  heart: 300,
  shutter: 200,
  beep: 120,
  done: 500,
}

class CuteAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private timer: number | null = null
  private theme: CuteTheme | null = null
  private step = 0
  private nextTime = 0
  private muted = false
  private lastSfx: Partial<Record<CuteSfx, number>> = {}

  constructor() {
    try {
      this.muted = localStorage.getItem('handverse-muted') === '1'
    } catch {
      /* storage unavailable: default to sound on */
    }
  }

  // ------------------------------------------------------------------ plumbing
  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.9
      this.master.connect(this.ctx.destination)
      this.musicBus = this.ctx.createGain()
      this.musicBus.gain.value = 0.16
      this.musicBus.connect(this.master)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    return this.ctx
  }

  private muteListeners = new Set<(muted: boolean) => void>()

  /** Subscribe to mute changes (e.g. the lyrics song player). Returns an unsubscribe function. */
  public onMuteChange(fn: (muted: boolean) => void) {
    this.muteListeners.add(fn)
    return () => {
      this.muteListeners.delete(fn)
    }
  }

  public isMuted() {
    return this.muted
  }

  public setMuted(muted: boolean) {
    this.muted = muted
    this.muteListeners.forEach((fn) => fn(muted))
    try {
      localStorage.setItem('handverse-muted', muted ? '1' : '0')
    } catch {
      /* ignore */
    }
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime)
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05)
    }
  }

  // ------------------------------------------------------------------ voices
  /** Marimba-like pluck: sine + a bright, quickly dying overtone. */
  private pluck(freq: number, t: number, dur: number, vol: number, dest: AudioNode) {
    const ctx = this.ctx!
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(dest)
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = freq
    o.connect(g)
    o.start(t)
    o.stop(t + dur + 0.02)
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(vol * 0.5, t)
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.25)
    g2.connect(dest)
    const o2 = ctx.createOscillator()
    o2.type = 'sine'
    o2.frequency.value = freq * 4
    o2.connect(g2)
    o2.start(t)
    o2.stop(t + dur * 0.3)
  }

  /** Music-box / celesta bell: sine with an inharmonic shimmer and a long tail. */
  private bell(freq: number, t: number, dur: number, vol: number, dest: AudioNode) {
    const ctx = this.ctx!
    for (const [mul, v, d] of [
      [1, 1, 1],
      [2.76, 0.32, 0.5],
      [5.4, 0.12, 0.28],
    ] as const) {
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * d)
      g.connect(dest)
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq * mul
      o.connect(g)
      o.start(t)
      o.stop(t + dur * d + 0.02)
    }
  }

  private soft(freq: number, t: number, dur: number, vol: number, dest: AudioNode) {
    const ctx = this.ctx!
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(dest)
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = freq
    o.connect(g)
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  // ------------------------------------------------------------------ music
  public startMusic(theme: CuteTheme) {
    if (this.theme === theme && this.timer !== null) return
    this.stopMusic()
    const ctx = this.ensure()
    if (!ctx || !this.musicBus) return
    this.theme = theme
    this.step = 0
    this.nextTime = ctx.currentTime + 0.1
    // gentle fade-in
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime)
    this.musicBus.gain.setValueAtTime(0.0001, ctx.currentTime)
    this.musicBus.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 1.2)
    this.timer = window.setInterval(() => this.schedule(), 60)
  }

  public stopMusic() {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    this.theme = null
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime)
      this.musicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15)
    }
  }

  private schedule() {
    const ctx = this.ctx
    if (!ctx || !this.musicBus || !this.theme) return
    const dragon = this.theme === 'DRAGON'
    const stepDur = dragon ? 60 / 122 / 2 : 60 / 84 / 2 // eighth notes
    const tune = dragon ? DRAGON_TUNE : UNICORN_TUNE
    while (this.nextTime < ctx.currentTime + 0.3) {
      const i = this.step % tune.length
      const bar = Math.floor(this.step / 8) % BASS_ROOTS.length
      const idx = tune[i]
      if (idx >= 0) {
        if (dragon) this.pluck(SCALE[idx], this.nextTime, 0.32, 0.5, this.musicBus)
        else this.bell(SCALE[idx], this.nextTime, 1.6, 0.42, this.musicBus)
      }
      // bass on the strong beats
      if (this.step % 4 === 0) this.soft(BASS_ROOTS[bar], this.nextTime, dragon ? 0.4 : 0.9, dragon ? 0.5 : 0.36, this.musicBus)
      // cheeky off-beat "tick" for the dragon, random twinkles for the unicorn
      if (dragon && this.step % 2 === 1) this.pluck(SCALE[(this.step * 3) % 3] * 2, this.nextTime, 0.06, 0.1, this.musicBus)
      if (!dragon && Math.random() < 0.18) this.bell(SCALE[5 + Math.floor(Math.random() * 3)] * 2, this.nextTime + 0.02, 1.2, 0.14, this.musicBus)
      this.nextTime += stepDur
      this.step++
    }
  }

  /** One soft piano-like note (triangle body + quiet octave), used by the air piano. */
  public note(freq: number, vol = 0.32) {
    if (this.muted) return
    const ctx = this.ensure()
    if (!ctx || !this.master) return
    const t = ctx.currentTime + 0.003
    const dur = 1.5
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(this.master)
    for (const [mul, type, level] of [[1, 'triangle', 1], [2, 'sine', 0.3], [3, 'sine', 0.08]] as [number, OscillatorType, number][]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = freq * mul
      const og = ctx.createGain()
      og.gain.value = level
      o.connect(og)
      og.connect(g)
      o.start(t)
      o.stop(t + dur + 0.05)
    }
  }

  // ------------------------------------------------------------------ sound effects
  public sfx(name: CuteSfx) {
    if (this.muted) return
    const now = performance.now()
    if (now - (this.lastSfx[name] ?? 0) < MIN_GAP[name]) return
    this.lastSfx[name] = now
    const ctx = this.ensure()
    if (!ctx || !this.master) return
    const t = ctx.currentTime + 0.005
    const out = this.master

    switch (name) {
      case 'beep': {
        this.soft(880, t, 0.14, 0.32, out)
        break
      }
      case 'done': {
        ;[784, 988, 1175, 1568].forEach((f, i) => this.bell(f, t + i * 0.09, 0.9, 0.22, out))
        break
      }
      case 'shutter': {
        // camera "ka-chick": a burst of filtered noise + a short mechanical click
        const len = Math.floor(ctx.sampleRate * 0.09)
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
        const n = ctx.createBufferSource()
        n.buffer = buf
        const hp = ctx.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.value = 1800
        const g = ctx.createGain()
        g.gain.value = 0.5
        n.connect(hp).connect(g).connect(out)
        n.start(t)
        const o = ctx.createOscillator()
        const og = ctx.createGain()
        o.type = 'square'
        o.frequency.setValueAtTime(1500, t + 0.07)
        o.frequency.exponentialRampToValueAtTime(400, t + 0.11)
        og.gain.setValueAtTime(0.0001, t + 0.07)
        og.gain.exponentialRampToValueAtTime(0.12, t + 0.075)
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
        o.connect(og).connect(out)
        o.start(t + 0.07)
        o.stop(t + 0.14)
        break
      }
      case 'sparkle': {
        ;[1318.51, 1567.98, 2093.0, 2637.0].forEach((f, i) => this.bell(f, t + i * 0.045, 0.7, 0.22, out))
        break
      }
      case 'heart': {
        this.bell(880, t, 0.5, 0.25, out)
        this.bell(1318.51, t + 0.09, 0.7, 0.25, out)
        break
      }
      case 'pop': {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(700, t)
        o.frequency.exponentialRampToValueAtTime(180, t + 0.09)
        g.gain.setValueAtTime(0.3, t)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
        o.connect(g).connect(out)
        o.start(t)
        o.stop(t + 0.12)
        break
      }
      case 'boing': {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        const lfo = ctx.createOscillator()
        const lg = ctx.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(170, t)
        o.frequency.exponentialRampToValueAtTime(470, t + 0.12)
        o.frequency.exponentialRampToValueAtTime(240, t + 0.42)
        lfo.frequency.value = 22
        lg.gain.value = 26
        lfo.connect(lg).connect(o.frequency)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.32, t + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
        o.connect(g).connect(out)
        o.start(t)
        lfo.start(t)
        o.stop(t + 0.5)
        lfo.stop(t + 0.5)
        break
      }
      case 'giggle': {
        // "hi-hi-hi-hi" cheerful chirps
        for (let i = 0; i < 4; i++) {
          const s = t + i * 0.11
          const o = ctx.createOscillator()
          const g = ctx.createGain()
          const f = ctx.createBiquadFilter()
          o.type = 'triangle'
          const base = i % 2 === 0 ? 720 : 900
          o.frequency.setValueAtTime(base, s)
          o.frequency.exponentialRampToValueAtTime(base * 1.35, s + 0.08)
          f.type = 'lowpass'
          f.frequency.value = 2600
          g.gain.setValueAtTime(0.0001, s)
          g.gain.exponentialRampToValueAtTime(0.26, s + 0.012)
          g.gain.exponentialRampToValueAtTime(0.0001, s + 0.1)
          o.connect(f).connect(g).connect(out)
          o.start(s)
          o.stop(s + 0.12)
        }
        break
      }
      case 'neigh': {
        // squeaky, friendly "hee-hee-heee" (glide up, wobble, glide down)
        const o = ctx.createOscillator()
        const o2 = ctx.createOscillator()
        const g = ctx.createGain()
        const f = ctx.createBiquadFilter()
        const lfo = ctx.createOscillator()
        const lg = ctx.createGain()
        o.type = 'sawtooth'
        o2.type = 'square'
        for (const osc of [o, o2]) {
          osc.frequency.setValueAtTime(620, t)
          osc.frequency.exponentialRampToValueAtTime(1500, t + 0.22)
          osc.frequency.exponentialRampToValueAtTime(880, t + 0.6)
        }
        o2.detune.value = 8
        lfo.frequency.value = 26
        lg.gain.value = 40
        lfo.connect(lg)
        lg.connect(o.frequency)
        f.type = 'bandpass'
        f.frequency.value = 1500
        f.Q.value = 1.4
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.14, t + 0.05)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65)
        o.connect(f)
        o2.connect(f)
        f.connect(g).connect(out)
        o.start(t)
        o2.start(t)
        lfo.start(t)
        o.stop(t + 0.7)
        o2.stop(t + 0.7)
        lfo.stop(t + 0.7)
        break
      }
      case 'puff': {
        // soft "fwoooosh" + little pop
        const len = Math.floor(ctx.sampleRate * 0.5)
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
        const n = ctx.createBufferSource()
        n.buffer = buf
        const f = ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.Q.value = 0.9
        f.frequency.setValueAtTime(1200, t)
        f.frequency.exponentialRampToValueAtTime(320, t + 0.45)
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.32, t + 0.06)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48)
        n.connect(f).connect(g).connect(out)
        n.start(t)
        this.bell(1046.5, t + 0.02, 0.4, 0.14, out)
        break
      }
    }
  }
}

export const cuteAudio = new CuteAudio()
