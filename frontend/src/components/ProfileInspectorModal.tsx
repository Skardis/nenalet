import { Activity, Calendar, MapPin, ShieldCheck, X } from "lucide-react"
import { ContactAvatar } from "@/components/ContactAvatar"
import { getPlatformMeta, PlatformLogo } from "@/components/PlatformLogos"
import type { ParodyPlatform, ProfileCard } from "@/lib/api"

interface Props {
  platform: ParodyPlatform
  profile: ProfileCard
  open: boolean
  onClose: () => void
}

export function ProfileInspectorModal({ platform, profile, open, onClose }: Props) {
  if (!open) return null
  const meta = getPlatformMeta(platform)

  const renderBody = () => {
    if (platform === "facebazar") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white text-[#050505] shadow-2xl overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#1877F2] to-[#0c5dc7] p-4 flex justify-between items-start">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-black/30 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white">
              <PlatformLogo platform={platform} className="size-4 rounded" />
              Marketplace · {meta.name}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="px-5 pb-5 space-y-4">
            <div className="flex items-end gap-3.5">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                className="relative z-10 -mt-10 size-20 ring-4 ring-white shadow-lg"
              />
              <div className="pt-2.5 min-w-0 flex-1">
                <h3 className="text-lg font-extrabold text-[#050505] truncate leading-tight">
                  {profile.display_name}
                </h3>
                <div className="text-xs text-[#65676b] truncate mt-0.5">{profile.handle}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#f0f2f5] border border-slate-200/80 p-3 text-xs sm:text-sm text-[#050505] leading-relaxed">
              {profile.bio}
            </div>

            {profile.stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {profile.stats.map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[#f0f2f5] border border-slate-200/80 p-2.5 text-center"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-[#65676b] font-semibold">
                      {label}
                    </div>
                    <div className="text-xs font-extrabold text-[#050505] mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 text-xs text-[#65676b] pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-[#1877F2] shrink-0" />
                <span>{profile.joined_date}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-emerald-600 shrink-0" />
                <span>{profile.location}</span>
              </div>
              <div className="flex items-start gap-2">
                <Activity className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{profile.recent_activity}</span>
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (platform === "vintex") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
          <div className="h-20 bg-[#eaf5f6] border-b border-[#007782]/20 p-4 flex justify-between items-start">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#007782] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              <PlatformLogo platform={platform} className="size-4 rounded" />
              Člen na {meta.name}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-white/80 border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="px-5 pb-5 space-y-4">
            <div className="flex items-end gap-3.5">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                className="relative z-10 -mt-9 size-20 ring-4 ring-white shadow-md"
              />
              <div className="pt-2.5 min-w-0 flex-1">
                <h3 className="text-lg font-extrabold text-slate-900 truncate leading-tight flex items-center gap-1.5">
                  <span className="truncate">{profile.display_name}</span>
                  <ShieldCheck className="size-4 text-[#007782] shrink-0" />
                </h3>
                <div className="text-xs text-slate-500 truncate mt-0.5">{profile.handle}</div>
              </div>
            </div>

            {profile.stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {profile.stats.map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[#f5f8f8] border border-slate-200/80 p-2.5 text-center"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                      {label}
                    </div>
                    <div className="text-xs font-extrabold text-[#007782] mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-[#f5f8f8] border border-slate-200/80 p-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
              {profile.bio}
            </div>

            <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-[#007782] shrink-0" />
                <span>{profile.joined_date}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-emerald-600 shrink-0" />
                <span>{profile.location}</span>
              </div>
              <div className="flex items-start gap-2">
                <Activity className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{profile.recent_activity}</span>
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (platform === "diecord") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-[#1e1f22] bg-[#232428] text-slate-100 shadow-2xl overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#5865F2] to-[#4752c4] p-4 flex justify-between items-start">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white">
              <PlatformLogo platform={platform} className="size-4 rounded" />
              {meta.name} profil
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="px-4 pb-4 space-y-3">
            <div className="relative z-10 -mt-10 w-fit">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                className="size-20 ring-[6px] ring-[#232428] shadow-xl"
              />
              <span className="absolute bottom-0.5 right-0.5 size-5 rounded-full bg-emerald-500 ring-4 ring-[#232428]" />
            </div>

            <div className="rounded-xl bg-[#111214] border border-white/5 p-3.5 space-y-3">
              <div>
                <h3 className="text-lg font-extrabold text-white truncate leading-tight">
                  {profile.display_name}
                </h3>
                <div className="text-xs text-slate-400 truncate">{profile.handle}</div>
              </div>

              <div className="h-px bg-white/10" />

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                  O mně
                </div>
                <p className="text-xs text-slate-200 leading-relaxed m-0">{profile.bio}</p>
              </div>

              {profile.stats.length > 0 && (
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                    Statistiky
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {profile.stats.map(([label, val]) => (
                      <div
                        key={label}
                        className="rounded-lg bg-[#232428] border border-white/5 p-2 text-center"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          {label}
                        </div>
                        <div className="text-xs font-bold text-white mt-0.5">{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <Calendar className="size-3.5 text-[#818cf8] shrink-0" />
                  <span>{profile.joined_date}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="size-3.5 text-emerald-400 shrink-0" />
                  <span>{profile.location}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Activity className="size-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{profile.recent_activity}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (platform === "instakram") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0a0a0c] text-white shadow-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <PlatformLogo platform={platform} className="size-5 rounded-md" />
              <span className="truncate">{profile.handle}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center gap-4">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                showIgRing
                className="size-20 shrink-0"
              />
              <div className="grid grid-cols-3 gap-2 flex-1 text-center">
                {profile.stats.slice(0, 3).map(([label, val]) => (
                  <div key={label}>
                    <div className="text-sm font-extrabold text-white">{val}</div>
                    <div className="text-[10px] text-slate-400 truncate">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-white">{profile.display_name}</h3>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed m-0">{profile.bio}</p>
            </div>

            <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-white/10 rounded-xl bg-white/[0.04] p-3">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-pink-400 shrink-0" />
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
      )
    }

    if (platform === "stream") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-[#66c0f4]/35 bg-[#1b2838] text-[#c7d5e0] shadow-2xl overflow-hidden">
          <div className="bg-[#171a21] px-4 py-3 border-b border-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[#66c0f4]">
              <PlatformLogo platform={platform} className="size-5 rounded-md" />
              <span>Profil hráče · {meta.name}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                className="size-20 border-2 border-[#66c0f4] shadow-lg"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-extrabold text-white truncate">
                  {profile.display_name}
                </h3>
                <div className="text-xs text-[#66c0f4] truncate mt-0.5">{profile.handle}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#16202d] border border-white/10 p-3 text-xs sm:text-sm text-[#c7d5e0] leading-relaxed">
              {profile.bio}
            </div>

            {profile.stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {profile.stats.map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[#16202d] border border-[#66c0f4]/20 p-2.5 text-center"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      {label}
                    </div>
                    <div className="text-xs font-bold text-white mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-[#66c0f4] shrink-0" />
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
      )
    }

    if (platform === "whatzapp") {
      return (
        <div className="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-[#0b141a] text-slate-100 shadow-2xl overflow-hidden">
          <div className="bg-[#202c33] px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <PlatformLogo platform={platform} className="size-5 rounded-md" />
              <span>Informace o kontaktu</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít profil"
              className="size-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="text-center space-y-2">
              <ContactAvatar
                platform={platform}
                displayName={profile.display_name}
                handle={profile.handle}
                className="size-24 mx-auto ring-2 ring-emerald-500/40 shadow-xl"
              />
              <div>
                <h3 className="text-lg font-extrabold text-white">{profile.display_name}</h3>
                <div className="text-xs text-emerald-300 mt-0.5">{profile.handle}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#202c33] p-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold mb-1">
                Info
              </div>
              {profile.bio}
            </div>

            {profile.stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {profile.stats.map(([label, val]) => (
                  <div key={label} className="rounded-xl bg-[#202c33] p-2.5 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      {label}
                    </div>
                    <div className="text-xs font-bold text-white mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-[#202c33] p-3 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-emerald-400 shrink-0" />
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
      )
    }

    // Banka / custom fallback
    return (
      <div className="w-full max-w-md rounded-2xl border border-sky-400/35 bg-[#0b1628] text-slate-100 shadow-2xl overflow-hidden">
        <div className="bg-[#0e2340] px-4 py-3 border-b border-sky-500/25 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-200">
            <PlatformLogo platform={platform} className="size-5 rounded-md" />
            <span>Identita volajícího · {meta.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít profil"
            className="size-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-center space-y-2">
            <ContactAvatar
              platform={platform}
              displayName={profile.display_name}
              handle={profile.handle}
              className="size-20 mx-auto"
              iconClassName="size-9"
            />
            <div>
              <h3 className="text-lg font-extrabold text-white">{profile.display_name}</h3>
              <div className="text-xs text-sky-300 mt-0.5">{profile.handle}</div>
            </div>
          </div>

          <div className="rounded-xl bg-[#13294b] border border-sky-400/20 p-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
            {profile.bio}
          </div>

          {profile.stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {profile.stats.map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-xl bg-[#13294b] border border-sky-400/20 p-2.5 text-center"
                >
                  <div className="text-[10px] uppercase tracking-wider text-sky-200/70">
                    {label}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-white/10">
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
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        {renderBody()}
      </div>
    </div>
  )
}
