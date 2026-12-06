import { useEffect, useId, useState } from "react"
import { AicekSkinOverlay } from "@/components/GuideAvatar"
import { useEquippedAicekSkin, type AicekSkinId } from "@/lib/aicekSkins"
import { resolveMediaUrl, type CmsDecoration } from "@/lib/api"

function useSceneClock(periodMs: number): number {
  const [phase, setPhase] = useState(0.18)

  useEffect(() => {
    if (typeof window === "undefined") return
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    let rafId = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const elapsed = (now - t0) % periodMs
      setPhase(elapsed / periodMs)
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [periodMs])

  return phase
}

export const BUILTIN_SCENE_PRESETS = [
  { id: "ball", label: "Celé tělo · Hraje si s míčkem" },
  { id: "sleep", label: "Celé tělo · Spinká (Z Z oči)" },
  { id: "sleep_improved", label: "Celé tělo · Spinká vylepšené" },
  { id: "book", label: "Celé tělo · Čte příručku" },
  { id: "detective", label: "Celé tělo · Detektiv s lupou" },
  { id: "shield", label: "Celé tělo · Štít proti spoofingu" },
  { id: "chase", label: "Celé tělo · Honí svůj ocas" },
] as const

interface Props {
  decoration: CmsDecoration
  interactive?: boolean
  className?: string
}

type EyeMode = "sleep" | "happy" | "read" | "focus" | "proud"

/**
 * Shared full-body robot-puppy head matching the 140x135 AicekSkinOverlay coordinate system
 * (head bounds ~x:32..108, y:34..107) so any equipped skin aligns cleanly onto full-body scenes.
 */
function PuppyHead({
  skin,
  eyeMode,
  filterId,
  eyeOffsetY = 0,
}: {
  skin: AicekSkinId
  eyeMode: EyeMode
  filterId: string
  eyeOffsetY?: number
}) {
  const uid = useId().replace(/:/g, "")
  const idHead = `${uid}-mh`
  const idEar = `${uid}-me`
  const idVisor = `${uid}-mv`
  const idSheen = `${uid}-ms`

  return (
    <g>
      <defs>
        <radialGradient id={idHead} cx="42%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#d5e0ec" />
        </radialGradient>
        <linearGradient id={idEar} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60656e" />
          <stop offset="55%" stopColor="#43474f" />
          <stop offset="100%" stopColor="#2a2d33" />
        </linearGradient>
        <linearGradient id={idVisor} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#232836" />
          <stop offset="55%" stopColor="#13161e" />
          <stop offset="100%" stopColor="#090b10" />
        </linearGradient>
        <linearGradient id={idSheen} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {skin === "snake" && (
        <g>
          <path
            d="M108 42 C108 22, 126 18, 124 32 C123 40, 112 42, 110 52"
            fill="#4ade80"
            stroke="#2b2126"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="119" cy="24" rx="7" ry="5.5" fill="#22c55e" stroke="#2b2126" strokeWidth="2.3" />
          <circle cx="116.5" cy="22.5" r="1.3" fill="#0f172a" />
          <circle cx="121.5" cy="22.5" r="1.3" fill="#0f172a" />
        </g>
      )}

      {/* Charcoal Floppy Ears */}
      <path
        d="M36 37 C17 42, 10 69, 16 88 C20 96, 30 92, 33 82 C35 72, 36 55, 39 45 Z"
        fill={`url(#${idEar})`}
        stroke="#2b2126"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 45 C22 50, 18 68, 20 82"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M104 37 C123 42, 130 69, 124 88 C120 96, 110 92, 107 82 C105 72, 104 55, 101 45 Z"
        fill={`url(#${idEar})`}
        stroke="#2b2126"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M108 45 C118 50, 122 68, 120 82"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Rounded White 3D Robot Head */}
      <path
        d="M31 62 C31 33, 109 33, 109 62 C111 90, 95 107, 70 107 C45 107, 29 90, 31 62 Z"
        fill={`url(#${idHead})`}
        stroke="#2b2126"
        strokeWidth="3.6"
      />
      {/* Top rim light */}
      <path
        d="M44 43 Q70 35 96 43"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Chin shading */}
      <path
        d="M37 82 C44 100, 96 100, 103 82 C97 103, 43 103, 37 82 Z"
        fill="#cbd5e1"
        opacity="0.8"
      />

      {/* Black Glass Visor Screen */}
      <path
        d="M40 53 C53 49, 87 49, 100 53 C106 56, 106 74, 98 79 C87 83, 76 77, 70 77 C64 77, 53 83, 42 79 C34 74, 34 56, 40 53 Z"
        fill={`url(#${idVisor})`}
        stroke="#0e1017"
        strokeWidth="2.4"
      />
      <path
        d="M42 54 C54 50, 86 50, 98 54 L84 77 C76 77, 65 77, 52 78 Z"
        fill={`url(#${idSheen})`}
      />

      {/* Glowing Yellow LED Eyes */}
      <g filter={`url(#${filterId})`} transform={eyeOffsetY ? `translate(0, ${eyeOffsetY})` : undefined}>
        {eyeMode === "sleep" ? (
          /* Pixelated Yellow Z Z Eyes matching user's reference art! */
          <g fill="none" stroke="#ffd835" strokeWidth="3.2" strokeLinecap="square" strokeLinejoin="miter">
            <path d="M47 59 H57 L47 71 H57" />
            <path d="M83 59 H93 L83 71 H93" />
          </g>
        ) : eyeMode === "happy" ? (
          <g fill="none" stroke="#ffd835" strokeWidth="3.8" strokeLinecap="round">
            <path d="M45 68 Q52 57 59 68" />
            <path d="M81 68 Q88 57 95 68" />
          </g>
        ) : eyeMode === "read" ? (
          <g>
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="-2 2; 2 2; -2 2"
                dur="2.8s"
                repeatCount="indefinite"
              />
              <ellipse cx="52" cy="65" rx="5.5" ry="6.5" fill="#ffd835" />
              <ellipse cx="88" cy="65" rx="5.5" ry="6.5" fill="#ffd835" />
            </g>
          </g>
        ) : (
          <g>
            <ellipse cx="52" cy="64" rx="5.2" ry="6.8" fill="#ffd835" />
            <ellipse cx="88" cy="64" rx="5.2" ry="6.8" fill="#ffd835" />
            {eyeMode === "proud" && (
              <>
                <rect x="47" y="57" width="10" height="4" fill="#171923" />
                <rect x="83" y="57" width="10" height="4" fill="#171923" />
              </>
            )}
          </g>
        )}
      </g>

      {/* Glossy Nose & Cute :3 Smile */}
      <ellipse cx="70" cy="83" rx="7.8" ry="5" fill="#1b181c" />
      <ellipse cx="67.5" cy="81.3" rx="2.7" ry="1.3" fill="#ffffff" opacity="0.4" />
      <path
        d="M70 88 V92 M61 90 Q65.5 96 70 92 Q74.5 96 79 90"
        fill="none"
        stroke="#2b2126"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Active Unlocked Player Skin */}
      <AicekSkinOverlay skin={skin} />
    </g>
  )
}

