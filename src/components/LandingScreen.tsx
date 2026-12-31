import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Hand, Lock } from 'lucide-react'
import { VisualMode } from '@/types/mode'
import { TrackedHand, TrackingStatus } from '@/types/hand'
import { extractHandFeatures } from '@/cv/geometry'
import { HoloLandingEngine } from '@/visual/holoLanding'

interface LandingScreenProps {
  onStartExperience: () => void
  currentPreviewMode: VisualMode
  onSelectPreviewMode: (mode: VisualMode) => void
  gestureNavEnabled?: boolean
  onToggleGestureNav?: () => void
  hands?: TrackedHand[]
  cameraActive?: boolean
  trackingStatus?: TrackingStatus
  onReady?: () => void
}

interface FloatingChip {
  label: string
  sub: string
  position: string
  delay: string
}

interface WorldSpec {
  id: VisualMode
  index: string
  navLabel: string
  displayWord: string
  locked?: boolean
  accent: string
  strokeTint: string
  pillBorder: string
  auraPrimary: string
  auraSecondary: string
  chips: FloatingChip[]
}

const WORLDS: WorldSpec[] = [
  {
    id: 'AURORA',
    index: '01',
    navLabel: 'Aurora',
    displayWord: 'AURORA',
    accent: '#48e5ff',
    strokeTint: 'rgba(215, 240, 255, 0.42)',
    pillBorder: 'border-cyan-300/55 shadow-[0_0_26px_rgba(72,229,255,0.26)]',
    auraPrimary: 'rgba(56, 130, 255, 0.34)',
    auraSecondary: 'rgba(186, 85, 255, 0.28)',
    chips: [
      { label: '0–5 JARI', sub: 'Gestur Langsung', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0s' },
      { label: 'PARTIKEL AR', sub: 'Kamera Penuh', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.4s' },
      { label: '2 TANGAN', sub: 'Bola Dunia 3D', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.6s' },
      { label: 'LIRIK SYNC', sub: 'Audio Interaktif', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '0.8s' },
    ],
  },
  {
    id: 'SOLAR_SYSTEM',
    index: '02',
    navLabel: 'Tata Surya',
    displayWord: 'COSMOS',
    accent: '#7dd3fc',
    strokeTint: 'rgba(195, 232, 255, 0.44)',
    pillBorder: 'border-sky-300/55 shadow-[0_0_26px_rgba(125,211,252,0.24)]',
    auraPrimary: 'rgba(38, 152, 255, 0.30)',
    auraSecondary: 'rgba(56, 189, 248, 0.20)',
    chips: [
      { label: '7 SKALA KOSMIK', sub: 'Tata Surya → 93M tc', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0.3s' },
      { label: 'DATA VALID', sub: 'NASA · Gaia · Planck', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.7s' },
      { label: '23 KAJIAN', sub: 'Planet · Laniakea · CMB', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.2s' },
      { label: 'STRUKTUR 3D', sub: 'Belahan Inti & Evaluasi', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '1.1s' },
    ],
  },
  {
    id: 'ATLAS',
    index: '03',
    navLabel: 'Atlas',
    displayWord: 'ATLAS',
    accent: '#fbbf24',
    strokeTint: 'rgba(246, 224, 255, 0.44)',
    pillBorder: 'border-violet-300/55 shadow-[0_0_26px_rgba(168,85,247,0.30)]',
    auraPrimary: 'rgba(147, 51, 234, 0.30)',
    auraSecondary: 'rgba(251, 191, 36, 0.24)',
    chips: [
      { label: '2 TANGAN AR', sub: 'Putar & Zoom Bumi', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0.2s' },
      { label: '4 LAYER PETA', sub: 'Satelit · Terrain · Jalan', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.5s' },
      { label: 'PILIH DAERAH', sub: 'Info Kota & Negara', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.4s' },
      { label: '3D GLOBE', sub: 'Eksplorasi Nyata', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '0.9s' },
    ],
  },
  {
    id: 'PUPPET',
    index: '04',
    navLabel: 'Robot',
    displayWord: 'PUPPET',
    accent: '#6366f1',
    strokeTint: 'rgba(195, 212, 255, 0.48)',
    pillBorder: 'border-indigo-400/60 shadow-[0_0_28px_rgba(79,70,229,0.36)]',
    auraPrimary: 'rgba(48, 70, 255, 0.36)',
    auraSecondary: 'rgba(140, 62, 255, 0.26)',
    chips: [
      { label: '5 TALI AR', sub: 'Kendali Jari Fisika', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0.2s' },
      { label: 'FOX-BOT 3D', sub: 'Ekspresi LED Hidup', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.5s' },
      { label: '6 AKSI', sub: 'Lari · Salto · Halo', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.4s' },
      { label: 'SUARA LIVE', sub: 'Efek & Respon Suara', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '0.8s' },
    ],
  },
  {
    id: 'ODYSSEY',
    index: '05',
    navLabel: 'Odyssey',
    displayWord: 'ODYSSEY',
    locked: true,
    accent: '#fbbf24',
    strokeTint: 'rgba(255, 224, 165, 0.48)',
    pillBorder: 'border-amber-300/55 shadow-[0_0_26px_rgba(251,191,36,0.26)]',
    auraPrimary: 'rgba(245, 158, 11, 0.26)',
    auraSecondary: 'rgba(99, 102, 241, 0.24)',
    chips: [
      { label: 'SEGERA HADIR', sub: 'Dalam Pengembangan', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0.1s' },
      { label: '7 BAB', sub: 'Sinema Interaktif', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.3s' },
      { label: 'TERKUNCI', sub: 'Tahap Penyempurnaan', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.4s' },
      { label: 'ODYSSEY', sub: 'Segera Dibuka', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '0.7s' },
    ],
  },
  {
    id: 'PHOTOBOOTH',
    index: '06',
    navLabel: 'Photobooth',
    displayWord: 'STUDIO',
    accent: '#f472b6',
    strokeTint: 'rgba(255, 210, 240, 0.44)',
    pillBorder: 'border-fuchsia-300/55 shadow-[0_0_26px_rgba(244,114,182,0.26)]',
    auraPrimary: 'rgba(168, 55, 255, 0.34)',
    auraSecondary: 'rgba(244, 63, 151, 0.26)',
    chips: [
      { label: '4-CUT STRIP', sub: 'Tata Letak Studio', position: 'top-[17%] left-[8%] xl:left-[12%]', delay: '0.2s' },
      { label: '3 FILTER', sub: 'Calm · Soft · Warm', position: 'top-[16%] right-[8%] xl:right-[12%]', delay: '1.5s' },
      { label: 'HEARTS', sub: 'Bingkai Khusus', position: 'bottom-[21%] left-[9%] xl:left-[14%]', delay: '2.8s' },
      { label: 'PNG HD', sub: 'Unduh & Salin', position: 'bottom-[20%] right-[9%] xl:right-[14%]', delay: '0.9s' },
    ],
  },
]

const FINGER_TO_MODE: Record<number, VisualMode> = {
  1: 'AURORA',
  2: 'SOLAR_SYSTEM',
  3: 'ATLAS',
  4: 'PUPPET',
}

const SELECT_HOLD_MS = 320
const START_HOLD_MS = 900
const GAP_TOLERANCE_MS = 140

interface HoldFeedback {
  target: VisualMode | 'START' | null
  progress: number
}

export function LandingScreen({
  onStartExperience,
  currentPreviewMode,
  onSelectPreviewMode,
  gestureNavEnabled = false,
  onToggleGestureNav,
  hands = [],
  cameraActive = false,
  trackingStatus = 'NOT_INITIALIZED',
  onReady,
}: LandingScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<HoloLandingEngine | null>(null)

  const activeIndex = Math.max(0, WORLDS.findIndex((w) => w.id === currentPreviewMode))
  const active = WORLDS[activeIndex] ?? WORLDS[0]

  const [holdUi, setHoldUi] = useState<HoldFeedback>({ target: null, progress: 0 })

  const handsRef = useRef(hands)
  handsRef.current = hands
  const modeRef = useRef(currentPreviewMode)
  modeRef.current = currentPreviewMode
  const selectRef = useRef(onSelectPreviewMode)
  selectRef.current = onSelectPreviewMode
  const startRef = useRef(onStartExperience)
  startRef.current = onStartExperience

  // Mount WebGL 3D Living Centerpiece Engine once (lazy-builds only active mode orb!)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new HoloLandingEngine(canvas, currentPreviewMode, () => {
      onReady?.()
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Morph 3D centerpiece smoothly on mode change
  useEffect(() => {
    engineRef.current?.setMode(currentPreviewMode)
  }, [currentPreviewMode])

  // Keyboard arrow navigation between modes on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const idx = WORLDS.findIndex((w) => w.id === modeRef.current)
        selectRef.current(WORLDS[(idx + 1) % WORLDS.length].id)
      } else if (e.key === 'ArrowLeft') {
        const idx = WORLDS.findIndex((w) => w.id === modeRef.current)
        selectRef.current(WORLDS[(idx - 1 + WORLDS.length) % WORLDS.length].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Optional hand-gesture navigation + hand-reactive 3D orb tilt
  useEffect(() => {
    if (!gestureNavEnabled || !cameraActive) {
      setHoldUi({ target: null, progress: 0 })
      return
    }

    let raf = 0
    let candidate: number | null = null
    let since = 0
    let lastSeen = 0
    let started = false
    let lastSig = ''

    const emit = (target: HoldFeedback['target'], progress: number) => {
      const q = Math.round(progress * 25) / 25
      const sig = `${target ?? 'none'}:${q}`
      if (sig !== lastSig) {
        lastSig = sig
        setHoldUi({ target, progress: q })
      }
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (started) return

      const primary = handsRef.current[0]
      if (primary && primary.landmarks.length >= 21) {
        const palm = primary.landmarks[9]
        engineRef.current?.setPointer((0.5 - palm.x) * 2, (0.5 - palm.y) * 2)
      }

      const count =
        primary && primary.landmarks.length >= 21 ? extractHandFeatures(primary).extendedCount : null
      const valid = count === 1 || count === 2 || count === 3 || count === 4 || count === 5

      if (valid && count !== null) {
        if (candidate !== count) {
          candidate = count
          since = now
        }
        lastSeen = now

        if (count === 5) {
          const curWorld = WORLDS.find((w) => w.id === modeRef.current)
          if (curWorld?.locked) {
            emit(null, 0)
          } else {
            const p = Math.min(1, (now - since) / START_HOLD_MS)
            emit('START', p)
            if (p >= 1) {
              started = true
              startRef.current()
            }
          }
        } else {
          const targetMode = FINGER_TO_MODE[count]
          if (targetMode === modeRef.current) {
            emit(null, 0)
          } else {
            const p = Math.min(1, (now - since) / SELECT_HOLD_MS)
            emit(targetMode, p)
            if (p >= 1) {
              selectRef.current(targetMode)
              emit(null, 0)
            }
          }
        }
      } else if (candidate !== null && now - lastSeen > GAP_TOLERANCE_MS) {
        candidate = null
        emit(null, 0)
      }
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [gestureNavEnabled, cameraActive])

  const stepMode = (dir: -1 | 1) => {
    const next = WORLDS[(activeIndex + dir + WORLDS.length) % WORLDS.length]
    onSelectPreviewMode(next.id)
  }

  // Shared display typography classes so back-fill & front-outline align pixel-for-pixel
  const wordmarkClasses =
    'font-display font-bold uppercase tracking-[0.16em] pl-[0.16em] leading-none text-center whitespace-nowrap text-[clamp(3.1rem,11.6vw,10.5rem)]'

  return (
    <div className="relative w-full h-screen bg-[#03040a] text-white overflow-hidden select-none">
      {/* ============================================================ LAYER 0: Deep Obsidian + Ambient Aura */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[36rem] w-[36rem] sm:h-[44rem] sm:w-[44rem] rounded-full blur-[120px] transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 42% 40%, ${active.auraPrimary} 0%, ${active.auraSecondary} 44%, transparent 74%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 28%, rgba(2,3,8,0.84) 100%)',
          }}
        />
      </div>

      {/* ============================================================ LAYER 1: Frosted Platinum-Glass Word BEHIND Orb */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center px-4 overflow-hidden"
      >
        <div
          key={`fill-${active.id}`}
          className="animate-in fade-in zoom-in-[0.98] duration-500 flex items-center justify-center"
        >
          <span
            className={`${wordmarkClasses} bg-gradient-to-b from-white via-white/90 to-white/45 bg-clip-text text-transparent`}
            style={{
              filter: `drop-shadow(0 6px 34px ${active.auraPrimary})`,
            }}
          >
            {active.displayWord}
          </span>
        </div>
      </div>

      {/* ============================================================ LAYER 2: Real-Time WebGL 3D Orb */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      />

      {/* ============================================================ LAYER 2.5: Translucent Glass Hairline Etch IN FRONT of Orb */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[25] flex items-center justify-center px-4 overflow-hidden"
      >
        <div
          key={`stroke-${active.id}`}
          className="animate-in fade-in zoom-in-[0.98] duration-500 flex items-center justify-center"
        >
          <span
            className={`${wordmarkClasses} text-transparent`}
            style={{
              WebkitTextStroke: `1.15px ${active.strokeTint}`,
            }}
          >
            {active.displayWord}
          </span>
        </div>
      </div>

      {/* ============================================================ LAYER 3: Editorial HUD & Floating Glass */}
      <div className="relative z-30 w-full h-full flex flex-col justify-between">
        {/* Top Bar: Centered Pill Mode Navigation · Right Gesture Toggle */}
        <header className="w-full px-5 sm:px-10 pt-6 sm:pt-7 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div aria-hidden />

          <nav
            role="tablist"
            aria-label="Pilih mode"
            className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#070a14]/70 backdrop-blur-2xl p-1 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
          >
            {WORLDS.map((w) => {
              const selected = active.id === w.id
              const holdingThis = holdUi.target === w.id
              return (
                <button
                  key={w.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectPreviewMode(w.id)}
                  className={`relative overflow-hidden rounded-full px-5 py-1.5 text-xs font-medium tracking-wide transition-all duration-300 border ${
                    selected
                      ? `bg-white/[0.09] text-white ${w.pillBorder}`
                      : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {holdingThis && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 bg-white/20"
                      style={{ width: `${Math.round(holdUi.progress * 100)}%` }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1.5">
                    {w.navLabel}
                    {w.locked && <Lock className="size-3 text-amber-300/80" />}
                  </span>
                </button>
              )
            })}
          </nav>

          <div className="flex items-center justify-end">
            {onToggleGestureNav && (
              <button
                type="button"
                onClick={onToggleGestureNav}
                aria-pressed={gestureNavEnabled}
                className={`inline-flex items-center gap-1.5 rounded-full border backdrop-blur-2xl px-3.5 py-2 text-xs font-medium transition-all shadow-[0_8px_28px_rgba(0,0,0,0.4)] ${
                  gestureNavEnabled
                    ? 'border-white/40 bg-white text-[#05060c]'
                    : 'border-white/[0.14] bg-[#070a14]/70 text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    gestureNavEnabled && cameraActive
                      ? 'bg-emerald-500'
                      : gestureNavEnabled
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-white/40'
                  }`}
                />
                <Hand className="size-3.5" />
                <span className="hidden sm:inline">
                  {gestureNavEnabled && trackingStatus === 'LOADING_MODEL' ? 'Memuat…' : 'Gesture'}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Left Edge Vertical Index Tag */}
        <div
          aria-hidden
          className="pointer-events-none hidden lg:flex fixed left-7 top-1/2 -translate-y-1/2 flex-col items-center gap-3 text-[10px] font-mono tracking-[0.28em] text-white/35"
        >
          <span className="[writing-mode:vertical-rl] rotate-180">
            {active.index} / 06
          </span>
          <span className="h-8 w-px bg-white/15" />
          <span className="[writing-mode:vertical-rl] rotate-180">2026</span>
        </div>

        {/* Floating Frosted Dark-Glass Capability Chips in Outer Quadrants (Desktop) */}
        <div
          key={`chips-${active.id}`}
          className="pointer-events-none hidden lg:block fixed inset-0 z-30 animate-in fade-in duration-500"
        >
          {active.chips.map((chip) => (
            <div
              key={chip.label}
              className={`absolute ${chip.position} animate-float-slow`}
              style={{ animationDelay: chip.delay }}
            >
              <div className="rounded-2xl border border-white/[0.1] bg-[#080c18]/65 backdrop-blur-xl px-4 py-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
                <div className="flex items-center gap-2">
                  <span
                    className="size-1.5 rounded-full"
                    style={{
                      backgroundColor: active.accent,
                      boxShadow: `0 0 8px ${active.accent}`,
                    }}
                  />
                  <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-white/90">
                    {chip.label}
                  </span>
                </div>
                <div className="mt-0.5 pl-3.5 text-[10px] text-white/45">{chip.sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Mode Switcher */}
        <div className="md:hidden px-5 flex justify-center mt-auto mb-3">
          <div
            role="tablist"
            aria-label="Pilih mode"
            className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-[#070a14]/75 backdrop-blur-2xl p-1"
          >
            {WORLDS.map((w) => {
              const selected = active.id === w.id
              return (
                <button
                  key={w.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectPreviewMode(w.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    selected
                      ? 'bg-white text-[#05060c]'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  <span>{w.navLabel}</span>
                  {w.locked && <Lock className="size-2.5 opacity-75" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* Clean Bottom Footer: Empty Left Space · Center Luminous CTA · Right Arrows */}
        <footer className="w-full px-5 sm:px-10 pb-6 sm:pb-8 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-4">
          <div aria-hidden className="hidden md:block" />

          {/* Center: Primary Luminous Pill CTA (or Locked Status Pill) */}
          <div className="flex flex-col items-center">
            {active.locked ? (
              <div
                aria-disabled="true"
                className="inline-flex items-center gap-2.5 rounded-full border border-amber-300/35 bg-[#090e1c]/82 backdrop-blur-2xl px-7 py-3 text-sm font-medium text-amber-100/90 shadow-[0_0_28px_rgba(251,191,36,0.16)] cursor-not-allowed"
              >
                <Lock className="size-4 text-amber-300" />
                <span className="tracking-wide">Dalam Pengembangan</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartExperience}
                className={`group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border bg-[#090e1c]/80 backdrop-blur-2xl px-8 py-3 text-sm font-medium text-white transition-all duration-300 hover:bg-white hover:text-[#05060c] hover:scale-[1.03] active:scale-[0.98] ${active.pillBorder}`}
              >
                {holdUi.target === 'START' && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-0 bg-cyan-300/40 transition-[width] duration-75"
                    style={{ width: `${Math.round(holdUi.progress * 100)}%` }}
                  />
                )}
                <span className="relative tracking-wide">Buka {active.navLabel}</span>
                <ArrowUpRight className="relative size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            )}

            {gestureNavEnabled && cameraActive && (
              <p className="mt-2 text-[10px] font-mono tracking-wider text-white/50">
                {active.locked ? 'Mode ini masih dalam pengembangan' : '1–4 jari pilih · tahan 5 jari buka'}
              </p>
            )}
          </div>

          {/* Right: Dot Indicators & Prev / Next Arrows */}
          <div className="hidden md:flex items-center justify-end gap-3">
            <div className="flex items-center gap-1.5 mr-1">
              {WORLDS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  aria-label={`Pilih ${w.navLabel}`}
                  onClick={() => onSelectPreviewMode(w.id)}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: active.id === w.id ? 22 : 6,
                    backgroundColor: active.id === w.id ? active.accent : 'rgba(255,255,255,0.22)',
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => stepMode(-1)}
              aria-label="Mode sebelumnya"
              className="flex size-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] backdrop-blur-xl text-white/65 hover:border-white/35 hover:text-white transition"
            >
              <ArrowLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => stepMode(1)}
              aria-label="Mode berikutnya"
              className="flex size-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] backdrop-blur-xl text-white/65 hover:border-white/35 hover:text-white transition"
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
