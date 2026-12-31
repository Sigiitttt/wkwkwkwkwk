import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Eye,
  GraduationCap,
  Layers,
  RotateCcw,
  X,
} from 'lucide-react'
import { SolarSystemScene } from '@/solar/SolarSystemScene'
import {
  COSMIC_SCALE_STOPS,
  CosmicScaleId,
  MAX_COSMIC_ZOOM_LEVEL,
  formatCosmicSpan,
  getOurPositionLabel,
} from '@/solar/milkyWayScale'
import {
  LessonGroup,
  SOLAR_LESSONS,
  SOLAR_LESSON_MAP,
  SolarLesson,
} from '@/solar/solarLessons'

interface SolarCanvasProps {
  /** true only inside the experience screen: enables trackpad/mouse/keyboard controls and learning HUD */
  interactive?: boolean
}

type LessonTab = 'materi' | 'struktur' | 'kuis'
type FilterGroup = 'all' | LessonGroup

const COSMOS_ACCENT = '#7dd3fc'
const COSMOS_AURA_PRIMARY = 'rgba(38, 152, 255, 0.30)'
const COSMOS_AURA_SECONDARY = 'rgba(56, 189, 248, 0.18)'
const COSMOS_PILL_ACTIVE =
  'border-sky-300/55 bg-white/[0.09] text-white shadow-[0_0_24px_rgba(125,211,252,0.24)]'

const FILTER_OPTIONS: { id: FilterGroup; label: string }[] = [
  { id: 'all', label: 'Semua (23)' },
  { id: 'planet', label: 'Bintang & Planet' },
  { id: 'minor', label: 'Satelit, Sabuk & Komet' },
  { id: 'cosmic', label: 'Skala Kosmik & Black Hole' },
]

