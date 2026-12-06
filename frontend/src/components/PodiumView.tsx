import { Award, Crown, Medal, Sparkles, Trophy, User } from "lucide-react"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { AicekSvg } from "@/components/GuideAvatar"
import { Badge } from "@/components/ui/badge"
import { AICEK_SKINS, type AicekSkinId } from "@/lib/aicekSkins"

export interface PodiumEntry {
  id: string
  username: string
  avatar: string
  aicek_skin?: string | null
  xp: number
  level: number
  rank_title: string
  runs_won: number
  streak?: number
}

interface Props {
  entries: PodiumEntry[]
  currentUserId?: string
  large?: boolean
  emptyMessage?: string
}

function safeAicekSkin(raw?: string | null): AicekSkinId {
  const clean = (raw || "default").trim() as AicekSkinId
  return AICEK_SKINS.some((s) => s.id === clean) ? clean : "default"
}

export function PodiumView({
  entries,
  currentUserId,
  large = false,
  emptyMessage = "Zatím nikdo nesbíral body. První úspěšné mise zaplní stupně vítězů!",
}: Props) {
  const top3 = entries.slice(0, 3)

  if (top3.length === 0) {
    return (
      <div
        className={`rounded-3xl border border-[#7F7FF0]/35 bg-[#100956]/70 text-center ${
          large ? "py-16 px-6" : "py-10 px-4"
        }`}
      >
        <Trophy
          className={`mx-auto mb-3 text-[#FFD621]/70 ${large ? "size-14" : "size-10"}`}
        />
        <p className={`text-[#b8b8ea] font-medium ${large ? "text-lg" : "text-sm"}`}>
          {emptyMessage}
        </p>
      </div>
    )
  }

  // Olympic order on desktop/tablet: 2nd (left), 1st (center), 3rd (right)
  // Mobile order: 1st, 2nd, 3rd
  const slots: {
    rank: 1 | 2 | 3
    entry?: PodiumEntry
    orderClass: string
    pedestalHeight: string
    frameClass: string
    badgeClass: string
    glowClass: string
  }[] = [
    {
      rank: 1,
      entry: top3[0],
      orderClass: "order-1 sm:order-2",
      pedestalHeight: large ? "min-h-[175px] sm:min-h-[210px]" : "min-h-[126px] sm:min-h-[150px]",
      frameClass:
        "border-[#FFD621]/75 bg-gradient-to-b from-[#FFD621]/28 via-[#1b1270] to-[#0c074a]",
      badgeClass: "bg-[#FFD621] text-[#070042] border-[#fff3b0]",
      glowClass: "shadow-[0_0_40px_rgba(255,214,33,0.22)]",
    },
    {
      rank: 2,
      entry: top3[1],
      orderClass: "order-2 sm:order-1",
      pedestalHeight: large ? "min-h-[135px] sm:min-h-[165px]" : "min-h-[104px] sm:min-h-[122px]",
      frameClass:
        "border-slate-300/55 bg-gradient-to-b from-slate-200/20 via-[#161066] to-[#0b0644]",
      badgeClass: "bg-slate-200 text-[#070042] border-white/70",
      glowClass: "shadow-lg",
    },
    {
      rank: 3,
      entry: top3[2],
      orderClass: "order-3 sm:order-3",
      pedestalHeight: large ? "min-h-[118px] sm:min-h-[142px]" : "min-h-[96px] sm:min-h-[108px]",
      frameClass:
        "border-amber-500/55 bg-gradient-to-b from-amber-500/20 via-[#140e5c] to-[#0a0640]",
      badgeClass: "bg-amber-400 text-[#070042] border-amber-200",
      glowClass: "shadow-lg",
    },
  ]

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-3 items-end gap-4 ${
        large ? "gap-6 sm:gap-8" : "gap-3 sm:gap-4"
      } min-w-0 max-w-full`}
    >
      {slots.map((slot) => {
        const entry = slot.entry
        const isMe = Boolean(entry && currentUserId && entry.id === currentUserId)
        const RankIcon = slot.rank === 1 ? Crown : slot.rank === 2 ? Medal : Award

        return (
          <div
            key={slot.rank}
            className={`flex flex-col items-center min-w-0 ${slot.orderClass}`}
          >
            {/* Characters standing on top of the podium step */}
            {entry ? (
              <div className="relative flex flex-col items-center mb-2 min-w-0 w-full">
                {slot.rank === 1 && (
                  <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#FFD621]/20 border border-[#FFD621]/55 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFD621]">
                    <Sparkles className="size-3 shrink-0" /> Šampión
                  </div>
                )}

                <div className="flex items-end justify-center">
                  <PlayerAvatar
                    avatar={entry.avatar}
                    className={
                      large
                        ? slot.rank === 1
                          ? "size-20 sm:size-28 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]"
                          : "size-16 sm:size-24 drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
                        : slot.rank === 1
                        ? "size-16 sm:size-20"
                        : "size-14 sm:size-16"
                    }
                  />
                  <div
                    className={`shrink-0 ${
                      large
                        ? slot.rank === 1
                          ? "size-16 sm:size-24 -ml-2"
                          : "size-14 sm:size-20 -ml-2"
                        : slot.rank === 1
                        ? "size-12 sm:size-14 -ml-1.5"
                        : "size-11 sm:size-12 -ml-1.5"
                    }`}
                  >
                    <AicekSvg
                      skin={safeAicekSkin(entry.aicek_skin)}
                      mood={slot.rank === 1 ? "proud" : "happy"}
                      animateFloat={slot.rank === 1}
                    />
                  </div>
                </div>

                <div
                  className={`mt-1.5 flex items-center justify-center gap-1.5 max-w-full px-2 ${
                    large ? "text-base sm:text-xl" : "text-sm"
                  } font-extrabold text-[#EDEDFE]`}
                >
                  <span className="truncate">{entry.username}</span>
                  {isMe && (
                    <Badge variant="warning" className="text-[10px] shrink-0">
                      Ty
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-end mb-3 opacity-45">
                <div
                  className={`rounded-2xl border border-dashed border-[#7F7FF0]/45 bg-[#100956]/40 flex items-center justify-center ${
                    large ? "size-20" : "size-14"
                  }`}
                >
                  <User className={large ? "size-8 text-[#b8b8ea]" : "size-6 text-[#b8b8ea]"} />
                </div>
                <span className="text-xs text-[#b8b8ea] mt-1">Volné místo</span>
              </div>
            )}

            {/* Podium block */}
            <div
              className={`w-full rounded-t-3xl rounded-b-xl border-2 p-3 sm:p-4 flex flex-col items-center justify-between text-center transition ${slot.pedestalHeight} ${slot.frameClass} ${slot.glowClass} ${
                isMe ? "ring-2 ring-[#7F7FF0]" : ""
              }`}
            >
              <div
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-black ${
                  large ? "text-sm sm:text-base" : "text-xs"
                } ${slot.badgeClass}`}
              >
                <RankIcon className={large ? "size-4" : "size-3.5"} />
                {slot.rank}. místo
              </div>

              {entry ? (
                <div className="space-y-1 mt-2 min-w-0 w-full">
                  <div
                    className={`font-black text-[#FFD621] ${
                      large ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"
                    }`}
                  >
                    {entry.xp} XP
                  </div>
                  <div
                    className={`text-[#b8b8ea] font-semibold truncate ${
                      large ? "text-xs sm:text-sm" : "text-[11px]"
                    }`}
                  >
                    Lv.{entry.level} · {entry.runs_won} výher
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#b8b8ea]/60 my-auto">-</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
