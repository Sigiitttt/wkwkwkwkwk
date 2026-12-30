import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { VisualMode } from '@/types/mode'
import { LandingScreen } from '@/components/LandingScreen'
import { ExperienceScreen } from '@/components/ExperienceScreen'
import { ModeLoader } from '@/components/ModeLoader'
import { useCamera } from '@/hooks/useCamera'
import { useHandTracking } from '@/hooks/useHandTracking'
import { extractHandFeatures } from '@/cv/geometry'

// Shared dynamic importers so React.lazy & our 0–100% ModeLoader track the exact same promise!
const loadAurora = () => import('@/components/AuroraARCanvas').then((m) => ({ default: m.AuroraARCanvas }))
const loadSolar = () => import('@/components/SolarCanvas').then((m) => ({ default: m.SolarCanvas }))
const loadAtlas = () => import('@/components/AtlasCanvas')
const loadPuppet = () => import('@/components/PuppetCanvas')
const loadOdyssey = () => import('@/components/OdysseyCanvas').then((m) => ({ default: m.OdysseyCanvas }))
const loadPhotobooth = () => import('@/components/Photobooth').then((m) => ({ default: m.Photobooth }))

const AuroraARCanvas = lazy(loadAurora)
const SolarCanvas = lazy(loadSolar)
const AtlasCanvas = lazy(loadAtlas)
const PuppetCanvas = lazy(loadPuppet)
const OdysseyCanvas = lazy(loadOdyssey)
const Photobooth = lazy(loadPhotobooth)

const MODE_LOADERS: Record<VisualMode, () => Promise<unknown>> = {
  AURORA: loadAurora,
  SOLAR_SYSTEM: loadSolar,
  ATLAS: loadAtlas,
  PUPPET: loadPuppet,
  ODYSSEY: loadOdyssey,
  PHOTOBOOTH: loadPhotobooth,
}

const MODE_THEME: Record<
  VisualMode | 'BOOT',
  { title: string; accent: string; auraPrimary: string; auraSecondary: string; needsTracking?: boolean }
> = {
  BOOT: {
    title: 'Ruang Visual Interaktif',
    accent: '#48e5ff',
    auraPrimary: 'rgba(56, 130, 255, 0.30)',
    auraSecondary: 'rgba(186, 85, 255, 0.22)',
  },
  AURORA: {
    title: 'Aurora AR',
    accent: '#48e5ff',
    auraPrimary: 'rgba(56, 130, 255, 0.34)',
    auraSecondary: 'rgba(186, 85, 255, 0.28)',
    needsTracking: true,
  },
  SOLAR_SYSTEM: {
    title: 'Tata Surya 3D',
    accent: '#7dd3fc',
    auraPrimary: 'rgba(38, 152, 255, 0.30)',
    auraSecondary: 'rgba(56, 189, 248, 0.20)',
  },
  ATLAS: {
    title: 'Atlas Bumi 3D',
    accent: '#fbbf24',
    auraPrimary: 'rgba(147, 51, 234, 0.30)',
    auraSecondary: 'rgba(251, 191, 36, 0.22)',
    needsTracking: true,
  },
  PUPPET: {
    title: 'Robot AR · Fox-Bot',
    accent: '#60a5fa',
    auraPrimary: 'rgba(48, 70, 255, 0.32)',
    auraSecondary: 'rgba(140, 62, 255, 0.22)',
    needsTracking: true,
  },
  ODYSSEY: {
    title: 'Odyssey',
    accent: '#fbbf24',
    auraPrimary: 'rgba(245, 158, 11, 0.26)',
    auraSecondary: 'rgba(99, 102, 241, 0.22)',
  },
  PHOTOBOOTH: {
    title: 'Photobooth 4-Cut',
    accent: '#f472b6',
    auraPrimary: 'rgba(168, 55, 255, 0.32)',
    auraSecondary: 'rgba(244, 63, 151, 0.24)',
  },
}

interface LoaderState {
  active: boolean
  key: VisualMode | 'BOOT'
  progress: number
  status: string
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'landing' | 'experience'>('landing')
  const [activeMode, setActiveMode] = useState<VisualMode>('AURORA')
  const [debugMode, setDebugMode] = useState<boolean>(false)
  const [landingGestureEnabled, setLandingGestureEnabled] = useState<boolean>(false)

  // Real 0–100% Boot & Mode Preloader state
  const [loader, setLoader] = useState<LoaderState>({
    active: true,
    key: 'BOOT',
    progress: 24,
    status: 'Menyiapkan tampilan awal…',
  })
  const [chunkReady, setChunkReady] = useState<boolean>(false)
  const [modeLoadEpoch, setModeLoadEpoch] = useState<number>(0)
  const safetyTimerRef = useRef<number | null>(null)
  const warmTimerRef = useRef<number | null>(null)

  const {
    status: cameraStatus,
    error: cameraError,
    videoRef,
    devices: cameraDevices,
    selectedDeviceId: selectedCameraId,
    selectCamera,
    startCamera,
    stopCamera,
  } = useCamera({ autoStart: false })

