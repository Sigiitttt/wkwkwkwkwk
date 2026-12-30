import React, { useState } from 'react'
import { GestureGuideModal } from '@/components/GestureGuideModal'
import { HudBar, HudChip, HudRow, HudSection, hudGlass } from '@/components/hud'
import { VisualMode } from '@/types/mode'
import { CameraStatus } from '@/hooks/useCamera'
import { TrackedHand, TrackingStatus } from '@/types/hand'
import { HandFeatures } from '@/types/features'
import { cuteAudio } from '@/lib/cuteAudio'
import { Hand, LogOut, Orbit, Camera, SwitchCamera, Cpu, ChevronDown, Bug, BookOpen, Volume2, VolumeX, Aperture, Sparkles, Lock, Globe2, Bot } from 'lucide-react'

interface ExperienceScreenProps {
  onExit: () => void
  activeMode: VisualMode
  onModeChange: (mode: VisualMode) => void
  cameraStatus: CameraStatus
  cameraDevices?: MediaDeviceInfo[]
  selectedCameraId?: string | null
  onSelectCamera?: (deviceId: string) => void
  onStartCamera: () => void
  onStopCamera: () => void
  hands: TrackedHand[]
  trackingStatus: TrackingStatus
  handFeatures?: HandFeatures | null
  debugMode: boolean
  onToggleDebug: () => void
}

const FINGERS = [
  { key: 'thumb', short: 'T' },
  { key: 'index', short: 'I' },
  { key: 'middle', short: 'M' },
  { key: 'ring', short: 'R' },
  { key: 'pinky', short: 'P' },
] as const

const MODES: { id: VisualMode; name: string; tag: string; locked?: boolean; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'AURORA', name: 'Aurora AR', tag: '0–5 Jari', icon: Hand },
  { id: 'SOLAR_SYSTEM', name: 'Tata Surya', tag: 'Trackpad', icon: Orbit },
  { id: 'ATLAS', name: 'Atlas AR', tag: 'Bumi 3D', icon: Globe2 },
  { id: 'PUPPET', name: 'Robot AR', tag: '5 Tali', icon: Bot },
  { id: 'ODYSSEY', name: 'Odyssey', tag: 'Dalam Pengembangan', locked: true, icon: Sparkles },
  { id: 'PHOTOBOOTH', name: 'Photobooth', tag: '4-Cut', icon: Aperture },
]

function IconButton({
  label,
  active = false,
  danger = false,
  onClick,
  className = '',
  children,
}: {
  label: string
  active?: boolean
  danger?: boolean
  onClick: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`relative size-9 items-center justify-center rounded-full transition-colors flex ${
        danger
          ? 'text-white/55 hover:text-rose-300 hover:bg-rose-400/10'
          : active
          ? 'text-white hover:bg-white/10'
          : 'text-white/40 hover:text-white hover:bg-white/10'
      } ${className}`}
    >
      {children}
      {active && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]" />}
    </button>
  )
}

