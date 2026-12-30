import { cuteAudio } from './cuteAudio'

/**
 * Song player + karaoke timing for the "I Love You" visual.
 *
 * The audio is assets/shape_of_my_heart.mp3. Lyrics are NOT bundled: put your own lyrics file next to
 * the song as assets/shape_of_my_heart.lrc and they will be shown word by word, in sync.
 *
 * Supported lyric formats (see assets/shape_of_my_heart.lrc.example):
 *   1. Enhanced LRC   [00:12.30] <00:12.30>word <00:12.80>word ...   (exact per-word timing)
 *   2. LRC            [00:12.30] a whole line of text                (words are spread across the line)
 *   3. Plain text     one line of text per row, no timestamps        (lines are spread over the song)
 */

export interface LyricWord {
  text: string
  time: number // seconds
}

export interface LyricLine {
  time: number
  end: number
  words: LyricWord[]
}

const songUrl = new URL('../../assets/shape_of_my_heart.mp3', import.meta.url).href
const lyricFiles = import.meta.glob('../../assets/shape_of_my_heart.lrc', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const lyricSource = Object.values(lyricFiles)[0] ?? ''

const TS = /\[(\d{1,2}):(\d{2}(?:[.:]\d{1,3})?)\]/g
const WORD_TS = /<(\d{1,2}):(\d{2}(?:[.:]\d{1,3})?)>/g
const toSeconds = (m: string, s: string) => Number(m) * 60 + Number(s.replace(':', '.'))

/** Splits a line into words and gives each one a time between start and end (weighted by length). */
function spreadWords(text: string, start: number, end: number): LyricWord[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const weights = words.map((w) => w.length + 2)
  const total = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  return words.map((w, i) => {
    const time = start + ((end - start) * acc) / total
    acc += weights[i]
    return { text: w, time }
  })
}

export function parseLyrics(src: string, duration: number): LyricLine[] {
  const rows = src.split(/\r?\n/).map((r) => r.trim())
  let offset = 0
  const timed: { time: number; text: string }[] = []
  const plain: string[] = []
  const enhanced = new Map<number, LyricWord[]>() // keyed by index in `timed`

  for (const row of rows) {
    if (!row) continue
    const meta = /^\[(ar|ti|al|by|length|re|ve|au):/i.exec(row)
    if (meta) continue
    const off = /^\[offset:\s*([+-]?\d+)\]/i.exec(row)
    if (off) {
      offset = Number(off[1]) / 1000
      continue
    }
    const stamps = [...row.matchAll(TS)]
    if (stamps.length === 0) {
      if (!row.startsWith('#') && !row.startsWith('//')) plain.push(row)
      continue
    }
    const body = row.replace(TS, '').trim()
    // Enhanced per-word tags
    const wordStamps = [...body.matchAll(WORD_TS)]
    let words: LyricWord[] | null = null
    if (wordStamps.length > 0) {
      words = []
      const parts = body.split(WORD_TS)
      // split() with capture groups yields: text0, m1, s1, text1, m2, s2, text2 ...
      for (let i = 1; i < parts.length; i += 3) {
        const t = toSeconds(parts[i], parts[i + 1])
        const w = (parts[i + 2] ?? '').trim()
        if (w) words.push({ text: w, time: t })
      }
    }
    for (const st of stamps) {
      const time = toSeconds(st[1], st[2])
      timed.push({ time, text: body.replace(WORD_TS, '').replace(/\s+/g, ' ').trim() })
      if (words) enhanced.set(timed.length - 1, words.map((w) => ({ ...w, time: w.time + (time - toSeconds(stamps[0][1], stamps[0][2])) })))
    }
  }

  const lines: LyricLine[] = []
  if (timed.length > 0) {
    const order = timed.map((t, i) => ({ ...t, i })).sort((a, b) => a.time - b.time)
    order.forEach((row, k) => {
      const start = row.time + offset
      const next = order[k + 1] ? order[k + 1].time + offset : start + 6
      const end = Math.min(next, start + 8)
      const words = enhanced.get(row.i)?.map((w) => ({ ...w, time: w.time + offset })) ?? spreadWords(row.text, start, start + (end - start) * 0.85)
      if (words.length) lines.push({ time: start, end, words })
    })
  } else if (plain.length > 0 && duration > 0) {
    // No timestamps: spread the lines evenly over the song (rough, but keeps everything moving)
    const lead = duration * 0.04
    const span = (duration - lead) / plain.length
    plain.forEach((text, i) => {
      const start = lead + i * span
      const end = start + span
      lines.push({ time: start, end, words: spreadWords(text, start, start + span * 0.8) })
    })
  }
  return lines
}

class RomanticSong {
  private audio: HTMLAudioElement | null = null
  private lines: LyricLine[] = []
  private parsedFor = -1
  private unsubMute: (() => void) | null = null

  public hasLyrics() {
    return lyricSource.trim().length > 0
  }

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      const a = new Audio(songUrl)
      a.loop = true
      a.preload = 'auto'
      a.volume = 0.85
      a.muted = cuteAudio.isMuted()
      this.audio = a
      this.unsubMute = cuteAudio.onMuteChange((m) => {
        if (this.audio) this.audio.muted = m
      })
    }
    return this.audio
  }

  private parse() {
    const dur = this.audio && isFinite(this.audio.duration) ? this.audio.duration : 0
    if (this.parsedFor === dur && this.lines.length) return
    this.lines = parseLyrics(lyricSource, dur)
    this.parsedFor = dur
  }

  /** Starts (or resumes) the song. Resolves false when the browser refuses to play (autoplay policy). */
  public async start(): Promise<boolean> {
    const a = this.ensureAudio()
    a.addEventListener('loadedmetadata', () => this.parse(), { once: true })
    this.parse()
    try {
      await a.play()
      return true
    } catch {
      return false
    }
  }

  public pause() {
    if (!this.audio) return
    this.audio.pause()
  }

  public stop() {
    if (!this.audio) return
    this.audio.pause()
    this.audio.currentTime = 0
  }

  public dispose() {
    this.stop()
    this.unsubMute?.()
    this.unsubMute = null
    this.audio = null
  }

  public getTime() {
    return this.audio ? this.audio.currentTime : 0
  }

  public isPlaying() {
    return !!this.audio && !this.audio.paused
  }

  /** Which line / word is current at time t (line = -1 when nothing should be shown). */
  public locate(t: number): { line: number; word: number; lineData: LyricLine | null } {
    this.parse()
    const L = this.lines
    let line = -1
    for (let i = L.length - 1; i >= 0; i--) {
      if (t >= L[i].time) {
        line = i
        break
      }
    }
    if (line < 0) return { line: -1, word: -1, lineData: null }
    const data = L[line]
    if (t > data.end + 0.7) return { line: -1, word: -1, lineData: null } // faded out
    let word = -1
    for (let w = data.words.length - 1; w >= 0; w--) {
      if (t >= data.words[w].time) {
        word = w
        break
      }
    }
    return { line, word, lineData: data }
  }
}

export const romanticSong = new RomanticSong()
