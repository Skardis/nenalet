import { useState } from "react"
import { AicekSvg } from "@/components/GuideAvatar"
import { resolveMediaUrl, type CmsDecoration } from "@/lib/api"

export const BUILTIN_SCENE_PRESETS = [
  { id: "ball", label: "Hraje si s míčkem ⚽" },
  { id: "sleep", label: "Spinká na polštáři 😴" },
  { id: "book", label: "Čte příručku 📖" },
  { id: "detective", label: "Detektiv s lupou 🔍" },
  { id: "shield", label: "Štít proti spoofingu 🛡️" },
] as const

interface Props {
  decoration: CmsDecoration
  interactive?: boolean
  className?: string
}

function BuiltinVectorScene({ presetId }: { presetId: string }) {
  switch (presetId) {
    case "ball":
      return (
        <div className="relative w-full aspect-[4/3] select-none">
          {/* Playful stage SVG: bouncing striped ball + ground shadow + sparkles */}
          <svg viewBox="0 0 180 135" className="w-full h-full overflow-visible">
            <ellipse cx="64" cy="118" rx="34" ry="8" fill="#030021" opacity="0.45" />
            {/* Shadow under bouncing ball */}
            <ellipse cx="134" cy="118" rx="14" ry="4.5" fill="#030021" opacity="0.55">
              <animate
                attributeName="rx"
                values="15;8;15"
                dur="1.45s"
                calcMode="spline"
                keySplines="0.4 0 0.6 1; 0.4 0 0.6 1"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0.55;0.22;0.55"
                dur="1.45s"
                repeatCount="indefinite"
              />
            </ellipse>

            {/* Twinkling stars */}
            <path d="M22 24 L25 31 L32 34 L25 37 L22 44 L19 37 L12 34 L19 31 Z" fill="#FFD621">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" repeatCount="indefinite" />
            </path>
            <circle cx="156" cy="28" r="3" fill="#7F7FF0">
              <animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.8s" repeatCount="indefinite" />
            </circle>

            {/* Bouncing Soccer / Cyber Ball */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 -46; 0 0"
                dur="1.45s"
                calcMode="spline"
                keySplines="0.25 0.65 0.35 1; 0.65 0 0.8 0.45"
                repeatCount="indefinite"
              />
              <g transform="translate(134, 100)">
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  additive="sum"
                  values="0 0 0; 360 0 0"
                  dur="2.9s"
                  repeatCount="indefinite"
                />
                <circle r="17" fill="#FFD621" stroke="#070042" strokeWidth="2.5" />
                <path
                  d="M-12 -5 Q0 4 12 -5 M-11 7 Q0 -1 11 7"
                  fill="none"
                  stroke="#5454cc"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <polygon points="0,-7 6,-2 4,5 -4,5 -6,-2" fill="#070042" opacity="0.82" />
                <circle cx="-5" cy="-7" r="3" fill="#ffffff" opacity="0.55" />
              </g>
            </g>
          </svg>

          {/* Aiček wearing active skin bobbing next to ball */}
          <div className="absolute left-1 bottom-2 w-[62%] pointer-events-none">
            <AicekSvg mood="happy" animateFloat className="w-full h-auto" />
          </div>
        </div>
      )

    case "sleep":
      return (
        <div className="relative w-full aspect-[4/3] select-none">
          <svg viewBox="0 0 180 135" className="w-full h-full overflow-visible">
            {/* Cozy moon cushion */}
            <ellipse cx="86" cy="116" rx="54" ry="12" fill="#19126a" stroke="#7F7FF0" strokeWidth="2.2" />
            <ellipse cx="86" cy="113" rx="44" ry="7" fill="#2c2496" opacity="0.7" />
            <circle cx="24" cy="36" r="2.2" fill="#FFD621" opacity="0.7" />
            <circle cx="152" cy="82" r="2" fill="#EDEDFE" opacity="0.6" />

            {/* Floating animated Zzz */}
            <text x="116" y="54" fontSize="14" fontWeight="900" fill="#FFD621">
              z
              <animate attributeName="y" values="56;32" dur="2.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="2.6s" repeatCount="indefinite" />
            </text>
            <text x="130" y="44" fontSize="17" fontWeight="900" fill="#9d9df8">
              Z
              <animate attributeName="y" values="46;18" dur="2.6s" begin="0.75s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="2.6s" begin="0.75s" repeatCount="indefinite" />
            </text>
            <text x="145" y="34" fontSize="20" fontWeight="900" fill="#FFD621">
              Z
              <animate attributeName="y" values="36;6" dur="2.6s" begin="1.45s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="2.6s" begin="1.45s" repeatCount="indefinite" />
            </text>
          </svg>

          {/* Calm breathing Aiček */}
          <div className="absolute left-[14%] bottom-4 w-[62%] pointer-events-none">
            <div className="animate-[pulse_3.4s_ease-in-out_infinite]">
              <AicekSvg mood="idle" animateFloat={false} className="w-full h-auto" />
            </div>
            {/* Cute closed sleepy eyelids overlay */}
            <svg viewBox="0 0 140 135" className="absolute inset-0 w-full h-full pointer-events-none">
              <ellipse cx="52" cy="64" rx="11" ry="8" fill="#171923" />
              <ellipse cx="88" cy="64" rx="11" ry="8" fill="#171923" />
              <path d="M44 65 Q52 70 60 65" fill="none" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M80 65 Q88 70 96 65" fill="none" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      )

    case "book":
      return (
        <div className="relative w-full aspect-[4/3] select-none">
          {/* Aiček peeking behind open book */}
          <div className="absolute left-[16%] top-0 w-[64%] pointer-events-none">
            <AicekSvg mood="thinking" animateFloat className="w-full h-auto" />
          </div>

          {/* Open animated cyber handbook foreground */}
          <svg viewBox="0 0 180 135" className="relative z-10 w-full h-full overflow-visible pointer-events-none">
            {/* Sparkle */}
            <path d="M148 22 L151 28 L157 31 L151 34 L148 40 L145 34 L139 31 L145 28 Z" fill="#FFD621">
              <animate attributeName="opacity" values="0.25;1;0.25" dur="2s" repeatCount="indefinite" />
            </path>
            <g transform="translate(26, 78)">
              {/* Cover */}
              <path d="M0 10 L62 2 L128 10 L122 48 L62 42 L6 48 Z" fill="#3730a3" stroke="#070042" strokeWidth="2.5" />
              {/* Left & Right static pages */}
              <path d="M6 8 Q34 2 62 8 V41 Q34 36 8 42 Z" fill="#EDEDFE" stroke="#6366f1" strokeWidth="1.6" />
              <path d="M62 8 Q92 2 122 8 L120 42 Q92 36 62 41 Z" fill="#ffffff" stroke="#6366f1" strokeWidth="1.6" />
              {/* Text lines */}
              <path d="M16 17 H50 M16 24 H48 M16 31 H42" stroke="#7F7FF0" strokeWidth="2" strokeLinecap="round" />
              <path d="M74 17 H108 M74 24 H104 M74 31 H96" stroke="#7F7FF0" strokeWidth="2" strokeLinecap="round" />
              {/* Flipping page animation */}
              <path d="M62 8 Q92 2 118 8 L116 40 Q92 35 62 41 Z" fill="#FFD621" opacity="0.28">
                <animate
                  attributeName="d"
                  values="M62 8 Q92 2 118 8 L116 40 Q92 35 62 41 Z; M62 8 Q60 -6 56 6 L58 38 Q60 30 62 41 Z; M62 8 Q34 2 10 8 L12 40 Q34 35 62 41 Z; M62 8 Q92 2 118 8 L116 40 Q92 35 62 41 Z"
                  dur="3.6s"
                  repeatCount="indefinite"
                />
                <animate attributeName="opacity" values="0;0.5;0.5;0" dur="3.6s" repeatCount="indefinite" />
              </path>
            </g>
          </svg>
        </div>
      )

    case "detective":
      return (
        <div className="relative w-full aspect-[4/3] select-none">
          <div className="absolute left-1 bottom-2 w-[60%] pointer-events-none">
            <AicekSvg mood="pointing" animateFloat className="w-full h-auto" />
          </div>
          <svg viewBox="0 0 180 135" className="relative z-10 w-full h-full overflow-visible pointer-events-none">
            {/* Digital footprints / clue trail */}
            <circle cx="110" cy="108" r="4" fill="#7F7FF0" opacity="0.65" />
            <circle cx="126" cy="96" r="4" fill="#7F7FF0" opacity="0.8" />
            <circle cx="144" cy="104" r="4" fill="#FFD621" opacity="0.85" />
            {/* Sweeping magnifying glass */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 18 -10; -8 6; 0 0"
                dur="3.2s"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
                repeatCount="indefinite"
              />
              <g transform="translate(122, 62) rotate(-25)">
                <rect x="-3" y="18" width="7" height="22" rx="3.5" fill="#FFD621" stroke="#070042" strokeWidth="2.2" />
                <circle cx="0" cy="0" r="19" fill="#38bdf8" fillOpacity="0.22" stroke="#FFD621" strokeWidth="4" />
                <path d="M-9 -8 Q-3 -13 5 -9" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>
      )

    default:
      // "shield"
      return (
        <div className="relative w-full aspect-[4/3] select-none">
          <div className="absolute left-1 bottom-2 w-[60%] pointer-events-none">
            <AicekSvg mood="proud" animateFloat className="w-full h-auto" />
          </div>
          <svg viewBox="0 0 180 135" className="relative z-10 w-full h-full overflow-visible pointer-events-none">
            {/* Holographic pulsing cyber-shield */}
            <g transform="translate(132, 74)">
              <circle r="32" fill="#38bdf8" opacity="0.14">
                <animate attributeName="r" values="26;35;26" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.22;0.08;0.22" dur="2.4s" repeatCount="indefinite" />
              </circle>
              <path
                d="M0 -28 L24 -17 V2 C24 18 13 29 0 34 C-13 29 -24 18 -24 2 V-17 Z"
                fill="#0f3d7a"
                stroke="#38bdf8"
                strokeWidth="3"
              />
              <path
                d="M-8 2 L-2 8 L10 -6"
                fill="none"
                stroke="#FFD621"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            {/* Bouncing blocked red spam spark */}
            <circle cx="164" cy="36" r="4" fill="#fb7185">
              <animate attributeName="cx" values="168;148;168" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>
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
          className={`absolute -top-8 z-30 max-w-[190px] rounded-xl border border-[#FFD621]/70 bg-[#070042]/95 px-2.5 py-1 text-[11px] font-bold text-[#EDEDFE] shadow-xl pointer-events-none whitespace-normal break-words ${
            decoration.side === "left" ? "left-0" : "right-0"
          }`}
        >
          {decoration.caption}
        </div>
      )}

      <div
        className={`transition-transform duration-300 ${
          popping ? "scale-110 -translate-y-1.5" : "group-hover:scale-105"
        }`}
      >
        {decoration.scene_kind === "custom" && decoration.custom_url ? (
          <img
            src={resolveMediaUrl(decoration.custom_url)}
            alt={decoration.title}
            className="w-full h-auto max-h-48 object-contain pointer-events-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <BuiltinVectorScene presetId={decoration.preset_id} />
        )}
      </div>
    </div>
  )
}
