export interface PlanetConfig {
  name: string
  radius: number
  distance: number
  orbitalSpeed: number // radians per second
  rotationSpeed: number // radians per second
  color: number
  roughness?: number
  metalness?: number
  hasRing?: boolean
  ringInnerRadius?: number
  ringOuterRadius?: number
  ringColor?: number
  inclination?: number // orbital tilt in radians
  initialPhase?: number // starting angle in radians
  emissiveIntensity?: number // subtle shadow fill response
}
