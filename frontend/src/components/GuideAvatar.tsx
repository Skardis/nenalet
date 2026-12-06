import { useEffect, useId, useState } from "react"
import { GlossaryText } from "@/components/GlossaryText"
import { useEquippedAicekSkin, type AicekSkinId } from "@/lib/aicekSkins"

export type GuideMood =
  | "idle"
  | "pointing"
  | "thinking"
  | "happy"
  | "alert"
  | "hint"
  | "proud"
  | "sad"
  | "shock"
  | "laugh"
  | "cheer"

export type AicekActivity =
  | "idle"
  | "peeking"
  | "reading"
  | "whistling"
  | "alert_tip"
  | "stretching"

interface Props {
  mood?: GuideMood
  skin?: AicekSkinId
  activity?: AicekActivity
  speech?: string
  compact?: boolean
  className?: string
  isTalking?: boolean
  isFlying?: boolean
  animateFloat?: boolean
  typewriter?: boolean
  onTypingComplete?: () => void
  onAvatarClick?: () => void
}

function GradCapGraphic({ animated = true }: { animated?: boolean }) {
  return (
    <g>
      <path
        d="M48 31 H92 V41 C92 46, 48 46, 48 41 Z"
        fill="#2b303a"
        stroke="#2b2126"
        strokeWidth="2.6"
      />
      <polygon
        points="70,8 110,22 70,35 30,22"
        fill="#393f4b"
        stroke="#2b2126"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <g>
        {animated && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-3 68 22; 4 68 22; -3 68 22"
            dur="2.8s"
            calcMode="spline"
            keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
            repeatCount="indefinite"
          />
        )}
        <path
          d="M68 22 L40 28 L39 45"
          stroke="#f5c842"
          strokeWidth="2.8"
          fill="none"
          strokeLinecap="round"
        />
        <polygon
          points="39,44 35,53 43,53"
          fill="#f5c842"
          stroke="#2b2126"
          strokeWidth="1.6"
        />
      </g>
    </g>
  )
}

