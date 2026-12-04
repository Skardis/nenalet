import { useEffect, useState } from "react"
import { GlossaryText } from "@/components/GlossaryText"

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

interface Props {
  mood?: GuideMood
  speech?: string
  compact?: boolean
  className?: string
  isTalking?: boolean
  isFlying?: boolean
  animateFloat?: boolean
  typewriter?: boolean
  onTypingComplete?: () => void
}

/**
 * Animated Vector SVG Aiček Mascot — uses native SVG SMIL (<animate> / <animateTransform>)
 * with explicit user-space coordinates so WebKit / Safari / iPadOS renders silky-smooth 60/120fps
 * without transform-box CSS jitter.
 */
export function AicekSvg({
  mood = "idle",
  isTalking = false,
  isFlying = false,
  animateFloat = true,
  className = "w-full h-full",
}: {
  mood?: GuideMood
  isTalking?: boolean
  isFlying?: boolean
  animateFloat?: boolean
  className?: string
}) {
  const hasCap = mood === "pointing" || mood === "hint"
  const hasBulb = mood === "pointing" || mood === "hint"
  const hasAnger = mood === "alert" || mood === "shock"
  const hasBlush = mood === "proud"

  return (
    <div
      className={`w-full h-full transition-transform duration-500 ease-out will-change-transform ${
        isFlying ? "-rotate-6 scale-105" : "rotate-0 scale-100"
      }`}
    >
      <div className={`w-full h-full ${animateFloat ? "aicek-float" : ""}`}>
        <svg
          viewBox="0 0 140 140"
          className={className}
          shapeRendering="geometricPrecision"
          aria-label="Aiček"
        >
          <defs>
            <linearGradient id="aicekTagGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe478" />
              <stop offset="55%" stopColor="#f5c842" />
              <stop offset="100%" stopColor="#c7951e" />
            </linearGradient>
          </defs>

          {/* Teal Collar + Hanging Gold "Aiček" Tag */}
          <path
            d="M36 102 Q70 116 104 102 L100 114 Q70 126 40 114 Z"
            fill="#3c8d94"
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
            fill="url(#aicekTagGold)"
            stroke="#2b2126"
            strokeWidth="2.8"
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

          {/* Charcoal Floppy Ears — native SVG SMIL rotation around exact ear roots */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 37 40; -3.5 37 40; 0 37 40"
              dur={isTalking ? "0.9s" : "3.2s"}
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />
            <path
              d="M37 36 C20 40, 12 66, 17 85 C20 93, 29 90, 32 80 C34 71, 35 55, 38 44 Z"
              fill="#4f5256"
              stroke="#2b2126"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 103 40; 3.5 103 40; 0 103 40"
              dur={isTalking ? "0.9s" : "3.2s"}
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              repeatCount="indefinite"
            />
            <path
              d="M103 36 C120 40, 128 66, 123 85 C120 93, 111 90, 108 80 C106 71, 105 55, 102 44 Z"
              fill="#4f5256"
              stroke="#2b2126"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>

          {/* Proud Wiggle Lines */}
          {hasBlush && (
            <g stroke="#2b2126" strokeWidth="2.2" strokeLinecap="round" fill="none">
              <path d="M18 42 Q22 33 30 30" />
              <path d="M122 42 Q118 33 110 30" />
            </g>
          )}

          {/* Main White Head */}
          <path
            d="M32 62 C32 34, 108 34, 108 62 C110 88, 95 107, 70 107 C45 107, 30 88, 32 62 Z"
            fill="#f8fafc"
            stroke="#2b2126"
            strokeWidth="3.4"
          />
          <path
            d="M36 78 C42 98, 98 98, 104 78 C98 102, 42 102, 36 78 Z"
            fill="#e2e8f0"
            opacity="0.7"
          />

          {/* Dark Visor */}
          <path
            d="M38 56 C38 45, 55 43, 70 46 C85 43, 102 45, 102 56 L101 69 C101 77, 88 80, 77 77 C72 75, 68 75, 63 77 C52 80, 39 77, 39 69 Z"
            fill="#15181c"
            stroke="#2b2126"
            strokeWidth="2.4"
          />

          {/* Yellow LED Eyes with smooth native SVG blink */}
          <g>
            {mood !== "thinking" && (
              <animate
                attributeName="opacity"
                values="1; 1; 0.15; 1"
                keyTimes="0; 0.93; 0.965; 1"
                dur="4.8s"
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
            ) : mood === "proud" ? (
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

          {/* Anger / Alert Symbol */}
          {hasAnger && (
            <g stroke="#e14949" strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M90 42 Q94 46 90 50" />
              <path d="M99 42 Q95 46 99 50" />
              <path d="M89 53 Q94 49 99 53" />
            </g>
          )}

          {/* Rosy Cheeks when Proud */}
          {hasBlush && (
            <>
              <ellipse cx="45" cy="83" rx="6.5" ry="3.5" fill="#fca5a5" opacity="0.85" />
              <ellipse cx="95" cy="83" rx="6.5" ry="3.5" fill="#fca5a5" opacity="0.85" />
            </>
          )}

          {/* Glossy Nose & Bridge */}
          <ellipse cx="70" cy="80" rx="7.5" ry="5" fill="#1b181c" />
          <ellipse cx="68" cy="78.5" rx="2.6" ry="1.2" fill="#ffffff" opacity="0.35" />
          <line x1="70" y1="84" x2="70" y2="89" stroke="#2b2126" strokeWidth="2.6" strokeLinecap="round" />

          {/* Mouth — Smooth native SVG attribute animation on ry when talking */}
          <g>
            {mood === "sad" || mood === "alert" || mood === "thinking" ? (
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

            {isTalking && (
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

          {/* Graduation Cap */}
          {hasCap && (
            <g>
              <path
                d="M48 31 H92 V41 C92 46, 48 46, 48 41 Z"
                fill="#23252a"
                stroke="#2b2126"
                strokeWidth="2.6"
              />
              <polygon
                points="70,12 106,24 70,34 34,24"
                fill="#2d3036"
                stroke="#2b2126"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="-3 68 23; 4 68 23; -3 68 23"
                  dur="2.8s"
                  calcMode="spline"
                  keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                  repeatCount="indefinite"
                />
                <path
                  d="M68 23 L42 29 L41 44"
                  stroke="#f5c842"
                  strokeWidth="2.8"
                  fill="none"
                  strokeLinecap="round"
                />
                <polygon
                  points="41,43 37,51 45,51"
                  fill="#f5c842"
                  stroke="#2b2126"
                  strokeWidth="1.6"
                />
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
  speech,
  compact = false,
  className = "",
  isTalking,
  isFlying = false,
  animateFloat,
  typewriter = false,
  onTypingComplete,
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
        className={`relative shrink-0 rounded-2xl border-2 p-1 shadow-lg ${ringClass} ${
          compact ? "size-12 sm:size-14" : "size-16 sm:size-20"
        }`}
      >
        <AicekSvg
          mood={mood}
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