function CollarTag({ x = 0, y = 0 }: { x?: number; y?: number }) {
  const uid = useId().replace(/:/g, "")
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe885" />
          <stop offset="55%" stopColor="#f5c842" />
          <stop offset="100%" stopColor="#c48f18" />
        </linearGradient>
      </defs>
      <ellipse cx="0" cy="4" rx="14" ry="8.5" fill={`url(#${uid}-gold)`} stroke="#2b2126" strokeWidth="2.4" />
      <path d="M-9 0 Q0 -4 9 0" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="0" cy="-3.5" r="2.6" fill="#eab308" stroke="#2b2126" strokeWidth="1.6" />
      <text
        x="0"
        y="7.2"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="7.4"
        fontWeight="900"
        fill="#2b2126"
      >
        Aiček
      </text>
    </g>
  )
}

function SceneGroundShadow({
  cx,
  cy,
  rx,
  ry,
}: {
  cx: number
  cy: number
  rx: number
  ry: number
}) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#030021" opacity="0.28" />
      <ellipse cx={cx} cy={cy - 1} rx={rx * 0.72} ry={ry * 0.65} fill="#030021" opacity="0.42" />
    </g>
  )
}

function BallBackJuggleScene({
  skin,
  filterId,
}: {
  skin: AicekSkinId
  filterId: string
}) {
  const uid = useId().replace(/:/g, "")
  const phase = useSceneClock(1350)
  const flight = Math.sin(phase * Math.PI) // 0 at paws, 1 at apex
  const impact = Math.max(0, 1 - flight * 4.5)
  const pawDip = impact * 6.5
  const squashX = 1 + impact * 0.14
  const squashY = 1 - impact * 0.14
  const ballX = 152 + Math.sin(phase * Math.PI * 2) * 3
  const ballY = 66 - flight * 44
  const ballSpin = phase * 360
  const hindKick = Math.sin(phase * Math.PI * 2) * 14
  const tailWag = Math.sin(phase * Math.PI * 4) * 10
  const eyeTrackY = -flight * 4.2

  const clipId = `${uid}-ballClip`
  const ballGradId = `${uid}-ballGrad`
  const bodyGradId = `${uid}-backBodyGrad`

  return (
    <svg viewBox="0 0 265 180" className="w-full h-auto overflow-visible select-none">
      <defs>
        <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <radialGradient id={ballGradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff7ae" />
          <stop offset="45%" stopColor="#FFD621" />
          <stop offset="100%" stopColor="#c48a00" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="0" cy="0" r="19" />
        </clipPath>
      </defs>

      {/* Wide grounded shadow under back-lying puppy */}
      <SceneGroundShadow cx={136} cy={159} rx={94} ry={13} />

      {/* Sparkle near apex */}
      <path
        d="M214 26 L217 31 L222 34 L217 37 L214 42 L211 37 L206 34 L211 31 Z"
        fill="#FFD621"
        opacity={0.35 + flight * 0.65}
      />

      {/* Tail wagging behind hip on right */}
      <g transform={`rotate(${tailWag} 198 134)`}>
        <path
          d="M196 134 C220 126, 228 96, 208 82 C202 78, 196 84, 201 90 C213 102, 208 118, 192 124 Z"
          fill="#f8fafc"
          stroke="#2b2126"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Far Hind Leg kicking happily in the air */}
      <g transform={`rotate(${-hindKick * 0.8} 194 126)`}>
        <path
          d="M188 124 L214 96 C222 88, 232 96, 224 106 L198 134 Z"
          fill="#dce5f0"
          stroke="#2b2126"
          strokeWidth="3.3"
          strokeLinejoin="round"
        />
        <line x1="201" y1="112" x2="210" y2="120" stroke="#525a62" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Rounded 3D Back-Lying Body */}
      <path
        d="M84 114 C104 94, 174 96, 200 116 C214 128, 208 152, 178 154 H102 C82 154, 72 132, 84 114 Z"
        fill={`url(#${bodyGradId})`}
        stroke="#2b2126"
        strokeWidth="3.8"
      />
      {/* Belly light sheen */}
      <path
        d="M108 106 C134 100, 166 102, 186 112"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Near Hind Leg + Hip Joint */}
      <g transform={`rotate(${hindKick} 188 132)`}>
        <path
          d="M182 132 C194 116, 212 106, 224 110 C234 114, 230 130, 216 136 L190 144 Z"
          fill="#f8fafc"
          stroke="#2b2126"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <ellipse cx="190" cy="134" rx="7.5" ry="9" fill="#525a62" stroke="#2b2126" strokeWidth="2.3" />
      </g>

      {/* Dynamic shadow of the bouncing ball cast on belly */}
      <ellipse
        cx={148}
        cy={118}
        rx={16 - flight * 8}
        ry={4.5 - flight * 2}
        fill="#030021"
        opacity={0.32 - flight * 0.2}
      />

      {/* Far Raised Front Paw tossing the ball */}
      <g transform={`translate(0, ${pawDip * 0.8})`}>
        <path
          d="M132 106 L128 82 C126 72, 142 70, 144 82 L148 106 Z"
          fill="#dce5f0"
          stroke="#2b2126"
          strokeWidth="3.3"
          strokeLinejoin="round"
        />
        <line x1="130" y1="90" x2="145" y2="90" stroke="#525a62" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Near Raised Front Paw tossing the ball */}
      <g transform={`translate(0, ${pawDip})`}>
        <path
          d="M148 108 L154 80 C156 70, 172 72, 170 84 L162 112 Z"
          fill="#f8fafc"
          stroke="#2b2126"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <line x1="152" y1="92" x2="167" y2="94" stroke="#525a62" strokeWidth="4.4" strokeLinecap="round" />
      </g>

      {/* Teal Collar + Hanging Aiček Tag */}
      <path
        d="M84 106 C96 120, 108 134, 102 150 L93 148 C98 132, 88 120, 76 110 Z"
        fill="#3c7a89"
        stroke="#2b2126"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <CollarTag x={105} y={138} />

      {/* Head Tilted Upward Watching the Ball */}
      <g transform="translate(10, 42) rotate(-20 70 72) scale(0.95)">
        <PuppyHead skin={skin} eyeMode="happy" filterId={filterId} eyeOffsetY={eyeTrackY} />
      </g>

      {/* 3D Shaded Spinning & Squashing Striped Ball */}
      <g transform={`translate(${ballX}, ${ballY}) scale(${squashX}, ${squashY})`}>
        <circle r="19" fill={`url(#${ballGradId})`} stroke="#2b2126" strokeWidth="3" />
        <g clipPath={`url(#${clipId})`}>
          <g transform={`rotate(${ballSpin})`}>
            <path
              d="M-20 -7 Q0 5 20 -7 M-20 8 Q0 -3 20 8"
              fill="none"
              stroke="#4f46e5"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <polygon points="0,-9 7,-2 4,7 -4,7 -7,-2" fill="#1e1b4b" opacity="0.82" />
          </g>
        </g>
        {/* Fixed top-left specular highlight stays anchored to light source for 3D depth */}
        <circle cx="-6" cy="-7" r="4.2" fill="#ffffff" opacity="0.58" />
        <circle r="19" fill="none" stroke="#2b2126" strokeWidth="3" />
      </g>
    </svg>
  )
}

