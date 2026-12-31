import * as THREE from 'three'

/**
 * Distant supermassive black hole: pitch-black event horizon, a swirling differentially-rotating
 * accretion disk with Doppler beaming, and a camera-facing lensing halo (photon ring + light arcs
 * bent over the top and bottom of the horizon) that fakes gravitational lensing without any
 * post-processing. Pure Three.js, purely decorative (not selectable).
 */

const DISK_VERT = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const DISK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uInner;
  uniform float uOuter;
  varying vec3 vPos;
  void main() {
    float r = length(vPos.xy);
    float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
    float a = atan(vPos.y, vPos.x);
    // Differential rotation: the inner disk orbits much faster than the outer disk
    float spin = uTime * (2.4 / (0.6 + t * 2.4));
    float sw = a + spin;
    float streaks = 0.55 + 0.45 * sin(r * 5.5 + sin(sw * 3.0 + r * 0.9) * 2.2);
    float fine = 0.7 + 0.3 * sin(sw * 11.0 - r * 3.0 + sin(r * 9.0) * 1.5);
    // Blackbody-like ramp: white-hot inside -> gold -> orange -> deep red at the rim
    vec3 hot = vec3(1.0, 0.96, 0.85);
    vec3 gold = vec3(1.0, 0.72, 0.30);
    vec3 orange = vec3(0.95, 0.38, 0.08);
    vec3 red = vec3(0.45, 0.07, 0.03);
    vec3 col = mix(hot, gold, smoothstep(0.0, 0.25, t));
    col = mix(col, orange, smoothstep(0.2, 0.6, t));
    col = mix(col, red, smoothstep(0.55, 1.0, t));
    // Doppler beaming: the side rotating towards us is brighter
    float doppler = 0.55 + 0.75 * (0.5 + 0.5 * cos(a - 0.6));
    float edge = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.7, 1.0, t));
    float inten = streaks * fine * doppler * (1.5 - t) * edge;
    gl_FragColor = vec4(col * inten * 1.5, 1.0);
  }
`

const HALO_VERT = /* glsl */ `
  varying vec2 vLocal;
  void main() {
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const HALO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uHorizon;
  varying vec2 vLocal;
  void main() {
    float r = length(vLocal) / uHorizon;      // 1.0 = event horizon edge
    float ang = atan(vLocal.y, vLocal.x);
    // Thin, very bright photon ring hugging the horizon
    float photon = exp(-pow((r - 1.08) / 0.045, 2.0));
    // Lensed back of the disk: arcs bent over the top and under the bottom, faint at the sides
    float arcMask = pow(abs(sin(ang)), 1.4);
    float arc = smoothstep(1.0, 1.12, r) * (1.0 - smoothstep(1.3, 2.6, r)) * (0.25 + 0.75 * arcMask);
    float shimmer = 0.85 + 0.15 * sin(ang * 7.0 + uTime * 1.5 + r * 6.0);
    vec3 col = mix(vec3(1.0, 0.55, 0.15), vec3(1.0, 0.9, 0.7), photon);
    float inten = photon * 1.6 + arc * 0.9 * shimmer;
    gl_FragColor = vec4(col * inten, 1.0);
  }
`

export class BlackHole {
  public readonly group = new THREE.Group()
  public readonly hitMesh: THREE.Mesh
  public readonly horizonRadius: number
  private disk: THREE.Mesh
  private halo: THREE.Mesh
  private uTime = { value: 0 }

  constructor(scene: THREE.Object3D, position: THREE.Vector3, scale = 1.4) {
    const horizon = 2.3
    const inner = 2.7
    const outer = 9.5
    this.horizonRadius = horizon * scale

    // Event horizon: absolutely black, occludes whatever is behind it
    const hole = new THREE.Mesh(new THREE.SphereGeometry(horizon, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }))
    this.group.add(hole)

    // Accretion disk (tilted so it reads as a disk from the default camera)
    this.disk = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 160, 6),
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.uTime, uInner: { value: inner }, uOuter: { value: outer } },
        vertexShader: DISK_VERT,
        fragmentShader: DISK_FRAG,
        side: THREE.DoubleSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    this.disk.rotation.x = Math.PI / 2 - 0.32
    this.disk.rotation.z = 0.25
    this.group.add(this.disk)

    // Lensing halo: always faces the camera
    this.halo = new THREE.Mesh(
      new THREE.PlaneGeometry(horizon * 6, horizon * 6),
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.uTime, uHorizon: { value: horizon } },
        vertexShader: HALO_VERT,
        fragmentShader: HALO_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    this.halo.position.z = 0.02
    this.group.add(this.halo)

    // Generous invisible raycast hit target so Sagittarius A* is easy to hover & click
    this.hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(outer * 0.72, 20, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    this.hitMesh.name = 'Sagittarius A*'
    this.group.add(this.hitMesh)

    this.group.position.copy(position)
    this.group.scale.setScalar(scale)
    scene.add(this.group)
  }

  public update(delta: number, camera: THREE.Camera) {
    this.uTime.value += delta
    // Keep the lensing halo facing the viewer
    this.halo.quaternion.copy(camera.quaternion)
    this.halo.position.set(0, 0, 0)
    const toCam = camera.position.clone().sub(this.group.position).normalize()
    this.halo.position.copy(this.group.worldToLocal(this.group.position.clone().add(toCam.multiplyScalar(0.02))))
  }
}
