/**
 * Cinematic Generative Felt-Piano, Warm Strings & Shimmer Reverb Soundtrack
 * for Odyssey (7 Chapters) — pure Web Audio API, zero external audio assets.
 * Automatically shifts harmonic progressions and piano motifs as chapters progress.
 */

interface ChapterScore {
  bass: number
  pad: number[]
  arp: number[]
  tempoMs: number
  brightness: number
}

// Poetic harmonic arc across the 7 chapters (D minor / F major / C lydian emotional journey)
const CHAPTER_SCORES: ChapterScore[] = [
  // 01 Asal Mula — vast cosmic Cmaj9 / Gsus wonder
  {
    bass: 65.41, // C2
    pad: [130.81, 196.0, 293.66, 329.63],
    arp: [261.63, 392.0, 493.88, 587.33, 659.25, 587.33, 392.0, 493.88],
    tempoMs: 740,
    brightness: 1150,
  },
  // 02 Debu Bintang — delicate crystalline Am9
  {
    bass: 55.0, // A1
    pad: [110.0, 164.81, 246.94, 329.63],
    arp: [329.63, 440.0, 493.88, 659.25, 783.99, 659.25, 493.88, 440.0],
    tempoMs: 680,
    brightness: 1350,
  },
  // 03 Langkah Pertama — hopeful forward-moving Fmaj9
  {
    bass: 87.31, // F2
    pad: [174.61, 220.0, 261.63, 329.63],
    arp: [261.63, 329.63, 349.23, 440.0, 523.25, 659.25, 523.25, 440.0],
    tempoMs: 520,
    brightness: 1550,
  },
  // 04 Dua Cahaya — warm tender bittersweet Em7 -> G6
  {
    bass: 82.41, // E2
    pad: [164.81, 246.94, 293.66, 392.0],
    arp: [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0],
    tempoMs: 640,
    brightness: 1250,
  },
  // 05 Kehilangan & Hening — sparse, intimate, aching Dm9
  {
    bass: 73.42, // D2
    pad: [146.83, 220.0, 261.63, 329.63],
    arp: [293.66, 349.23, 440.0, 523.25, 440.0, 329.63, 293.66, 261.63],
    tempoMs: 920,
    brightness: 880,
  },
  // 06 Mengapung Menuju Cahaya — Interstellar-inspired rising golden pulse (Fmaj7#11)
  {
    bass: 87.31, // F2
    pad: [174.61, 261.63, 329.63, 392.0],
    arp: [349.23, 440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 659.25],
    tempoMs: 490,
    brightness: 1750,
  },
  // 07 Kembali ke Semesta — luminous transcendent Cmaj7/G soaring resolution
  {
    bass: 65.41, // C2
    pad: [130.81, 196.0, 261.63, 392.0],
    arp: [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 783.99, 659.25],
    tempoMs: 560,
    brightness: 1900,
  },
]

function buildHallImpulse(ctx: AudioContext, seconds = 3.6, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate
  const len = Math.floor(rate * seconds)
  const buf = ctx.createBuffer(2, len, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay)
      const white = Math.random() * 2 - 1
      // Softly damp high frequencies for a warm concert-hall tail
      lp = lp * 0.68 + white * 0.32
      data[i] = lp * env * 0.65
    }
  }
  return buf
}

class OdysseySoundtrack {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private dryBus: GainNode | null = null
  private wetBus: GainNode | null = null
  private padFilter: BiquadFilterNode | null = null
  private bassOsc: OscillatorNode | null = null
  private padOscs: OscillatorNode[] = []
  private lfoOsc: OscillatorNode | null = null

  private active = false
  private currentChapter = 0
  private stepIdx = 0
  private timer: number | null = null
  private unlockBound: (() => void) | null = null

  public isPlaying(): boolean {
    return this.active
  }

