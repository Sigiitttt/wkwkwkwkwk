import { useState, useRef, useEffect, useCallback } from 'react'

export type CameraStatus =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'ACTIVE'
  | 'DENIED'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'STOPPED'

export interface UseCameraOptions {
  autoStart?: boolean
  preferredFacingMode?: 'user' | 'environment'
  width?: number
  height?: number
}

const VIRTUAL_CAM_RE = /link to windows|phone link|windows virtual|virtual|obs|snap|manycam|droidcam|iriun|epoccam/i

function pickPreferredCamera(videoInputs: MediaDeviceInfo[]): MediaDeviceInfo | null {
  const labelled = videoInputs.filter((d) => d.label.trim().length > 0)
  if (labelled.length === 0) return null
  const physical = labelled.filter((d) => !VIRTUAL_CAM_RE.test(d.label))
  if (physical.length === 0) return null
  return (
    physical.find((d) => /integrated|webcam|hd|usb|built-in|front|facetime|camera/i.test(d.label)) ??
    physical[0]
  )
}

export function useCamera(options: UseCameraOptions = {}) {
  const {
    autoStart = false,
    preferredFacingMode = 'user',
    width = 640,
    height = 480,
  } = options

  const [status, setStatus] = useState<CameraStatus>('IDLE')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setStream(null)
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const updateDevices = useCallback(async (): Promise<MediaDeviceInfo[]> => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return []
      const allDevices = await navigator.mediaDevices.enumerateDevices()
      const videoInputs = allDevices.filter((d) => d.kind === 'videoinput')
      setDevices(videoInputs)
      return videoInputs
    } catch (err) {
      console.warn('Unable to enumerate camera devices:', err)
      return []
    }
  }, [])

  const stopCamera = useCallback(() => {
    stopTracks()
    setStatus('STOPPED')
  }, [stopTracks])

  const openStream = useCallback(
    async (id?: string) => {
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: {
          deviceId: id ? { exact: id } : undefined,
          facingMode: id ? undefined : preferredFacingMode,
          width: { ideal: width },
          height: { ideal: height },
        },
      }
      return navigator.mediaDevices.getUserMedia(constraints)
    },
    [preferredFacingMode, width, height]
  )

  const startCamera = useCallback(
    async (deviceId?: string): Promise<boolean> => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('UNAVAILABLE')
        setError('Browser ini tidak mendukung akses webcam (MediaDevices API missing).')
        return false
      }

      stopTracks()
      setStatus('REQUESTING_PERMISSION')
      setError(null)

      try {
        let chosenDeviceId: string | undefined = deviceId
        if (!chosenDeviceId) {
          const initialInputs = await updateDevices()
          const preferred = pickPreferredCamera(initialInputs)
          if (preferred) chosenDeviceId = preferred.deviceId
        }

        let mediaStream: MediaStream
        try {
          mediaStream = await openStream(chosenDeviceId)
        } catch (openErr) {
          // Retry once with a physical camera if the default/virtual camera failed to open
          if (!deviceId) {
            const inputs = await updateDevices()
            const fallback = pickPreferredCamera(inputs)
            if (fallback && fallback.deviceId !== chosenDeviceId) {
              chosenDeviceId = fallback.deviceId
              mediaStream = await openStream(chosenDeviceId)
            } else {
              throw openErr
            }
          } else {
            throw openErr
          }
        }

        // If browser defaulted to a virtual/phone camera (e.g. Link to Windows), switch to a physical webcam
        const activeTrack = mediaStream.getVideoTracks()[0]
        const activeLabel = activeTrack?.label ?? ''
        if (!deviceId && VIRTUAL_CAM_RE.test(activeLabel)) {
          const inputs = await updateDevices()
          const physical = pickPreferredCamera(inputs)
          const activeId = activeTrack?.getSettings().deviceId
          if (physical && physical.deviceId !== activeId) {
            mediaStream.getTracks().forEach((t) => t.stop())
            chosenDeviceId = physical.deviceId
            mediaStream = await openStream(chosenDeviceId)
          }
        }

        streamRef.current = mediaStream
        setStream(mediaStream)

        const finalTrack = mediaStream.getVideoTracks()[0]
        const finalId = finalTrack?.getSettings().deviceId ?? chosenDeviceId ?? null
        if (finalId) setSelectedDeviceId(finalId)

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
          await videoRef.current.play().catch(() => {})
        }

        setStatus('ACTIVE')
        await updateDevices()
        return true
      } catch (err: unknown) {
        const domError = err as { name?: string; message?: string }
        console.error('Camera access error:', err)

        if (domError.name === 'NotAllowedError' || domError.name === 'PermissionDeniedError') {
          setStatus('DENIED')
          setError('Izin akses kamera ditolak. Silakan izinkan akses kamera di pengaturan browser Anda.')
        } else if (domError.name === 'NotFoundError' || domError.name === 'DevicesNotFoundError') {
          setStatus('UNAVAILABLE')
          setError('Kamera tidak ditemukan pada perangkat ini.')
        } else if (domError.name === 'NotReadableError' || domError.name === 'TrackStartError') {
          setStatus('ERROR')
          setError('Kamera sedang digunakan oleh aplikasi lain.')
        } else {
          setStatus('ERROR')
          setError(domError.message || 'Gagal mengaktifkan kamera.')
        }
        return false
      }
    },
    [stopTracks, updateDevices, openStream]
  )

  const selectCamera = useCallback(
    (deviceId: string) => {
      setSelectedDeviceId(deviceId)
      return startCamera(deviceId)
    },
    [startCamera]
  )

  useEffect(() => {
    if (videoRef.current && stream && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream
      videoRef.current.play().catch(() => {})
    }
  }, [stream])

  useEffect(() => {
    if (autoStart) {
      void startCamera(selectedDeviceId || undefined)
    }
    return () => {
      stopTracks()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart])

  return {
    status,
    stream,
    error,
    videoRef,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    selectCamera,
    startCamera,
    stopCamera,
  }
}
