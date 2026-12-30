import { NormalizedLandmark, TrackedHand } from '@/types/hand'
import { HandFeatures, FingerState } from '@/types/features'

/**
 * 2D Euclidean Distance between two normalized landmarks
 */
export function distance2D(p1: NormalizedLandmark, p2: NormalizedLandmark): number {
  const dx = p1.x - p2.x
  const dy = p1.y - p2.y
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * 3D Euclidean Distance including depth z
 */
export function distance3D(p1: NormalizedLandmark, p2: NormalizedLandmark): number {
  const dx = p1.x - p2.x
  const dy = p1.y - p2.y
  const dz = (p1.z || 0) - (p2.z || 0)
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

/**
 * Angle in degrees at vertex point B between vectors BA and BC
 */
export function jointAngle(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) }
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: (c.z || 0) - (b.z || 0) }

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z)
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z)

  if (mag1 === 0 || mag2 === 0) return 0

  const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
  return (Math.acos(cosAngle) * 180) / Math.PI
}

/**
 * Extracts comprehensive geometric features from 21 MediaPipe hand landmarks.
 * Invariant to scale / distance from camera using palm reference normalization.
 */
export function extractHandFeatures(hand: TrackedHand): HandFeatures {
  const lm = hand.landmarks
  const wrist = lm[0]
  const indexMcp = lm[5]
  const middleMcp = lm[9]
  const ringMcp = lm[13]
  const pinkyMcp = lm[17]

  // Scale reference: Distance between wrist and middle finger knuckle (MCP)
  // This baseline makes all calculations distance-invariant!
  const palmHeight = distance2D(wrist, middleMcp)
  const palmWidth = distance2D(indexMcp, pinkyMcp)
  const palmScale = Math.max(0.01, palmHeight)

  // Full extended hand length (wrist to Peace tips 8 & 12)
  const peaceHandLength = (distance2D(wrist, lm[8]) + distance2D(wrist, lm[12])) * 0.5

  // Composite hand proximity scale: combines rigid palm base (40%) and extended finger span (60%)
  // Range: ~0.10 (far away) to ~0.38+ (close to webcam), neutral ~0.22
  const palmSize = palmHeight * 0.4 + peaceHandLength * 0.6

  // 1. Calculate Palm Center
  const centerX = (wrist.x + indexMcp.x + middleMcp.x + pinkyMcp.x) / 4
  const centerY = (wrist.y + indexMcp.y + middleMcp.y + pinkyMcp.y) / 4
  const centerZ = ((wrist.z || 0) + (indexMcp.z || 0) + (middleMcp.z || 0) + (pinkyMcp.z || 0)) / 4

  // 2. High-Accuracy Finger Extension Check (Index, Middle, Ring, Pinky)
  // In computer vision, a finger is extended if its tip extends away from the MCP knuckle
  // further than the PIP joint (with 3D depth resilience).
  // When a finger curls into a fist, the tip curves back towards the palm/MCP.
  const checkFingerExtended = (
    mcpIdx: number,
    pipIdx: number,
    dipIdx: number,
    tipIdx: number
  ): boolean => {
    const mcp = lm[mcpIdx]
    const pip = lm[pipIdx]
    const dip = lm[dipIdx]
    const tip = lm[tipIdx]

    // Distance from MCP knuckle to tip vs MCP to PIP joint
    const distMcpTip = distance2D(mcp, tip)
    const distMcpPip = distance2D(mcp, pip)
    const distWristTip = distance2D(wrist, tip)
    const distWristPip = distance2D(wrist, pip)
    const distWristDip = distance2D(wrist, dip)

    // Primary extension indicator: tip is further from knuckle than PIP joint
    const isExtendedFromMcp = distMcpTip > distMcpPip * 1.15

    // Secondary indicator: tip is further from wrist than PIP joint and DIP joint
    const isExtendedFromWrist = distWristTip > distWristPip * 1.02 && distWristTip > distWristDip * 0.98

    return isExtendedFromMcp && isExtendedFromWrist
  }

  // 3. Thumb Extended Check
  const thumbTip = lm[4]
  const thumbIp = lm[3]
  const thumbMcp = lm[2]

  const distThumbTipToWrist = distance2D(wrist, thumbTip)
  const distThumbIpToWrist = distance2D(wrist, thumbIp)
  const distThumbTipToIndexMcp = distance2D(thumbTip, indexMcp)
  const distThumbTipToPinkyMcp = distance2D(thumbTip, pinkyMcp)
  const distThumbMcpToPinkyMcp = distance2D(thumbMcp, pinkyMcp)

  // Thumb is extended when tip points outward away from the palm base
  const thumbExtended =
    distThumbTipToWrist > distThumbIpToWrist * 1.06 &&
    distThumbTipToIndexMcp > palmScale * 0.48 &&
    distThumbTipToPinkyMcp > distThumbMcpToPinkyMcp * 1.1

  // 4. Calculate individual Finger States
  const indexExtended = checkFingerExtended(5, 6, 7, 8)
  const middleExtended = checkFingerExtended(9, 10, 11, 12)
  const ringExtended = checkFingerExtended(13, 14, 15, 16)
  const pinkyExtended = checkFingerExtended(17, 18, 19, 20)

  const thumbState: FingerState = {
    name: 'thumb',
    extended: thumbExtended,
    tipPosition: thumbTip,
    basePosition: lm[1],
    distanceFromWrist: distance2D(wrist, thumbTip) / palmScale,
  }

  const indexState: FingerState = {
    name: 'index',
    extended: indexExtended,
    tipPosition: lm[8],
    basePosition: indexMcp,
    distanceFromWrist: distance2D(wrist, lm[8]) / palmScale,
  }

  const middleState: FingerState = {
    name: 'middle',
    extended: middleExtended,
    tipPosition: lm[12],
    basePosition: middleMcp,
    distanceFromWrist: distance2D(wrist, lm[12]) / palmScale,
  }

  const ringState: FingerState = {
    name: 'ring',
    extended: ringExtended,
    tipPosition: lm[16],
    basePosition: ringMcp,
    distanceFromWrist: distance2D(wrist, lm[16]) / palmScale,
  }

  const pinkyState: FingerState = {
    name: 'pinky',
    extended: pinkyExtended,
    tipPosition: lm[20],
    basePosition: pinkyMcp,
    distanceFromWrist: distance2D(wrist, lm[20]) / palmScale,
  }

  const extendedCount = [
    thumbExtended,
    indexExtended,
    middleExtended,
    ringExtended,
    pinkyExtended,
  ].filter(Boolean).length

  // 5. Thumb & Index Interaction (Crucial for Love gesture & pinch)
  // Check distance between thumb tip/IP and index tip/DIP to reliably detect crossing
  const indexTip = lm[8]
  const indexDip = lm[7]
  const indexPip = lm[6]

  const rawThumbIndexDist = Math.min(
    distance2D(thumbTip, indexTip),
    distance2D(thumbTip, indexDip),
    distance2D(thumbTip, indexPip),
    distance2D(thumbIp, indexTip)
  )
  const thumbIndexDistance = rawThumbIndexDist / palmScale
  const thumbIndexOverlap = thumbIndexDistance < 0.65

  // 6. Overall Hand Openness (0.0 to 1.0)
  const avgTipDist =
    (thumbState.distanceFromWrist +
      indexState.distanceFromWrist +
      middleState.distanceFromWrist +
      ringState.distanceFromWrist +
      pinkyState.distanceFromWrist) /
    5

  // Open palm has avgTipDist around 1.6 - 2.4, fist is around 0.7 - 1.15
  const openness = Math.max(0, Math.min(1, (avgTipDist - 0.85) / 1.15))

  // 7. Palm Orientation (Cross product of palm plane vectors)
  const v1x = indexMcp.x - wrist.x
  const v1y = indexMcp.y - wrist.y
  const v2x = pinkyMcp.x - wrist.x
  const v2y = pinkyMcp.y - wrist.y
  const normalZ = v1x * v2y - v1y * v2x

  let palmOrientation: 'facing_camera' | 'facing_away' | 'side' = 'facing_camera'
  if (Math.abs(normalZ) < 0.015) {
    palmOrientation = 'side'
  } else if (normalZ > 0) {
    palmOrientation = hand.handedness === 'Right' ? 'facing_camera' : 'facing_away'
  } else {
    palmOrientation = hand.handedness === 'Right' ? 'facing_away' : 'facing_camera'
  }

  return {
    handedness: hand.handedness,
    center: { x: centerX, y: centerY, z: centerZ },
    fingers: {
      thumb: thumbState,
      index: indexState,
      middle: middleState,
      ring: ringState,
      pinky: pinkyState,
    },
    extendedCount,
    openness,
    thumbIndexDistance,
    thumbIndexOverlap,
    palmOrientation,
    palmSize,
    rawLandmarks: lm,
  }
}

