import { useEffect, useState } from "react"
import { resolveMediaUrl } from "@/lib/api"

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

interface Props {
  mood?: GuideMood
  speech?: string
  compact?: boolean
  className?: string
}

function resolveFrames(mood: GuideMood): [string, string] {
  switch (mood) {
    case "thinking":
      return ["aicek/thinking.png", "aicek/thinking.png"]
    case "pointing":
      return ["aicek/teacher.png", "aicek/hint.png"]
    case "hint":
      return ["aicek/hint.png", "aicek/teacher.png"]
    case "happy":
      return ["aicek/happy.png", "aicek/talk.png"]
    case "proud":
      return ["aicek/proud.png", "aicek/cheer.png"]
    case "alert":
      return ["aicek/alert.png", "aicek/shock.png"]
    case "shock":
      return ["aicek/shock.png", "aicek/alert.png"]
    case "sad":
      return ["aicek/sad.png", "aicek/sad.png"]
    case "idle":
    default:
      return ["aicek/happy.png", "aicek/talk.png"]
  }
}

/**
 * Final Aiček Mascot component using teammate's finalized artwork frames.
 * Animates gently between expression frames while speaking.
 */
export function GuideAvatar({
  mood = "idle",
  speech,
  compact = false,
  className = "",
}: Props) {
  const [frameIdx, setFrameIdx] = useState(0)
  const [primaryFrame, altFrame] = resolveFrames(mood)

  useEffect(() => {
    setFrameIdx(0)
    if (!speech || primaryFrame === altFrame) return
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev === 0 ? 1 : 0))
    }, 1150)
    return () => window.clearInterval(timer)
  }, [speech, primaryFrame, altFrame])

  const activeImg = frameIdx === 0 ? primaryFrame : altFrame

  const ringClass =
    mood === "alert" || mood === "shock" || mood === "sad"
      ? "border-[#FFD621]/70 bg-[#1c105f]"
      : "border-[#7F7FF0]/65 bg-[#100956]"

  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <div
        className={`relative shrink-0 rounded-2xl border-2 p-1 shadow-lg transition-transform duration-300 ${ringClass} ${
          mood === "pointing" || mood === "hint" ? "animate-[bounce_2.6s_ease-in-out_infinite]" : ""
        } ${compact ? "size-12" : "size-16 sm:size-20"}`}
      >
        <img
          src={resolveMediaUrl(activeImg)}
          alt="Aiček"
          className="w-full h-full object-contain select-none"
        />
      </div>

      {speech && (
        <div className="relative flex-1 rounded-2xl rounded-tl-sm border border-[#7F7FF0]/45 bg-[#100956]/90 px-4 py-3 text-xs sm:text-sm text-[#EDEDFE] leading-relaxed shadow-lg">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD621] mb-0.5">
            Aiček · Kyber-Průvodce
          </div>
          {speech}
        </div>
      )}
    </div>
  )
}
