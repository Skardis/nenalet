import { Calendar, MapPin, X, Activity } from "lucide-react"
import { getPlatformMeta, PlatformLogo } from "@/components/PlatformLogos"
import type { ParodyPlatform, ProfileCard } from "@/lib/api"

interface Props {
  platform: ParodyPlatform
  profile: ProfileCard
  open: boolean
  onClose: () => void
}

const BANNER_STYLE: Record<string, string> = {
  facebazar: "from-[#1877F2] to-sky-700",
  vintex: "from-[#007782] to-teal-700",
  diecord: "from-[#5865F2] to-indigo-800",
  instakram: "from-amber-500 via-pink-600 to-purple-700",
  stream: "from-[#171a21] to-[#2a475e]",
  whatzapp: "from-emerald-600 to-teal-800",
  banka: "from-sky-800 to-indigo-950",
}

export function ProfileInspectorModal({ platform, profile, open, onClose }: Props) {
  if (!open) return null
  const meta = getPlatformMeta(platform)
  const bannerGrad = BANNER_STYLE[platform] || "from-indigo-700 to-purple-900"

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Platform Banner */}
        <div className={`h-24 bg-gradient-to-r ${bannerGrad} relative p-4 flex justify-between items-start`}>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white">
            <PlatformLogo platform={platform} className="size-4 rounded" />
            Profil na {meta.name}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Avatar + Name (cleanly layered without banner overlap) */}
        <div className="px-5 pb-5 space-y-4">
          <div className="flex items-end gap-3.5">
            <div
              className={`relative z-10 -mt-10 size-20 rounded-2xl bg-card border-4 border-card shadow-xl flex items-center justify-center text-4xl shrink-0 ${
                platform === "instakram" ? "ring-2 ring-pink-500" : ""
              }`}
            >
              {profile.avatar}
            </div>
            <div className="pt-2.5 min-w-0 flex-1">
              <h3 className="text-lg font-extrabold text-foreground truncate leading-tight">
                {profile.display_name}
              </h3>
              <div className="text-xs text-muted-foreground truncate mt-0.5">{profile.handle}</div>
            </div>
          </div>

          {/* Bio */}
          <div className="rounded-xl bg-secondary/40 border border-border p-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
            {profile.bio}
          </div>

          {/* Stats Grid */}
          {profile.stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {profile.stats.map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-xl bg-background/60 border border-border/80 p-2.5 text-center"
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {label}
                  </div>
                  <div className="text-xs font-bold text-foreground mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Details */}
          <div className="space-y-2 text-xs text-muted-foreground pt-1 border-t border-border/60">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-sky-400 shrink-0" />
              <span>{profile.joined_date}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-emerald-400 shrink-0" />
              <span>{profile.location}</span>
            </div>
            <div className="flex items-start gap-2">
              <Activity className="size-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{profile.recent_activity}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
