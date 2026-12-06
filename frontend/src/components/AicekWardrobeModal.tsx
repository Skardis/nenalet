import { Check, Lock, Sparkles, X } from "lucide-react"
import { AicekSvg } from "@/components/GuideAvatar"
import {
  AICEK_SKINS,
  setEquippedAicekSkin,
  useEquippedAicekSkin,
  type AicekSkinId,
} from "@/lib/aicekSkins"

interface Props {
  open: boolean
  userLevel: number
  demoUnlockAll: boolean
  onSkinSelected?: (id: AicekSkinId) => void
  onClose: () => void
}

export function AicekWardrobeModal({
  open,
  userLevel,
  demoUnlockAll,
  onSkinSelected,
  onClose,
}: Props) {
  const equipped = useEquippedAicekSkin()

  if (!open) return null

  const unlockedCount = demoUnlockAll
    ? AICEK_SKINS.length
    : AICEK_SKINS.filter((s) => userLevel >= s.unlockLevel).length

  function handleSelect(id: AicekSkinId, unlocked: boolean) {
    if (!unlocked) return
    setEquippedAicekSkin(id)
    onSkinSelected?.(id)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] shadow-2xl p-4 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#7F7FF0]/30">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2 m-0">
              <Sparkles className="size-5 text-[#FFD621]" />
              Skiny Aička ({unlockedCount}/{AICEK_SKINS.length})
            </h3>
            <p className="text-xs text-[#b8b8ea] mt-0.5 mb-0">
              Každý nový level odemkne další stylový doplněk pro tvého kyber-průvodce.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {AICEK_SKINS.map((skin) => {
            const unlocked = demoUnlockAll || userLevel >= skin.unlockLevel
            const isActive = equipped === skin.id

            return (
              <button
                key={skin.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleSelect(skin.id, unlocked)}
                title={skin.description}
                className={`relative rounded-xl border-2 p-3 flex flex-col items-center text-center gap-2 transition ${
                  isActive
                    ? "border-[#FFD621] bg-[#1e1573] shadow-lg ring-2 ring-[#FFD621]/35 cursor-pointer"
                    : unlocked
                    ? "border-[#7F7FF0]/35 bg-[#070042]/70 hover:border-[#7F7FF0] hover:bg-[#19126a] cursor-pointer"
                    : "border-[#7F7FF0]/15 bg-[#070042]/35 opacity-60 cursor-not-allowed"
                }`}
              >
                <div className="absolute top-2 right-2">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD621] px-2 py-0.5 text-[10px] font-extrabold text-[#070042]">
                      <Check className="size-3" /> Nasazeno
                    </span>
                  ) : !unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/50 border border-white/15 px-2 py-0.5 text-[10px] font-bold text-[#b8b8ea]">
                      <Lock className="size-2.5" /> Lv.{skin.unlockLevel}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-[#b8b8ea]/75">
                      Lv.{skin.unlockLevel}
                    </span>
                  )}
                </div>

                <div className="size-20 mt-3">
                  <AicekSvg skin={skin.id} animateFloat={false} />
                </div>

                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-[#EDEDFE] leading-tight">
                    {skin.name}
                  </div>
                  <div className="text-[10px] text-[#b8b8ea] line-clamp-2 leading-snug">
                    {skin.description}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
