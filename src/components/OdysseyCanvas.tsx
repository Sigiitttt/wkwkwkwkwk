import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { CosmicOdysseyEngine, ODYSSEY_CHAPTERS } from '@/visual/cosmicOdyssey'
import { odysseyAudio } from '@/lib/odysseyAudio'

export function OdysseyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<CosmicOdysseyEngine | null>(null)

  const [chapterIndex, setChapterIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [soundOn, setSoundOn] = useState(true)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new CosmicOdysseyEngine(canvas, {
      onProgress: (p, idx) => {
        setProgress(p)
        setChapterIndex(idx)
        odysseyAudio.setChapter(idx)
      },
    })
    engineRef.current = engine

    // Auto-start cinematic felt-piano & orchestral strings soundtrack
    odysseyAudio.start(0)

    return () => {
      odysseyAudio.stop()
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setAutoPlay(autoPlay)
  }, [autoPlay])

  const chapter = ODYSSEY_CHAPTERS[chapterIndex] ?? ODYSSEY_CHAPTERS[0]
  const totalSpan = ODYSSEY_CHAPTERS.length - 1
  const pct = totalSpan > 0 ? Math.min(100, Math.max(0, (progress / totalSpan) * 100)) : 0

  const jump = (idx: number) => {
    const clamped = Math.max(0, Math.min(ODYSSEY_CHAPTERS.length - 1, idx))
    engineRef.current?.jumpToChapter(clamped)
  }

  const toggleSound = () => {
    if (soundOn) {
      odysseyAudio.stop()
      setSoundOn(false)
    } else {
      odysseyAudio.start(chapterIndex)
      setSoundOn(true)
    }
  }

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#020308] select-none">
      {/* Full-Screen WebGL Cinematic Photorealistic + 3D Particle Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* Soft cinematic vignette & lower gradient for caption legibility */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 z-10"
        style={{
          background: 'linear-gradient(to top, rgba(2,3,8,0.90) 0%, rgba(2,3,8,0.40) 52%, transparent 100%)',
        }}
      />

      {/* Bottom Narrative Caption & Numbered 01..07 Cinema Scrubber */}
      <div className="pointer-events-none fixed inset-x-5 sm:inset-x-10 bottom-6 z-20 flex flex-col gap-4">
        {/* Poetic Chapter Title & Subtitle */}
        <div
          key={chapter.code}
          className="max-w-lg animate-in fade-in slide-in-from-bottom-2 duration-500"
        >
          <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.26em] text-white/60">
            <span
              className="size-1.5 rounded-full"
              style={{
                backgroundColor: chapter.accent,
                boxShadow: `0 0 10px ${chapter.accent}`,
              }}
            />
            <span>{chapter.code} / 07</span>
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
            {chapter.title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-white/75 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
            {chapter.caption}
          </p>
        </div>

        {/* Sleek Obsidian Glass Cinema Dock — Numbers Only (01..07) */}
        <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-full border border-white/[0.12] bg-[#060912]/72 backdrop-blur-2xl px-3 py-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
          {/* Play/Pause + Prev/Next */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              title={autoPlay ? 'Jeda' : 'Putar'}
              aria-label={autoPlay ? 'Jeda animasi' : 'Putar otomatis'}
              className="flex size-8 items-center justify-center rounded-full bg-white/95 text-[#060810] hover:bg-white transition"
            >
              {autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5 translate-x-px" />}
            </button>

            <button
              type="button"
              onClick={() => jump(chapterIndex - 1)}
              disabled={chapterIndex === 0}
              aria-label="Sebelumnya"
              className="flex size-7 items-center justify-center rounded-full text-white/65 hover:text-white hover:bg-white/10 disabled:opacity-25 transition"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => jump(chapterIndex + 1)}
              disabled={chapterIndex === ODYSSEY_CHAPTERS.length - 1}
              aria-label="Berikutnya"
              className="flex size-7 items-center justify-center rounded-full text-white/65 hover:text-white hover:bg-white/10 disabled:opacity-25 transition"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Number-Only Chapter Flow Navigation (01 .. 07) + Sleek Progress Line */}
          <div className="flex-1 flex flex-col gap-1.5 px-2 min-w-0">
            <div className="relative h-[3px] w-full rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, #fbbf24, #5eead4, #a5b4fc, ${chapter.accent})`,
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-1">
              {ODYSSEY_CHAPTERS.map((ch) => {
                const active = ch.index === chapterIndex
                const passed = ch.index < chapterIndex
                return (
                  <button
                    key={ch.code}
                    type="button"
                    onClick={() => jump(ch.index)}
                    title={`${ch.code} · ${ch.title}`}
                    aria-label={`Bab ${ch.code}`}
                    className={`flex items-center justify-center rounded-full px-2.5 py-0.5 font-mono text-[11px] tabular-nums transition ${
                      active
                        ? 'bg-white text-[#060810] font-semibold shadow-sm'
                        : passed
                        ? 'text-white/70 hover:text-white hover:bg-white/10'
                        : 'text-white/38 hover:text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {ch.code}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Auto-On Music Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            title={soundOn ? 'Matikan musik' : 'Nyalakan musik'}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              soundOn
                ? 'border-white/30 bg-white/14 text-white'
                : 'border-white/12 bg-white/[0.04] text-white/55 hover:text-white hover:bg-white/10'
            }`}
          >
            {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
            <span className="hidden sm:inline">{soundOn ? 'Musik' : 'Bisu'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