export function AicekSkinOverlay({ skin }: { skin: AicekSkinId }) {
  switch (skin) {
    case "default":
    case "snake":
      return null

    case "cap":
      return (
        <g>
          {/* Red baseball cap dome + blue brim */}
          <path
            d="M42 42 C42 16, 98 16, 98 42 Z"
            fill="#ef4444"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M70 20 C68 28, 68 35, 70 40"
            stroke="#b91c1c"
            strokeWidth="1.8"
            fill="none"
          />
          <circle cx="70" cy="18.5" r="3" fill="#dc2626" stroke="#2b2126" strokeWidth="2" />
          <path
            d="M41 40 Q70 31 101 41 Q82 48 41 44 Z"
            fill="#3b82f6"
            stroke="#2b2126"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </g>
      )

    case "headphones":
      return (
        <g>
          {/* Arch headband */}
          <path
            d="M23 58 C23 14, 117 14, 117 58"
            fill="none"
            stroke="#334155"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M23 58 C23 14, 117 14, 117 58"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Left & right padded earcups */}
          <rect x="13" y="47" width="14" height="30" rx="6" fill="#475569" stroke="#2b2126" strokeWidth="2.6" />
          <rect x="22" y="50" width="6" height="24" rx="3" fill="#1e293b" />
          <rect x="113" y="47" width="14" height="30" rx="6" fill="#475569" stroke="#2b2126" strokeWidth="2.6" />
          <rect x="112" y="50" width="6" height="24" rx="3" fill="#1e293b" />
        </g>
      )

    case "detective":
      return (
        <g>
          <path
            d="M44 37 L50 14 Q70 20 90 14 L96 37 Z"
            fill="#4b5563"
            stroke="#2b2126"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M45 31 Q70 35 95 31 L96 37 Q70 40 44 37 Z"
            fill="#1f2937"
            stroke="#2b2126"
            strokeWidth="2"
          />
          <ellipse
            cx="70"
            cy="37"
            rx="40"
            ry="7.5"
            fill="#374151"
            stroke="#2b2126"
            strokeWidth="2.6"
          />
        </g>
      )

    case "sunglasses":
      return (
        <g>
          <path
            d="M36 53 H104 L100 68 C99 74, 80 75, 74 63 C72 59, 68 59, 66 63 C60 75, 41 74, 40 68 Z"
            fill="#0f172a"
            stroke="#2b2126"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M44 57 L52 68 M49 57 L55 64 M80 57 L88 68" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          <line x1="33" y1="56" x2="39" y2="56" stroke="#2b2126" strokeWidth="3" strokeLinecap="round" />
          <line x1="101" y1="56" x2="107" y2="56" stroke="#2b2126" strokeWidth="3" strokeLinecap="round" />
        </g>
      )

    case "glasses3d":
      return (
        <g>
          <rect x="37" y="51" width="66" height="22" rx="4" fill="#f8fafc" stroke="#2b2126" strokeWidth="2.4" />
          <rect x="42" y="55" width="23" height="14" rx="2" fill="#ef4444" stroke="#2b2126" strokeWidth="1.8" />
          <rect x="75" y="55" width="23" height="14" rx="2" fill="#0ea5e9" stroke="#2b2126" strokeWidth="1.8" />
          <path d="M45 58 L50 66 M78 58 L83 66" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        </g>
      )

    case "hardhat":
      return (
        <g>
          <path
            d="M36 44 C36 16, 104 16, 104 44 Z"
            fill="#facc15"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="64" y="16" width="12" height="22" rx="4" fill="#eab308" stroke="#2b2126" strokeWidth="2.2" />
          <path
            d="M30 43 Q70 36 110 43 Q96 49 70 48 Q44 49 30 43 Z"
            fill="#fde047"
            stroke="#2b2126"
            strokeWidth="2.6"
          />
        </g>
      )

    case "mask":
      return (
        <g>
          <line x1="32" y1="77" x2="43" y2="80" stroke="#e2e8f0" strokeWidth="2.4" />
          <line x1="34" y1="93" x2="46" y2="95" stroke="#e2e8f0" strokeWidth="2.4" />
          <line x1="108" y1="77" x2="97" y2="80" stroke="#e2e8f0" strokeWidth="2.4" />
          <line x1="106" y1="93" x2="94" y2="95" stroke="#e2e8f0" strokeWidth="2.4" />
          <path
            d="M42 78 Q70 73 98 78 L96 99 Q70 107 44 99 Z"
            fill="#7dd3fc"
            stroke="#2b2126"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M47 85 Q70 88 93 85 M48 92 Q70 95 92 92" stroke="#0284c7" strokeWidth="1.6" fill="none" opacity="0.6" />
        </g>
      )

    case "chef":
      return (
        <g>
          {/* Tall puffy white chef hat */}
          <path
            d="M46 37 L44 25 C34 21, 37 2, 54 6 C59 -6, 81 -6, 86 6 C103 2, 106 21, 96 25 L94 37 Z"
            fill="#ffffff"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M46 31 Q70 35 94 31" stroke="#cbd5e1" strokeWidth="2" fill="none" />
          <path d="M58 14 V26 M70 11 V26 M82 14 V26" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )

    case "santa":
      return (
        <g>
          {/* Red curved cap + fluffy trim + pom-pom */}
          <path
            d="M41 39 C44 10, 82 2, 106 16 C100 18, 96 24, 98 39 Z"
            fill="#ef4444"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="109" cy="18" r="6.5" fill="#ffffff" stroke="#2b2126" strokeWidth="2.4" />
          <rect x="37" y="34" width="66" height="11" rx="5.5" fill="#ffffff" stroke="#2b2126" strokeWidth="2.6" />
        </g>
      )

    case "eyepatch":
      return (
        <g>
          {/* Dark bandana cap + strap + eye patch over left eye */}
          <path
            d="M36 46 C42 26, 98 26, 104 46 Q70 39 36 46 Z"
            fill="#334155"
            stroke="#2b2126"
            strokeWidth="2.6"
          />
          <line x1="39" y1="46" x2="96" y2="70" stroke="#1e293b" strokeWidth="2.6" />
          <ellipse cx="53" cy="61" rx="10" ry="8.5" fill="#0f172a" stroke="#2b2126" strokeWidth="2.4" />
        </g>
      )

    case "pirate":
      return (
        <g>
          <path
            d="M37 46 C40 22, 100 22, 103 46 Q70 39 37 46 Z"
            fill="#1e293b"
            stroke="#2b2126"
            strokeWidth="2.6"
          />
          {/* Side knot */}
          <path d="M101 39 L114 34 L111 45 Z" fill="#1e293b" stroke="#2b2126" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Mini skull */}
          <circle cx="70" cy="31" r="4.5" fill="#f8fafc" />
          <circle cx="68.5" cy="30.5" r="1" fill="#1e293b" />
          <circle cx="71.5" cy="30.5" r="1" fill="#1e293b" />
          <path d="M64 37 L76 34 M64 34 L76 37" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )

    case "laurel":
      return (
        <g stroke="#2b2126" strokeWidth="1.6" fill="#22c55e">
          <path d="M40 44 Q52 28 67 27" fill="none" stroke="#15803d" strokeWidth="2.2" />
          <ellipse cx="44" cy="37" rx="5.5" ry="2.8" transform="rotate(-35 44 37)" />
          <ellipse cx="52" cy="31" rx="5.5" ry="2.8" transform="rotate(-20 52 31)" />
          <ellipse cx="61" cy="27" rx="5.5" ry="2.8" transform="rotate(-8 61 27)" />
          <path d="M100 44 Q88 28 73 27" fill="none" stroke="#15803d" strokeWidth="2.2" />
          <ellipse cx="96" cy="37" rx="5.5" ry="2.8" transform="rotate(35 96 37)" />
          <ellipse cx="88" cy="31" rx="5.5" ry="2.8" transform="rotate(20 88 31)" />
          <ellipse cx="79" cy="27" rx="5.5" ry="2.8" transform="rotate(8 79 27)" />
        </g>
      )

    case "tophat":
      return (
        <g>
          <path
            d="M48 37 L51 -6 H89 L92 37 Z"
            fill="#1e293b"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="49" y="27" width="42" height="7" fill="#e2e8f0" stroke="#2b2126" strokeWidth="2" />
          <ellipse cx="70" cy="37" rx="34" ry="6.5" fill="#0f172a" stroke="#2b2126" strokeWidth="2.6" />
        </g>
      )

    case "grad":
      return <GradCapGraphic animated />

    case "hockey":
      return (
        <g fill="none" stroke="#334155" strokeLinecap="round">
          <path d="M40 44 C46 36, 94 36, 100 44 C104 62, 98 92, 70 100 C42 92, 36 62, 40 44 Z" stroke="#1e293b" strokeWidth="3.2" />
          <path d="M54 41 L52 96 M70 39 V100 M86 41 L88 96" strokeWidth="2.4" />
          <path d="M39 54 H101 M39 69 H101 M44 84 H96" strokeWidth="2.4" />
        </g>
      )

    case "tiara":
      return (
        <g>
          <path
            d="M44 39 L50 24 L60 32 L70 13 L80 32 L90 24 L96 39 Q70 34 44 39 Z"
            fill="#e2e8f0"
            stroke="#2b2126"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="24" r="3" fill="#38bdf8" stroke="#2b2126" strokeWidth="1.2" />
          <circle cx="53" cy="31" r="2" fill="#f472b6" />
          <circle cx="87" cy="31" r="2" fill="#f472b6" />
        </g>
      )

    case "knight":
      return (
        <g>
          {/* Red plume */}
          <path
            d="M66 10 C55 -8, 86 -18, 104 -4 C96 2, 92 6, 86 14 Z"
            fill="#ef4444"
            stroke="#2b2126"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Steel helm */}
          <path
            d="M34 52 C34 14, 106 14, 106 52 L102 62 Q70 52 38 62 Z"
            fill="#94a3b8"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M70 16 V54" stroke="#475569" strokeWidth="2.6" />
          <path d="M46 43 H94" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )

    case "crown":
      return (
        <g>
          <path
            d="M41 39 L44 13 L58 26 L70 7 L82 26 L96 13 L99 39 Z"
            fill="#facc15"
            stroke="#2b2126"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="26" r="3.4" fill="#ef4444" stroke="#2b2126" strokeWidth="1.3" />
          <circle cx="53" cy="30" r="2.6" fill="#3b82f6" stroke="#2b2126" strokeWidth="1.2" />
          <circle cx="87" cy="30" r="2.6" fill="#22c55e" stroke="#2b2126" strokeWidth="1.2" />
        </g>
      )
  }
}