function Chase3DScene({
  skin,
  filterId,
}: {
  skin: AicekSkinId
  filterId: string
}) {
  const uid = useId().replace(/:/g, "")
  const phase = useSceneClock(2500)
  const theta = phase * Math.PI * 2
  const sinT = Math.sin(theta)
  const cosT = Math.cos(theta)

  // 3/4 angled top-down elliptical orbit
  const x = 132 + 54 * cosT
  const y = 104 + 23 * sinT
  const depth = (sinT + 1) / 2 // 0 = far back, 1 = front foreground
  const scale = 0.74 + 0.32 * depth
  const bob = -Math.abs(Math.sin(theta * 4)) * 6.5

  // Velocity along x: d/dtheta(cosT) = -sinT
  const flipX = -sinT < 0 ? -1 : 1
  const isBackView = sinT < -0.12
  const stride = Math.sin(theta * 6) * 8
  const tailWag = Math.sin(theta * 5) * 14

  // Trailing dust puff behind paws along ellipse
  const dustTheta = theta - 0.55
  const dustX = 132 + 54 * Math.cos(dustTheta)
  const dustY = 114 + 23 * Math.sin(dustTheta)
  const dustTheta2 = theta - 0.85
  const dustX2 = 132 + 54 * Math.cos(dustTheta2)
  const dustY2 = 114 + 23 * Math.sin(dustTheta2)

  return (
    <svg viewBox="0 0 265 180" className="w-full h-auto overflow-visible select-none">
      <defs>
        <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`${uid}-pad`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1e156e" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#070042" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Angled 3/4 Perspective Ground Pad & Circular Track */}
      <ellipse cx="132" cy="116" rx="108" ry="38" fill={`url(#${uid}-pad)`} />
      <ellipse
        cx="132"
        cy="115"
        rx="74"
        ry="27"
        fill="none"
        stroke="#7F7FF0"
        strokeWidth="3.5"
        strokeDasharray="16 12"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />

      {/* Twinkling Depth Sparkles */}
      <path
        d="M44 46 L46.5 51 L52 53.5 L46.5 56 L44 61 L41.5 56 L36 53.5 L41.5 51 Z"
        fill="#FFD621"
        opacity={0.4 + 0.5 * depth}
      />
      <path
        d="M222 44 L224 48 L228 50 L224 52 L222 56 L220 52 L216 50 L220 48 Z"
        fill="#7F7FF0"
        opacity={0.4 + 0.5 * (1 - depth)}
      />

      {/* Animated Dust Puffs Trailing Behind Paws */}
      <circle cx={dustX} cy={dustY} r={5.5 * scale} fill="#c4c4f7" opacity="0.34" />
      <circle cx={dustX2} cy={dustY2} r={3.8 * scale} fill="#c4c4f7" opacity="0.2" />

      {/* Perspective Ground Shadow Directly Under Aiček */}
      <ellipse
        cx={x}
        cy={y + 16 * scale}
        rx={(34 + bob * 0.7) * scale}
        ry={10 * scale}
        fill="#030021"
        opacity={0.34 + 0.2 * depth}
      />

      {/* 3D Running Puppy Positioned in Orbit */}
      <g transform={`translate(${x}, ${y + bob}) scale(${flipX * scale}, ${scale})`}>
        {isBackView ? (
          /* 3/4 Back-Top View when running across the far side of the circle */
          <g transform="translate(-44, -56)">
            {/* Running Hind Legs kicking backward */}
            <path
              d={`M${18 + stride * 0.5} 48 L${8 + stride} 68 C6 72, 16 74, 20 68 L28 50 Z`}
              fill="#dce5f0"
              stroke="#2b2126"
              strokeWidth="3.2"
            />
            <path
              d={`M${54 - stride * 0.5} 48 L${62 - stride} 68 C64 72, 54 74, 50 68 L44 50 Z`}
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.2"
            />

            {/* Back Torso */}
            <ellipse cx="44" cy="40" rx="28" ry="20" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.6" />
            <path d="M24 30 Q44 22 64 30" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

            {/* Back of White Head & Dark Ears */}
            <g transform="translate(18, -14) scale(0.76)">
              <path
                d="M16 42 C2 48, -2 72, 6 88 C10 94, 20 90, 24 80 Z"
                fill="#43474f"
                stroke="#2b2126"
                strokeWidth="3.4"
              />
              <path
                d="M124 42 C138 48, 142 72, 134 88 C130 94, 120 90, 116 80 Z"
                fill="#43474f"
                stroke="#2b2126"
                strokeWidth="3.4"
              />
              <circle cx="70" cy="60" r="38" fill="#f1f5f9" stroke="#2b2126" strokeWidth="3.8" />
              <path
                d="M42 94 Q70 104 98 94 L95 103 Q70 112 45 103 Z"
                fill="#3c8d94"
                stroke="#2b2126"
                strokeWidth="3"
              />
              <AicekSkinOverlay skin={skin} />
            </g>

            {/* Wagging White Tail in Foreground */}
            <g transform={`rotate(${tailWag} 20 40)`}>
              <path
                d="M22 42 C4 36, 0 12, 16 4 C22 2, 26 8, 21 14 C12 22, 15 32, 26 36 Z"
                fill="#ffffff"
                stroke="#2b2126"
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ) : (
          /* 3/4 Front-Side Running Pose when bounding across the foreground */
          <g transform="translate(-48, -62)">
            {/* Wagging Tail behind rump */}
            <g transform={`rotate(${tailWag} 16 44)`}>
              <path
                d="M18 44 C-2 36, -4 10, 14 4 C20 2, 22 8, 17 14 C8 22, 11 34, 24 38 Z"
                fill="#f8fafc"
                stroke="#2b2126"
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
            </g>

            {/* Back/Far Running Paws */}
            <path
              d={`M${24 - stride * 0.6} 50 L${16 - stride} 70 C14 75, 24 76, 28 70 L34 52 Z`}
              fill="#dce5f0"
              stroke="#2b2126"
              strokeWidth="3.2"
            />
            <path
              d={`M${62 + stride * 0.6} 50 L${70 + stride} 70 C72 75, 62 76, 58 70 L52 52 Z`}
              fill="#dce5f0"
              stroke="#2b2126"
              strokeWidth="3.2"
            />

            {/* Compact Running Torso */}
            <path
              d="M18 42 C24 22, 68 22, 78 42 C82 54, 72 62, 52 62 H30 C16 62, 12 52, 18 42 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.6"
            />

            {/* Near Running Hind & Front Paws */}
            <path
              d={`M${26 + stride * 0.7} 48 L${20 + stride} 72 C18 77, 29 78, 32 71 L36 52 Z`}
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.4"
            />
            <path
              d={`M${60 - stride * 0.7} 48 L${68 - stride} 72 C70 77, 59 78, 56 71 L50 52 Z`}
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.4"
            />

            {/* Teal Collar + Tag */}
            <path
              d="M52 28 C64 38, 74 44, 80 38 L78 46 C70 52, 58 46, 48 34 Z"
              fill="#3c7a89"
              stroke="#2b2126"
              strokeWidth="2.8"
            />
            <CollarTag x={74} y={50} />

            {/* Joyful Head Looking Toward Tail */}
            <g transform="translate(36, -24) scale(0.76) rotate(8 70 72)">
              <PuppyHead skin={skin} eyeMode="happy" filterId={filterId} />
            </g>
          </g>
        )}
      </g>
    </svg>
  )
}

