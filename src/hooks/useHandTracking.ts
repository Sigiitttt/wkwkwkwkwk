import { useEffect, useRef, useState, useCallback } from 'react'
import { handTracker } from '@/cv/handTracker'
import { TrackedHand, TrackingStatus } from '@/types/hand'

interface UseHandTrackingOptions {
  enabled?: boolean
  videoRef: React.RefObject<HTMLVideoElement | null>
  onHandsDetected?: (hands: TrackedHand[]) => void
}

export function useHandTracking({
  enabled = true,
  videoRef,
  onHandsDetected,
}: UseHandTrackingOptions) {
  const [status, setStatus] = useState<TrackingStatus>('NOT_INITIALIZED')
  const [hands, setHands] = useState<TrackedHand[]>([])
  const [fps, setFps] = useState<number>(0)
  const [error, setError] = useState<string | null>(null)

  const handsRef = useRef<TrackedHand[]>([])
  const animFrameIdRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)
  const frameCountRef = useRef<number>(0)
  const lastFpsUpdateRef = useRef<number>(0)

  // Initialize MediaPipe model only when enabled; reset state when disabled
  useEffect(() => {
    if (!enabled) {
      handsRef.current = []
      lastTimeRef.current = 0
      frameCountRef.current = 0
      lastFpsUpdateRef.current = 0
      setHands([])
      setStatus('NOT_INITIALIZED')
      setFps(0)
      setError(null)
      return
    }

    let isMounted = true
    setStatus('LOADING_MODEL')

    handTracker
      .initialize()
      .then(() => {
        if (isMounted) {
          setStatus('NO_HAND_DETECTED')
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('[useHandTracking] Failed to initialize handTracker:', err)
          setStatus('ERROR')
          setError('Gagal memuat model pelacakan tangan MediaPipe.')
        }
      })

    return () => {
      isMounted = false
    }
  }, [enabled])

  // Continuous vision processing loop
  const processFrame = useCallback(() => {
    const video = videoRef.current

    if (enabled && video && video.readyState >= 2 && handTracker.isReady()) {
      const now = performance.now()

      if (now !== lastTimeRef.current) {
        lastTimeRef.current = now
        const detectedHands = handTracker.detectVideoFrame(video, now)
        handsRef.current = detectedHands

        if (detectedHands.length > 0) {
          setStatus('TRACKING')
          setHands(detectedHands)
          onHandsDetected?.(detectedHands)
        } else {
          setStatus('NO_HAND_DETECTED')
          setHands([])
        }

        frameCountRef.current++
        if (now - lastFpsUpdateRef.current >= 1000) {
          setFps(Math.round((frameCountRef.current * 1000) / (now - lastFpsUpdateRef.current)))
          frameCountRef.current = 0
          lastFpsUpdateRef.current = now
        }
      }
    }

    if (enabled) {
      animFrameIdRef.current = requestAnimationFrame(processFrame)
    }
  }, [enabled, videoRef, onHandsDetected])

  useEffect(() => {
    if (enabled) {
      animFrameIdRef.current = requestAnimationFrame(processFrame)
    }

    return () => {
      if (animFrameIdRef.current !== null) {
        cancelAnimationFrame(animFrameIdRef.current)
        animFrameIdRef.current = null
      }
    }
  }, [enabled, processFrame])

  return {
    status,
    hands,
    primaryHand: hands[0] || null,
    fps,
    error,
    isTracking: status === 'TRACKING',
  }
}