  // MediaPipe Hand Tracking runs ONLY in AURORA, ATLAS & PUPPET modes, or optionally on Landing
  const {
    status: trackingStatus,
    hands,
    primaryHand,
  } = useHandTracking({
    enabled:
      cameraStatus === 'ACTIVE' &&
      ((currentScreen === 'experience' &&
        (activeMode === 'AURORA' || activeMode === 'ATLAS' || activeMode === 'PUPPET')) ||
        (currentScreen === 'landing' && landingGestureEnabled)),
    videoRef,
  })

  // Optional hand feature extraction for Aurora debug telemetry
  const handFeatures = useMemo(() => {
    if (activeMode !== 'AURORA' || !debugMode || !primaryHand || primaryHand.landmarks.length < 21) return null
    return extractHandFeatures(primaryHand)
  }, [activeMode, debugMode, primaryHand])

  const clearLoaderTimers = () => {
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }
    if (warmTimerRef.current) {
      window.clearTimeout(warmTimerRef.current)
      warmTimerRef.current = null
    }
  }

  // Trigger real chunk preloading + 0–100% curtain whenever entering or switching a mode
  const beginModeLoad = useCallback((mode: VisualMode) => {
    clearLoaderTimers()
    setChunkReady(false)
    setModeLoadEpoch((e) => e + 1)
    setLoader({
      active: true,
      key: mode,
      progress: 14,
      status: 'Memuat modul visual…',
    })

    // Start downloading lazy JS chunk immediately in parallel
    MODE_LOADERS[mode]()
      .then(() => {
        setChunkReady(true)
        setLoader((prev) =>
          prev.key === mode && prev.progress < 52
            ? { ...prev, progress: 52, status: MODE_THEME[mode].needsTracking ? 'Menyiapkan kamera & pelacak tangan…' : 'Menyiapkan shader 3D…' }
            : prev
        )
      })
      .catch(() => {
        setChunkReady(true)
      })

    // Hard safety cap (3.8s) so denied cameras or slow offline CDNs never lock the loader
    safetyTimerRef.current = window.setTimeout(() => {
      setLoader((prev) =>
        prev.key === mode ? { ...prev, progress: 100, status: 'Siap digunakan' } : prev
      )
    }, 3800)
  }, [])

  // Advance real progress while MediaPipe initializes & WebGL warms its first 2 frames
  useEffect(() => {
    if (!loader.active || loader.key === 'BOOT' || !chunkReady) return
    const meta = MODE_THEME[loader.key]

    const trackingReady =
      !meta.needsTracking ||
      cameraStatus === 'DENIED' ||
      cameraStatus === 'ERROR' ||
      trackingStatus === 'TRACKING' ||
      trackingStatus === 'NO_HAND_DETECTED' ||
      trackingStatus === 'ERROR'

    if (meta.needsTracking && !trackingReady) {
      setLoader((prev) =>
        prev.progress < 74
          ? {
              ...prev,
              progress: 74,
              status:
                cameraStatus === 'REQUESTING_PERMISSION'
                  ? 'Menunggu izin kamera…'
                  : 'Memuat pelacak tangan…',
            }
          : prev
      )
      return
    }

    // Chunk & (optional) tracking ready -> give 2 rAF ticks to compile WebGL shaders cleanly behind glass!
    setLoader((prev) =>
      prev.progress < 90
        ? { ...prev, progress: 90, status: 'Memanaskan shader & tekstur…' }
        : prev
    )

    let r1 = 0
    let r2 = 0
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        warmTimerRef.current = window.setTimeout(() => {
          clearLoaderTimers()
          setLoader((prev) => ({ ...prev, progress: 100, status: 'Siap digunakan' }))
        }, 140)
      })
    })

    return () => {
      cancelAnimationFrame(r1)
      cancelAnimationFrame(r2)
    }
  }, [loader.active, loader.key, chunkReady, cameraStatus, trackingStatus, modeLoadEpoch])

  // Initial Landing Boot Safety Cap
  useEffect(() => {
    const t = window.setTimeout(() => {
      setLoader((prev) => (prev.key === 'BOOT' ? { ...prev, progress: 100, status: 'Siap' } : prev))
    }, 2200)
    return () => {
      window.clearTimeout(t)
      clearLoaderTimers()
    }
  }, [])

  const handleLandingReady = useCallback(() => {
    setLoader((prev) => (prev.key === 'BOOT' ? { ...prev, progress: 72, status: 'Memanaskan orb 3D…' } : prev))
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setLoader((prev) => (prev.key === 'BOOT' ? { ...prev, progress: 100, status: 'Siap' } : prev))
      })
    })
  }, [])

  const handleLoaderFinished = useCallback(() => {
    setLoader((prev) => ({ ...prev, active: false }))
  }, [])

  const handleToggleLandingGesture = () => {
    if (landingGestureEnabled) {
      setLandingGestureEnabled(false)
      stopCamera()
    } else {
      setLandingGestureEnabled(true)
      if (cameraStatus !== 'ACTIVE' && cameraStatus !== 'REQUESTING_PERMISSION') {
        void startCamera()
      }
    }
  }

  const handleStartExperience = () => {
    if (activeMode === 'ODYSSEY') return
    setLandingGestureEnabled(false)
    setCurrentScreen('experience')
    beginModeLoad(activeMode)
    if (activeMode === 'SOLAR_SYSTEM') {
      stopCamera()
    } else if (cameraStatus !== 'ACTIVE' && cameraStatus !== 'REQUESTING_PERMISSION') {
      void startCamera()
    }
  }

  const handleModeChange = (nextMode: VisualMode) => {
    if (nextMode === 'ODYSSEY' || nextMode === activeMode) return
    setActiveMode(nextMode)
    beginModeLoad(nextMode)
    if (nextMode === 'SOLAR_SYSTEM') {
      stopCamera()
    } else if (
      cameraStatus !== 'ACTIVE' &&
      cameraStatus !== 'REQUESTING_PERMISSION' &&
      cameraStatus !== 'DENIED'
    ) {
      void startCamera()
    }
  }

  const handleExitExperience = () => {
    clearLoaderTimers()
    stopCamera()
    setLandingGestureEnabled(false)
    setDebugMode(false)
    setLoader({
      active: true,
      key: 'BOOT',
      progress: 45,
      status: 'Kembali ke halaman utama…',
    })
    setCurrentScreen('landing')
  }

  const loaderTheme = MODE_THEME[loader.key]

  return (
    <div className="relative min-h-screen w-full bg-[#07090e] overflow-hidden select-none">
      {/* Unified Real 0–100% Boot & Mode Preloader Curtain */}
      <ModeLoader
        visible={loader.active}
        title={loaderTheme.title}
        statusText={loader.status}
        targetProgress={loader.progress}
        accent={loaderTheme.accent}
        auraPrimary={loaderTheme.auraPrimary}
        auraSecondary={loaderTheme.auraSecondary}
        onFinished={handleLoaderFinished}
      />

      {/* Single hidden video element feeding AR modes & Photobooth */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="pointer-events-none fixed left-0 top-0 size-px opacity-0"
      />

      {/* All 6 Modes Lazy-Loaded on Demand (Zero wasted JS/GPU upfront!) */}
      {currentScreen === 'experience' && (
        <Suspense fallback={null}>
          {activeMode === 'AURORA' && (
            <AuroraARCanvas
              videoRef={videoRef}
              hands={hands}
              cameraActive={cameraStatus === 'ACTIVE'}
              cameraError={cameraError}
              trackingStatus={trackingStatus}
              onStartCamera={startCamera}
              interactive={true}
              debugMode={debugMode}
            />
          )}

          {activeMode === 'SOLAR_SYSTEM' && <SolarCanvas interactive={true} />}

          {activeMode === 'ATLAS' && (
            <AtlasCanvas
              videoRef={videoRef}
              hands={hands}
              cameraActive={cameraStatus === 'ACTIVE'}
              cameraError={cameraError}
              trackingStatus={trackingStatus}
              onStartCamera={startCamera}
              debugMode={debugMode}
            />
          )}

          {activeMode === 'PUPPET' && (
            <PuppetCanvas
              videoRef={videoRef}
              hands={hands}
              cameraActive={cameraStatus === 'ACTIVE'}
              cameraError={cameraError}
              trackingStatus={trackingStatus}
              onStartCamera={startCamera}
              debugMode={debugMode}
            />
          )}

          {activeMode === 'ODYSSEY' && <OdysseyCanvas />}

          {activeMode === 'PHOTOBOOTH' && (
            <Photobooth
              videoRef={videoRef}
              cameraActive={cameraStatus === 'ACTIVE'}
              onStartCamera={startCamera}
            />
          )}
        </Suspense>
      )}

      {/* Screen Views */}
      {currentScreen === 'landing' ? (
        <LandingScreen
          onStartExperience={handleStartExperience}
          currentPreviewMode={activeMode}
          onSelectPreviewMode={setActiveMode}
          gestureNavEnabled={landingGestureEnabled}
          onToggleGestureNav={handleToggleLandingGesture}
          hands={hands}
          cameraActive={cameraStatus === 'ACTIVE'}
          trackingStatus={trackingStatus}
          onReady={handleLandingReady}
        />
      ) : (
        <ExperienceScreen
          onExit={handleExitExperience}
          activeMode={activeMode}
          onModeChange={handleModeChange}
          cameraStatus={cameraStatus}
          cameraDevices={cameraDevices}
          selectedCameraId={selectedCameraId}
          onSelectCamera={selectCamera}
          onStartCamera={startCamera}
          onStopCamera={stopCamera}
          hands={hands}
          trackingStatus={trackingStatus}
          handFeatures={handFeatures}
          debugMode={debugMode}
          onToggleDebug={() => setDebugMode((v) => !v)}
        />
      )}
    </div>
  )
}
