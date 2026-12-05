import { useEffect, useState } from "react"
import {
  Brain,
  Check,
  Lock,
  Palette,
  Play,
  ScanSearch,
  ShieldAlert,
  Star,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PlatformLogo } from "@/components/PlatformLogos"
import { GuideAvatar } from "@/components/GuideAvatar"
import { AicekWardrobeModal } from "@/components/AicekWardrobeModal"
import { AicekMapScene } from "@/components/AicekMapScene"
import { AICEK_SKINS } from "@/lib/aicekSkins"
import {
  api,
  DEFAULT_MAP_DECORATIONS,
  type CmsDecoration,
  type PathNode,
  type PathUnit,
} from "@/lib/api"

interface Props {
  units: PathUnit[]
  userLevel: number
  demoUnlockAll: boolean
  onStartLesson: (node: PathNode) => void
  onStartScenario: (node: PathNode) => void
  startingNodeId: string | null
}

// Horizontal wave offsets (in px) to create a winding Duolingo-like S-curve
const WAVE_OFFSETS = [0, -56, -78, -32, 42, 74, 48, 0]

function LessonNodeIcon({ icon }: { icon: string }) {
  switch (icon) {
    case "brain":
    case "🧠":
      return <Brain className="size-8 text-current" strokeWidth={2.2} />
    case "shield":
    case "🕵️":
      return <ShieldAlert className="size-8 text-current" strokeWidth={2.2} />
    default:
      return <ScanSearch className="size-8 text-current" strokeWidth={2.2} />
  }
}

