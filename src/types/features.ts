import { NormalizedLandmark, Handedness } from './hand'

export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'

export interface FingerState {
  name: FingerName
  extended: boolean
  tipPosition: NormalizedLandmark
  basePosition: NormalizedLandmark
  distanceFromWrist: number
}

export interface HandFeatures {
  handedness: Handedness
  center: { x: number; y: number; z: number }
  fingers: {
    thumb: FingerState
    index: FingerState
    middle: FingerState
    ring: FingerState
    pinky: FingerState
  }
  extendedCount: number // How many of 5 fingers are extended (0 to 5)
  openness: number // 0.0 (fist) to 1.0 (fully open palm)
  thumbIndexDistance: number // Distance between thumb tip (4) and index tip (8)
  thumbIndexOverlap: boolean // True if thumb and index are pinched/crossed (key for love gesture)
  palmOrientation: 'facing_camera' | 'facing_away' | 'side'
  palmSize: number // Normalized rigid palm size (inversely proportional to distance to webcam)
  rawLandmarks: NormalizedLandmark[]
}
