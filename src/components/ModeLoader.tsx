import { useEffect, useState } from 'react'

export interface ModeLoaderProps {
  visible: boolean
  title: string
  statusText: string
  /** Real progress target from 0..100 driven by chunk load, MediaPipe & WebGL warmup */
  targetProgress: number
  accent: string
  auraPrimary: string
  auraSecondary: string
  onFinished?: () => void
}

/**
 * Overlay loading 0–100% berestetika Obsidian Glass yang sama dengan halaman utama.
 * Menampilkan progres nyata dari pemuatan chunk lazy, inisialisasi pelacak tangan MediaPipe,
 * dan pemanasan frame pertama WebGL sebelum tirai dibuka mulus.
 */
export function ModeLoader({
  visible,
  title,
  statusText,
  targetProgress,
  accent,
  auraPrimary,
  auraSecondary,
  onFinished,
}: ModeLoaderProps) {
  const [mounted, setMounted] = useState(visible)
  const [fadingOut, setFadingOut] = useState(false)
  const [displayPct, setDisplayPct] = useState(0)

  useEffect(() => {
    if (visible) {
      setMounted(true)
      setFadingOut(false)
      setDisplayPct((prev) => (prev >= 100 ? 0 : prev))
    }
  }, [visible])

  // Interpolasi angka 0 -> targetProgress secara halus (60 FPS)
  useEffect(() => {
    if (!mounted) return
    let raf = 0
    let doneTimer: number | null = null

    const step = () => {
      setDisplayPct((curr) => {
        const goal = Math.max(curr, Math.min(100, targetProgress))
        const diff = goal - curr
        if (diff <= 0.45) return goal
        const delta = Math.max(0.55, diff * 0.14)
        return Math.min(goal, curr + delta)
      })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      if (doneTimer) window.clearTimeout(doneTimer)
    }
  }, [mounted, targetProgress])

  // Setelah angka benar-benar mencapai 100%, tahan singkat lalu fade-out halus
  useEffect(() => {
    if (!mounted || targetProgress < 100 || displayPct < 99.6 || fadingOut) return
    const hold = window.setTimeout(() => {
      setFadingOut(true)
      const hide = window.setTimeout(() => {
        setMounted(false)
        setDisplayPct(0)
        onFinished?.()
      }, 320)
      return () => window.clearTimeout(hide)
    }, 180)
    return () => window.clearTimeout(hold)
  }, [mounted, targetProgress, displayPct, fadingOut, onFinished])

  if (!mounted) return null

  const pctInt = Math.min(100, Math.round(displayPct))

  return (
    <div
      aria-live="polite"
      aria-busy={pctInt < 100}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#03040a]/96 backdrop-blur-2xl select-none transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient Radial Aura & Micro Dot-Grid khas halaman utama */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[30rem] w-[30rem] sm:h-[38rem] sm:w-[38rem] rounded-full blur-[120px]"
          style={{
            background: `radial-gradient(circle at 45% 42%, ${auraPrimary} 0%, ${auraSecondary} 46%, transparent 74%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)',
            backgroundSize: '38px 38px',
          }}
        />
      </div>

      {/* Kartu Kaca Gelap Minimalis */}
      <div className="relative w-[min(23rem,86vw)] rounded-[28px] border border-white/[0.11] bg-[#070a14]/78 backdrop-blur-2xl px-7 py-8 shadow-[0_28px_90px_rgba(0,0,0,0.72)] overflow-hidden text-center">
        {/* Specular hairline atas */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-10 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}b0, transparent)`,
          }}
        />

        {/* Judul Mode */}
        <div className="flex items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-[0.26em] text-white/45">
          <span
            className="size-1.5 rounded-full"
            style={{
              backgroundColor: accent,
              boxShadow: `0 0 10px ${accent}`,
            }}
          />
          <span>HANDVERSE</span>
        </div>

        <h2 className="mt-2 font-display text-lg font-semibold tracking-[0.08em] uppercase text-white/95">
          {title}
        </h2>

        {/* Angka Persen Besar 0–100% */}
        <div className="mt-5 font-display text-[3.5rem] leading-none font-bold tracking-tight tabular-nums bg-gradient-to-b from-white via-white/95 to-white/50 bg-clip-text text-transparent">
          {pctInt}
          <span className="ml-0.5 text-xl font-medium text-white/45">%</span>
        </div>

        {/* Progress Bar Tipis Bercahaya */}
        <div className="mt-6 h-[3px] w-full rounded-full bg-white/[0.09] overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${pctInt}%`,
              background: `linear-gradient(90deg, ${accent}88, ${accent}, #ffffff)`,
              boxShadow: `0 0 14px ${accent}aa`,
            }}
          />
        </div>

        {/* Status Langkah Nyata */}
        <p className="mt-4 font-mono text-[10.5px] tracking-[0.06em] text-white/50">
          {pctInt >= 100 ? 'Siap digunakan' : statusText}
        </p>
      </div>
    </div>
  )
}
