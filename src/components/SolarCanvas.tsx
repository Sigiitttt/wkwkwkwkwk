import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  GraduationCap,
  RotateCcw,
  X,
} from 'lucide-react'
import { SolarSystemScene } from '@/solar/SolarSystemScene'
import { SOLAR_LESSONS, SOLAR_LESSON_MAP, SolarLesson } from '@/solar/solarLessons'

interface SolarCanvasProps {
  /** true only inside the experience screen: enables trackpad/mouse/keyboard controls and learning HUD */
  interactive?: boolean
}

type LessonTab = 'materi' | 'kuis'

const COSMOS_ACCENT = '#7dd3fc'
const COSMOS_AURA_PRIMARY = 'rgba(38, 152, 255, 0.30)'
const COSMOS_AURA_SECONDARY = 'rgba(56, 189, 248, 0.18)'
const COSMOS_PILL_ACTIVE =
  'border-sky-300/55 bg-white/[0.09] text-white shadow-[0_0_24px_rgba(125,211,252,0.24)]'

/** Minimalist platinum & ice-sapphire orbital emblem matching the Landing Page aesthetic. */
function CosmosOrbitEmblem({ lesson }: { lesson: SolarLesson }) {
  const isSun = lesson.id === 'Matahari'
  const isSaturn = lesson.id === 'Saturnus'
  return (
    <div className="relative size-14 shrink-0 rounded-2xl border border-white/[0.12] bg-[#080c18]/80 backdrop-blur-xl flex items-center justify-center overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
      <div
        aria-hidden
        className="absolute inset-0 opacity-45"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${COSMOS_AURA_PRIMARY}, transparent 72%)`,
        }}
      />
      <svg viewBox="0 0 64 64" className="relative size-12 overflow-visible">
        <circle
          cx="32"
          cy="32"
          r="25"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.9"
          strokeDasharray="2 4"
        />
        <circle
          cx="32"
          cy="32"
          r="17.5"
          fill="none"
          stroke="rgba(125,211,252,0.26)"
          strokeWidth="0.8"
        />
        <g style={{ transformOrigin: '32px 32px', animation: 'spin 14s linear infinite' }}>
          <circle cx="57" cy="32" r="2.1" fill="#ffffff" />
        </g>
        <circle
          cx="32"
          cy="32"
          r={isSun ? 11 : 9}
          fill="rgba(125,211,252,0.14)"
          stroke="#7dd3fc"
          strokeWidth="1.25"
        />
        <circle cx="32" cy="32" r={isSun ? 5 : 3.4} fill="#ffffff" fillOpacity="0.92" />
        {isSaturn && (
          <ellipse
            cx="32"
            cy="32"
            rx="21.5"
            ry="5.5"
            fill="none"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="1.15"
            transform="rotate(-18 32 32)"
          />
        )}
      </svg>
    </div>
  )
}

/** Floating dark-glass telemetry chip modeled after the Landing Page capability chips. */
function GlassTelemetryChip({
  label,
  value,
  pct,
}: {
  label: string
  value: string
  pct?: number
}) {
  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#080c18]/72 backdrop-blur-xl px-3.5 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.42)]">
      <div className="flex items-center gap-1.5">
        <span
          className="size-1.5 rounded-full shrink-0"
          style={{
            backgroundColor: COSMOS_ACCENT,
            boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
          }}
        />
        <span className="font-display text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
          {label}
        </span>
      </div>
      <div className="mt-1.5 font-display text-[14.5px] font-semibold tracking-tight text-white tabular-nums leading-snug">
        {value}
      </div>
      {pct !== undefined && (
        <div className="mt-2 h-[2.5px] w-full rounded-full bg-white/[0.09] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-sky-200 to-white transition-all duration-500 shadow-[0_0_10px_rgba(125,211,252,0.6)]"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  )
}

export function SolarCanvas({ interactive = false }: SolarCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<SolarSystemScene | null>(null)

  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null)
  const [focusedPlanet, setFocusedPlanet] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState<boolean>(false)
  const [tab, setTab] = useState<LessonTab>('materi')
  const [studied, setStudied] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new SolarSystemScene(container, {
      onHover: setHoveredPlanet,
      onFocus: (name) => {
        setFocusedPlanet(name)
        if (name && SOLAR_LESSON_MAP[name]) {
          setPanelOpen(true)
          setTab('materi')
          setStudied((prev) => (prev.includes(name) ? prev : [...prev, name]))
        } else {
          setPanelOpen(false)
        }
      },
    })
    scene.interactive = interactive
    sceneRef.current = scene

    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.interactive = interactive
  }, [interactive])

  const activeLesson = focusedPlanet ? SOLAR_LESSON_MAP[focusedPlanet] ?? null : null
  const currentIdx = activeLesson ? SOLAR_LESSONS.findIndex((l) => l.id === activeLesson.id) : -1
  const nextLesson =
    currentIdx >= 0 ? SOLAR_LESSONS[(currentIdx + 1) % SOLAR_LESSONS.length] : SOLAR_LESSONS[0]

  const openLesson = (id: string) => {
    sceneRef.current?.focusPlanet(id)
  }

  const stepLesson = (dir: -1 | 1) => {
    const nextIdx =
      currentIdx < 0
        ? 0
        : (currentIdx + dir + SOLAR_LESSONS.length) % SOLAR_LESSONS.length
    openLesson(SOLAR_LESSONS[nextIdx].id)
  }

  const closeLesson = () => {
    setPanelOpen(false)
    sceneRef.current?.clearFocus()
  }

  // Keyboard navigation while dossier is open (Left / Right arrows step celestial bodies)
  useEffect(() => {
    if (!interactive || !panelOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % SOLAR_LESSONS.length
        sceneRef.current?.focusPlanet(SOLAR_LESSONS[nextIdx].id)
      } else if (e.key === 'ArrowLeft') {
        const prevIdx =
          currentIdx < 0
            ? SOLAR_LESSONS.length - 1
            : (currentIdx - 1 + SOLAR_LESSONS.length) % SOLAR_LESSONS.length
        sceneRef.current?.focusPlanet(SOLAR_LESSONS[prevIdx].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [interactive, panelOpen, currentIdx])

  const correctCount = SOLAR_LESSONS.filter((l) => answers[l.id] === l.quiz.correctIndex).length
  const totalLessons = SOLAR_LESSONS.length
  const studyPct = Math.round((studied.length / totalLessons) * 100)
  const displayIndex = currentIdx >= 0 ? String(currentIdx + 1).padStart(2, '0') : '00'
  const firstUnstudied = SOLAR_LESSONS.find((l) => !studied.includes(l.id)) ?? SOLAR_LESSONS[0]

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-auto z-0 overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {interactive && (
        <>
          {/* ================================================== Left Edge Editorial Vertical Rail (Landing Signature) */}
          <div
            aria-hidden
            className="pointer-events-none hidden lg:flex fixed left-7 top-1/2 -translate-y-1/2 z-20 flex-col items-center gap-3 text-[10px] font-mono tracking-[0.28em] text-white/35"
          >
            <span className="[writing-mode:vertical-rl] rotate-180">
              {displayIndex} / 0{totalLessons}
            </span>
            <span className="h-8 w-px bg-white/15" />
            <span className="[writing-mode:vertical-rl] rotate-180">COSMOS</span>
          </div>

          {/* ================================================== Top-Left Floating Dark-Glass Progress Chip (Landing Style) */}
          <aside className="hidden lg:flex fixed left-6 top-[4.85rem] z-20 flex-col gap-2.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => openLesson(firstUnstudied.id)}
              className="group text-left rounded-2xl border border-white/[0.1] bg-[#080c18]/70 backdrop-blur-2xl px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.55)] hover:border-sky-300/45 transition-all duration-300 w-[13.5rem]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="size-1.5 rounded-full"
                    style={{
                      backgroundColor: COSMOS_ACCENT,
                      boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                    }}
                  />
                  <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-white/90 uppercase">
                    PROGRES KAJIAN
                  </span>
                </div>
                <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                  {studyPct}%
                </span>
              </div>

              <div className="mt-2.5 h-[2.5px] w-full rounded-full bg-white/[0.09] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-sky-200 to-white transition-all duration-500 shadow-[0_0_10px_rgba(125,211,252,0.65)]"
                  style={{ width: `${studyPct}%` }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10px] text-white/45">
                <span>
                  Objek{' '}
                  <strong className="font-mono text-white/85 font-medium">
                    {studied.length}/{totalLessons}
                  </strong>
                </span>
                <span>
                  Skor{' '}
                  <strong className="font-mono text-sky-300 font-medium">
                    {correctCount}/{totalLessons}
                  </strong>
                </span>
              </div>
            </button>
          </aside>

          {/* ================================================== Hover Pill (Landing Frosted Glass) */}
          {hoveredPlanet && !focusedPlanet && (
            <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-full border border-white/[0.14] bg-[#070a14]/78 backdrop-blur-2xl px-4 py-1.5 text-xs text-white shadow-[0_14px_40px_rgba(0,0,0,0.58)] animate-in fade-in duration-150">
              <span
                className="size-1.5 rounded-full"
                style={{
                  backgroundColor: COSMOS_ACCENT,
                  boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                }}
              />
              <span className="font-display font-semibold tracking-[0.08em] uppercase text-[11px]">
                {hoveredPlanet}
              </span>
              <span className="text-[11px] text-white/45">· Klik untuk kajian</span>
            </div>
          )}

          {/* ================================================== Right Editorial Landing-Theme Academic Dossier */}
          {panelOpen && activeLesson && (
            <aside className="fixed right-4 sm:right-6 top-[4.75rem] bottom-[5.4rem] z-30 w-[min(27.5rem,calc(100vw-2rem))] rounded-[30px] border border-white/[0.11] bg-[#05070f]/82 backdrop-blur-2xl shadow-[0_32px_100px_rgba(0,0,0,0.78)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200">
              {/* Landing Backdrop Layers: Soft COSMOS Ambient Aura + Signature Micro Dot Grid + Specular Hairline */}
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
                <div
                  className="absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-80 rounded-full blur-[88px] opacity-85"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${COSMOS_AURA_PRIMARY} 0%, ${COSMOS_AURA_SECONDARY} 50%, transparent 78%)`,
                  }}
                />
                <div
                  className="absolute inset-0 opacity-[0.045]"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                  }}
                />
                <span className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/65 to-transparent" />
              </div>

              {/* Header with Layered Landing Watermark Typography */}
              <div className="relative px-5 pt-5 pb-4 border-b border-white/[0.08] overflow-hidden">
                {/* Giant Translucent Glass-Etched Outline Watermark (Landing Signature) */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-2 top-8 select-none overflow-hidden"
                >
                  <span
                    className="font-display font-bold uppercase tracking-[0.14em] text-[3.4rem] leading-none text-transparent whitespace-nowrap"
                    style={{
                      WebkitTextStroke: '1px rgba(195, 232, 255, 0.14)',
                    }}
                  >
                    {activeLesson.name}
                  </span>
                </div>

                {/* Top Meta Row: Category Chip + Landing Circular Nav Buttons */}
                <div className="relative flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.11] bg-[#080c18]/70 backdrop-blur-xl px-3 py-1 text-[10px] font-medium tracking-wide text-white/85">
                    <span
                      className="size-1.5 rounded-full"
                      style={{
                        backgroundColor: COSMOS_ACCENT,
                        boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                      }}
                    />
                    <span className="font-mono text-white/45">{activeLesson.order}</span>
                    <span className="h-2.5 w-px bg-white/15" />
                    <span>{activeLesson.category}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepLesson(-1)}
                      title="Sebelumnya (←)"
                      aria-label="Objek sebelumnya"
                      className="flex size-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] backdrop-blur-xl text-white/65 hover:border-white/35 hover:text-white transition"
                    >
                      <ArrowLeft className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLesson(1)}
                      title="Berikutnya (→)"
                      aria-label="Objek berikutnya"
                      className="flex size-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] backdrop-blur-xl text-white/65 hover:border-white/35 hover:text-white transition"
                    >
                      <ArrowRight className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={closeLesson}
                      title="Tutup (Esc)"
                      aria-label="Tutup panel"
                      className="flex size-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] backdrop-blur-xl text-white/65 hover:border-white/35 hover:text-white transition"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>

                {/* Title Row: Orbit Emblem + Frosted Platinum Gradient Title */}
                <div className="relative mt-4 flex items-center gap-3.5">
                  <CosmosOrbitEmblem lesson={activeLesson} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-[26px] font-bold tracking-[0.04em] uppercase leading-tight bg-gradient-to-b from-white via-white/95 to-white/55 bg-clip-text text-transparent">
                      {activeLesson.name}
                    </h2>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/55">
                      {activeLesson.summary}
                    </p>
                  </div>
                </div>

                {/* Landing-Style Top-Nav Segmented Pill Switch */}
                <div className="relative mt-4 grid grid-cols-2 gap-1 rounded-full border border-white/[0.1] bg-[#070a14]/78 backdrop-blur-2xl p-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
                  <button
                    type="button"
                    onClick={() => setTab('materi')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium tracking-wide transition-all duration-300 border ${
                      tab === 'materi'
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <BookOpen className="size-3.5 text-sky-300" />
                    Kajian Ilmiah
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('kuis')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium tracking-wide transition-all duration-300 border ${
                      tab === 'kuis'
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <GraduationCap className="size-3.5 text-sky-300" />
                    Evaluasi
                    {answers[activeLesson.id] !== undefined && (
                      <span
                        className={`size-1.5 rounded-full ${
                          answers[activeLesson.id] === activeLesson.quiz.correctIndex
                            ? 'bg-sky-300 shadow-[0_0_8px_#7dd3fc]'
                            : 'bg-white/40'
                        }`}
                      />
                    )}
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="relative flex-1 overflow-y-auto cosmos-scroll px-5 py-4 space-y-4">
                {tab === 'materi' ? (
                  <>
                    {/* 2×2 Floating Dark-Glass Telemetry Chips */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <GlassTelemetryChip
                        label="Diameter"
                        value={activeLesson.stats.diameter}
                        pct={activeLesson.bars.size}
                      />
                      <GlassTelemetryChip
                        label="Jarak Orbit"
                        value={activeLesson.stats.distance}
                        pct={activeLesson.bars.distance}
                      />
                      <GlassTelemetryChip
                        label="Revolusi"
                        value={activeLesson.stats.orbit}
                        pct={activeLesson.bars.speed}
                      />
                      <GlassTelemetryChip
                        label="Suhu"
                        value={activeLesson.stats.temp}
                      />
                    </div>

                    {/* Satellites Compact Glass Strip */}
                    <div className="flex items-center justify-between rounded-2xl border border-white/[0.09] bg-[#080c18]/65 px-4 py-2.5">
                      <span className="font-display text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">
                        Satelit Terkonfirmasi
                      </span>
                      <span className="font-display text-xs font-semibold text-white tabular-nums">
                        {activeLesson.stats.moons}
                      </span>
                    </div>

                    {/* Editorial Academic Study Points */}
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/40 mb-2.5 px-0.5">
                        <span>Kajian Astronomi</span>
                        <span>03 BUTIR</span>
                      </div>

                      <ul className="space-y-2.5">
                        {activeLesson.points.map((pt, i) => (
                          <li
                            key={i}
                            className="flex gap-3 rounded-2xl border border-white/[0.08] bg-[#080c18]/58 px-3.5 py-3 text-[12.5px] leading-[1.65] text-white/82 transition-colors hover:border-white/[0.15] hover:bg-[#080c18]/80"
                          >
                            <div className="flex flex-col items-center pt-0.5 shrink-0">
                              <span className="font-mono text-[10px] font-semibold tracking-wider text-sky-300">
                                0{i + 1}
                              </span>
                              <span className="mt-1.5 flex-1 w-px bg-white/[0.1]" />
                            </div>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Verified Citation Strip */}
                      <div className="mt-3.5 flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-[10.5px] text-white/50">
                        <span
                          className="size-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: COSMOS_ACCENT,
                            boxShadow: `0 0 6px ${COSMOS_ACCENT}`,
                          }}
                        />
                        <span className="leading-snug">
                          <strong className="font-medium text-white/80">Rujukan:</strong>{' '}
                          {activeLesson.reference}
                        </span>
                      </div>
                    </div>

                    {/* Seamless Landing-Style Pill CTA into Evaluasi */}
                    <button
                      type="button"
                      onClick={() => setTab('kuis')}
                      className="group w-full inline-flex items-center justify-center gap-2 rounded-full border border-sky-300/50 bg-[#090e1c]/85 backdrop-blur-2xl px-6 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_0_24px_rgba(125,211,252,0.18)] transition-all duration-300 hover:bg-white hover:text-[#05060c]"
                    >
                      <span>Lanjut ke Evaluasi {activeLesson.name}</span>
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </>
                ) : (
                  <div className="space-y-4">
                    {/* Question Card */}
                    <div className="relative rounded-2xl border border-white/[0.11] bg-[#080c18]/75 p-4 overflow-hidden">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/50 to-transparent"
                      />
                      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300/85 mb-2">
                        <span
                          className="size-1.5 rounded-full"
                          style={{
                            backgroundColor: COSMOS_ACCENT,
                            boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                          }}
                        />
                        <span>
                          Uji Pemahaman · {activeLesson.order} {activeLesson.name}
                        </span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-white font-medium">
                        {activeLesson.quiz.question}
                      </p>
                    </div>

                    {/* Options */}
                    <div className="space-y-2.5">
                      {activeLesson.quiz.options.map((opt, idx) => {
                        const chosen = answers[activeLesson.id]
                        const answered = chosen !== undefined
                        const isChosen = chosen === idx
                        const isCorrect = idx === activeLesson.quiz.correctIndex
                        let cls =
                          'border-white/[0.1] bg-[#080c18]/65 text-white/85 hover:border-sky-300/45 hover:bg-white/[0.06]'
                        if (answered) {
                          if (isCorrect)
                            cls =
                              'border-sky-300/70 bg-white/[0.09] text-white shadow-[0_0_24px_rgba(125,211,252,0.22)]'
                          else if (isChosen)
                            cls =
                              'border-white/20 bg-white/[0.03] text-white/45 line-through decoration-white/35'
                          else cls = 'border-white/[0.05] bg-white/[0.015] text-white/30'
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [activeLesson.id]: idx }))
                            }
                            className={`w-full flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-left text-xs leading-relaxed transition-all duration-200 ${cls}`}
                          >
                            <span
                              className={`flex size-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-semibold mt-0.5 transition-colors ${
                                answered && isCorrect
                                  ? 'border-white bg-white text-[#05060c]'
                                  : 'border-white/20 bg-white/[0.05] text-white/80'
                              }`}
                            >
                              {answered && isCorrect ? (
                                <Check className="size-3 stroke-[3]" />
                              ) : (
                                String.fromCharCode(65 + idx)
                              )}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        )
                      })}
                    </div>

                    {/* Explanation & Next Object CTA */}
                    {answers[activeLesson.id] !== undefined && (
                      <div className="space-y-3 animate-in fade-in duration-200">
                        <div className="rounded-2xl border border-sky-300/30 bg-[#080c18]/80 px-4 py-3.5 text-xs leading-relaxed text-white/85">
                          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] mb-1.5 text-sky-300 font-semibold">
                            <span
                              className="size-1.5 rounded-full"
                              style={{
                                backgroundColor: COSMOS_ACCENT,
                                boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                              }}
                            />
                            <span>
                              {answers[activeLesson.id] === activeLesson.quiz.correctIndex
                                ? 'Jawaban Tepat · Pembahasan'
                                : 'Pembahasan Ilmiah'}
                            </span>
                          </div>
                          {activeLesson.quiz.explanation}
                        </div>

                        <button
                          type="button"
                          onClick={() => openLesson(nextLesson.id)}
                          className="group w-full inline-flex items-center justify-center gap-2 rounded-full border border-sky-300/50 bg-[#090e1c]/85 backdrop-blur-2xl px-6 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_0_24px_rgba(125,211,252,0.18)] transition-all duration-300 hover:bg-white hover:text-[#05060c]"
                        >
                          <span>Kajian Berikutnya: {nextLesson.name}</span>
                          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Editorial Footer with Landing Expanding Dot Pagination */}
              <div className="relative px-5 py-3 border-t border-white/[0.08] bg-[#04060d]/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {SOLAR_LESSONS.map((lesson) => {
                    const isActive = focusedPlanet === lesson.id
                    const isDone = studied.includes(lesson.id)
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        title={lesson.name}
                        aria-label={`Pilih ${lesson.name}`}
                        onClick={() => openLesson(lesson.id)}
                        className="h-1.5 rounded-full transition-all duration-300"
                        style={{
                          width: isActive ? 20 : 5,
                          backgroundColor: isActive
                            ? COSMOS_ACCENT
                            : isDone
                            ? 'rgba(125,211,252,0.45)'
                            : 'rgba(255,255,255,0.2)',
                        }}
                      />
                    )
                  })}
                </div>

                <div className="flex items-center gap-3 text-[10.5px] font-mono text-white/45">
                  <span>
                    {studied.length}/{totalLessons}
                  </span>
                  <span className="h-3 w-px bg-white/15" />
                  <span className="text-sky-300">
                    Skor {correctCount}/{totalLessons}
                  </span>
                </div>
              </div>
            </aside>
          )}

          {/* ================================================== Bottom Landing-Style Pill Dock */}
          <div className="fixed bottom-4 inset-x-4 sm:inset-x-6 z-20 flex items-center justify-between gap-3 pointer-events-none">
            <div className="pointer-events-auto relative flex items-center gap-0.5 sm:gap-1 rounded-full border border-white/[0.1] bg-[#070a14]/78 backdrop-blur-2xl p-1.5 shadow-[0_14px_48px_rgba(0,0,0,0.65)] overflow-x-auto max-w-full">
              {SOLAR_LESSONS.map((lesson) => {
                const isSelected = focusedPlanet === lesson.id
                const isDone = studied.includes(lesson.id)
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => openLesson(lesson.id)}
                    className={`group relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition-all duration-300 border whitespace-nowrap ${
                      isSelected
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full transition-all ${
                        isSelected
                          ? 'bg-sky-300 shadow-[0_0_10px_#7dd3fc] scale-110'
                          : isDone
                          ? 'bg-sky-300/60'
                          : 'bg-white/20 group-hover:bg-white/55'
                      }`}
                    />
                    <span>{lesson.name}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setPanelOpen(false)
                sceneRef.current?.resetView()
              }}
              title="Reset sudut pandang (R)"
              className="pointer-events-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#070a14]/78 backdrop-blur-2xl px-4 py-2.5 text-xs font-medium text-white/75 hover:bg-white hover:text-[#05060c] hover:border-white transition-all duration-300 shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </>
      )}
    </div>
  )
}
