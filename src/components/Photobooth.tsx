import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Copy, Download, RotateCcw } from 'lucide-react'
import { cuteAudio } from '@/lib/cuteAudio'

interface FilterDef {
  id: 'calm' | 'soft' | 'warm'
  label: string
  css: string
  swatch: string
  tint?: { color: string; mode: GlobalCompositeOperation; alpha: number }
}

const FILTERS: FilterDef[] = [
  {
    id: 'calm',
    label: 'Calm',
    css: 'brightness(1.04) contrast(0.92) saturate(0.88)',
    swatch: '#dce6ee',
    tint: { color: '#9ab4cc', mode: 'soft-light', alpha: 0.2 },
  },
  {
    id: 'soft',
    label: 'Soft',
    css: 'brightness(1.08) contrast(0.94) saturate(1.10)',
    swatch: '#ffe9e2',
  },
  {
    id: 'warm',
    label: 'Warm',
    css: 'sepia(0.22) saturate(1.18) brightness(1.04) hue-rotate(-6deg)',
    swatch: '#ffc98a',
  },
]

const HEARTS_FRAME = {
  bg: '#fff0f5',
  heart: '#ffb3c8',
  fg: '#7a2a48',
}

const SHOTS = 4
const TIMERS = [3, 5, 10]
const PHOTO_W = 1120
const PHOTO_H = 840
const PREVIEW_W = 800
const PREVIEW_H = 600
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function paintHeartsBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = HEARTS_FRAME.bg
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = HEARTS_FRAME.heart
  ctx.font = `20px ${EMOJI_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.globalAlpha = 0.6
  for (let y = 22; y < H; y += 50) {
    for (let x = 22 + ((y / 50) % 2) * 25; x < W; x += 50) {
      ctx.fillText('♥', x, y)
    }
  }
  ctx.globalAlpha = 1
}

function spacedText(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, spacing: number) {
  const chars = [...text]
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)
  let x = cx - total / 2
  ctx.textAlign = 'left'
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, y)
    x += widths[i] + spacing
  })
}

function drawSlot(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  idx: number
) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 8)
  ctx.clip()
  if (img) {
    ctx.drawImage(img, x, y, w, h)
  } else {
    ctx.fillStyle = HEARTS_FRAME.fg
    ctx.globalAlpha = 0.08
    ctx.fillRect(x, y, w, h)
    ctx.globalAlpha = 0.35
    ctx.font = '300 64px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(idx + 1), x + w / 2, y + h / 2 + 22)
  }
  ctx.restore()
}

function composeStrip(shots: (HTMLCanvasElement | undefined)[], dateText: string): HTMLCanvasElement {
  const W = 640
  const m = 40
  const cw = W - m * 2
  const ch = Math.round(cw * (PHOTO_H / PHOTO_W))
  const gap = 22
  const foot = 200
  const H = m + SHOTS * ch + (SHOTS - 1) * gap + foot

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  paintHeartsBg(ctx, W, H)
  for (let i = 0; i < SHOTS; i++) {
    drawSlot(ctx, shots[i], m, m + i * (ch + gap), cw, ch, i)
  }

  const top = H - foot
  ctx.fillStyle = HEARTS_FRAME.fg
  ctx.font = '300 34px system-ui, sans-serif'
  spacedText(ctx, 'HANDVERSE', W / 2, top + foot * 0.42, 9)

  ctx.font = '400 20px ui-monospace, monospace'
  ctx.globalAlpha = 0.6
  spacedText(ctx, dateText, W / 2, top + foot * 0.42 + 44, 4)

  ctx.globalAlpha = 0.85
  const hx = W / 2
  const hy = top + foot * 0.86
  ctx.beginPath()
  ctx.moveTo(hx, hy + 8)
  ctx.bezierCurveTo(hx - 20, hy - 4, hx - 12, hy - 18, hx, hy - 8)
  ctx.bezierCurveTo(hx + 12, hy - 18, hx + 20, hy - 4, hx, hy + 8)
  ctx.fill()
  ctx.globalAlpha = 1

  return c
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  video: HTMLVideoElement | null,
  filter: FilterDef,
  mirror: boolean
) {
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, w, h)
  if (!video || video.readyState < 2 || !video.videoWidth) return

  const vw = video.videoWidth
  const vh = video.videoHeight
  const s = Math.max(w / vw, h / vh)
  const dw = vw * s
  const dh = vh * s
  const ox = (w - dw) / 2
  const oy = (h - dh) / 2

  ctx.save()
  ctx.filter = filter.css
  if (mirror) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, ox, oy, dw, dh)
  ctx.restore()
  ctx.filter = 'none'

  if (filter.tint) {
    ctx.save()
    ctx.globalCompositeOperation = filter.tint.mode
    ctx.globalAlpha = filter.tint.alpha
    ctx.fillStyle = filter.tint.color
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
}

interface PhotoboothProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  cameraActive: boolean
  onStartCamera: () => void
}

export function Photobooth({ videoRef, cameraActive, onStartCamera }: PhotoboothProps) {
  const [filterId, setFilterId] = useState<FilterDef['id']>('soft')
  const [mirror, setMirror] = useState(true)
  const [timer, setTimer] = useState(3)

  const [phase, setPhase] = useState<'idle' | 'counting' | 'done'>('idle')
  const [count, setCount] = useState(0)
  const [flash, setFlash] = useState(false)
  const [shots, setShots] = useState<(HTMLCanvasElement | undefined)[]>([])
  const [toast, setToast] = useState<string | null>(null)

  const previewRef = useRef<HTMLCanvasElement | null>(null)
  const stripRef = useRef<HTMLCanvasElement | null>(null)
  const sessionRef = useRef(0)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const filter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[1]
  const liveRef = useRef({ filter, mirror })
  liveRef.current = { filter, mirror }

  const dateText = new Date().toLocaleDateString('en-CA').replace(/-/g, '.')

  // Live preview (~30 fps)
  useEffect(() => {
    let raf = 0
    let last = 0
    const tick = (ts: number) => {
      raf = requestAnimationFrame(tick)
      if (ts - last < 33) return
      last = ts
      const canvas = previewRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return
      drawFrame(ctx, canvas.width, canvas.height, videoRef.current, liveRef.current.filter, liveRef.current.mirror)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [videoRef])

  // Strip preview
  useEffect(() => {
    const canvas = stripRef.current
    if (!canvas) return
    const strip = composeStrip(shots, dateText)
    canvas.width = strip.width
    canvas.height = strip.height
    canvas.style.aspectRatio = `${strip.width} / ${strip.height}`
    canvas.getContext('2d')!.drawImage(strip, 0, 0)
  }, [shots, dateText])

  const note = useCallback((text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(null), 1800)
  }, [])

  const capture = useCallback(() => {
    const c = document.createElement('canvas')
    c.width = PHOTO_W
    c.height = PHOTO_H
    drawFrame(c.getContext('2d')!, PHOTO_W, PHOTO_H, videoRef.current, liveRef.current.filter, liveRef.current.mirror)
    return c
  }, [videoRef])

  const runSession = useCallback(
    async (only?: number) => {
      if (phaseRef.current === 'counting') return
      const id = ++sessionRef.current
      const taken: (HTMLCanvasElement | undefined)[] = only === undefined ? [] : [...shots]
      if (only === undefined) setShots([])
      setPhase('counting')
      const indices = only === undefined ? Array.from({ length: SHOTS }, (_, i) => i) : [only]

      for (const i of indices) {
        for (let n = timer; n >= 1; n--) {
          if (sessionRef.current !== id) return
          setCount(n)
          cuteAudio.sfx('beep')
          await sleep(900)
        }
        if (sessionRef.current !== id) return
        setCount(0)
        setFlash(true)
        cuteAudio.sfx('shutter')
        taken[i] = capture()
        setShots([...taken])
        await sleep(160)
        setFlash(false)
        await sleep(650)
      }

      if (sessionRef.current !== id) return
      cuteAudio.sfx('done')
      setPhase('done')
    },
    [capture, shots, timer]
  )

  const reset = useCallback(() => {
    sessionRef.current++
    setShots([])
    setPhase('idle')
    setCount(0)
    setFlash(false)
  }, [])

  const stripBlob = (cb: (b: Blob) => void) => {
    composeStrip(shots, dateText).toBlob((b) => b && cb(b), 'image/png')
  }

  const download = () =>
    stripBlob((blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const d = new Date()
      const pad = (n: number) => String(n).padStart(2, '0')
      a.href = url
      a.download = `handverse-4cut-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.png`
      a.click()
      URL.revokeObjectURL(url)
    })

  const copy = () =>
    stripBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        note('Foto disalin ke clipboard')
      } catch {
        note('Browser tidak mengizinkan menyalin')
      }
    })

  const chip = (active: boolean) =>
    `shrink-0 px-3 py-1.5 rounded-full text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors ${
      active ? 'bg-white text-black' : 'text-white/55 hover:text-white hover:bg-white/10'
    }`

  const counting = phase === 'counting'
  const doneShots = shots.filter(Boolean).length

  return (
    <div className="fixed inset-0 z-[5] flex flex-col bg-[#0a0a0c] text-white pt-[4.75rem] overflow-y-auto lg:overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 px-4 sm:px-6 pb-4">
        {/* Compact settings panel */}
        <aside className="order-2 lg:order-1 w-full lg:w-[14.5rem] shrink-0 rounded-2xl border border-white/10 bg-[#0d0d10] p-4 flex flex-col gap-5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/35 mb-2.5">Efek</div>
            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((f) => {
                const active = filterId === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFilterId(f.id)
                      note(`Efek: ${f.label}`)
                    }}
                    className="group flex flex-col items-center gap-1.5"
                  >
                    <span
                      className={`block aspect-square w-full rounded-xl border transition ${
                        active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0d0d10] border-transparent' : 'border-white/10 group-hover:border-white/40'
                      }`}
                      style={{ background: `linear-gradient(145deg, ${f.swatch}, color-mix(in srgb, ${f.swatch} 45%, #000))` }}
                    />
                    <span className={`text-[11px] ${active ? 'text-white' : 'text-white/50'}`}>{f.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/35">Layout</div>
              <div className="mt-1 text-xs font-medium text-white">4-Cut Strip</div>
              <div className="text-[10px] text-white/40">4 foto vertikal</div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 flex items-center gap-3">
              <span
                className="size-8 shrink-0 rounded-full border border-white/25"
                style={{
                  backgroundColor: HEARTS_FRAME.bg,
                  backgroundImage: `radial-gradient(${HEARTS_FRAME.heart} 32%, transparent 34%)`,
                  backgroundSize: '9px 9px',
                }}
              />
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/35">Bingkai</div>
                <div className="text-xs font-medium text-white">Hearts</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Stage */}
        <section className="order-1 lg:order-2 flex-1 min-w-0 min-h-[20rem] flex flex-col">
          <div className="flex items-center justify-between pb-2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
            <span>Studio · 4-Cut · {filter.label}</span>
            <span>{phase === 'done' ? 'Selesai' : counting ? `Foto ${Math.min(SHOTS, doneShots + 1)} / ${SHOTS}` : 'Siap'}</span>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="relative aspect-[4/3] max-h-full max-w-full w-full lg:w-auto lg:h-full rounded-2xl overflow-hidden border border-white/10 bg-black shadow-[0_20px_80px_rgba(0,0,0,0.6)]">
              <canvas ref={previewRef} width={PREVIEW_W} height={PREVIEW_H} className="absolute inset-0 w-full h-full" />

              <div className="absolute left-4 top-4 flex items-center gap-1.5 pointer-events-none">
                {Array.from({ length: SHOTS }).map((_, i) => (
                  <span key={i} className={`size-2 rounded-full border border-white/70 ${shots[i] ? 'bg-white' : 'bg-transparent'}`} />
                ))}
              </div>

              {counting && count > 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span
                    key={`${doneShots}-${count}`}
                    className="text-[clamp(6rem,18vw,12rem)] font-extralight leading-none text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.55)] animate-in zoom-in-50 fade-in duration-300"
                  >
                    {count}
                  </span>
                </div>
              )}

              <div className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-150 ${flash ? 'opacity-90' : 'opacity-0'}`} />

              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/80 text-center px-6">
                  <Camera className="size-8 text-white/60" />
                  <p className="text-sm text-white/60">Nyalakan kamera untuk memakai photobooth.</p>
                  <button type="button" onClick={onStartCamera} className="rounded-full bg-white text-black px-5 py-2 text-sm font-medium hover:bg-white/90 transition">
                    Nyalakan kamera
                  </button>
                </div>
              )}

              {toast && <div className="absolute top-4 right-4 rounded-full bg-white text-black px-3 py-1 text-[11px] font-medium">{toast}</div>}
            </div>
          </div>

          {/* Shutter bar */}
          <div className="pt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="hidden sm:inline text-[10px] uppercase tracking-[0.25em] text-white/35 mr-1">Timer</span>
              {TIMERS.map((tm) => (
                <button key={tm} type="button" onClick={() => setTimer(tm)} className={chip(timer === tm)}>
                  {tm}s
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (phase === 'done') reset()
                runSession()
              }}
              disabled={!cameraActive || counting}
              aria-label="Ambil foto"
              className="group relative size-[4.25rem] rounded-full border-2 border-white/80 p-1.5 disabled:opacity-40 transition active:scale-95"
            >
              <span className="block size-full rounded-full bg-white transition-transform group-hover:scale-95" />
            </button>

            <div className="flex items-center justify-end gap-1.5">
              <button type="button" onClick={() => setMirror((v) => !v)} className={chip(mirror)}>
                Cermin
              </button>
            </div>
          </div>
        </section>

        {/* Result strip */}
        <aside className="order-3 w-full lg:w-[17.5rem] shrink-0 min-h-0 flex flex-col items-center rounded-2xl border border-white/10 bg-[#0d0d10] p-4">
          <div className="flex w-full items-center justify-between pb-3 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
            <span>Hasil</span>
            <span>
              {doneShots} / {SHOTS}
            </span>
          </div>

          <div className="flex-1 min-h-0 w-full flex items-center justify-center">
            <canvas ref={stripRef} className="max-h-72 lg:max-h-full max-w-full object-contain rounded-md shadow-[0_20px_60px_rgba(0,0,0,0.55)]" />
          </div>

          {doneShots > 0 && !counting && (
            <div className="pt-3 flex w-full items-center justify-center gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.25em] text-white/35 mr-1">Ulang</span>
              {Array.from({ length: SHOTS }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => runSession(i)}
                  disabled={!shots[i]}
                  className="size-7 rounded-full border border-white/25 text-[11px] text-white/70 hover:text-white hover:border-white disabled:opacity-25 transition"
                  title={`Ulang foto ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}

          <div className="pt-3 flex w-full items-center gap-2">
            <button
              type="button"
              onClick={download}
              disabled={!doneShots}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-white text-black py-2.5 text-sm font-medium disabled:opacity-30 hover:bg-white/90 transition"
            >
              <Download className="size-4" />
              Unduh PNG
            </button>
            <button
              type="button"
              onClick={copy}
              disabled={!doneShots}
              aria-label="Salin"
              title="Salin ke clipboard"
              className="size-10 inline-flex items-center justify-center rounded-full border border-white/25 text-white/70 hover:text-white hover:border-white disabled:opacity-30 transition"
            >
              <Copy className="size-4" />
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={!doneShots && phase === 'idle'}
              aria-label="Ulang semua"
              title="Ulang semua"
              className="size-10 inline-flex items-center justify-center rounded-full border border-white/25 text-white/70 hover:text-white hover:border-white disabled:opacity-30 transition"
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
