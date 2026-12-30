import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Camera,
  Eye,
  Flame,
  Footprints,
  RefreshCw,
  Sliders,
  Smile,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { TrackedHand, TrackingStatus } from '@/types/hand'
import { distance3D, jointAngle } from '@/cv/geometry'
import { FoxRobotScene, ProjectedJoints } from '@/visual/foxRobotScene'
import { RobotAction, robotAudio } from '@/lib/robotAudio'

export interface PuppetCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  hands: TrackedHand[]
  cameraActive: boolean
  cameraError?: string | null
  trackingStatus?: TrackingStatus
  onStartCamera?: () => void
  debugMode?: boolean
}

type SensitivityLevel = 'fast' | 'normal' | 'stable'

const SENSITIVITY_PRESETS: Record<
  SensitivityLevel,
  { label: string; holdMs: number; minAngle: number; minRatio: number }
> = {
  fast: { label: 'Cepat', holdMs: 140, minAngle: 134, minRatio: 1.05 },
  normal: { label: 'Normal', holdMs: 220, minAngle: 142, minRatio: 1.08 },
  stable: { label: 'Stabil', holdMs: 340, minAngle: 150, minRatio: 1.12 },
}

interface ActionSpec {
  id: RobotAction
  label: string
  gestureHint: string
  statusText: string
  accent: string
  terminalLogs: string[]
  icon: React.ComponentType<{ className?: string }>
}

const ACTION_SPECS: ActionSpec[] = [
  {
    id: 'STRETCH',
    label: 'Peregangan',
    gestureHint: '0 Jari',
    statusText: 'PEREGANGAN SANTAI',
    accent: '#93c5fd',
    terminalLogs: [
      'gestur(0): kepal -> peregangan()',
      'tubuh: rentang tangan atas · ekor santai',
      'suara("Ahhh, enaknya peregangan dulu!")',
    ],
    icon: Sparkles,
  },
  {
    id: 'FLIP',
    label: 'Salto',
    gestureHint: '1 Jari',
    statusText: 'SALTO 360°',
    accent: '#60a5fa',
    terminalLogs: [
      'gestur(1): telunjuk -> salto(1x)',
      'gerak: lompat putar 360° · pita halus',
      'suara("Wihuu! Salto!")',
    ],
    icon: RefreshCw,
  },
  {
    id: 'HELLO',
    label: 'Halo Bolooo',
    gestureHint: '2 Jari',
    statusText: 'HALO BOLOOO',
    accent: '#7dd3fc',
    terminalLogs: [
      'gestur(2): peace -> halo_bolooo()',
      'tangan: lambai ceria · ekspresi senyum',
      'suara("Halo bolooo! Apa kabar?")',
    ],
    icon: Smile,
  },
  {
    id: 'RUN',
    label: 'Lari',
    gestureHint: '3 Jari',
    statusText: 'RODO MINGGIR BOLO',
    accent: '#38bdf8',
    terminalLogs: [
      'gestur(3): tiga jari -> lari_bolo()',
      'audio: "Rodo minggir bolo, rodo minggir!"',
      'durasi: 5.5 dtk · rem di akhir',
    ],
    icon: Footprints,
  },
  {
    id: 'FUCK_YOU',
    label: 'Ngegas',
    gestureHint: '5 Jari',
    statusText: 'MODE NGEGAS',
    accent: '#f8fafc',
    terminalLogs: [
      'gestur(5): buka penuh -> mode_ngegas()',
      'ekspresi: tengil lucu · zoom kamera',
      'suara("Fuck you!")',
    ],
    icon: Flame,
  },
]

const IDLE_SPEC: ActionSpec = {
  id: 'IDLE',
  label: 'Siap',
  gestureHint: 'Siap',
  statusText: 'SIAP · 5 TALI',
  accent: '#60a5fa',
  terminalLogs: ['aksi selesai -> kembali mode siap'],
  icon: Sparkles,
}

const SPEC_MAP: Record<RobotAction, ActionSpec> = {
  IDLE: IDLE_SPEC,
  ...(Object.fromEntries(ACTION_SPECS.map((s) => [s.id, s])) as Record<
    Exclude<RobotAction, 'IDLE'>,
    ActionSpec
  >),
}