export function ExperienceScreen({
  onExit,
  activeMode,
  onModeChange,
  cameraStatus,
  cameraDevices = [],
  selectedCameraId = null,
  onSelectCamera,
  onStartCamera,
  onStopCamera,
  hands,
  trackingStatus,
  handFeatures = null,
  debugMode,
  onToggleDebug,
}: ExperienceScreenProps) {
  const [modeMenuOpen, setModeMenuOpen] = useState(false)
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false)
  const [muted, setMuted] = useState(cuteAudio.isMuted())

  const activeModeObj = MODES.find((m) => m.id === activeMode) || MODES[0]
  const isCameraActive = cameraStatus === 'ACTIVE'
  const isAurora = activeMode === 'AURORA'
  const hasHandDebug = activeMode === 'AURORA' || activeMode === 'ATLAS' || activeMode === 'PUPPET'
  const needsCamera = activeMode === 'AURORA' || activeMode === 'ATLAS' || activeMode === 'PUPPET' || activeMode === 'PHOTOBOOTH'
  const isHandDetected = hands.length > 0 && trackingStatus === 'TRACKING'

  return (
    <div className="relative z-10 w-full h-screen flex flex-col justify-between p-4 sm:p-6 pointer-events-none select-none">
      {/* Top islands */}
      <header className="w-full flex items-start justify-between gap-3 pointer-events-auto">
        {/* Left: wordmark + mode switcher */}
        <div className={`flex items-center gap-3 rounded-full pl-4 pr-3 py-2 ${hudGlass}`}>
          <span className="hidden sm:block text-xs font-medium tracking-[0.18em] uppercase text-white/80">
            HandVerse
          </span>

          <span className="hidden sm:block h-4 w-px bg-white/15" />

          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full size-1.5 bg-white/90" />
            <div className="relative">
              <button
                type="button"
                onClick={() => setModeMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={modeMenuOpen}
                title="Ganti mode"
                className="flex items-center gap-1.5 rounded-full px-2 py-0.5 -mx-1.5 text-xs font-medium tracking-wide text-[#faf7f2] hover:bg-white/10 transition-colors"
              >
                {activeModeObj.name}
                <ChevronDown className={`size-3 text-white/45 transition-transform ${modeMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {modeMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setModeMenuOpen(false)} aria-hidden />
                  <ul
                    role="listbox"
                    className={`absolute left-0 top-full z-50 mt-3 w-64 rounded-2xl p-1.5 animate-in fade-in slide-in-from-top-1 duration-150 ${hudGlass}`}
                  >
                    {MODES.map((m) => {
                      const Icon = m.icon
                      const selected = activeMode === m.id
                      return (
                        <li key={m.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            disabled={m.locked}
                            onClick={() => {
                              if (m.locked) return
                              onModeChange(m.id)
                              setModeMenuOpen(false)
                            }}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                              m.locked
                                ? 'text-white/35 cursor-not-allowed'
                                : selected
                                ? 'bg-white/10 text-white'
                                : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                            }`}
                          >
                            {m.locked ? <Lock className="size-3.5 shrink-0 text-amber-300/75" /> : <Icon className="size-3.5 shrink-0" />}
                            <span className="flex-1">{m.name}</span>
                            <span className={`font-mono text-[9px] uppercase tracking-wider ${m.locked ? 'text-amber-300/75' : 'text-white/30'}`}>
                              {m.tag}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: minimal icon controls */}
        <div className={`flex items-center gap-0.5 rounded-full p-1 ${hudGlass}`}>
          {needsCamera && (
            <IconButton
              label={isCameraActive ? 'Matikan kamera' : 'Nyalakan kamera'}
              active={isCameraActive}
              onClick={isCameraActive ? onStopCamera : onStartCamera}
              className="hidden sm:flex"
            >
              <Camera className="size-4" />
            </IconButton>
          )}

          {needsCamera && cameraDevices.length > 1 && onSelectCamera && (
            <div className="relative">
              <IconButton
                label="Pilih kamera"
                active={cameraMenuOpen}
                onClick={() => setCameraMenuOpen((v) => !v)}
              >
                <SwitchCamera className="size-4" />
              </IconButton>

              {cameraMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCameraMenuOpen(false)} aria-hidden />
                  <ul
                    role="listbox"
                    className={`absolute right-0 top-full z-50 mt-3 w-64 rounded-2xl p-1.5 animate-in fade-in slide-in-from-top-1 duration-150 ${hudGlass}`}
                  >
                    {cameraDevices.map((d, i) => {
                      const selected = selectedCameraId === d.deviceId
                      const label = d.label || `Kamera ${i + 1}`
                      return (
                        <li key={d.deviceId || i}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              onSelectCamera(d.deviceId)
                              setCameraMenuOpen(false)
                            }}
                            className={`w-full truncate rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                              selected ? 'bg-white/15 text-white font-medium' : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                            }`}
                            title={label}
                          >
                            {label}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          )}

          <IconButton
            label={muted ? 'Suara mati — klik untuk menyalakan' : 'Suara nyala — klik untuk mematikan'}
            active={!muted}
            onClick={() => {
              cuteAudio.setMuted(!muted)
              setMuted(!muted)
            }}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </IconButton>

          {hasHandDebug && (
            <IconButton
              label={`Debug tangan: ${debugMode ? 'nyala' : 'mati'}`}
              active={debugMode}
              onClick={onToggleDebug}
              className="hidden sm:flex"
            >
              <Bug className="size-4" />
            </IconButton>
          )}

          <GestureGuideModal
            trigger={
              <span
                title="Panduan"
                aria-label="Panduan"
                className="flex size-9 items-center justify-center rounded-full text-white/55 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <BookOpen className="size-4" />
              </span>
            }
          />

          <span className="mx-1 h-4 w-px bg-white/10" />

          <IconButton label="Keluar" onClick={onExit} danger>
            <LogOut className="size-4" />
          </IconButton>
        </div>
      </header>

      {/* Aurora hand telemetry (debug mode only) */}
      {isAurora && debugMode && handFeatures && (
        <aside
          className={`fixed top-20 left-5 z-40 w-[18rem] rounded-2xl p-2.5 pointer-events-auto font-mono text-[11px] animate-in fade-in slide-in-from-left-2 duration-200 ${hudGlass}`}
        >
          <div className="flex items-center justify-between px-1.5 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="size-7 rounded-lg bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center">
                <Cpu className="size-3.5 text-cyan-300" />
              </span>
              <div>
                <div className="text-[11px] font-semibold text-white leading-tight">Telemetri Tangan</div>
                <div className="text-[9px] text-white/40 leading-tight">Aurora AR · MediaPipe</div>
              </div>
            </div>
            <HudChip tone={isHandDetected ? 'good' : 'bad'}>{isHandDetected ? 'TRACKING' : 'LOST'}</HudChip>
          </div>

          <HudSection title="Jari" tone="text-emerald-300">
            <div className="flex items-center justify-between gap-1.5 py-1">
              {FINGERS.map(({ key, short }) => {
                const ext = handFeatures.fingers[key].extended
                return (
                  <div
                    key={key}
                    title={`${key}: ${ext ? 'terbuka' : 'terlipat'}`}
                    className={`flex-1 rounded-lg border py-1.5 text-center text-[10px] font-bold transition ${
                      ext ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300' : 'border-white/10 bg-white/[0.03] text-white/35'
                    }`}
                  >
                    {short}
                  </div>
                )
              })}
            </div>
            <div className="pt-1">
              <div className="flex justify-between text-white/45 mb-1">
                <span>Keterbukaan</span>
                <span className="text-cyan-300 font-medium">{Math.round(handFeatures.openness * 100)}%</span>
              </div>
              <HudBar value={handFeatures.openness} />
            </div>
            <HudRow label="Terbuka" value={`${handFeatures.extendedCount} / 5`} tone="text-emerald-300" />
          </HudSection>
        </aside>
      )}
    </div>
  )
}