/** Minimalist platinum & ice-sapphire orbital emblem matching the Landing Page aesthetic. */
function CosmosOrbitEmblem({ lesson }: { lesson: SolarLesson }) {
  const isSun = lesson.id === 'Matahari'
  const isSaturn = lesson.id === 'Saturnus'
  const isBlackHole = lesson.id === 'Sagittarius A*'
  const isMacro = lesson.cosmicZoomLevel !== undefined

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
        {isBlackHole ? (
          <>
            <ellipse
              cx="32"
              cy="32"
              rx="22"
              ry="7"
              fill="none"
              stroke="rgba(251,146,60,0.85)"
              strokeWidth="1.25"
              transform="rotate(-16 32 32)"
            />
            <circle cx="32" cy="32" r="8.5" fill="#03050a" stroke="#fde68a" strokeWidth="1.3" />
          </>
        ) : isMacro ? (
          <>
            <ellipse
              cx="32"
              cy="32"
              rx="21"
              ry="10"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.1"
              strokeDasharray="5 3"
              transform="rotate(-24 32 32)"
            />
            <ellipse
              cx="32"
              cy="32"
              rx="14"
              ry="6.5"
              fill="none"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1"
              transform="rotate(24 32 32)"
            />
            <circle cx="32" cy="32" r="3.6" fill="#fde68a" />
          </>
        ) : (
          <>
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
          </>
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
      <div className="mt-1.5 font-display text-[13.5px] font-semibold tracking-tight text-white tabular-nums leading-snug">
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
  const originPinRef = useRef<HTMLDivElement | null>(null)

  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null)
  const [focusedPlanet, setFocusedPlanet] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState<boolean>(false)
  const [tab, setTab] = useState<LessonTab>('materi')
  const [cutawayActive, setCutawayActive] = useState<boolean>(false)
  const [cosmicScale, setCosmicScale] = useState<CosmicScaleId>('solar')
  const [zoomLevel, setZoomLevel] = useState<number>(0.35)
  const [filterGroup, setFilterGroup] = useState<FilterGroup>('all')
  const [studied, setStudied] = useState<string[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new SolarSystemScene(container, {
      onHover: setHoveredPlanet,
      onScaleChange: setCosmicScale,
      onZoomLevelChange: setZoomLevel,
      onOriginScreenMove: (x, y, visible) => {
        const el = originPinRef.current
        if (!el) return
        if (!visible) {
          el.style.opacity = '0'
          return
        }
        el.style.opacity = '1'
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      },
      onFocus: (name) => {
        setFocusedPlanet(name)
        if (name && SOLAR_LESSON_MAP[name]) {
          setPanelOpen(true)
          setTab('materi')
          setCutawayActive(false)
          setStudied((prev) => (prev.includes(name) ? prev : [...prev, name]))
        } else {
          setPanelOpen(false)
          setCutawayActive(false)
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

  // Sync live 3D interior cutaway in Three.js scene with tab/toggle state
  useEffect(() => {
    const lesson = focusedPlanet ? SOLAR_LESSON_MAP[focusedPlanet] : null
    const shouldCut =
      panelOpen && cutawayActive && !!lesson && lesson.cutawayKind !== 'structure'
    sceneRef.current?.setCutaway(shouldCut)
  }, [panelOpen, cutawayActive, focusedPlanet])

  const activeLesson = focusedPlanet ? SOLAR_LESSON_MAP[focusedPlanet] ?? null : null
  const currentIdx = activeLesson ? SOLAR_LESSONS.findIndex((l) => l.id === activeLesson.id) : -1
  const nextLesson =
    currentIdx >= 0 ? SOLAR_LESSONS[(currentIdx + 1) % SOLAR_LESSONS.length] : SOLAR_LESSONS[0]

  const selectTab = (next: LessonTab) => {
    setTab(next)
    setCutawayActive(next === 'struktur')
  }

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
    setCutawayActive(false)
    sceneRef.current?.clearFocus()
  }

  const jumpToScale = (sc: CosmicScaleId) => {
    setPanelOpen(false)
    setCutawayActive(false)
    setCosmicScale(sc)
    sceneRef.current?.setCosmicScale(sc)
  }

  const handleSliderChange = (val: number) => {
    setZoomLevel(val)
    sceneRef.current?.setZoomLevel(val)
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
  const firstUnstudied = SOLAR_LESSONS.find((l) => !studied.includes(l.id)) ?? SOLAR_LESSONS[0]

  const filteredLessons =
    filterGroup === 'all'
      ? SOLAR_LESSONS
      : SOLAR_LESSONS.filter((l) => l.group === filterGroup)

  const currentScaleStop =
    COSMIC_SCALE_STOPS.find((s) => s.id === cosmicScale) ?? COSMIC_SCALE_STOPS[0]
  const ourPosInfo = getOurPositionLabel(zoomLevel)
  const sliderPct = Math.min(100, Math.max(0, (zoomLevel / MAX_COSMIC_ZOOM_LEVEL) * 100))

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-auto z-0 overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {interactive && (
        <>
          {/* ================================================== Live 60-FPS 3D "Posisi Kita" Origin Pin */}
          <div
            ref={originPinRef}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 will-change-transform"
          >
            {ourPosInfo && (
              <div className="flex flex-col items-center">
                <div className="relative flex size-5 items-center justify-center">
                  <span className="absolute inset-0 rounded-full border border-sky-300/70 animate-ping opacity-40" />
                  <span className="size-2 rounded-full bg-white shadow-[0_0_12px_#7dd3fc]" />
                </div>
                <button
                  type="button"
                  onClick={() => jumpToScale('solar')}
                  title="Kembali ke Tata Surya"
                  className="pointer-events-auto mt-1.5 rounded-full border border-sky-300/40 bg-[#050814]/82 backdrop-blur-xl px-2.5 py-1 text-center shadow-[0_10px_28px_rgba(0,0,0,0.65)] hover:border-white/50 transition"
                >
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-sky-200 whitespace-nowrap">
                    {ourPosInfo.title}
                  </div>
                  <div className="text-[9px] text-white/50 whitespace-nowrap">
                    {ourPosInfo.sub}
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* ================================================== Top-Left Floating Dark-Glass Stack: Progress + Logarithmic Scale Rail */}
          <aside className="hidden lg:flex fixed left-6 top-[4.85rem] z-20 flex-col gap-2.5 pointer-events-auto w-[14.25rem]">
            {/* 1. Study Progress Card */}
            <button
              type="button"
              onClick={() => openLesson(firstUnstudied.id)}
              className="group text-left rounded-2xl border border-white/[0.1] bg-[#080c18]/72 backdrop-blur-2xl px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.55)] hover:border-sky-300/45 transition-all duration-300 w-full"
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

            {/* 2. Logarithmic Cosmic Zoom Slider & 7-Scale Hierarchy Ladder */}
            <div className="rounded-2xl border border-white/[0.1] bg-[#080c18]/74 backdrop-blur-2xl px-3.5 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/85">
                  <Compass className="size-3 text-sky-300" />
                  Skala Kosmik
                </span>
                <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                  {formatCosmicSpan(zoomLevel)}
                </span>
              </div>

              {/* Continuous Logarithmic Slider (10^0 AU -> 93 Billion ly) */}
              <div className="mt-2.5">
                <div className="relative flex items-center">
                  <div className="pointer-events-none absolute inset-x-0 h-[3px] rounded-full bg-white/[0.1] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 via-sky-200 to-white"
                      style={{ width: `${sliderPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={MAX_COSMIC_ZOOM_LEVEL}
                    step={0.02}
                    value={Math.max(0, zoomLevel)}
                    onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
                    aria-label="Slider zoom skala kosmik logaritmik"
                    className="relative z-10 w-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_10px_#7dd3fc] [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
                  />
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-white/35">
                  <span>Tata Surya</span>
                  <span>93 Miliar tc</span>
                </div>
              </div>

              {/* 7-Level Powers-of-Ten Stops */}
              <div className="mt-2.5 pt-2 border-t border-white/[0.08] flex flex-col gap-0.5">
                {COSMIC_SCALE_STOPS.map((st) => {
                  const active = cosmicScale === st.id
                  return (
                    <div key={st.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => jumpToScale(st.id)}
                        className={`flex-1 flex items-center justify-between rounded-xl px-2 py-1 text-left transition-all ${
                          active
                            ? 'bg-white/[0.1] text-white border border-sky-300/40'
                            : 'text-white/50 hover:text-white hover:bg-white/[0.04] border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[9px] text-sky-300/80">{st.order}</span>
                          <span className="text-[11px] font-medium truncate">{st.shortLabel}</span>
                        </span>
                        <span className="font-mono text-[9px] text-white/40 shrink-0 ml-1">
                          {st.spanLabel}
                        </span>
                      </button>
                      {st.lessonId && (
                        <button
                          type="button"
                          title={`Kajian ${st.label}`}
                          onClick={() => openLesson(st.lessonId!)}
                          className="shrink-0 flex size-6 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/55 hover:border-sky-300/45 hover:text-sky-200 transition"
                        >
                          <BookOpen className="size-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </aside>

          {/* ================================================== Top-Center 7-Scale Pill Bar / Hover Tooltip */}
          {hoveredPlanet && !focusedPlanet ? (
            <div className="pointer-events-none absolute top-[4.85rem] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-full border border-white/[0.14] bg-[#070a14]/78 backdrop-blur-2xl px-4 py-1.5 text-xs text-white shadow-[0_14px_40px_rgba(0,0,0,0.58)] animate-in fade-in duration-150">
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
          ) : (
            <div className="pointer-events-auto absolute top-[4.85rem] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[92vw]">
              <div className="flex items-center gap-0.5 rounded-full border border-white/[0.1] bg-[#070a14]/75 backdrop-blur-2xl p-1 shadow-[0_14px_38px_rgba(0,0,0,0.55)] overflow-x-auto cosmos-scroll max-w-full">
                {COSMIC_SCALE_STOPS.map((sc) => {
                  const active = cosmicScale === sc.id
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => jumpToScale(sc.id)}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide transition-all duration-300 border whitespace-nowrap ${
                        active
                          ? COSMOS_PILL_ACTIVE
                          : 'border-transparent text-white/50 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="font-mono text-[9.5px] text-sky-300/75">{sc.order}</span>
                      <span>{sc.shortLabel}</span>
                    </button>
                  )
                })}
              </div>

              {/* Quick Study CTA for currently viewed Macro Scale */}
              {currentScaleStop.lessonId && !panelOpen && (
                <button
                  type="button"
                  onClick={() => openLesson(currentScaleStop.lessonId!)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/35 bg-[#070a14]/80 backdrop-blur-xl px-3 py-1 text-[10.5px] text-sky-100 hover:bg-white hover:text-[#05060c] transition shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
                >
                  <BookOpen className="size-3 text-sky-300" />
                  <span>
                    Buka Kajian: <strong>{currentScaleStop.label}</strong> ({currentScaleStop.spanLabel})
                  </span>
                </button>
              )}
            </div>
          )}

          {/* ================================================== Right Editorial Landing-Theme Academic Dossier */}
          {panelOpen && activeLesson && (
            <aside className="fixed right-4 sm:right-6 top-[4.75rem] bottom-[6.8rem] z-30 w-[min(27.5rem,calc(100vw-2rem))] rounded-[30px] border border-white/[0.11] bg-[#05070f]/82 backdrop-blur-2xl shadow-[0_32px_100px_rgba(0,0,0,0.78)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200">
              {/* Landing Backdrop Layers */}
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
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-2 top-8 select-none overflow-hidden"
                >
                  <span
                    className="font-display font-bold uppercase tracking-[0.14em] text-[3.0rem] leading-none text-transparent whitespace-nowrap"
                    style={{
                      WebkitTextStroke: '1px rgba(195, 232, 255, 0.14)',
                    }}
                  >
                    {activeLesson.name}
                  </span>
                </div>

                {/* Top Meta Row */}
                <div className="relative flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.11] bg-[#080c18]/70 backdrop-blur-xl px-3 py-1 text-[10px] font-medium tracking-wide text-white/85 truncate">
                    <span
                      className="size-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: COSMOS_ACCENT,
                        boxShadow: `0 0 8px ${COSMOS_ACCENT}`,
                      }}
                    />
                    <span className="font-mono text-white/45">{activeLesson.order}</span>
                    <span className="h-2.5 w-px bg-white/15" />
                    <span className="truncate">{activeLesson.category}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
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

                {/* Title Row */}
                <div className="relative mt-4 flex items-center gap-3.5">
                  <CosmosOrbitEmblem lesson={activeLesson} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-[22px] font-bold tracking-[0.04em] uppercase leading-tight bg-gradient-to-b from-white via-white/95 to-white/55 bg-clip-text text-transparent">
                      {activeLesson.name}
                    </h2>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/55">
                      {activeLesson.summary}
                    </p>
                  </div>
                </div>

                {/* 3-Tab Segmented Obsidian Glass Pill Switch */}
                <div className="relative mt-4 grid grid-cols-3 gap-1 rounded-full border border-white/[0.1] bg-[#070a14]/78 backdrop-blur-2xl p-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
                  <button
                    type="button"
                    onClick={() => selectTab('materi')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11.5px] font-medium tracking-wide transition-all duration-300 border ${
                      tab === 'materi'
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <BookOpen className="size-3.5 text-sky-300" />
                    <span>Kajian</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab('struktur')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11.5px] font-medium tracking-wide transition-all duration-300 border ${
                      tab === 'struktur'
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Layers className="size-3.5 text-sky-300" />
                    <span>Struktur 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab('kuis')}
                    className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11.5px] font-medium tracking-wide transition-all duration-300 border ${
                      tab === 'kuis'
                        ? COSMOS_PILL_ACTIVE
                        : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <GraduationCap className="size-3.5 text-sky-300" />
                    <span>Evaluasi</span>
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
                    <div className="grid grid-cols-2 gap-2.5">
                      <GlassTelemetryChip
                        label="Skala / Diameter"
                        value={activeLesson.stats.diameter}
                        pct={activeLesson.bars.size}
                      />
                      <GlassTelemetryChip
                        label="Jarak / Posisi"
                        value={activeLesson.stats.distance}
                        pct={activeLesson.bars.distance}
                      />
                      <GlassTelemetryChip
                        label="Periode / Usia"
                        value={activeLesson.stats.orbit}
                        pct={activeLesson.bars.speed}
                      />
                      <GlassTelemetryChip
                        label="Suhu / Komposisi"
                        value={activeLesson.stats.temp}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.09] bg-[#080c18]/65 px-4 py-2.5">
                      <span className="font-display text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45 shrink-0">
                        Anggota &amp; Sistem
                      </span>
                      <span className="font-display text-xs font-semibold text-white tabular-nums text-right">
                        {activeLesson.stats.moons}
                      </span>
                    </div>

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

                    <button
                      type="button"
                      onClick={() => selectTab('struktur')}
                      className="group w-full inline-flex items-center justify-center gap-2 rounded-full border border-sky-300/50 bg-[#090e1c]/85 backdrop-blur-2xl px-6 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_0_24px_rgba(125,211,252,0.18)] transition-all duration-300 hover:bg-white hover:text-[#05060c]"
                    >
                      <span>Lihat Struktur &amp; Zonasi {activeLesson.name}</span>
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </>
                ) : tab === 'struktur' ? (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#080c18]/75 px-3.5 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <svg viewBox="0 0 48 48" className="size-11 shrink-0">
                          {activeLesson.interior.map((ly, idx) => (
                            <circle
                              key={idx}
                              cx="24"
                              cy="24"
                              r={Math.max(4, ly.rOuter * 21)}
                              fill={ly.color}
                              fillOpacity={0.86}
                              stroke="rgba(255,255,255,0.35)"
                              strokeWidth="0.6"
                            />
                          ))}
                          <path
                            d="M24 3 A21 21 0 0 1 45 24 L24 24 Z"
                            fill="rgba(5,7,15,0.42)"
                            stroke="rgba(255,255,255,0.5)"
                            strokeWidth="0.7"
                          />
                        </svg>
                        <div className="min-w-0">
                          <div className="font-display text-xs font-semibold text-white">
                            {activeLesson.cutawayKind === 'blackhole'
                              ? 'Geometri Ruang-Waktu Relativistik'
                              : activeLesson.cutawayKind === 'structure'
                              ? 'Anatomi & Zonasi Skala Kosmik'
                              : 'Penampang Interior 3D'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50 leading-snug">
                            {activeLesson.cutawayKind === 'structure'
                              ? 'Putar pandangan 3D untuk mengamati struktur ruang'
                              : 'Putar objek 3D di kiri untuk melihat belahan lapisan'}
                          </div>
                        </div>
                      </div>

                      {activeLesson.cutawayKind !== 'structure' && (
                        <button
                          type="button"
                          onClick={() => setCutawayActive((v) => !v)}
                          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10.5px] font-mono transition ${
                            cutawayActive
                              ? 'border-sky-300/60 bg-sky-400/15 text-sky-200'
                              : 'border-white/12 bg-white/[0.04] text-white/55 hover:text-white'
                          }`}
                        >
                          <Eye className="size-3" />
                          {cutawayActive ? 'Belah ON' : 'Utuh'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-white/40 px-0.5">
                      <span>Lapisan Luar → Pusat</span>
                      <span>0{activeLesson.interior.length} ZONA</span>
                    </div>

                    <ul className="space-y-2.5">
                      {activeLesson.interior.map((layer, idx) => (
                        <li
                          key={idx}
                          className="rounded-2xl border border-white/[0.08] bg-[#080c18]/62 px-3.5 py-3 transition-colors hover:border-white/[0.16]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="size-2.5 rounded-full shrink-0 border border-white/30"
                                style={{
                                  backgroundColor: layer.color,
                                  boxShadow: `0 0 10px ${layer.color}88`,
                                }}
                              />
                              <span className="font-display text-[12.5px] font-semibold text-white truncate">
                                {layer.name}
                              </span>
                            </div>
                            <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[9.5px] text-sky-200/85">
                              {layer.range}
                            </span>
                          </div>
                          <p className="mt-1.5 pl-4 text-[12px] leading-relaxed text-white/70">
                            {layer.detail}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => selectTab('kuis')}
                      className="group w-full inline-flex items-center justify-center gap-2 rounded-full border border-sky-300/50 bg-[#090e1c]/85 backdrop-blur-2xl px-6 py-2.5 text-xs font-medium tracking-wide text-white shadow-[0_0_24px_rgba(125,211,252,0.18)] transition-all duration-300 hover:bg-white hover:text-[#05060c]"
                    >
                      <span>Lanjut ke Evaluasi {activeLesson.name}</span>
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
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
                <div className="flex items-center gap-1 overflow-x-auto cosmos-scroll py-0.5">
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
                        className="h-1.5 shrink-0 rounded-full transition-all duration-300"
                        style={{
                          width: isActive ? 14 : 4,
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

                <div className="flex items-center gap-2.5 shrink-0 text-[10.5px] font-mono text-white/45">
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

          {/* ================================================== Bottom Landing-Style Pill Dock + Compact Group Filter */}
          <div className="fixed bottom-3.5 inset-x-4 sm:inset-x-6 z-20 flex flex-col gap-1.5 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1 self-start rounded-full border border-white/[0.08] bg-[#060913]/72 backdrop-blur-xl px-1.5 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-x-auto max-w-full">
              {FILTER_OPTIONS.map((f) => {
                const active = filterGroup === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterGroup(f.id)}
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-mono tracking-wide transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white/[0.12] text-sky-200 border border-sky-300/35'
                        : 'text-white/45 hover:text-white/85 border border-transparent'
                    }`}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="pointer-events-auto relative flex items-center gap-0.5 sm:gap-1 rounded-full border border-white/[0.1] bg-[#070a14]/78 backdrop-blur-2xl p-1.5 shadow-[0_14px_48px_rgba(0,0,0,0.65)] overflow-x-auto cosmos-scroll max-w-full">
                {filteredLessons.map((lesson) => {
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
                  setCutawayActive(false)
                  sceneRef.current?.resetView()
                }}
                title="Reset sudut pandang (R)"
                className="pointer-events-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#070a14]/78 backdrop-blur-2xl px-4 py-2.5 text-xs font-medium text-white/75 hover:bg-white hover:text-[#05060c] hover:border-white transition-all duration-300 shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
