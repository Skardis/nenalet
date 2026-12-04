import { useState } from "react"
import { Check, Lock, Play, Sparkles, Star, Unlock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PlatformLogo } from "@/components/PlatformLogos"
import type { PathNode, PathUnit } from "@/lib/api"

interface Props {
  units: PathUnit[]
  demoUnlockAll: boolean
  onToggleDemoUnlock: () => void
  onStartLesson: (node: PathNode) => void
  onStartScenario: (node: PathNode) => void
  startingNodeId: string | null
}

// Horizontal wave offsets (in px) to create a winding Duolingo-like S-curve
const WAVE_OFFSETS = [0, -56, -78, -32, 42, 74, 48, 0]

export function LearningPath({
  units,
  demoUnlockAll,
  onToggleDemoUnlock,
  onStartLesson,
  onStartScenario,
  startingNodeId,
}: Props) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  // Find the first incomplete unlocked node to highlight with pulsing "ZAČÍT"
  const allNodes = units.flatMap((u) => u.nodes)
  const currentTargetId =
    allNodes.find((n) => (n.unlocked || demoUnlockAll) && !n.completed)?.id ?? null

  let globalIdx = 0

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">
      {/* Demo / Teacher Unlock Bar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/70 px-4 py-2.5 text-xs">
        <div className="text-muted-foreground">
          Postupuj po cestě od základů k reálným platformám!
        </div>
        <Button
          type="button"
          size="sm"
          variant={demoUnlockAll ? "default" : "outline"}
          onClick={onToggleDemoUnlock}
          className="shrink-0 text-xs"
        >
          {demoUnlockAll ? (
            <>
              <Unlock className="size-3.5" /> Demo: Vše odemčeno
            </>
          ) : (
            <>
              <Lock className="size-3.5" /> Učitel / Demo: Odemknout vše
            </>
          )}
        </Button>
      </div>

      {units.map((unit) => {
        const doneCount = unit.nodes.filter((n) => n.completed).length
        const isIndigo = unit.theme === "indigo"

        return (
          <section key={unit.id} className="space-y-8">
            {/* Unit Banner */}
            <div
              className={`rounded-2xl p-5 border-b-4 shadow-lg flex items-center justify-between gap-4 ${
                isIndigo
                  ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 border-indigo-900 text-white"
                  : "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 border-emerald-900 text-white"
              }`}
            >
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-85">
                  Jednotka {unit.number}
                </div>
                <h2 className="text-xl font-extrabold leading-tight">{unit.title}</h2>
                <p className="text-xs opacity-90 max-w-md">{unit.subtitle}</p>
              </div>
              <div className="shrink-0 rounded-xl bg-black/20 px-3.5 py-2 text-center">
                <div className="text-lg font-extrabold">
                  {doneCount}/{unit.nodes.length}
                </div>
                <div className="text-[10px] uppercase tracking-wider opacity-80">splněno</div>
              </div>
            </div>

            {/* Winding S-curve Nodes */}
            <div className="relative flex flex-col items-center gap-7 py-2">
              {unit.nodes.map((node) => {
                const offset = WAVE_OFFSETS[globalIdx % WAVE_OFFSETS.length]
                globalIdx += 1

                const isUnlocked = node.unlocked || demoUnlockAll
                const isCurrent = node.id === currentTargetId
                const isSelected = selectedNodeId === node.id
                const isScenario = node.kind === "scenario"

                let circleClass =
                  "bg-slate-800 border-slate-950 text-slate-500 cursor-not-allowed opacity-70"
                if (node.completed) {
                  circleClass =
                    "bg-gradient-to-b from-amber-400 to-amber-500 border-amber-700 text-slate-950 shadow-lg shadow-amber-500/25 cursor-pointer hover:brightness-105"
                } else if (isUnlocked) {
                  circleClass = isIndigo
                    ? "bg-gradient-to-b from-indigo-500 to-violet-600 border-indigo-800 text-white shadow-lg shadow-indigo-500/30 cursor-pointer hover:brightness-110"
                    : "bg-gradient-to-b from-emerald-400 to-teal-600 border-emerald-800 text-slate-950 shadow-lg shadow-emerald-500/30 cursor-pointer hover:brightness-110"
                }

                return (
                  <div
                    key={node.id}
                    className="relative flex flex-col items-center"
                    style={{ transform: `translateX(${offset}px)` }}
                  >
                    {/* Floating ZAČÍT pill on active node */}
                    {isCurrent && (
                      <div className="mb-2 px-3 py-1 rounded-full bg-white text-slate-950 font-extrabold text-[11px] tracking-wider uppercase shadow-lg animate-bounce">
                        ZAČÍT TADY
                      </div>
                    )}

                    {/* Node Button */}
                    <div className="relative">
                      {isCurrent && (
                        <span className="absolute -inset-2 rounded-full border-2 border-indigo-400/60 animate-ping pointer-events-none" />
                      )}

                      <button
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() =>
                          setSelectedNodeId(isSelected ? null : node.id)
                        }
                        className={`relative size-20 rounded-full border-b-[6px] flex items-center justify-center transition-all active:translate-y-1 active:border-b-2 ${circleClass} ${
                          isSelected ? "ring-4 ring-white/50 scale-105" : ""
                        }`}
                      >
                        {!isUnlocked ? (
                          <Lock className="size-7" />
                        ) : isScenario && node.platform ? (
                          <PlatformLogo platform={node.platform} className="size-10 rounded-xl shadow" />
                        ) : (
                          <span className="text-3xl">{node.icon}</span>
                        )}

                        {node.completed && (
                          <span className="absolute -top-1 -right-1 size-7 rounded-full bg-emerald-500 border-2 border-background text-white flex items-center justify-center shadow">
                            <Check className="size-4 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Label under node */}
                    <div className="mt-2 text-center max-w-[170px]">
                      <div className="text-xs font-bold leading-snug text-foreground">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
                        {isScenario && node.platform_display ? (
                          <span>{node.platform_display}</span>
                        ) : (
                          <span>Výuka</span>
                        )}
                        <span>·</span>
                        <span className="text-amber-300 font-semibold">+{node.xp_reward} XP</span>
                      </div>
                    </div>

                    {/* Expanded Launch Popover Card */}
                    {isSelected && isUnlocked && (
                      <div
                        className="mt-3 w-72 sm:w-80 rounded-2xl border border-primary/40 bg-card p-4 shadow-2xl z-10 space-y-3"
                        style={{ transform: `translateX(${-offset * 0.6}px)` }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Badge variant={isScenario ? "default" : "secondary"}>
                                {isScenario ? node.platform_display : "Interaktivní lekce"}
                              </Badge>
                              {node.difficulty && (
                                <Badge variant="outline" className="text-[10px]">
                                  {node.difficulty}
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-bold text-base pt-1">{node.title}</h3>
                          </div>
                          {node.completed && (
                            <Star className="size-5 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {node.subtitle}
                        </p>

                        <Button
                          size="lg"
                          disabled={startingNodeId === node.id}
                          onClick={() =>
                            isScenario ? onStartScenario(node) : onStartLesson(node)
                          }
                          className="w-full font-bold border-b-4 border-indigo-800 active:translate-y-0.5"
                        >
                          {startingNodeId === node.id ? (
                            "Připravuji misi..."
                          ) : (
                            <>
                              <Play className="size-4" />
                              {node.completed ? "Spustit znovu" : "Spustit"} (+{node.xp_reward} XP
                              <Sparkles className="size-3.5" />)
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