export function LearningPath({
  units,
  userLevel,
  demoUnlockAll,
  onStartLesson,
  onStartScenario,
  startingNodeId,
}: Props) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [wardrobeOpen, setWardrobeOpen] = useState(false)
  const [decorations, setDecorations] = useState<CmsDecoration[]>(DEFAULT_MAP_DECORATIONS)

  useEffect(() => {
    api
      .getDecorations()
      .then((list) => {
        if (Array.isArray(list)) setDecorations(list)
      })
      .catch(() => {})
  }, [])

  const unlockedSkinsCount = demoUnlockAll
    ? AICEK_SKINS.length
    : AICEK_SKINS.filter((s) => userLevel >= s.unlockLevel).length

  const allNodes = units.flatMap((u) => u.nodes)
  const currentTargetId =
    allNodes.find((n) => (n.unlocked || demoUnlockAll) && !n.completed)?.id ?? null

  let globalIdx = 0

  return (
    <div className="max-w-4xl mx-auto space-y-7 pb-12 overflow-x-hidden px-1">
      <AicekWardrobeModal
        open={wardrobeOpen}
        userLevel={userLevel}
        demoUnlockAll={demoUnlockAll}
        onClose={() => setWardrobeOpen(false)}
      />

      {/* Compact Aiček intro + Wardrobe Bar */}
      <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#7F7FF0]/35 bg-[#100956]/80 p-3.5 shadow-lg">
        <GuideAvatar
          mood="idle"
          compact
          speech="Ahoj! Já jsem Aiček. Postupuj po cestě a odhal manipulace i podvody na každé platformě!"
          onAvatarClick={() => setWardrobeOpen(true)}
          className="flex-1"
        />
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setWardrobeOpen(true)}
            className="shrink-0 text-xs border-[#FFD621]/55 bg-[#070042]/60 text-[#FFD621] hover:bg-[#FFD621]/15 font-bold"
          >
            <Palette className="size-3.5" /> Skiny ({unlockedSkinsCount}/{AICEK_SKINS.length})
          </Button>
        </div>
      </div>

      {units.map((unit) => {
        const doneCount = unit.nodes.filter((n) => n.completed).length
        const isFirst = unit.theme === "indigo"
        const isRose = unit.theme === "rose" || unit.theme === "amber"
        const unitDecorations = decorations.filter(
          (d) => d.unit_id === unit.id && d.enabled !== 0
        )

        return (
          <section key={unit.id} className="space-y-8">
            {/* Unit Banner in Coolors Palette */}
            <div
              className={`max-w-2xl mx-auto rounded-2xl p-4 sm:p-5 border-b-4 shadow-xl flex items-center justify-between gap-3 sm:gap-4 ${
                isFirst
                  ? "bg-gradient-to-r from-[#5454cc] via-[#7F7FF0] to-[#6363dc] border-[#373799] text-[#070042]"
                  : isRose
                  ? "bg-gradient-to-r from-[#1e295e] via-[#1d4ed8] to-[#0f3d7a] border-[#38bdf8] text-[#EDEDFE] border border-sky-400/45"
                  : "bg-gradient-to-r from-[#140d66] via-[#261e8c] to-[#1a1373] border-[#7F7FF0] text-[#EDEDFE] border border-[#7F7FF0]/45"
              }`}
            >
              <div className="space-y-1">
                <div
                  className={`text-[11px] font-extrabold uppercase tracking-widest ${
                    isFirst ? "text-[#070042]/80" : "text-[#FFD621]"
                  }`}
                >
                  Jednotka {unit.number}
                </div>
                <h2 className="text-xl font-extrabold leading-tight">{unit.title}</h2>
                <p className={`text-xs max-w-md ${isFirst ? "text-[#070042]/90 font-medium" : "text-[#EDEDFE]/85"}`}>
                  {unit.subtitle}
                </p>
              </div>
              <div
                className={`shrink-0 rounded-xl px-3.5 py-2 text-center ${
                  isFirst ? "bg-[#070042]/85 text-[#EDEDFE]" : "bg-[#070042]/75 text-[#FFD621]"
                }`}
              >
                <div className="text-lg font-extrabold">
                  {doneCount}/{unit.nodes.length}
                </div>
                <div className="text-[10px] uppercase tracking-wider opacity-85">splněno</div>
              </div>
            </div>

            {/* Winding S-curve Nodes + Surrounding Vector Aiček Scenes */}
            <div className="relative flex flex-col items-center gap-7 py-2">
              {unitDecorations.map((dec) => (
                <div
                  key={dec.id}
                  className="hidden sm:block absolute z-[1] -translate-y-1/2"
                  style={{
                    top: `${dec.top_pct}%`,
                    width: `clamp(138px, 21vw, ${Math.max(dec.size_px, 185)}px)`,
                    ...(dec.side === "left" ? { left: "0.25rem" } : { right: "0.25rem" }),
                  }}
                >
                  <AicekMapScene decoration={dec} />
                </div>
              ))}

              {unit.nodes.map((node) => {
                const offset = WAVE_OFFSETS[globalIdx % WAVE_OFFSETS.length]
                globalIdx += 1

                const isUnlocked = node.unlocked || demoUnlockAll
                const isCurrent = node.id === currentTargetId
                const isSelected = selectedNodeId === node.id
                const isScenario = node.kind === "scenario"

                let circleClass =
                  "bg-[#100956] border-[#050030] text-[#7F7FF0]/45 cursor-not-allowed opacity-70"
                if (node.completed) {
                  circleClass =
                    "bg-gradient-to-b from-[#FFD621] to-[#e5b800] border-[#a38200] text-[#070042] shadow-lg shadow-[#FFD621]/25 cursor-pointer hover:brightness-105"
                } else if (isUnlocked) {
                  circleClass = isFirst
                    ? "bg-gradient-to-b from-[#7F7FF0] to-[#5656d6] border-[#373799] text-[#070042] shadow-lg shadow-[#7F7FF0]/35 cursor-pointer hover:brightness-110"
                    : "bg-gradient-to-b from-[#2b228f] to-[#1a136d] border-[#7F7FF0] text-[#EDEDFE] shadow-lg shadow-[#7F7FF0]/25 cursor-pointer hover:brightness-110"
                }

                return (
                  <div
                    key={node.id}
                    className={`relative flex flex-col items-center ${isSelected ? "z-20" : "z-[5]"}`}
                    style={{ transform: `translateX(${offset}px)` }}
                  >
                    {isCurrent && (
                      <div className="mb-2 px-3 py-1 rounded-full bg-[#FFD621] text-[#070042] font-extrabold text-[11px] tracking-wider uppercase shadow-lg">
                        ZAČÍT TADY
                      </div>
                    )}

                    <div className="relative">
                      {isCurrent && (
                        <span className="absolute -inset-2 rounded-full border-2 border-[#FFD621]/70 animate-ping pointer-events-none" />
                      )}

                      <button
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                        className={`relative size-20 rounded-full border-b-[6px] flex items-center justify-center transition-all active:translate-y-1 active:border-b-2 ${circleClass} ${
                          isSelected ? "ring-4 ring-[#EDEDFE]/60 scale-105" : ""
                        }`}
                      >
                        {!isUnlocked ? (
                          <Lock className="size-7" />
                        ) : isScenario && node.platform ? (
                          <PlatformLogo platform={node.platform} className="size-10 rounded-xl shadow" />
                        ) : (
                          <LessonNodeIcon icon={node.icon} />
                        )}

                        {node.completed && (
                          <span className="absolute -top-1 -right-1 size-7 rounded-full bg-[#EDEDFE] border-2 border-[#070042] text-[#070042] flex items-center justify-center shadow">
                            <Check className="size-4 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    </div>

                    <div className="mt-2 text-center max-w-[175px]">
                      <div className="text-xs font-bold leading-snug text-[#EDEDFE]">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-[#b8b8ea] flex items-center justify-center gap-1 mt-0.5">
                        {isScenario && node.platform_display ? (
                          <span>{node.platform_display}</span>
                        ) : (
                          <span>Kurz</span>
                        )}
                        <span>·</span>
                        <span className="text-[#FFD621] font-bold">+{node.xp_reward} XP</span>
                      </div>
                    </div>

                    {isSelected && isUnlocked && (
                      <div
                        className="mt-3 w-72 sm:w-80 rounded-2xl border border-[#7F7FF0]/60 bg-[#100956] p-4 shadow-2xl z-10 space-y-3"
                        style={{ transform: `translateX(${-offset * 0.6}px)` }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Badge variant={isScenario ? "default" : "secondary"}>
                                {isScenario ? node.platform_display : "Interaktivní kurz"}
                              </Badge>
                              {node.difficulty && (
                                <Badge variant="outline" className="text-[10px]">
                                  {node.difficulty}
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-bold text-base pt-1 text-[#EDEDFE]">{node.title}</h3>
                          </div>
                          {node.completed && (
                            <Star className="size-5 text-[#FFD621] fill-[#FFD621] shrink-0" />
                          )}
                        </div>

                        <p className="text-xs text-[#b8b8ea] leading-relaxed">
                          {node.subtitle}
                        </p>

                        <Button
                          size="lg"
                          disabled={startingNodeId === node.id}
                          onClick={() =>
                            isScenario ? onStartScenario(node) : onStartLesson(node)
                          }
                          className="w-full font-extrabold bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] border-b-4 border-[#b89400] active:translate-y-0.5"
                        >
                          {startingNodeId === node.id ? (
                            "Připravuji misi..."
                          ) : (
                            <>
                              <Play className="size-4" />
                              {node.completed
                                ? "Spustit znovu"
                                : isScenario
                                ? `Spustit (až +${node.xp_reward} XP)`
                                : `Spustit (+${node.xp_reward} XP)`}
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}

              {unitDecorations.length > 0 && (
                <div className="sm:hidden flex items-center justify-center gap-4 pt-2 flex-wrap">
                  {unitDecorations.slice(0, 2).map((dec) => (
                    <div
                      key={`${dec.id}-mob`}
                      style={{ width: `${Math.min(Math.max(dec.size_px, 145), 165)}px` }}
                    >
                      <AicekMapScene decoration={dec} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
