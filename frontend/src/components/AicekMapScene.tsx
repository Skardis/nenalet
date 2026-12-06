import { useId, useState } from "react"
import { AicekSkinOverlay } from "@/components/GuideAvatar"
import { useEquippedAicekSkin, type AicekSkinId } from "@/lib/aicekSkins"
import { resolveMediaUrl, type CmsDecoration } from "@/lib/api"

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
}: {
  skin: AicekSkinId
  eyeMode: EyeMode
  filterId: string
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
      <g filter={`url(#${filterId})`}>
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
      /* Playful play-bow pose with wagging tail & spinning bouncing ball! */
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

          <SceneGroundShadow cx={102} cy={158} rx={74} ry={10} />
          {/* Shadow under bouncing ball */}
          <ellipse cx="220" cy="156" rx="18" ry="5.5" fill="#030021" opacity="0.52">
            <animate attributeName="rx" values="19;9;19" dur="1.35s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.55;0.2;0.55" dur="1.35s" repeatCount="indefinite" />
          </ellipse>

          {/* Twinkling sparkles */}
          <path d="M22 30 L25 36 L31 39 L25 42 L22 48 L19 42 L13 39 L19 36 Z" fill="#FFD621">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite" />
          </path>

          {/* Wagging tail (rapid happy wag!) */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-10 38 78; 16 38 78; -10 38 78"
              dur="0.65s"
              repeatCount="indefinite"
            />
            <path
              d="M42 82 C20 68, 16 32, 42 20 C48 18, 51 24, 46 29 C31 42, 34 62, 48 74 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
          </g>

          {/* Play-bow full body */}
          <path
            d="M44 74 C66 56, 114 74, 146 98 C156 106, 152 138, 126 144 H76 C54 144, 34 114, 44 74 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.8"
          />
          {/* Hind standing leg & joint disc */}
          <path
            d="M44 86 C64 80, 82 98, 76 128 L72 152 H44 L48 124 C40 112, 36 96, 44 86 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <ellipse cx="58" cy="103" rx="7.5" ry="9" fill="#525a62" stroke="#2b2126" strokeWidth="2.3" />
          <path d="M52 144 V151 M62 144 V151" stroke="#2b2126" strokeWidth="2.3" strokeLinecap="round" />

          {/* Left crouched front paw */}
          <path
            d="M110 132 H152 C162 132, 164 148, 150 150 H112 Z"
            fill="#dce5f0"
            stroke="#2b2126"
            strokeWidth="3.4"
          />
          {/* Playful reaching paw */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 132 134; -12 132 134; 0 132 134"
              dur="1.35s"
              repeatCount="indefinite"
            />
            <path
              d="M126 124 L164 118 C176 116, 180 132, 168 136 L128 140 Z"
              fill="#f8fafc"
              stroke="#2b2126"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <line x1="146" y1="121" x2="148" y2="137" stroke="#525a62" strokeWidth="4.5" strokeLinecap="round" />
          </g>

          {/* Collar & Tag */}
          <path d="M104 88 C118 106, 138 112, 154 102 L150 112 C132 122, 112 114, 98 96 Z" fill="#3c7a89" stroke="#2b2126" strokeWidth="3" />
          <CollarTag x={144} y={118} />

          {/* Happy head leaning toward the ball */}
          <g transform="translate(88, 12) scale(1.02)">
            <PuppyHead skin={skin} eyeMode="happy" filterId={filterId} />
          </g>

          {/* Bouncing Spinning Striped Ball */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 0 -56; 0 0"
              dur="1.35s"
              calcMode="spline"
              keySplines="0.25 0.65 0.35 1; 0.65 0 0.8 0.45"
              repeatCount="indefinite"
            />
            <g transform="translate(220, 134)">
              <animateTransform
                attributeName="transform"
                type="rotate"
                additive="sum"
                values="0 0 0; 360 0 0"
                dur="2.7s"
                repeatCount="indefinite"
              />
              <circle r="21" fill="#FFD621" stroke="#2b2126" strokeWidth="3" />
              <path d="M-15 -6 Q0 5 15 -6 M-14 8 Q0 -2 14 8" fill="none" stroke="#5454cc" strokeWidth="2.8" strokeLinecap="round" />
              <polygon points="0,-8 7,-2 4,6 -4,6 -7,-2" fill="#2b2126" opacity="0.82" />
              <circle cx="-6" cy="-9" r="3.5" fill="#ffffff" opacity="0.55" />
            </g>
          </g>
        </svg>
      )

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

          {/* Open Animated Book */}
          <g transform="translate(26, 110)">
            <path d="M0 10 L68 2 L138 10 L132 48 L68 42 L6 48 Z" fill="#3730a3" stroke="#2b2126" strokeWidth="2.8" />
            <path d="M6 8 Q37 2 68 8 V41 Q37 36 8 42 Z" fill="#EDEDFE" stroke="#6366f1" strokeWidth="1.6" />
            <path d="M68 8 Q100 2 132 8 L130 42 Q100 36 68 41 Z" fill="#ffffff" stroke="#6366f1" strokeWidth="1.6" />
            <path d="M16 17 H56 M16 24 H52 M16 31 H46" stroke="#7F7FF0" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M80 17 H120 M80 24 H116 M80 31 H106" stroke="#7F7FF0" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z" fill="#FFD621" opacity="0.28">
              <animate
                attributeName="d"
                values="M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z; M68 8 Q66 -6 60 6 L62 38 Q66 30 68 41 Z; M68 8 Q37 2 10 8 L12 40 Q37 35 68 41 Z; M68 8 Q100 2 128 8 L126 40 Q100 35 68 41 Z"
                dur="3.6s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0;0.55;0.55;0" dur="3.6s" repeatCount="indefinite" />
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

          {/* Digital footprint trail on the ground */}
          <circle cx="176" cy="150" r="4.5" fill="#7F7FF0" opacity="0.7" />
          <circle cx="196" cy="142" r="4.5" fill="#7F7FF0" opacity="0.85" />
          <circle cx="218" cy="148" r="5" fill="#FFD621" opacity="0.9" />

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

          {/* Extended paw holding sweeping magnifying glass */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 16 -8; -6 6; 0 0"
              dur="3.2s"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />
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
      /* Full-body puppy joyfully spinning in circles chasing its own tail */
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

          <g transform="translate(36 0)">
            {/* Soft Ground Shadow */}
            <ellipse cx="98" cy="156" rx="78" ry="10" fill="#030021" opacity="0.46">
              <animate attributeName="rx" values="78;70;78" dur="2s" repeatCount="indefinite" />
            </ellipse>

            {/* Motion ring trail flowing with the spin */}
            <ellipse
              cx="98"
              cy="84"
              rx="84"
              ry="70"
              fill="none"
              stroke="#7F7FF0"
              strokeWidth="4.5"
              strokeDasharray="22 16"
              strokeLinecap="round"
              strokeOpacity="0.5"
            >
              <animate attributeName="stroke-dashoffset" values="0;-76" dur="0.8s" repeatCount="indefinite" />
            </ellipse>

            {/* Twinkling sparkles on the ring */}
            <g transform="translate(150 29) scale(0.8)">
              <path d="M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z" fill="#FFD621">
                <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
              </path>
            </g>
            <g transform="translate(45 138) scale(0.8)">
              <path d="M0 -8 L2.4 -2.4 L8 0 L2.4 2.4 L0 8 L-2.4 2.4 L-8 0 L-2.4 -2.4 Z" fill="#FFD621" opacity="0.3">
                <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" begin="0.5s" repeatCount="indefinite" />
              </path>
            </g>

            {/* Spinning puppy (constant angular speed) */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="0 98 84; 360 98 84"
                dur="2s"
                repeatCount="indefinite"
              />

              {/* Rapid tail wag */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="0 52 128; 28 52 128; 0 52 128"
                  dur="0.55s"
                  calcMode="spline"
                  keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                  repeatCount="indefinite"
                />
                <path
                  d="M52 132 C24 128, 16 96, 36 80 C42 76, 46 82, 41 87 C30 98, 34 118, 54 122 Z"
                  fill="#f8fafc"
                  stroke="#2b2126"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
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

              {/* Tilted joyful head */}
              <g transform="translate(26, -2) scale(1.03) rotate(-8 70 72)">
                <PuppyHead skin={skin} eyeMode="happy" filterId={filterId} />
              </g>
            </g>
          </g>
        </svg>
      )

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

          {/* Holographic Cyber-Shield + Deflected Spam Spark */}
          <g transform="translate(206, 94)">
            <circle r="38" fill="#38bdf8" opacity="0.14">
              <animate attributeName="r" values="32;42;32" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.24;0.08;0.24" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <path
              d="M0 -34 L28 -20 V2 C28 22 15 35 0 42 C-15 35 -28 22 -28 2 V-20 Z"
              fill="#0f3d7a"
              stroke="#38bdf8"
              strokeWidth="3.4"
            />
            <path
              d="M-10 3 L-2 11 L12 -7"
              fill="none"
              stroke="#FFD621"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="246" cy="52" r="4.5" fill="#fb7185">
            <animate attributeName="cx" values="254;228;254" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.15;1;0.15" dur="1.8s" repeatCount="indefinite" />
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
