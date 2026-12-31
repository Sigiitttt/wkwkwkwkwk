import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision'
import { TrackedHand, NormalizedLandmark, Handedness } from '@/types/hand'

const WASM_CDN_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const MODEL_ASSET_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

class HandTrackerService {
  private landmarker: HandLandmarker | null = null
  private isInitializing: boolean = false
  private initPromise: Promise<HandLandmarker | null> | null = null

  public async initialize(): Promise<HandLandmarker | null> {
    if (this.landmarker) return this.landmarker
    if (this.initPromise) return this.initPromise

    this.isInitializing = true
    this.initPromise = (async () => {
      try {
        console.log('[MediaPipe] Initializing FilesetResolver...')
        const vision = await FilesetResolver.forVisionTasks(WASM_CDN_PATH)

        console.log('[MediaPipe] Loading HandLandmarker model (GPU mode)...')
        try {
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MODEL_ASSET_PATH,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          })
        } catch (gpuError) {
          console.warn('[MediaPipe] GPU delegate failed, falling back to CPU:', gpuError)
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MODEL_ASSET_PATH,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          })
        }

        console.log('[MediaPipe] HandLandmarker ready!')
        return this.landmarker
      } catch (error) {
        console.error('[MediaPipe] Failed to initialize HandLandmarker:', error)
        this.landmarker = null
        throw error
      } finally {
        this.isInitializing = false
      }
    })()

    return this.initPromise
  }

  public detectVideoFrame(video: HTMLVideoElement, timestamp: number): TrackedHand[] {
    if (!this.landmarker) return []
    if (video.readyState < 2) return [] // HAVE_CURRENT_DATA or higher

    try {
      const result: HandLandmarkerResult = this.landmarker.detectForVideo(video, timestamp)
      return this.formatResults(result)
    } catch (err) {
      console.warn('[MediaPipe] Detection error on frame:', err)
      return []
    }
  }

  private formatResults(result: HandLandmarkerResult): TrackedHand[] {
    if (!result.landmarks || result.landmarks.length === 0) {
      return []
    }

    const trackedHands: TrackedHand[] = []

    for (let i = 0; i < result.landmarks.length; i++) {
      const rawLandmarks = result.landmarks[i]
      const rawHandedness = result.handedness?.[i]?.[0]

      const landmarks: NormalizedLandmark[] = rawLandmarks.map((lm) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
      }))

      // Raw WebRTC video frames are unmirrored while MediaPipe HandLandmarker assumes mirrored
      // selfie frames, so 'Right' and 'Left' must be swapped to match the user's physical hands.
      const handedness: Handedness =
        rawHandedness && rawHandedness.categoryName === 'Right' ? 'Left' : 'Right'
      const score = rawHandedness?.score ?? 0.85

      trackedHands.push({
        landmarks,
        handedness,
        score,
      })
    }

    return trackedHands
  }

  public isReady(): boolean {
    return this.landmarker !== null
  }

  public isLoading(): boolean {
    return this.isInitializing
  }

  public dispose() {
    if (this.landmarker) {
      this.landmarker.close()
      this.landmarker = null
    }
    this.initPromise = null
  }
}

export const handTracker = new HandTrackerService()
