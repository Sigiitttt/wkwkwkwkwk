import { cuteAudio } from '@/lib/cuteAudio'
import lariBoloUrl from '@/assets/puppet/lari_bolo.mp3'

export type RobotAction = 'IDLE' | 'RUN' | 'FLIP' | 'STRETCH' | 'HELLO' | 'FUCK_YOU'

/**
 * Audio efek prosedural + suara Bahasa Indonesia + klip audio lari ("Rodo Minggir Bolo")
 * untuk maskot imut FOXY-01. Menghormati status mute global (cuteAudio.isMuted()).
 */
class RobotAudioEngine {
  private ctx: AudioContext | null = null
  private runAudio: HTMLAudioElement | null = null
  private lastVoiceAt = 0
  private lastStepAt = 0

  private ensureContext(): AudioContext | null {
    if (cuteAudio.isMuted()) return null
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private ensureRunAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null
    if (!this.runAudio) {
      const a = new Audio(lariBoloUrl)
      a.preload = 'auto'
      a.volume = 0.92
      this.runAudio = a
    }
    return this.runAudio
  }

  private stopRunAudio(): void {
    if (!this.runAudio) return
    try {
      this.runAudio.pause()
      this.runAudio.currentTime = 0
    } catch {
      // Abaikan jika browser membatasi kontrol audio
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.13,
    delay = 0
  ): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freqStart, now)
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration)
    }
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.025, duration * 0.25))
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  private speak(text: string, lang = 'id-ID', pitch = 1.34, rate = 1.04): void {
    if (cuteAudio.isMuted()) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const now = performance.now()
    if (now - this.lastVoiceAt < 850) return
    this.lastVoiceAt = now

    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = lang
      utter.pitch = pitch
      utter.rate = rate
      utter.volume = 0.94

      const voices = window.speechSynthesis.getVoices()
      const preferred =
        voices.find((v) =>
          lang.startsWith('id')
            ? /id/i.test(v.lang) && /(google|gadis|damayanti|natural|indonesia)/i.test(v.name)
            : /en/i.test(v.lang) && /(google|zira|samantha|aria|natural)/i.test(v.name)
        ) ||
        voices.find((v) => (lang.startsWith('id') ? /id/i.test(v.lang) : /en/i.test(v.lang)))
      if (preferred) utter.voice = preferred

      window.speechSynthesis.speak(utter)
    } catch {
      // Abaikan pembatasan autoplay SpeechSynthesis
    }
  }

  public triggerAction(action: RobotAction): void {
    // Hentikan audio sebelumnya agar tidak bertumpuk
    this.stopRunAudio()
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    } catch {
      // abaikan
    }

    if (cuteAudio.isMuted()) return

    if (action === 'HELLO') {
      // Nada sapaan ceria 4 ketuk
      this.playTone(523.25, 523.25, 0.13, 'triangle', 0.12, 0.0)
      this.playTone(659.25, 659.25, 0.13, 'triangle', 0.12, 0.08)
      this.playTone(783.99, 783.99, 0.15, 'triangle', 0.12, 0.16)
      this.playTone(1046.5, 1080.0, 0.25, 'sine', 0.12, 0.24)
      this.speak('Halo bolooo! Apa kabar?', 'id-ID', 1.38, 1.05)
    } else if (action === 'RUN') {
      // Putar audio asli dari video (detik 14.48–19.95: "Rodo minggir bolo, rodo minggir!")
      const audio = this.ensureRunAudio()
      if (audio) {
        audio.currentTime = 0
        audio.volume = 0.92
        void audio.play().catch(() => {
          // Fallback jika autoplay audio diblokir browser
          this.speak('Rodo minggir bolo! Lari!', 'id-ID', 1.36, 1.15)
        })
      } else {
        this.speak('Rodo minggir bolo! Lari!', 'id-ID', 1.36, 1.15)
      }
    } else if (action === 'FLIP') {
      // Efek lompat -> putaran -> lonceng mendarat imut
      this.playTone(280, 920, 0.24, 'sine', 0.11, 0.0)
      this.playTone(760, 360, 0.20, 'triangle', 0.09, 0.26)
      this.playTone(880, 1320, 0.22, 'sine', 0.11, 0.56)
      this.playTone(1320, 1760, 0.22, 'sine', 0.09, 0.68)
      this.speak('Wihuu! Salto!', 'id-ID', 1.44, 1.12)
    } else if (action === 'STRETCH') {
      // Akor lembut hangat peregangan
      this.playTone(329.63, 392.0, 0.40, 'sine', 0.09, 0.0)
      this.playTone(440.0, 523.25, 0.44, 'sine', 0.09, 0.12)
      this.playTone(587.33, 659.25, 0.48, 'triangle', 0.08, 0.25)
      this.speak('Ahhh, enaknya peregangan dulu!', 'id-ID', 1.28, 0.98)
    } else if (action === 'FUCK_YOU') {
      // Efek komedi nakal tapi tetap lucu
      this.playTone(160, 56, 0.30, 'sawtooth', 0.14, 0.0)
      this.playTone(580, 320, 0.16, 'triangle', 0.09, 0.05)
      this.playTone(460, 820, 0.14, 'triangle', 0.08, 0.16)
      this.speak('Fuck you!', 'en-US', 1.24, 1.04)
    }
  }

  public playRunFootstep(): void {
    if (cuteAudio.isMuted()) return
    const now = performance.now()
    if (now - this.lastStepAt < 210) return
    this.lastStepAt = now
    // Langkah sangat pelan supaya audio "Rodo minggir bolo" tetap terdengar jernih
    const freq = 190 + Math.random() * 55
    this.playTone(freq, freq * 0.58, 0.05, 'triangle', 0.022, 0)
  }

  public stop(): void {
    this.stopRunAudio()
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    } catch {
      // abaikan
    }
  }
}

export const robotAudio = new RobotAudioEngine()