export function BuiltinFullBodyScene({
  presetId,
  skinOverride,
}: {
  presetId: string
  skinOverride?: AicekSkinId
}) {
  const equippedSkin = useEquippedAicekSkin()
  const skin = skinOverride ?? equippedSkin
  const filterId = `aicek-led-${presetId}`

  switch (presetId) {
    case "sleep":
      /* Faithfully recreates the full-body sleeping robot-puppy pose from the reference image! */
      return (
        <svg viewBox="0 0 265 170" className="w-full h-auto overflow-visible select-none">
          <defs>
            <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft 3D Ground Shadow */}
          <SceneGroundShadow cx={134} cy={153} rx={108} ry={12} />

          {/* Floating golden Zzz above sleeping puppy */}
          <text x="148" y="34" fontSize="14" fontWeight="900" fill="#FFD621" fontFamily="monospace">
            Z
            <animate attributeName="y" values="42;18" dur="2.7s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.7s" repeatCount="indefinite" />
          </text>
          <text x="166" y="24" fontSize="18" fontWeight="900" fill="#9d9df8" fontFamily="monospace">
            Z
            <animate attributeName="y" values="34;6" dur="2.7s" begin="0.85s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.7s" begin="0.85s" repeatCount="indefinite" />
          </text>

          <g>
            {/* Gentle breathing motion */}
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="1 1; 1.012 0.985; 1 1"
              dur="3.4s"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />

            {/* Curved Robot Tail gently wagging */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="0 226 88; 6 226 88; 0 226 88"
                dur="3.6s"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
              <path
                d="M222 92 C244 82, 248 44, 224 30 C218 26, 214 31, 219 36 C234 50, 232 74, 216 83 Z"
                fill="#f8fafc"
                stroke="#2b2126"
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              <path d="M234 56 C237 68, 230 78, 222 82" fill="none" stroke="#525a62" strokeWidth="2.8" strokeLinecap="round" />
            </g>

            {/* Left Back Paw (underneath) */}
            <path
              d="M36 126 C26 126, 22 142, 34 146 H66 V126 Z"
              fill="#dce5f0"
              stroke="#2b2126"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path d="M36 138 V145 M46 138 V145" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Rounded Robot Puppy Body */}
            <path
              d="M95 58 C140 42, 216 54, 225 98 C230 124, 212 142, 174 142 H98 C84 142, 78 122, 82 96 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.8"
            />
            {/* Belly shading */}
            <path
              d="M110 124 C135 135, 185 135, 208 122 C202 138, 130 142, 108 134 Z"
              fill="#dce5f0"
            />

            {/* Right Hind Thigh with Hip Disc & Mechanical Seam */}
            <path
              d="M180 84 C205 74, 228 96, 222 122 C217 139, 192 144, 176 132 C164 122, 165 92, 180 84 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
            <path
              d="M174 114 C188 106, 202 114, 212 108"
              fill="none"
              stroke="#2b2126"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <ellipse cx="204" cy="98" rx="8" ry="9.5" fill="#525a62" stroke="#2b2126" strokeWidth="2.4" />
            {/* Tucked Hind Paw */}
            <path
              d="M158 130 C150 130, 146 146, 160 148 H194 C204 148, 205 132, 194 130 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
            <path d="M164 140 V147 M176 140 V147" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Teal Collar */}
            <path
              d="M78 112 C96 122, 118 116, 134 90 L141 97 C124 126, 98 132, 74 120 Z"
              fill="#3c7a89"
              stroke="#2b2126"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Front Right Stretched Arm + Joint Ring + 3-toed Paw */}
            <path
              d="M126 105 C138 114, 142 126, 134 138 C126 149, 100 153, 88 148 C78 144, 80 132, 92 128 C104 124, 112 114, 126 105 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M113 116 C121 121, 126 128, 125 137" fill="none" stroke="#525a62" strokeWidth="5" strokeLinecap="round" />
            <path d="M92 141 V148 M102 142 V149" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Golden Aiček Collar Tag */}
            <CollarTag x={78} y={136} />

            {/* Full Robot Head with Z Z eyes + Active Player Skin */}
            <g transform="translate(12, 12) scale(1.06)">
              <PuppyHead skin={skin} eyeMode="sleep" filterId={filterId} />
            </g>
          </g>
        </svg>
      )

    case "sleep_improved":
      /* Vylepšená verze spinkání: měsíční svit, kaskáda tří Z a výraznější dech */
      return (
        <svg viewBox="0 0 265 170" className="w-full h-auto overflow-visible select-none">
          <defs>
            <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="aicek-moon-glow-sleep-improved">
              <stop offset="0" stopColor="#EDEDFE" stopOpacity="0.35" />
              <stop offset="1" stopColor="#EDEDFE" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft 3D Ground Shadow */}
          <SceneGroundShadow cx={134} cy={153} rx={108} ry={12} />

          {/* Moonlight wash over the scene */}
          <ellipse cx="130" cy="70" rx="140" ry="90" fill="url(#aicek-moon-glow-sleep-improved)" />

          {/* Crescent moon with pulsing glow */}
          <circle cx="36" cy="30" r="26" fill="url(#aicek-moon-glow-sleep-improved)">
            <animate
              attributeName="opacity"
              values="0.55;0.9;0.55"
              dur="4.2s"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />
          </circle>
          <path d="M36 18 A12 12 0 0 0 36 42 A16 16 0 0 1 36 18 Z" fill="#EDEDFE" />

          {/* Floating golden Zzz cascade above sleeping puppy */}
          <text x="146" y="42" fontSize="13" fontWeight="900" fill="#FFD621" fontFamily="monospace">
            Z
            <animate attributeName="y" values="42;18" dur="2.7s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.7s" repeatCount="indefinite" />
          </text>
          <text x="163" y="34" fontSize="17" fontWeight="900" fill="#9d9df8" fontFamily="monospace" opacity="0">
            Z
            <animate attributeName="y" values="34;8" dur="2.7s" begin="0.9s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.7s" begin="0.9s" repeatCount="indefinite" />
          </text>
          <text x="181" y="30" fontSize="21" fontWeight="900" fill="#EDEDFE" fontFamily="monospace" opacity="0">
            Z
            <animate attributeName="y" values="30;6" dur="2.7s" begin="1.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.7s" begin="1.8s" repeatCount="indefinite" />
          </text>

          {/* Twinkling sparkles */}
          <g transform="translate(58 34) scale(0.9)">
            <path d="M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z" fill="#FFD621">
              <animate attributeName="opacity" values="0.25;1;0.25" dur="1.9s" repeatCount="indefinite" />
            </path>
          </g>
          <g transform="translate(248 20) scale(0.75)">
            <path d="M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z" fill="#EDEDFE" opacity="0.25">
              <animate attributeName="opacity" values="0.25;1;0.25" dur="2.3s" begin="0.7s" repeatCount="indefinite" />
            </path>
          </g>
          <g transform="translate(252 78) scale(0.6)">
            <path d="M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z" fill="#FFD621" opacity="0.25">
              <animate attributeName="opacity" values="0.25;1;0.25" dur="2.1s" begin="1.3s" repeatCount="indefinite" />
            </path>
          </g>

          <g>
            {/* More pronounced breathing motion */}
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="1 1; 1.02 0.976; 1 1"
              dur="3.2s"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />

            {/* Curved Robot Tail with a calmer wag */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="0 226 88; 4 226 88; 0 226 88"
                dur="4.6s"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
              <path
                d="M222 92 C244 82, 248 44, 224 30 C218 26, 214 31, 219 36 C234 50, 232 74, 216 83 Z"
                fill="#f8fafc"
                stroke="#2b2126"
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              <path d="M234 56 C237 68, 230 78, 222 82" fill="none" stroke="#525a62" strokeWidth="2.8" strokeLinecap="round" />
            </g>

            {/* Left Back Paw (underneath) */}
            <path
              d="M36 126 C26 126, 22 142, 34 146 H66 V126 Z"
              fill="#dce5f0"
              stroke="#2b2126"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path d="M36 138 V145 M46 138 V145" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Rounded Robot Puppy Body */}
            <path
              d="M95 58 C140 42, 216 54, 225 98 C230 124, 212 142, 174 142 H98 C84 142, 78 122, 82 96 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.8"
            />
            {/* Belly shading */}
            <path
              d="M110 124 C135 135, 185 135, 208 122 C202 138, 130 142, 108 134 Z"
              fill="#dce5f0"
            />

            {/* Right Hind Thigh with Hip Disc & Mechanical Seam */}
            <path
              d="M180 84 C205 74, 228 96, 222 122 C217 139, 192 144, 176 132 C164 122, 165 92, 180 84 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
            <path
              d="M174 114 C188 106, 202 114, 212 108"
              fill="none"
              stroke="#2b2126"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <ellipse cx="204" cy="98" rx="8" ry="9.5" fill="#525a62" stroke="#2b2126" strokeWidth="2.4" />
            {/* Tucked Hind Paw */}
            <path
              d="M158 130 C150 130, 146 146, 160 148 H194 C204 148, 205 132, 194 130 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
            <path d="M164 140 V147 M176 140 V147" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Teal Collar */}
            <path
              d="M78 112 C96 122, 118 116, 134 90 L141 97 C124 126, 98 132, 74 120 Z"
              fill="#3c7a89"
              stroke="#2b2126"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Front Right Stretched Arm + Joint Ring + 3-toed Paw */}
            <path
              d="M126 105 C138 114, 142 126, 134 138 C126 149, 100 153, 88 148 C78 144, 80 132, 92 128 C104 124, 112 114, 126 105 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M113 116 C121 121, 126 128, 125 137" fill="none" stroke="#525a62" strokeWidth="5" strokeLinecap="round" />
            <path d="M92 141 V148 M102 142 V149" stroke="#2b2126" strokeWidth="2.4" strokeLinecap="round" />

            {/* Golden Aiček Collar Tag */}
            <CollarTag x={78} y={136} />

            {/* Full Robot Head with Z Z eyes + Active Player Skin */}
            <g transform="translate(12, 12) scale(1.06)">
              <PuppyHead skin={skin} eyeMode="sleep" filterId={filterId} />
            </g>
          </g>
        </svg>
      )

    case "ball":
      return <BallBackJuggleScene skin={skin} filterId={filterId} />

    case "book":
      /* Lying puppy reading an animated cyber-handbook */
      return (
        <svg viewBox="0 0 265 175" className="w-full h-auto overflow-visible select-none">
          <defs>
            <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <SceneGroundShadow cx={132} cy={156} rx={102} ry={12} />

          {/* Wagging tail */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 222 104; 7 222 104; 0 222 104"
              dur="2.8s"
              repeatCount="indefinite"
            />
            <path
              d="M218 106 C242 96, 246 60, 224 46 C218 42, 214 48, 220 53 C234 65, 231 88, 213 96 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.6"
            />
          </g>

          {/* Lying body */}
          <path
            d="M96 72 C142 56, 212 68, 222 108 C227 132, 206 146, 168 146 H102 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.8"
          />
          {/* Hind hip joint */}
          <path
            d="M178 94 C202 86, 224 106, 218 130 C212 146, 188 148, 174 136 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.4"
          />
          <ellipse cx="202" cy="109" rx="7.5" ry="9" fill="#525a62" stroke="#2b2126" strokeWidth="2.3" />

          {/* Collar */}
          <path d="M84 116 C100 124, 120 116, 134 94 L141 101 C124 128, 102 134, 80 124 Z" fill="#3c7a89" stroke="#2b2126" strokeWidth="3.2" />

          {/* Head reading down into the book */}
          <g transform="translate(26, 4) scale(1.02)">
            <PuppyHead skin={skin} eyeMode="read" filterId={filterId} />
          </g>

          {/* Front paws holding the book */}
          <ellipse cx="48" cy="144" rx="16" ry="9" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" />
          <ellipse cx="144" cy="144" rx="16" ry="9" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" />

          {/* Open 3D Book with Stacked Page Depth & Smooth Turning Sheet */}
          <g transform="translate(26, 110)">
            {/* Thick stacked pages base */}
            <path d="M3 13 L68 5 L135 13 L131 52 L68 46 L7 52 Z" fill="#1e1b4b" stroke="#0f0c2e" strokeWidth="2.2" />
            <path d="M0 10 L68 2 L138 10 L132 48 L68 42 L6 48 Z" fill="#3730a3" stroke="#2b2126" strokeWidth="2.8" />
            {/* Side page stack striations */}
            <path d="M6 45 L68 40 L130 45" fill="none" stroke="#cbd5e1" strokeWidth="2.4" />
            <path d="M8 42 L68 37 L128 42" fill="none" stroke="#e2e8f0" strokeWidth="1.8" />
            <path d="M6 8 Q37 2 68 8 V41 Q37 36 8 42 Z" fill="#EDEDFE" stroke="#6366f1" strokeWidth="1.6" />
            <path d="M68 8 Q100 2 132 8 L130 42 Q100 36 68 41 Z" fill="#ffffff" stroke="#6366f1" strokeWidth="1.6" />
            <path d="M16 17 H56 M16 24 H52 M16 31 H46" stroke="#7F7FF0" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M80 17 H120 M80 24 H116 M80 31 H106" stroke="#7F7FF0" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z" fill="#FFD621" opacity="0.28">
              <animate
                attributeName="d"
                values="M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z; M68 8 Q66 -8 58 6 L60 38 Q66 30 68 41 Z; M68 8 Q37 2 10 8 L12 40 Q37 35 68 41 Z; M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z"
                dur="3.6s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0;0.6;0.6;0" dur="3.6s" repeatCount="indefinite" />
            </path>
          </g>
        </svg>
      )

    case "detective":
      /* Sitting upright full-body detective holding a sweeping magnifying glass */
      return (
        <svg viewBox="0 0 265 175" className="w-full h-auto overflow-visible select-none">
          <defs>
            <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <SceneGroundShadow cx={118} cy={158} rx={82} ry={11} />

          {/* Perspective 3D footprint trail on the ground */}
          <ellipse cx="168" cy="142" rx="4.5" ry="2.6" fill="#7F7FF0" opacity="0.55" />
          <ellipse cx="190" cy="147" rx="5.5" ry="3.1" fill="#7F7FF0" opacity="0.75" />
          <ellipse cx="216" cy="154" rx="7" ry="3.8" fill="#FFD621" opacity="0.92" />

          {/* Tail wag */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-4 48 128; 9 48 128; -4 48 128"
              dur="2s"
              repeatCount="indefinite"
            />
            <path
              d="M52 132 C24 128, 16 96, 36 80 C42 76, 46 82, 41 87 C30 98, 34 118, 54 122 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
          </g>

          {/* Sitting puppy body */}
          <path
            d="M54 98 C54 74, 136 74, 138 104 L144 148 H56 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.8"
          />
          {/* Sitting hind leg + hip joint */}
          <path
            d="M52 114 C40 120, 42 150, 62 152 H90 C94 142, 86 128, 72 126 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.5"
          />
          <ellipse cx="64" cy="129" rx="7" ry="8.5" fill="#525a62" stroke="#2b2126" strokeWidth="2.2" />

          {/* Left standing paw */}
          <path d="M90 112 L94 152 H118 L114 112" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" strokeLinecap="round" />
          <line x1="92" y1="130" x2="115" y2="130" stroke="#525a62" strokeWidth="4.2" />

          {/* Collar & Tag */}
          <path d="M68 94 C88 106, 114 106, 132 94 L134 103 C114 116, 86 116, 66 103 Z" fill="#3c7a89" stroke="#2b2126" strokeWidth="3.2" />
          <CollarTag x={100} y={114} />

          {/* Head */}
          <g transform="translate(26, -2) scale(1.03)">
            <PuppyHead skin={skin} eyeMode="focus" filterId={filterId} />
          </g>

          {/* Extended paw holding 3D sweeping magnifying glass + light cone on floor */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 14 -6; -6 5; 0 0"
              dur="3.2s"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />
            {/* Scan beam spotlight on ground under lens */}
            <polygon points="184,96 220,96 232,158 176,158" fill="#38bdf8" opacity="0.09" />
            <ellipse cx="204" cy="156" rx="22" ry="6" fill="#38bdf8" opacity="0.18" />
            <path d="M126 112 L176 102 C185 100, 187 115, 176 118 L130 126 Z" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" />
            <line x1="150" y1="108" x2="152" y2="122" stroke="#525a62" strokeWidth="4.5" />
            <g transform="translate(202, 82) rotate(-22)">
              <rect x="-4" y="20" width="8" height="24" rx="4" fill="#FFD621" stroke="#2b2126" strokeWidth="2.4" />
              <circle cx="0" cy="0" r="22" fill="#38bdf8" fillOpacity="0.22" stroke="#FFD621" strokeWidth="4.5" />
              <path d="M-11 -9 Q-4 -15 6 -10" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      )

    case "chase":
      return <Chase3DScene skin={skin} filterId={filterId} />

    default:
      /* "shield": Heroic sitting robot-puppy projecting a holographic cyber-shield */
      return (
        <svg viewBox="0 0 265 175" className="w-full h-auto overflow-visible select-none">
          <defs>
            <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <SceneGroundShadow cx={114} cy={158} rx={80} ry={11} />

          {/* Tail */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-4 46 128; 8 46 128; -4 46 128"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <path
              d="M50 132 C22 128, 16 94, 36 80 C42 76, 46 82, 40 88 C30 100, 34 118, 52 122 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
            />
          </g>

          {/* Sitting hero body */}
          <path
            d="M52 98 C52 74, 134 74, 136 104 L142 148 H54 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.8"
          />
          <path
            d="M50 114 C38 120, 40 150, 60 152 H88 C92 142, 84 128, 70 126 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.5"
          />
          <ellipse cx="62" cy="129" rx="7" ry="8.5" fill="#525a62" stroke="#2b2126" strokeWidth="2.2" />
          <path d="M88 112 L92 152 H116 L112 112" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" />
          <line x1="90" y1="130" x2="113" y2="130" stroke="#525a62" strokeWidth="4.2" />

          {/* Raised heroic paw */}
          <path d="M128 112 L168 96 C178 92, 182 108, 170 112 L132 126 Z" fill="#f8fafc" stroke="#2b2126" strokeWidth="3.4" />
          <line x1="148" y1="104" x2="152" y2="118" stroke="#525a62" strokeWidth="4.5" />

          {/* Collar & Tag */}
          <path d="M66 94 C86 106, 112 106, 130 94 L132 103 C112 116, 84 116, 64 103 Z" fill="#3c7a89" stroke="#2b2126" strokeWidth="3.2" />
          <CollarTag x={98} y={114} />

          {/* Head */}
          <g transform="translate(24, -2) scale(1.03)">
            <PuppyHead skin={skin} eyeMode="proud" filterId={filterId} />
          </g>

          {/* 3D Tilted Holographic Cyber-Shield + Deflected Scam Packets */}
          <g transform="translate(206, 94) skewY(-8)">
            <circle r="38" fill="#38bdf8" opacity="0.16">
              <animate attributeName="r" values="32;44;32" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.26;0.08;0.26" dur="2.2s" repeatCount="indefinite" />
            </circle>
            {/* 3D Depth edge */}
            <path
              d="M4 -34 L32 -20 V2 C32 22 19 35 4 42 C-11 35 -24 22 -24 2 V-20 Z"
              fill="#0a2552"
              stroke="#1e3a8a"
              strokeWidth="2"
            />
            <path
              d="M0 -34 L28 -20 V2 C28 22 15 35 0 42 C-15 35 -28 22 -28 2 V-20 Z"
              fill="#0f3d7a"
              stroke="#38bdf8"
              strokeWidth="3.4"
            />
            {/* Hex grid sheen */}
            <path d="M-18 -14 H18 M-20 0 H20 M-14 14 H14" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.5" />
            <path
              d="M-10 3 L-2 11 L12 -7"
              fill="none"
              stroke="#FFD621"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          {/* Flying red phishing packet bouncing off the 3D shield */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="258 46; 226 76; 256 106"
              keyTimes="0; 0.45; 1"
              dur="1.9s"
              repeatCount="indefinite"
            />
            <animate attributeName="opacity" values="0; 1; 1; 0" keyTimes="0; 0.15; 0.7; 1" dur="1.9s" repeatCount="indefinite" />
            <rect x="-8" y="-6" width="16" height="11" rx="2" fill="#fb7185" stroke="#881337" strokeWidth="1.5" />
            <path d="M-7 -5 L0 1 L7 -5" fill="none" stroke="#fff1f2" strokeWidth="1.5" />
          </g>
          <circle cx="226" cy="76" r="6" fill="none" stroke="#FFD621" strokeWidth="2">
            <animate attributeName="r" values="4;14" dur="1.9s" begin="0.82s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0" dur="1.9s" begin="0.82s" repeatCount="indefinite" />
          </circle>
        </svg>
      )
  }
}

export function AicekMapScene({ decoration, interactive = true, className = "" }: Props) {
  const [showBubble, setShowBubble] = useState(false)
  const [popping, setPopping] = useState(false)

  const handleActivate = () => {
    if (!interactive) return
    setShowBubble((v) => !v)
    setPopping(true)
    window.setTimeout(() => setPopping(false), 380)
  }

  return (
    <div
      className={`relative group select-none ${interactive ? "cursor-pointer" : ""} ${className}`}
      onMouseEnter={() => interactive && setShowBubble(true)}
      onMouseLeave={() => interactive && setShowBubble(false)}
      onClick={handleActivate}
      title={decoration.title}
    >
      {showBubble && decoration.caption.trim() && (
        <div
          className={`absolute -top-8 z-30 max-w-[200px] rounded-xl border border-[#FFD621]/70 bg-[#070042]/95 px-2.5 py-1 text-[11px] font-bold text-[#EDEDFE] shadow-xl pointer-events-none whitespace-normal break-words ${
            decoration.side === "left" ? "left-0" : "right-0"
          }`}
        >
          {decoration.caption}
        </div>
      )}

      <div
        className={`transition-transform duration-300 ${
          popping ? "scale-105 -translate-y-1.5" : "group-hover:scale-105"
        }`}
      >
        {decoration.scene_kind === "custom" && decoration.custom_url ? (
          <img
            src={resolveMediaUrl(decoration.custom_url)}
            alt={decoration.title}
            className="w-full h-auto max-h-52 object-contain pointer-events-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <BuiltinFullBodyScene presetId={decoration.preset_id} />
        )}
      </div>
    </div>
  )
}
