export interface NormalizedLandmark {
  x: number // 0.0 to 1.0 (horizontal normalized coordinate)
  y: number // 0.0 to 1.0 (vertical normalized coordinate)
  z: number // Depth relative to wrist
  visibility?: number
}

export type Handedness = 'Left' | 'Right'

export interface TrackedHand {
  landmarks: NormalizedLandmark[] // Always 21 points
  handedness: Handedness
  score: number // Confidence score 0.0 to 1.0
}

export type TrackingStatus =
  | 'NOT_INITIALIZED'
  | 'LOADING_MODEL'
  | 'TRACKING'
  | 'NO_HAND_DETECTED'
  | 'ERROR'

export const HAND_LANDMARK_NAMES = [
  'WRIST', // 0
  'THUMB_CMC', // 1
  'THUMB_MCP', // 2
  'THUMB_IP', // 3
  'THUMB_TIP', // 4
  'INDEX_FINGER_MCP', // 5
  'INDEX_FINGER_PIP', // 6
  'INDEX_FINGER_DIP', // 7
  'INDEX_FINGER_TIP', // 8
  'MIDDLE_FINGER_MCP', // 9
  'MIDDLE_FINGER_PIP', // 10
  'MIDDLE_FINGER_DIP', // 11
  'MIDDLE_FINGER_TIP', // 12
  'RING_FINGER_MCP', // 13
  'RING_FINGER_PIP', // 14
  'RING_FINGER_DIP', // 15
  'RING_FINGER_TIP', // 16
  'PINKY_MCP', // 17
  'PINKY_PIP', // 18
  'PINKY_DIP', // 19
  'PINKY_TIP', // 20
] as const

export const HAND_CONNECTIONS: [number, number][] = [
  // Palm base
  [0, 1],
  [0, 5],
  [5, 9],
  [9, 13],
  [13, 17],
  [17, 0],
  // Thumb
  [1, 2],
  [2, 3],
  [3, 4],
  // Index
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky
  [17, 18],
  [18, 19],
  [19, 20],
]
