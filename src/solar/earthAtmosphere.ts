import * as THREE from 'three'

/**
 * Physically-inspired Earth atmosphere:
 *  - outer scattering glow (blue, warm orange along the terminator, only on the sunlit limb)
 *  - thin Fresnel rim hugging the disc
 *  - aurora curtains over the poles, visible on the night side
 * Child of the Earth mesh so poles follow the tilted spin axis. Sun direction comes from a shared
 * view-space uniform updated by the scene each frame.
 */

const VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vViewPos;
  varying vec3 vObj;
  void main() {
    vObj = position;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const GLOW_FRAG = /* glsl */ `
  uniform vec3 uSunView;
  varying vec3 vN;
  varying vec3 vViewPos;
  void main() {
    vec3 V = normalize(-vViewPos);
    vec3 n = normalize(vN);
    float g = -dot(n, V);                       // 0 at the shell silhouette, grows towards the centre
    float glow = pow(smoothstep(0.0, 0.5, g), 1.6);
    float d = dot(n, normalize(uSunView - vViewPos));
    float lit = smoothstep(-0.3, 0.4, d);
    float twilight = smoothstep(-0.3, 0.0, d) * (1.0 - smoothstep(0.0, 0.3, d));
    vec3 col = vec3(0.3, 0.55, 1.0);
    gl_FragColor = vec4(col * glow * lit * 0.45, 1.0);
  }
`

const RIM_FRAG = /* glsl */ `
  uniform vec3 uSunView;
  varying vec3 vN;
  varying vec3 vViewPos;
  void main() {
    vec3 V = normalize(-vViewPos);
    vec3 n = normalize(vN);
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.2);
    float d = dot(n, normalize(uSunView - vViewPos));
    float lit = smoothstep(-0.2, 0.45, d);
    vec3 col = vec3(0.4, 0.65, 1.0);
    gl_FragColor = vec4(col * rim * lit * 0.3, 1.0);
  }
`

const AURORA_FRAG = /* glsl */ `
  uniform vec3 uSunView;
  uniform float uTime;
  varying vec3 vN;
  varying vec3 vViewPos;
  varying vec3 vObj;
  void main() {
    vec3 p = normalize(vObj);
    float lat = abs(p.y);
    float lon = atan(p.z, p.x);
    float band = smoothstep(0.74, 0.82, lat) * (1.0 - smoothstep(0.9, 0.97, lat));
    float wave = sin(lon * 9.0 + uTime * 0.7 + sin(lon * 3.0 - uTime * 0.4) * 2.0) * 0.5 + 0.5;
    float curtain = pow(wave, 2.0) * (0.55 + 0.45 * sin(lon * 23.0 - uTime * 1.3));
    vec3 col = mix(vec3(0.15, 1.0, 0.5), vec3(0.6, 0.3, 1.0), smoothstep(0.82, 0.96, lat));
    float d = dot(normalize(vN), normalize(uSunView - vViewPos));
    float night = smoothstep(0.15, -0.25, d);
    gl_FragColor = vec4(col * band * curtain * night * 1.3, 1.0);
  }
`

export class EarthAtmosphere {
  public readonly group = new THREE.Group()
  private uTime = { value: 0 }

  constructor(radius: number, sunView: { value: THREE.Vector3 }) {
    const additive = {
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    } as const
    const uniforms = () => ({ uSunView: sunView, uTime: this.uTime })

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.14, 64, 48),
      new THREE.ShaderMaterial({ uniforms: uniforms(), vertexShader: VERT, fragmentShader: GLOW_FRAG, side: THREE.BackSide, ...additive })
    )
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.012, 64, 48),
      new THREE.ShaderMaterial({ uniforms: uniforms(), vertexShader: VERT, fragmentShader: RIM_FRAG, side: THREE.FrontSide, ...additive })
    )
    const aurora = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.035, 64, 48),
      new THREE.ShaderMaterial({ uniforms: uniforms(), vertexShader: VERT, fragmentShader: AURORA_FRAG, side: THREE.FrontSide, ...additive })
    )
    void aurora // aurora removed: it read as a rainbow on the globe
    this.group.add(glow, rim)
  }

  public update(delta: number) {
    this.uTime.value += delta
  }
}