/**
 * Animated Vector SVG Aiček Mascot - uses native SVG SMIL (<animate> / <animateTransform>)
 * with explicit user-space coordinates so WebKit / Safari / iPadOS renders silky-smooth 60/120fps
 * without transform-box CSS jitter.
 */
export function AicekSvg({
  mood = "idle",
  skin,
  activity = "idle",
  isTalking = false,
  isFlying = false,
  animateFloat = true,
  className = "w-full h-full",
}: {
  mood?: GuideMood
  skin?: AicekSkinId
  activity?: AicekActivity
  isTalking?: boolean
  isFlying?: boolean
  animateFloat?: boolean
  className?: string
}) {
  const uid = useId().replace(/:/g, "")
  const equippedSkin = useEquippedAicekSkin()
  const activeSkin: AicekSkinId = skin ?? equippedSkin

  const isReading = activity === "reading"
  const isWhistling = activity === "whistling"
  const isPeeking = activity === "peeking"
  const isAlertTip = activity === "alert_tip"
  const isStretching = activity === "stretching"

  const hasBulb = mood === "pointing" || mood === "hint" || isAlertTip
  const hasAnger = mood === "alert" || mood === "shock"
  const hasBlush = mood === "proud" || isWhistling
  const hideReadingGlasses =
    activeSkin === "sunglasses" || activeSkin === "glasses3d" || activeSkin === "hockey"

  const idHead = `${uid}-head`
  const idEar = `${uid}-ear`
  const idVisor = `${uid}-visor`
  const idSheen = `${uid}-sheen`
  const idCollar = `${uid}-collar`
  const idTag = `${uid}-tag`
  const idGlow = `${uid}-glow`

  const effectiveTalking = isTalking || isAlertTip

  return (
    <div
      className={`w-full h-full transition-transform duration-500 ease-out will-change-transform ${
        isFlying ? "-rotate-6 scale-105" : isStretching ? "-translate-y-0.5 scale-[1.03]" : "rotate-0 scale-100"
      }`}
    >
      <div className={`w-full h-full ${animateFloat ? "aicek-float" : ""}`}>
        <svg
          viewBox="-8 -20 156 164"
          className={className}
          shapeRendering="geometricPrecision"
          aria-label="Aiček"
        >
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
            <linearGradient id={idCollar} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4faeb5" />
              <stop offset="100%" stopColor="#2c737a" />
            </linearGradient>
            <linearGradient id={idTag} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe885" />
              <stop offset="55%" stopColor="#f5c842" />
              <stop offset="100%" stopColor="#c48f18" />
            </linearGradient>
            <filter id={idGlow} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.1" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g>
            {isWhistling && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-3 70 82; 3 70 82; -3 70 82"
                dur="1.5s"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
            )}

            {/* Optional Chef apron bib behind collar */}
            {activeSkin === "chef" && (
              <path
                d="M46 112 H94 L98 136 Q70 140 42 136 Z"
                fill="#ffffff"
                stroke="#2b2126"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            )}

            {/* Teal 3D Collar + Hanging Gold "Aiček" Tag */}
            <path
              d="M36 102 Q70 116 104 102 L100 114 Q70 126 40 114 Z"
              fill={`url(#${idCollar})`}
              stroke="#2b2126"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect
              x="67"
              y="109"
              width="6"
              height="10"
              rx="3"
              fill="#f5c842"
              stroke="#2b2126"
              strokeWidth="2"
            />
            <circle
              cx="70"
              cy="126"
              r="12"
              fill={`url(#${idTag})`}
              stroke="#2b2126"
              strokeWidth="2.8"
            />
            <path
              d="M62 119 A9 9 0 0 1 78 119"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <text
              x="70"
              y="129.5"
              textAnchor="middle"
              fontSize="8.2"
              fontWeight="800"
              fill="#2b2126"
              fontFamily="Montserrat, sans-serif"
            >
              Aiček
            </text>

            {/* Little green snake buddy peeking over right ear */}
            {activeSkin === "snake" && (
              <g>
                <path
                  d="M110 42 C110 22, 128 18, 126 32 C125 40, 114 42, 112 52"
                  fill="#4ade80"
                  stroke="#2b2126"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse cx="121" cy="24" rx="7.5" ry="6" fill="#22c55e" stroke="#2b2126" strokeWidth="2.4" />
                <circle cx="118.5" cy="22.5" r="1.4" fill="#0f172a" />
                <circle cx="123.5" cy="22.5" r="1.4" fill="#0f172a" />
                <path d="M126 27 L132 28 M130 27.5 L133 25" stroke="#ef4444" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            )}

            {/* Charcoal Floppy Ears with 3D gradient shading */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values={isStretching ? "0 37 40; -7 37 40; 0 37 40" : "0 37 40; -3.5 37 40; 0 37 40"}
                dur={isStretching ? "0.8s" : effectiveTalking ? "0.9s" : "3.2s"}
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
              <path
                d="M37 36 C20 40, 12 66, 17 85 C20 93, 29 90, 32 80 C34 71, 35 55, 38 44 Z"
                fill={`url(#${idEar})`}
                stroke="#2b2126"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M33 43 C23 48, 19 66, 21 79"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.16"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values={isStretching ? "0 103 40; 7 103 40; 0 103 40" : "0 103 40; 3.5 103 40; 0 103 40"}
                dur={isStretching ? "0.8s" : effectiveTalking ? "0.9s" : "3.2s"}
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
              <path
                d="M103 36 C120 40, 128 66, 123 85 C120 93, 111 90, 108 80 C106 71, 105 55, 102 44 Z"
                fill={`url(#${idEar})`}
                stroke="#2b2126"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M107 43 C117 48, 121 66, 119 79"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.14"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>

            {/* Proud / Happy Wiggle Lines */}
            {hasBlush && (
              <g stroke="#2b2126" strokeWidth="2.2" strokeLinecap="round" fill="none">
                <path d="M18 42 Q22 33 30 30" />
                <path d="M122 42 Q118 33 110 30" />
              </g>
            )}

            {/* Main White 3D Robot Head */}
            <path
              d="M32 62 C32 34, 108 34, 108 62 C110 88, 95 107, 70 107 C45 107, 30 88, 32 62 Z"
              fill={`url(#${idHead})`}
              stroke="#2b2126"
              strokeWidth="3.4"
            />
            {/* Top rim specular highlight */}
            <path
              d="M44 43 Q70 35 96 43"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Lower chin ambient occlusion */}
            <path
              d="M36 80 C44 99, 96 99, 104 80 C97 104, 43 104, 36 80 Z"
              fill="#cbd5e1"
              opacity="0.72"
            />

            {/* Dark Glass Visor with 3D sheen */}
            <path
              d="M38 56 C38 45, 55 43, 70 46 C85 43, 102 45, 102 56 L101 69 C101 77, 88 80, 77 77 C72 75, 68 75, 63 77 C52 80, 39 77, 39 69 Z"
              fill={`url(#${idVisor})`}
              stroke="#2b2126"
              strokeWidth="2.4"
            />
            <path
              d="M41 55 C45 46, 58 46, 70 48 C80 46, 94 46, 98 53 L83 75 C75 74, 65 74, 54 75 Z"
              fill={`url(#${idSheen})`}
            />

            {/* Yellow LED Eyes with glow filter & activity gaze */}
            <g filter={`url(#${idGlow})`}>
              {mood !== "thinking" && !isReading && !isWhistling && (
                <animate
                  attributeName="opacity"
                  values="1; 1; 0.15; 1"
                  keyTimes="0; 0.93; 0.965; 1"
                  dur="4.8s"
                  repeatCount="indefinite"
                />
              )}
              {isReading && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="-2.5 2; 2.5 2; -2.5 2"
                  dur="1.4s"
                  repeatCount="indefinite"
                />
              )}
              {isPeeking && !isReading && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 0; -4 0; 4 0; 0 0"
                  keyTimes="0; 0.3; 0.7; 1"
                  dur="3.6s"
                  repeatCount="indefinite"
                />
              )}
              {mood === "thinking" ? (
                <>
                  <circle
                    cx="53"
                    cy="62"
                    r="7.5"
                    fill="none"
                    stroke="#FFE033"
                    strokeWidth="3.4"
                    strokeDasharray="4 3"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 53 62"
                      to="360 53 62"
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx="87"
                    cy="62"
                    r="7.5"
                    fill="none"
                    stroke="#FFE033"
                    strokeWidth="3.4"
                    strokeDasharray="4 3"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 87 62"
                      to="360 87 62"
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </>
              ) : mood === "sad" ? (
                <>
                  <path
                    d="M46 58 Q53 60 59 56"
                    stroke="#FFE033"
                    strokeWidth="2.6"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <rect x="47" y="61" width="11" height="8" rx="1.5" fill="#FFE033" opacity="0.85" />
                  <path
                    d="M94 58 Q87 60 81 56"
                    stroke="#FFE033"
                    strokeWidth="2.6"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <rect x="82" y="61" width="11" height="8" rx="1.5" fill="#FFE033" opacity="0.85" />
                </>
              ) : mood === "alert" || mood === "shock" || mood === "laugh" ? (
                <>
                  <path
                    d="M47 57 L58 62 L47 67"
                    stroke="#FFE033"
                    strokeWidth="3.6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M93 57 L82 62 L93 67"
                    stroke="#FFE033"
                    strokeWidth="3.6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : mood === "proud" || isWhistling ? (
                <>
                  <path
                    d="M46 65 Q53 57 60 65"
                    stroke="#FFE033"
                    strokeWidth="4.2"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M80 65 Q87 57 94 65"
                    stroke="#FFE033"
                    strokeWidth="4.2"
                    fill="none"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M47 67 C47 57, 59 57, 59 67"
                    stroke="#FFE033"
                    strokeOpacity="0.28"
                    strokeWidth="7.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M81 67 C81 57, 93 57, 93 67"
                    stroke="#FFE033"
                    strokeOpacity="0.28"
                    strokeWidth="7.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M47 67 C47 57, 59 57, 59 67"
                    stroke="#FFE033"
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M81 67 C81 57, 93 57, 93 67"
                    stroke="#FFE033"
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                  />
                </>
              )}
            </g>

            {/* Temporary Reading Glasses overlay when Aiček reads */}
            {isReading && !hideReadingGlasses && (
              <g>
                <circle
                  cx="53"
                  cy="63"
                  r="10.5"
                  fill="#7F7FF0"
                  fillOpacity="0.14"
                  stroke="#FFD621"
                  strokeWidth="2.4"
                />
                <circle
                  cx="87"
                  cy="63"
                  r="10.5"
                  fill="#7F7FF0"
                  fillOpacity="0.14"
                  stroke="#FFD621"
                  strokeWidth="2.4"
                />
                <path d="M63.5 62 Q70 59.5 76.5 62" stroke="#FFD621" strokeWidth="2.4" fill="none" />
                <line x1="39" y1="60" x2="42.5" y2="62" stroke="#FFD621" strokeWidth="2" />
                <line x1="97.5" y1="62" x2="101" y2="60" stroke="#FFD621" strokeWidth="2" />
              </g>
            )}

            {/* Anger / Alert Symbol */}
            {hasAnger && (
              <g stroke="#e14949" strokeWidth="2.6" fill="none" strokeLinecap="round">
                <path d="M90 42 Q94 46 90 50" />
                <path d="M99 42 Q95 46 99 50" />
                <path d="M89 53 Q94 49 99 53" />
              </g>
            )}

            {/* Rosy Cheeks */}
            {hasBlush && (
              <>
                <ellipse cx="45" cy="83" rx="6.5" ry="3.5" fill="#fca5a5" opacity="0.85" />
                <ellipse cx="95" cy="83" rx="6.5" ry="3.5" fill="#fca5a5" opacity="0.85" />
              </>
            )}

            {/* Glossy 3D Nose & Bridge */}
            <ellipse cx="70" cy="80" rx="7.5" ry="5" fill="#181a20" />
            <ellipse cx="67.8" cy="78.3" rx="2.8" ry="1.3" fill="#ffffff" opacity="0.45" />
            <line x1="70" y1="84" x2="70" y2="89" stroke="#2b2126" strokeWidth="2.6" strokeLinecap="round" />

            {/* Mouth */}
            <g>
              {isWhistling ? (
                <circle
                  cx="74"
                  cy="93"
                  r="3.2"
                  fill="#8c2d38"
                  stroke="#2b2126"
                  strokeWidth="2.2"
                >
                  <animate attributeName="r" values="2.8;3.8;2.8" dur="0.9s" repeatCount="indefinite" />
                </circle>
              ) : mood === "sad" || mood === "alert" || mood === "thinking" ? (
                <path
                  d="M62 94 Q70 87 78 94"
                  stroke="#2b2126"
                  strokeWidth="2.6"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : mood === "shock" ? (
                <path
                  d="M62 96 Q70 83 78 96 Z"
                  fill="#8c2d38"
                  stroke="#2b2126"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
              ) : mood === "hint" || mood === "laugh" || mood === "cheer" ? (
                <path
                  d="M61 89 Q70 93 79 89 Q77 99 70 99 Q63 99 61 89 Z"
                  fill="#a63c48"
                  stroke="#2b2126"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M61 89 Q70 96 79 89"
                  stroke="#2b2126"
                  strokeWidth="2.6"
                  fill="none"
                  strokeLinecap="round"
                />
              )}

              {effectiveTalking && !isWhistling && (
                <ellipse
                  cx="70"
                  cy="92"
                  rx="6.8"
                  ry="1.6"
                  fill="#8c2d38"
                  stroke="#2b2126"
                  strokeWidth="2.2"
                >
                  <animate
                    attributeName="ry"
                    values="1.6; 5.3; 1.6"
                    dur="0.36s"
                    calcMode="spline"
                    keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"
                    repeatCount="indefinite"
                  />
                </ellipse>
              )}
            </g>

            {/* Equipped Unlockable Skin Accessories */}
            <AicekSkinOverlay skin={activeSkin} />

            {/* Handheld Open Cyber Handbook when Reading */}
            {isReading && (
              <g transform="translate(0, 2)">
                <path
                  d="M36 105 L70 112 L104 105 L108 130 L70 137 L32 130 Z"
                  fill="#3730a3"
                  stroke="#1e1b4b"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M40 107 L69 113 V133 L37 127 Z"
                  fill="#f8fafc"
                  stroke="#cbd5e1"
                  strokeWidth="1.2"
                />
                <path
                  d="M100 107 L71 113 V133 L103 127 Z"
                  fill="#f1f5f9"
                  stroke="#cbd5e1"
                  strokeWidth="1.2"
                />
                <line x1="70" y1="112" x2="70" y2="136" stroke="#6366f1" strokeWidth="2" />
                <g stroke="#64748b" strokeWidth="1.5" strokeLinecap="round">
                  <line x1="45" y1="114" x2="64" y2="117" />
                  <line x1="45" y1="120" x2="64" y2="123" />
                  <line x1="45" y1="126" x2="60" y2="128" />
                  <line x1="76" y1="117" x2="95" y2="114" />
                  <line x1="76" y1="123" x2="95" y2="120" />
                  <line x1="76" y1="128" x2="91" y2="126" />
                </g>
              </g>
            )}
          </g>

          {/* Animated Vector Musical Notes when Whistling (no emoji) */}
          {isWhistling && (
            <g>
              <g transform="translate(96, 86)">
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="92 88; 110 56; 116 40"
                  dur="2.2s"
                  repeatCount="indefinite"
                />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.75;1" dur="2.2s" repeatCount="indefinite" />
                <circle cx="0" cy="8" r="3.2" fill="#FFD621" />
                <path d="M2.6 8 V-2 L9 -4 V6" fill="none" stroke="#FFD621" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="6.5" cy="6" r="3.2" fill="#FFD621" />
              </g>
              <g transform="translate(106, 74)">
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="102 82; 124 44; 128 24"
                  dur="2.4s"
                  begin="0.9s"
                  repeatCount="indefinite"
                />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.75;1" dur="2.4s" begin="0.9s" repeatCount="indefinite" />
                <circle cx="0" cy="7" r="3" fill="#7F7FF0" />
                <path d="M2.4 7 V-3 L7 -1" fill="none" stroke="#7F7FF0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          )}

          {/* Glowing Lightbulb */}
          {hasBulb && (
            <g>
              <circle cx="118" cy="24" r="14" fill="#FFE033" opacity="0.22">
                <animate
                  attributeName="opacity"
                  values="0.16; 0.34; 0.16"
                  dur="2s"
                  repeatCount="indefinite"
                />
              </circle>
              <path
                d="M111 22 C111 15, 125 15, 125 22 C125 26, 122 28, 122 31 H114 C114 28, 111 26, 111 22 Z"
                fill="#FFE033"
                stroke="#2b2126"
                strokeWidth="2"
              />
              <rect
                x="115"
                y="31"
                width="6"
                height="4"
                rx="1"
                fill="#94a3b8"
                stroke="#2b2126"
                strokeWidth="1.6"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}

export function GuideAvatar({
  mood = "idle",
  skin,
  activity,
  speech,
  compact = false,
  className = "",
  isTalking,
  isFlying = false,
  animateFloat,
  typewriter = false,
  onTypingComplete,
  onAvatarClick,
}: Props) {
  const [typedLen, setTypedLen] = useState(0)

  useEffect(() => {
    if (!speech) {
      setTypedLen(0)
      return
    }
    if (!typewriter) {
      setTypedLen(speech.length)
      return
    }
    setTypedLen(0)
    let cur = 0
    const interval = window.setInterval(() => {
      cur += 2
      if (cur >= speech.length) {
        setTypedLen(speech.length)
        window.clearInterval(interval)
        onTypingComplete?.()
      } else {
        setTypedLen(cur)
      }
    }, 24)
    return () => window.clearInterval(interval)
  }, [speech, typewriter, onTypingComplete])

  const stillTyping = Boolean(typewriter && speech && typedLen < speech.length)
  const talkingNow = isTalking !== undefined ? isTalking : stillTyping
  const shownText = speech ? (typewriter ? speech.slice(0, typedLen) : speech) : ""
  // Keep compact boxed Aiček calm (no float against tight borders), unless caller explicitly opts in
  const shouldFloat = animateFloat !== undefined ? animateFloat : !compact

  const ringClass =
    mood === "alert" || mood === "shock" || mood === "sad"
      ? "border-[#FFD621]/70 bg-[#1c105f]"
      : "border-[#7F7FF0]/65 bg-[#100956]"

  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <div
        onClick={onAvatarClick}
        title={onAvatarClick ? "Klikni pro změnu skinu Aička" : undefined}
        className={`relative shrink-0 rounded-2xl border-2 p-1 shadow-lg ${ringClass} ${
          compact ? "size-12 sm:size-14" : "size-16 sm:size-20"
        } ${onAvatarClick ? "cursor-pointer hover:border-[#FFD621] transition" : ""}`}
      >
        <AicekSvg
          mood={mood}
          skin={skin}
          activity={activity}
          isTalking={talkingNow}
          isFlying={isFlying}
          animateFloat={shouldFloat}
        />
      </div>

      {speech && (
        <div
          onClick={() => {
            if (stillTyping) setTypedLen(speech.length)
          }}
          className={`relative flex-1 rounded-2xl rounded-tl-sm border border-[#7F7FF0]/45 bg-[#100956]/95 px-4 py-3 text-xs sm:text-sm text-[#EDEDFE] leading-relaxed shadow-lg ${
            stillTyping ? "cursor-pointer" : ""
          }`}
          title={stillTyping ? "Klikni pro zobrazení celého textu" : undefined}
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD621] mb-0.5">
            Aiček · Kyber-Průvodce
          </div>
          {stillTyping ? (
            <span>
              {shownText}
              <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#FFD621] animate-pulse align-middle" />
            </span>
          ) : (
            <GlossaryText text={speech} />
          )}
        </div>
      )}
    </div>
  )
}
