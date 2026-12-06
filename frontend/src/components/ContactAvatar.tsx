import { Landmark } from "lucide-react"
import { resolveContactAvatarUrl } from "@/lib/contactAvatars"
import type { ParodyPlatform } from "@/lib/api"

interface Props {
  platform: ParodyPlatform
  displayName: string
  handle?: string
  className?: string
  iconClassName?: string
  showIgRing?: boolean
}

export function ContactAvatar({
  platform,
  displayName,
  handle,
  className = "size-9",
  iconClassName = "size-4",
  showIgRing = false,
}: Props) {
  const url = resolveContactAvatarUrl(platform, displayName, handle)
  const isSquare = platform === "stream"
  const shapeClass = isSquare ? "rounded-lg" : "rounded-full"

  const inner = url ? (
    <img
      src={url}
      alt={displayName}
      className={`w-full h-full object-cover ${shapeClass}`}
    />
  ) : (
    <div
      className={`w-full h-full ${shapeClass} bg-[#0f3d7a] border border-sky-400/50 flex items-center justify-center text-sky-200`}
    >
      <Landmark className={iconClassName} />
    </div>
  )

  if (showIgRing && platform === "instakram") {
    return (
      <div
        className={`${className} rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 shrink-0`}
      >
        <div className="w-full h-full rounded-full bg-black p-[1.5px] overflow-hidden">
          {inner}
        </div>
      </div>
    )
  }

  return (
    <div className={`${className} ${shapeClass} overflow-hidden shrink-0`}>
      {inner}
    </div>
  )
}