  public start(chapterIndex = 0): void {
    this.currentChapter = Math.max(0, Math.min(CHAPTER_SCORES.length - 1, chapterIndex))
    if (this.active) {
      this.applyChapterHarmony(this.currentChapter)
      return
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!this.ctx) {
        this.ctx = new AudioCtx()
      }
      const ctx = this.ctx
      const now = ctx.currentTime

      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, now)
      master.gain.exponentialRampToValueAtTime(0.32, now + 1.5)
      master.connect(ctx.destination)

      const dryBus = ctx.createGain()
      dryBus.gain.setValueAtTime(0.58, now)
      dryBus.connect(master)

      const convolver = ctx.createConvolver()
      convolver.buffer = buildHallImpulse(ctx, 3.8, 2.5)
      const wetBus = ctx.createGain()
      wetBus.gain.setValueAtTime(0.68, now)
      convolver.connect(wetBus)
      wetBus.connect(master)

      // Lush warm string/cello pad bed with gentle slow breathing LFO
      const padFilter = ctx.createBiquadFilter()
      padFilter.type = 'lowpass'
      padFilter.frequency.setValueAtTime(340, now)
      padFilter.Q.setValueAtTime(0.7, now)

      const padGain = ctx.createGain()
      padGain.gain.setValueAtTime(0.14, now)
      padFilter.connect(padGain)
      padGain.connect(dryBus)
      padGain.connect(convolver)

      const lfo = ctx.createOscillator()
      const lfoDepth = ctx.createGain()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(0.11, now)
      lfoDepth.gain.setValueAtTime(110, now)
      lfo.connect(lfoDepth)
      lfoDepth.connect(padFilter.frequency)
      lfo.start(now)

      const score = CHAPTER_SCORES[this.currentChapter]

      // Deep cinema sub-bass pedal
      const bassOsc = ctx.createOscillator()
      const bassGain = ctx.createGain()
      bassOsc.type = 'sine'
      bassOsc.frequency.setValueAtTime(score.bass, now)
      bassGain.gain.setValueAtTime(0.22, now)
      bassOsc.connect(bassGain)
      bassGain.connect(dryBus)
      bassOsc.start(now)