interface LogEntry {
  id: number
  text: string
  tone: 'normal' | 'accent' | 'danger'
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

/**
 * High-Precision 3D Joint-Angle + Wrist-Ratio Finger Classifier (with dedicated Thumb Check!).
 * Separates 0 / 1 / 2 / 3 / 4 (tucked thumb -> reserved, NEVER triggers 5!) / 5 (all 5 splayed open!).
 */
function classifyPuppetGesture(
  hand: TrackedHand,
  minAngle: number,
  minRatio: number
): Exclude<RobotAction, 'IDLE'> | null {
  const lm = hand.landmarks
  const wrist = lm[0]
  const palmScale = Math.max(0.001, distance3D(wrist, lm[9]))

  const fingerState = (mcpIdx: number, pipIdx: number, tipIdx: number): 'up' | 'down' | 'mid' => {
    const ang = jointAngle(lm[mcpIdx], lm[pipIdx], lm[tipIdx])
    const ratio = distance3D(wrist, lm[tipIdx]) / Math.max(0.001, distance3D(wrist, lm[pipIdx]))
    if (ang >= minAngle && ratio >= minRatio) return 'up'
    if (ang <= minAngle - 22 || ratio <= 1.03) return 'down'
    return 'mid'
  }

  const idx = fingerState(5, 6, 8)
  const mid = fingerState(9, 10, 12)
  const rng = fingerState(13, 14, 16)
  // Pinky is naturally slightly curved when relaxed open -> give it a slight ergonomic margin!
  const pnkAng = jointAngle(lm[17], lm[18], lm[20])
  const pnkRatio = distance3D(wrist, lm[20]) / Math.max(0.001, distance3D(wrist, lm[18]))
  const pnk: 'up' | 'down' | 'mid' =
    pnkAng >= minAngle - 12 && pnkRatio >= minRatio - 0.04
      ? 'up'
      : pnkAng <= minAngle - 26 || pnkRatio <= 1.01
      ? 'down'
      : 'mid'

  // Dedicated 3D Thumb check so 4 fingers (thumb tucked in!) NEVER triggers 5 fingers (FUCK_YOU)!
  const thumbTip = lm[4]
  const thumbIp = lm[3]
  const thumbMcp = lm[2]
  const thumbCmc = lm[1]
  const indexMcp = lm[5]
  const middleMcp = lm[9]
  const pinkyMcp = lm[17]

  const thumbAng = jointAngle(thumbCmc, thumbMcp, thumbTip)
  const thumbIpAng = jointAngle(thumbMcp, thumbIp, thumbTip)
  const thumbToIndexMcp = distance3D(thumbTip, indexMcp) / palmScale
  const thumbToPinky = distance3D(thumbTip, pinkyMcp)
  const thumbMcpToPinky = Math.max(0.001, distance3D(thumbMcp, pinkyMcp))
  const thumbPinkyRatio = thumbToPinky / thumbMcpToPinky
  const thumbMovingAway = distance3D(thumbTip, middleMcp) > distance3D(thumbIp, middleMcp) * 1.01

  const thumb: 'up' | 'down' | 'mid' =
    thumbAng >= 145 &&
    thumbIpAng >= 148 &&
    thumbToIndexMcp >= 0.56 &&
    thumbPinkyRatio >= 1.15 &&
    thumbMovingAway
      ? 'up'
      : thumbPinkyRatio <= 1.08 || thumbToIndexMcp <= 0.50 || thumbAng <= 136
      ? 'down'
      : 'mid'

  // 5 Jari -> FUCK_YOU (SEMUA 5 jari termasuk ibu jari harus terbuka jelas!)
  if (idx === 'up' && mid === 'up' && rng === 'up' && pnk === 'up' && thumb === 'up') {
    return 'FUCK_YOU'
  }

  // 4 Jari (ibu jari ke dalam / belum terbuka penuh) -> JANGAN pernah dianggap 5 jari!
  if (idx === 'up' && mid === 'up' && rng === 'up' && pnk === 'up') {
    return null
  }

  // 3 Jari -> RUN (Index + Middle + Ring clearly UP, Pinky clearly DOWN!)
  if (idx === 'up' && mid === 'up' && rng === 'up' && pnk === 'down') {
    return 'RUN'
  }

  // 2 Jari -> HELLO (Index + Middle UP, Ring + Pinky DOWN)
  if (idx === 'up' && mid === 'up' && rng === 'down' && pnk === 'down') {
    return 'HELLO'
  }

  // 1 Jari -> FLIP (Index UP, Middle + Ring + Pinky DOWN)
  if (idx === 'up' && mid === 'down' && rng === 'down' && pnk === 'down') {
    return 'FLIP'
  }

  // 0 Jari -> STRETCH (Closed fist: ALL 4 main fingers DOWN & thumb not sticking straight up)
  if (idx === 'down' && mid === 'down' && rng === 'down' && pnk === 'down' && thumb !== 'up') {
    return 'STRETCH'
  }

  // Ambiguous mid-transition pose -> do not trigger false switches!
  return null
}

export function PuppetCanvas({
  videoRef,
  hands,
  cameraActive,
  cameraError = null,
  trackingStatus = 'NOT_INITIALIZED',
  onStartCamera,
  debugMode = false,
}: PuppetCanvasProps) {
  const previewVideoRef = useRef<HTMLVideoElement | null>(null)
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const stringCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const sceneRef = useRef<FoxRobotScene | null>(null)
  const jointsRef = useRef<ProjectedJoints | null>(null)

  const [activeAction, setActiveAction] = useState<RobotAction>('IDLE')
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>('normal')
  const [monoCamera, setMonoCamera] = useState<boolean>(true)
  const [detectedLabel, setDetectedLabel] = useState<string>('')
  const [telemetry, setTelemetry] = useState({ x: 0, y: 0, rot: 0, strings: 0 })
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 1, text: 'unit FOXY-01 siap menemani', tone: 'accent' },
    { id: 2, text: 'mode satu kali jalan (tidak berulang)', tone: 'normal' },
    { id: 3, text: '0=Regang · 1=Salto · 2=Halo Bolooo · 3=Lari · 5=Ngegas', tone: 'normal' },
  ])

  const logIdRef = useRef(4)
  const handsRef = useRef<TrackedHand[]>(hands)
  handsRef.current = hands
  const cameraActiveRef = useRef(cameraActive)
  cameraActiveRef.current = cameraActive
  const debugModeRef = useRef(debugMode)
  debugModeRef.current = debugMode
  const activeActionRef = useRef<RobotAction>(activeAction)
  activeActionRef.current = activeAction
  const sensitivityRef = useRef<SensitivityLevel>(sensitivity)
  sensitivityRef.current = sensitivity
  const pulseBurstAtRef = useRef<number>(0)

  const pushLogs = useCallback((lines: string[], isDanger = false) => {
    setLogs((prev) => {
      const additions: LogEntry[] = lines.map((text, idx) => ({
        id: logIdRef.current++,
        text,
        tone: isDanger ? 'danger' : idx === 0 ? 'accent' : 'normal',
      }))
      return [...prev, ...additions].slice(-9)
    })
  }, [])

  const triggerOneShot = useCallback(
    (next: Exclude<RobotAction, 'IDLE'>) => {
      activeActionRef.current = next
      setActiveAction(next)
      pulseBurstAtRef.current = performance.now()
      sceneRef.current?.triggerAction(next)
      const spec = SPEC_MAP[next]
      pushLogs(spec.terminalLogs, next === 'FUCK_YOU')
      robotAudio.triggerAction(next)
    },
    [pushLogs]
  )

  const handleActionComplete = useCallback((completed: RobotAction) => {
    if (activeActionRef.current === completed) {
      activeActionRef.current = 'IDLE'
      setActiveAction('IDLE')
    }
  }, [])

  // Attach live camera feed to full-screen mirrored background video
  useEffect(() => {
    const srcVideo = videoRef.current
    const dstVideo = previewVideoRef.current
    if (!dstVideo) return
    if (cameraActive && srcVideo?.srcObject) {
      if (dstVideo.srcObject !== srcVideo.srcObject) {
        dstVideo.srcObject = srcVideo.srcObject
      }
      void dstVideo.play().catch(() => {})
    } else {
      dstVideo.srcObject = null
    }
  }, [videoRef, cameraActive, hands.length])

  // Mount Three.js 100/100 Fox-Hoodie Robot 3D Scene
  useEffect(() => {
    const canvas = webglCanvasRef.current
    if (!canvas) return
    const engine = new FoxRobotScene(
      canvas,
      (joints) => {
        jointsRef.current = joints
      },
      handleActionComplete
    )
    sceneRef.current = engine
    return () => {
      robotAudio.stop()
      engine.dispose()
      sceneRef.current = null
    }
  }, [handleActionComplete])

  // ============================================================================
  // 60 FPS One-Shot Gesture Engine + 5 Energy-Pulse Marionette Strings + HUD
  // ============================================================================
  useEffect(() => {
    let raf = 0
    let candidate: Exclude<RobotAction, 'IDLE'> | null = null
    let candidateSince = 0
    // Latched gesture prevents infinite repeat while holding the same finger pose!
    let latchedGesture: Exclude<RobotAction, 'IDLE'> | null = null
    let lastHandAt = 0
    let lastTelemetryPush = 0
    let lastDetText = ''

    const landmarkToPx = (lm: { x: number; y: number }, w: number, h: number) => {
      const vw = videoRef.current?.videoWidth || 1280
      const vh = videoRef.current?.videoHeight || 720
      const scale = Math.max(w / vw, h / vh)
      const dw = vw * scale
      const dh = vh * scale
      const ox = (w - dw) / 2
      const oy = (h - dh) / 2
      return {
        x: w - (ox + lm.x * dw),
        y: oy + lm.y * dh,
      }
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)

      const w = window.innerWidth
      const h = window.innerHeight
      const pr = Math.min(window.devicePixelRatio || 1, 2)
      const canvas = stringCanvasRef.current
      let ctx: CanvasRenderingContext2D | null = null

      if (canvas) {
        const tw = Math.round(w * pr)
        const th = Math.round(h * pr)
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw
          canvas.height = th
        }
        ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(pr, 0, 0, pr, 0, 0)
          ctx.clearRect(0, 0, w, h)
        }
      }

      const primary =
        cameraActiveRef.current &&
        handsRef.current.length > 0 &&
        handsRef.current[0].landmarks.length >= 21
          ? handsRef.current[0]
          : null

      const preset = SENSITIVITY_PRESETS[sensitivityRef.current]

      if (primary) {
        lastHandAt = now
        const detected = classifyPuppetGesture(primary, preset.minAngle, preset.minRatio)

        const detLabel = detected ? SPEC_MAP[detected].gestureHint : ''
        if (detLabel !== lastDetText) {
          lastDetText = detLabel
          setDetectedLabel(detLabel)
        }

        // If user switched away from the latched gesture (even into a neutral transition), unlock latch!
        if (detected !== latchedGesture && detected !== null) {
          if (detected !== candidate) {
            candidate = detected
            candidateSince = now
          } else if (now - candidateSince >= preset.holdMs) {
            // Fire ONE-SHOT action immediately and latch it so it will NOT repeat until gesture changes!
            latchedGesture = detected
            triggerOneShot(detected)
          }
        } else if (detected === null) {
          candidate = null
          // Reset latch after a brief neutral pause (380ms) so user can re-trigger the same pose easily
          if (latchedGesture !== null && now - candidateSince > 380) {
            latchedGesture = null
          }
        }

        // Feed live 5-finger marionette offsets while IDLE
        const lm = primary.landmarks
        const palmX = 1 - lm[9].x
        const palmY = lm[9].y
        const span = Math.max(0.08, Math.hypot(lm[0].x - lm[9].x, lm[0].y - lm[9].y))
        const tipLift = (idx: number) =>
          Math.max(-1, Math.min(1.3, (palmY - lm[idx].y) / (span * 1.45)))

        sceneRef.current?.setFingerOffsets({
          headX: (palmX - 0.55) * 2.2,
          headY: (0.52 - palmY) * 2.2,
          leftArmY: tipLift(8),
          rightArmY: tipLift(16),
          leftLegY: tipLift(4),
          rightLegY: tipLift(20),
          handTracked: true,
        })
      } else {
        // Hand lowered/removed -> unlock latch cleanly after 250ms so raising same gesture again triggers fresh!
        if (now - lastHandAt > 250) {
          latchedGesture = null
          candidate = null
          if (lastDetText !== '') {
            lastDetText = ''
            setDetectedLabel('')
          }
        }
        sceneRef.current?.setFingerOffsets({
          headX: 0,
          headY: 0,
          leftArmY: 0,
          rightArmY: 0,
          leftLegY: 0,
          rightLegY: 0,
          handTracked: false,
        })
      }

      if (activeActionRef.current === 'RUN') {
        robotAudio.playRunFootstep()
      }

      const joints = jointsRef.current
      const spec = SPEC_MAP[activeActionRef.current]

      if (joints && now - lastTelemetryPush > 110) {
        lastTelemetryPush = now
        setTelemetry({
          x: Number(joints.rootX.toFixed(2)),
          y: Number((1.2 + joints.rootY).toFixed(2)),
          rot: joints.rotDeg,
          strings: primary ? 5 : 0,
        })
      }

      if (!ctx) return

      // 1) Left-Stage Technical Elevation Ruler, Brackets & Live One-Shot Progress Banner
      if (joints) {
        const cx = joints.head.x
        const cy = (joints.head.y + joints.leftFoot.y) * 0.5
        const boxW = Math.min(310, w * 0.28)
        const boxH = Math.min(430, h * 0.58)
        const left = Math.max(22, cx - boxW * 0.56)
        const top = Math.max(92, cy - boxH * 0.52)
        const right = left + boxW
        const bottom = Math.min(h - 96, top + boxH)

        ctx.save()
        ctx.strokeStyle =
          activeActionRef.current === 'FUCK_YOU'
            ? 'rgba(255, 56, 100, 0.55)'
            : 'rgba(147, 197, 253, 0.36)'
        ctx.lineWidth = 1.2

        const rulerX = Math.max(18, left - 20)
        ctx.beginPath()
        ctx.moveTo(rulerX, top)
        ctx.lineTo(rulerX, bottom)
        const ticks = 22
        for (let i = 0; i <= ticks; i++) {
          const ty = top + (i / ticks) * (bottom - top)
          const len = i % 5 === 0 ? 10 : 4
          ctx.moveTo(rulerX, ty)
          ctx.lineTo(rulerX + len, ty)
        }
        ctx.stroke()

        ctx.font = '500 9px ui-monospace, SFMono-Regular, monospace'
        ctx.fillStyle = 'rgba(255,255,255,0.42)'
        ctx.fillText('///01', rulerX + 13, top + 6)
        ctx.fillText('///02', rulerX + 13, (top + bottom) * 0.5 + 3)
        ctx.fillText('///03', rulerX + 13, bottom - 2)

        const br = 18
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(left, top + br); ctx.lineTo(left, top); ctx.lineTo(left + br, top)
        ctx.moveTo(right - br, top); ctx.lineTo(right, top); ctx.lineTo(right, top + br)
        ctx.moveTo(left, bottom - br); ctx.lineTo(left, bottom); ctx.lineTo(left + br, bottom)
        ctx.moveTo(right - br, bottom); ctx.lineTo(right, bottom); ctx.lineTo(right, bottom - br)
        ctx.stroke()

        // Floating Status Banner + Live One-Shot Progress Fill Bar above Fox-Bot's head
        const bx = joints.headTop.x
        const by = Math.max(82, joints.headTop.y - 30)
        const bw = 216
        const bh = 44
        ctx.fillStyle = 'rgba(6, 10, 22, 0.82)'
        ctx.strokeStyle = spec.accent
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 11)
        ctx.fill()
        ctx.stroke()

        ctx.textAlign = 'center'
        ctx.font = '600 9px ui-monospace, monospace'
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fillText('UNIT #: FOXY-01', bx, by - 7)
        ctx.font = '700 10.5px ui-monospace, monospace'
        ctx.fillStyle = spec.accent
        ctx.fillText(`STATUS: ${spec.statusText}`, bx, by + 7)

        if (activeActionRef.current !== 'IDLE' && joints.actionProgress > 0) {
          const barW = bw - 28
          const barX = bx - barW / 2
          const barY = by + 15
          ctx.fillStyle = 'rgba(255,255,255,0.12)'
          ctx.fillRect(barX, barY, barW, 2.5)
          ctx.fillStyle = spec.accent
          ctx.fillRect(barX, barY, barW * (1 - joints.actionProgress), 2.5)
        }
        ctx.restore()
      }

      // 2) Draw 5 Glowing Catenary Physics Strings + Racing Energy Pulse Packets!
      if (primary && joints) {
        const lm = primary.landmarks
        const tipThumb = landmarkToPx(lm[4], w, h)
        const tipIndex = landmarkToPx(lm[8], w, h)
        const tipMiddle = landmarkToPx(lm[12], w, h)
        const tipRing = landmarkToPx(lm[16], w, h)
        const tipPinky = landmarkToPx(lm[20], w, h)

        const pairs: { from: { x: number; y: number }; to: { x: number; y: number }; sag: number }[] = [
          { from: tipMiddle, to: joints.head, sag: 52 },
          { from: tipIndex, to: joints.leftHand, sag: 74 },
          { from: tipRing, to: joints.rightHand, sag: 82 },
          { from: tipThumb, to: joints.leftFoot, sag: 108 },
          { from: tipPinky, to: joints.rightFoot, sag: 118 },
        ]

        const stringColor = '#60a5fa'
        const stringAlt = '#c7d2fe'
        const pulseAge = (now - pulseBurstAtRef.current) / 520

        ctx.save()
        if (debugModeRef.current) {
          const pts = lm.map((p) => landmarkToPx(p, w, h))
          ctx.strokeStyle = 'rgba(255,255,255,0.28)'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          for (const [a, b] of HAND_CONNECTIONS) {
            ctx.moveTo(pts[a].x, pts[a].y)
            ctx.lineTo(pts[b].x, pts[b].y)
          }
          ctx.stroke()
        }

        pairs.forEach((pair, idx) => {
          const dx = pair.to.x - pair.from.x
          const dy = pair.to.y - pair.from.y
          const dist = Math.hypot(dx, dy)
          const tension = Math.max(0.25, Math.min(1.0, dist / (w * 0.42)))
          const sway = Math.sin(now * 0.0045 + idx * 1.4) * 10
          const sag = pair.sag * (1.28 - tension * 0.65)

          const midX = (pair.from.x + pair.to.x) * 0.5
          const midY =
            Math.max(pair.from.y, pair.to.y) * 0.52 +
            Math.min(pair.from.y, pair.to.y) * 0.48 +
            sag +
            sway

          const grad = ctx!.createLinearGradient(pair.from.x, pair.from.y, pair.to.x, pair.to.y)
          grad.addColorStop(0, '#ffffff')
          grad.addColorStop(0.35, idx % 2 === 0 ? stringColor : stringAlt)
          grad.addColorStop(1, stringColor)

          ctx!.beginPath()
          ctx!.moveTo(pair.from.x, pair.from.y)
          ctx!.quadraticCurveTo(midX, midY, pair.to.x, pair.to.y)
          ctx!.strokeStyle = grad
          ctx!.lineWidth = activeActionRef.current === 'IDLE' ? 1.35 : 1.75
          ctx!.shadowColor = stringColor
          ctx!.shadowBlur = 7
          ctx!.stroke()

          // Refined single light pulse gliding down the Bezier thread on action trigger
          if (pulseAge >= 0 && pulseAge <= 1) {
            const u = pulseAge
            const omt = 1 - u
            const px = omt * omt * pair.from.x + 2 * omt * u * midX + u * u * pair.to.x
            const py = omt * omt * pair.from.y + 2 * omt * u * midY + u * u * pair.to.y
            ctx!.beginPath()
            ctx!.arc(px, py, 3.8 * (1 - u * 0.4), 0, Math.PI * 2)
            ctx!.fillStyle = '#ffffff'
            ctx!.shadowColor = '#93c5fd'
            ctx!.shadowBlur = 10
            ctx!.fill()
          }

          ctx!.beginPath()
          ctx!.arc(pair.from.x, pair.from.y, 3.6, 0, Math.PI * 2)
          ctx!.fillStyle = '#ffffff'
          ctx!.shadowBlur = 8
          ctx!.fill()

          ctx!.beginPath()
          ctx!.arc(pair.to.x, pair.to.y, 3.0, 0, Math.PI * 2)
          ctx!.fillStyle = '#e0f2fe'
          ctx!.shadowColor = stringColor
          ctx!.shadowBlur = 9
          ctx!.fill()
        })
        ctx.restore()
      }
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [videoRef, triggerOneShot])

  const activeSpec = SPEC_MAP[activeAction]

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#04060d] select-none">
      {/* LAYER 0: Live Full-Screen Mirrored Webcam */}
      <video
        ref={previewVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover -scale-x-100 transition-all duration-500 ${
          cameraActive ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          filter: monoCamera
            ? 'grayscale(94%) contrast(1.08) brightness(0.58)'
            : 'brightness(0.75) saturate(0.95)',
        }}
      />

      {/* Clean cinema obsidian vignette (no tacky neon screen flash!) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          background:
            'radial-gradient(circle at 52% 48%, rgba(6,10,22,0.06) 0%, rgba(3,5,12,0.74) 100%)',
        }}
      />

      {/* LAYER 1: Three.js 100/100 Fox-Hoodie Robot 3D Canvas */}
      <canvas
        ref={webglCanvasRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* LAYER 2: 5 Catenary Physics Marionette Strings + Stage Ruler Overlay */}
      <canvas
        ref={stringCanvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* ============================================================ TOP CENTER: CAMERA / LOADING NOTICE */}
      {!cameraActive && (
        <div className="pointer-events-auto absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 rounded-full border border-blue-300/35 bg-[#060c18]/88 backdrop-blur-2xl pl-4 pr-2 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.5)]">
          <span className="text-xs text-white/80">
            {cameraError ? 'Kamera mati — klik aksi di bawah untuk coba' : 'Nyalakan kamera untuk kendali 5 tali jari'}
          </span>
          {onStartCamera && (
            <button
              type="button"
              onClick={onStartCamera}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-400 px-3 py-1 text-[11px] font-semibold text-[#040c18] hover:bg-blue-300 transition"
            >
              <Camera className="size-3" />
              Kamera
            </button>
          )}
        </div>
      )}

      {cameraActive && trackingStatus === 'LOADING_MODEL' && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 rounded-full border border-white/12 bg-[#060a16]/75 backdrop-blur-xl px-4 py-1.5 text-[11px] text-white/75">
          Memuat pelacak 5 jari…
        </div>
      )}

      {/* ============================================================ BOTTOM LEFT: TELEMETRY + SENSITIVITY */}
      <div className="pointer-events-auto hidden md:flex flex-col gap-2 absolute bottom-6 left-6 z-30 rounded-2xl border border-white/12 bg-[#060a16]/78 backdrop-blur-2xl p-3 font-mono text-[10px] text-white/65 shadow-[0_14px_38px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5 tabular-nums">
            <div>
              POS <span className="text-white/90">{telemetry.x >= 0 ? `+${telemetry.x.toFixed(2)}` : telemetry.x.toFixed(2)}, {telemetry.y.toFixed(2)}</span>
            </div>
            <div>
              ROT <span className="text-blue-300">{telemetry.rot}°</span> · STR{' '}
              <span className={telemetry.strings === 5 ? 'text-emerald-300' : 'text-white/40'}>
                {telemetry.strings}/5
              </span>
              {detectedLabel && <span className="ml-1.5 text-sky-300">[{detectedLabel}]</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMonoCamera((v) => !v)}
            title={monoCamera ? 'Kamera Monokrom AR' : 'Kamera Warna Asli'}
            className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.06] px-2 py-1 text-[9px] text-white/75 hover:text-white transition"
          >
            <Eye className="size-3" />
            {monoCamera ? 'B&W' : 'RGB'}
          </button>
        </div>

        {/* Gesture Sensitivity Selector (Cepat / Normal / Stabil) */}
        <div className="pt-2 border-t border-white/10 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider text-white/45 mr-1">
            <Sliders className="size-2.5" />
            Sensitivitas
          </span>
          {(['fast', 'normal', 'stable'] as SensitivityLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSensitivity(lvl)}
              className={`rounded-md px-2 py-0.5 text-[9px] transition ${
                sensitivity === lvl
                  ? 'bg-blue-400 text-[#050812] font-bold'
                  : 'bg-white/[0.05] text-white/55 hover:text-white'
              }`}
            >
              {SENSITIVITY_PRESETS[lvl].label}
            </button>
          ))}
        </div>
      </div>

      {/* ============================================================ RIGHT PANEL: LIVE AGENT TERMINAL */}
      <aside className="pointer-events-none hidden lg:block absolute top-24 right-6 z-30 w-80 rounded-2xl border border-white/15 bg-[#060a16]/78 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.58)] overflow-hidden font-mono">
        <div
          className="flex items-center justify-between px-3.5 py-2 border-b border-white/10"
          style={{
            background:
              activeAction === 'FUCK_YOU'
                ? 'linear-gradient(90deg, rgba(255,42,95,0.34), rgba(6,10,22,0.4))'
                : 'linear-gradient(90deg, rgba(96,165,250,0.22), rgba(6,10,22,0.4))',
          }}
        >
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-white/90">
            <Terminal className="size-3" style={{ color: activeSpec.accent }} />
            HANDVERSE // log-foxy
          </span>
          <span className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-white/30" />
            <span className="size-1.5 rounded-full bg-white/30" />
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: activeSpec.accent, boxShadow: `0 0 8px ${activeSpec.accent}` }}
            />
          </span>
        </div>

        <div className="px-3.5 py-1.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between text-[10px]">
          <span className="text-white/50">STATUS</span>
          <span className="font-semibold tracking-wider" style={{ color: activeSpec.accent }}>
            {activeSpec.statusText}
          </span>
        </div>

        <div className="p-3.5 space-y-1.5 text-[10.5px] leading-relaxed min-h-[11.5rem]">
          {logs.map((line) => (
            <div
              key={line.id}
              className={`truncate ${
                line.tone === 'danger'
                  ? 'text-rose-300'
                  : line.tone === 'accent'
                  ? 'text-sky-200'
                  : 'text-white/55'
              }`}
            >
              <span className="opacity-45 mr-1.5">&gt;</span>
              {line.text}
            </div>
          ))}
        </div>
      </aside>

      {/* ============================================================ BOTTOM DOCK: 5 ONE-SHOT GESTURE TRIGGERS */}
      <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[95vw]">
        <div className="flex items-center gap-1 rounded-full border border-white/14 bg-[#060a16]/82 backdrop-blur-2xl p-1.5 shadow-[0_16px_44px_rgba(0,0,0,0.58)] overflow-x-auto max-w-full">
          {ACTION_SPECS.map((spec) => {
            const Icon = spec.icon
            const selected = activeAction === spec.id
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => triggerOneShot(spec.id as Exclude<RobotAction, 'IDLE'>)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-all whitespace-nowrap border ${
                  selected
                    ? spec.id === 'FUCK_YOU'
                      ? 'border-rose-400/70 bg-rose-500 text-white font-semibold shadow-[0_0_24px_rgba(255,42,95,0.52)]'
                      : 'border-white/40 bg-white text-[#060a16] font-semibold shadow-sm'
                    : 'border-transparent text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span
                  style={{
                    color: selected
                      ? spec.id === 'FUCK_YOU'
                        ? '#ffffff'
                        : '#060a16'
                      : spec.accent,
                  }}
                >
                  <Icon className="size-3.5" />
                </span>
                <span>{spec.label}</span>
                <span
                  className={`hidden sm:inline font-mono text-[9px] uppercase ${
                    selected
                      ? spec.id === 'FUCK_YOU'
                        ? 'text-white/85'
                        : 'text-[#060a16]/60'
                      : 'text-white/45'
                  }`}
                >
                  {spec.gestureHint}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default PuppetCanvas
