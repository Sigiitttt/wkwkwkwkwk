import React, { useEffect, useRef, useState } from 'react'
import { Aperture, Camera, CircleDot, Disc, Mountain, Music, Waves } from 'lucide-react'
import { TrackedHand, TrackingStatus } from '@/types/hand'
import { AuroraAREngine, AuroraHudState } from '@/visual/auroraAR'

interface AuroraARCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  hands: TrackedHand[]
  cameraActive: boolean
  cameraError?: string | null
  trackingStatus?: TrackingStatus
  onStartCamera?: () => void
  interactive?: boolean
  debugMode?: boolean
}

const GESTURES: { count: number; name: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { count: 0, name: 'Wave', icon: Disc },
  { count: 1, name: 'Eclipse', icon: CircleDot },
  { count: 2, name: 'Heart', icon: Music },
  { count: 3, name: 'Silk', icon: Waves },
  { count: 4, name: 'Vortex', icon: Aperture },
  { count: 5, name: 'Island', icon: Mountain },
]

export function AuroraARCanvas({
  videoRef,
  hands,
  cameraActive,
  cameraError = null,
  trackingStatus = 'NOT_INITIALIZED',
  onStartCamera,
  interactive = false,
  debugMode = false,
}: AuroraARCanvasProps) {
  const previewVideoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const debugCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<AuroraAREngine | null>(null)

  const [hud, setHud] = useState<AuroraHudState>({
    activeCounts: [],
    combo: 'none',
    title: '',
    subtitle: '',
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new AuroraAREngine(canvas, setHud, debugCanvasRef.current)
    engine.setVideo(videoRef.current)
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const srcVideo = videoRef.current
    const dstVideo = previewVideoRef.current
    engineRef.current?.setVideo(srcVideo)

    if (!dstVideo) return
    if (cameraActive && srcVideo?.srcObject) {
      if (dstVideo.srcObject !== srcVideo.srcObject) {
        dstVideo.srcObject = srcVideo.srcObject
      }
      void dstVideo.play().catch(() => {})
    } else {
      dstVideo.srcObject = null
    }
  }, [videoRef, cameraActive, hands.length])

  useEffect(() => {
    engineRef.current?.setState(hands, cameraActive, debugMode)
  }, [hands, cameraActive, debugMode])

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#03040a]">
      {/* Live Full-Screen Mirrored Webcam Feed */}
      <video
        ref={previewVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover -scale-x-100 transition-opacity duration-500 ${
          cameraActive ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Clean subtle cinema dark grade for gallery-grade sculptural contrast */}
      {cameraActive && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(4,6,14,0.22) 0%, rgba(2,4,10,0.62) 100%)',
          }}
        />
      )}

      {/* Three.js WebGL 30K Micro-Particle + Sculptural Core Layer */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Optional Debug Landmark Skeleton Overlay */}
      <canvas
        ref={debugCanvasRef}
        className={`pointer-events-none absolute inset-0 z-[15] h-full w-full ${
          debugMode ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Clean camera-off prompt */}
      {interactive && !cameraActive && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-light tracking-tight text-white">
            Aurora
          </h2>
          {cameraError && (
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-rose-300/90">{cameraError}</p>
          )}
          {onStartCamera && (
            <button
              type="button"
              onClick={onStartCamera}
              className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-white/95 px-7 py-3 text-sm font-medium text-[#09090b] shadow-[0_10px_36px_rgba(255,255,255,0.2)] hover:bg-white transition active:scale-[0.98]"
            >
              <Camera className="size-4" />
              Nyalakan Kamera
            </button>
          )}
        </div>
      )}

      {/* Quiet model loading indicator */}
      {interactive && cameraActive && trackingStatus === 'LOADING_MODEL' && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 rounded-full bg-black/45 backdrop-blur-xl border border-white/10 px-4 py-1.5 text-[11px] text-white/75">
          Memuat pelacak tangan…
        </div>
      )}

      {/* Minimal Monochrome Obsidian Glass Bottom Dock */}
      {interactive && cameraActive && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 max-w-[94vw]">
          {hud.title && (
            <div className="text-center animate-in fade-in duration-200">
              <div className="font-display text-sm sm:text-base font-light tracking-[0.14em] uppercase text-white/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {hud.title}
              </div>
              {hud.subtitle && (
                <div className="mt-0.5 font-mono text-[10px] tracking-[0.16em] uppercase text-white/45 drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)]">
                  {hud.subtitle}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1 rounded-full bg-[#05070e]/70 backdrop-blur-2xl border border-white/12 p-1 shadow-[0_14px_40px_rgba(0,0,0,0.55)] overflow-x-auto max-w-full">
            {GESTURES.map((g) => {
              const Icon = g.icon
              const active = hud.activeCounts.includes(g.count)
              return (
                <div
                  key={g.count}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-all duration-300 whitespace-nowrap ${
                    active ? 'bg-white text-[#08090e] font-medium' : 'text-white/50'
                  }`}
                >
                  <Icon className="size-3.5 opacity-80" />
                  <span className="font-mono text-[10px] tabular-nums opacity-65">{g.count}</span>
                  <span className="hidden sm:inline text-[11px] tracking-wide">{g.name}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