      // Stereo detuned warm string voices
      const padOscs: OscillatorNode[] = []
      score.pad.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle'
        osc.frequency.setValueAtTime(freq, now)
        osc.detune.setValueAtTime((i - 1.5) * 6.5, now)
        g.gain.setValueAtTime(i === 0 ? 0.24 : 0.14, now)
        osc.connect(g)
        g.connect(padFilter)
        osc.start(now)
        padOscs.push(osc)
      })

      this.master = master
      this.dryBus = dryBus
      this.wetBus = convolver as unknown as GainNode
      this.padFilter = padFilter
      this.bassOsc = bassOsc
      this.padOscs = padOscs
      this.lfoOsc = lfo
      this.active = true
      this.stepIdx = 0

      // Ensure AudioContext resumes cleanly (handles both direct click & cold reload)
      if (ctx.state === 'suspended') {
        void ctx.resume()
        this.attachUnlockFallback()
      }

      // Launch gentle felt-piano arpeggio sequencer
      this.scheduleNextNote()
    } catch {
      // Ignore Web Audio errors on unsupported platforms
    }
  }

  private attachUnlockFallback(): void {
    if (this.unlockBound) return
    this.unlockBound = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      this.detachUnlockFallback()
    }
    window.addEventListener('pointerdown', this.unlockBound, { passive: true })
    window.addEventListener('keydown', this.unlockBound, { passive: true })
    window.addEventListener('wheel', this.unlockBound, { passive: true })
  }

  private detachUnlockFallback(): void {
    if (!this.unlockBound) return
    window.removeEventListener('pointerdown', this.unlockBound)
    window.removeEventListener('keydown', this.unlockBound)
    window.removeEventListener('wheel', this.unlockBound)
    this.unlockBound = null
  }

  private scheduleNextNote(): void {
    if (!this.active) return
    const score = CHAPTER_SCORES[this.currentChapter]
    const freq = score.arp[this.stepIdx % score.arp.length]
    const accent = this.stepIdx % 4 === 0 ? 1.0 : 0.72

    // Play tender felt-piano note + occasional delicate octave shimmer bell
    this.triggerFeltPiano(freq, accent, score.brightness)
    if (this.stepIdx % 8 === 4) {
      this.triggerFeltPiano(freq * 2, 0.28, score.brightness * 1.15)
    }

    this.stepIdx++
    // Subtle rubato timing variation so it breathes like a human pianist
    const jitter = (Math.random() - 0.5) * 65
    this.timer = window.setTimeout(() => this.scheduleNextNote(), Math.max(260, score.tempoMs + jitter))
  }

  private triggerFeltPiano(freq: number, velocity: number, brightness: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus || this.ctx.state !== 'running') return
    const ctx = this.ctx
    const now = ctx.currentTime

    const noteFilter = ctx.createBiquadFilter()
    noteFilter.type = 'lowpass'
    noteFilter.frequency.setValueAtTime(Math.min(3400, brightness * (0.85 + velocity * 0.4)), now)
    noteFilter.frequency.exponentialRampToValueAtTime(240, now + 3.2)

    const env = ctx.createGain()
    const peak = 0.16 * velocity
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + 0.018)
    env.gain.exponentialRampToValueAtTime(peak * 0.36, now + 0.75)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.4)

    // Warm piano fundamental + subtle harmonic overtone
    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    o1.type = 'triangle'
    o1.frequency.setValueAtTime(freq, now)
    o2.type = 'sine'
    o2.frequency.setValueAtTime(freq * 2.0, now)
    o2.detune.setValueAtTime(2.5, now)
    g2.gain.setValueAtTime(0.24, now)

    o1.connect(noteFilter)
    o2.connect(g2)
    g2.connect(noteFilter)
    noteFilter.connect(env)

    env.connect(this.dryBus)
    env.connect(this.wetBus)

    o1.start(now)
    o2.start(now)
    o1.stop(now + 4.6)
    o2.stop(now + 4.6)
  }

  public setChapter(chapterIndex: number): void {
    const clamped = Math.max(0, Math.min(CHAPTER_SCORES.length - 1, chapterIndex))
    if (clamped === this.currentChapter) return
    this.currentChapter = clamped
    this.applyChapterHarmony(clamped)
  }

  private applyChapterHarmony(chapterIndex: number): void {
    if (!this.active || !this.ctx) return
    const score = CHAPTER_SCORES[chapterIndex]
    const now = this.ctx.currentTime

    if (this.bassOsc) {
      this.bassOsc.frequency.cancelScheduledValues(now)
      this.bassOsc.frequency.setTargetAtTime(score.bass, now, 0.85)
    }
    this.padOscs.forEach((osc, i) => {
      const target = score.pad[i] ?? score.pad[0]
      osc.frequency.cancelScheduledValues(now)
      osc.frequency.setTargetAtTime(target, now, 0.95)
    })
    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(260 + chapterIndex * 32, now, 1.0)
    }
  }

  public stop(): void {
    this.detachUnlockFallback()
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
    if (!this.active) return
    this.active = false

    const ctx = this.ctx
    const master = this.master
    const bass = this.bassOsc
    const pads = this.padOscs
    const lfo = this.lfoOsc
    this.master = null
    this.dryBus = null
    this.wetBus = null
    this.padFilter = null
    this.bassOsc = null
    this.padOscs = []
    this.lfoOsc = null

    if (ctx && master) {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now)
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
      window.setTimeout(() => {
        ;[bass, lfo, ...pads].forEach((o) => {
          try {
            o?.stop()
            o?.disconnect()
          } catch {
            // already stopped
          }
        })
        try {
          master.disconnect()
        } catch {
          // already disconnected
        }
      }, 560)
    }
  }
}

export const odysseyAudio = new OdysseySoundtrack()
