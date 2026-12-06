import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  Brain,
  Check,
  ChevronUp,
  Layers,
  Lock,
  Play,
  ScanSearch,
  ShieldAlert,
  Star,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PlatformLogo } from "@/components/PlatformLogos"
import { AicekMapScene } from "@/components/AicekMapScene"
import { AicekSvg } from "@/components/GuideAvatar"
import {
  api,
  DEFAULT_MAP_DECORATIONS,
  type CmsDecoration,
  type PathNode,
  type PathUnit,
} from "@/lib/api"

interface Props {
  units: PathUnit[]
  demoUnlockAll: boolean
  onStartLesson: (node: PathNode) => void
  onStartScenario: (node: PathNode) => void
  startingNodeId: string | null
  unlockedSkinsCount: number
  totalSkinsCount: number
  onOpenWardrobe: () => void
}

// Horizontal wave offsets (in px) to create a winding S-curve path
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
  demoUnlockAll,
  onStartLesson,
  onStartScenario,
  startingNodeId,
  unlockedSkinsCount,
  totalSkinsCount,
  onOpenWardrobe,
}: Props) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [decorations, setDecorations] = useState<CmsDecoration[]>(DEFAULT_MAP_DECORATIONS)
  const [activeUnitId, setActiveUnitId] = useState<string>(() => units[0]?.id ?? "")
  const [mobileSectionsOpen, setMobileSectionsOpen] = useState(false)
  const scrollLockUntilRef = useRef<number>(0)
  const nodeButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const pendingAnchorRef = useRef<{ nodeId: string; beforeTop: number } | null>(null)

  useEffect(() => {
    if (!mobileSectionsOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSectionsOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [mobileSectionsOpen])

  useLayoutEffect(() => {
    const anchor = pendingAnchorRef.current
    if (!anchor) return
    pendingAnchorRef.current = null
    const btn = nodeButtonRefs.current[anchor.nodeId]
    if (!btn) return
    const delta = btn.getBoundingClientRect().top - anchor.beforeTop
    if (Math.abs(delta) > 1) {
      window.scrollBy(0, delta)
    }
  }, [selectedNodeId])

  function handleSelectNode(nodeId: string) {
    const btn = nodeButtonRefs.current[nodeId]
    if (btn) {
      pendingAnchorRef.current = {
        nodeId,
        beforeTop: btn.getBoundingClientRect().top,
      }
    }
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId))
  }

  useEffect(() => {
    api
      .getDecorations()
      .then((list) => {
        if (Array.isArray(list)) setDecorations(list)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (units.length > 0 && !units.some((u) => u.id === activeUnitId)) {
      setActiveUnitId(units[0].id)
    }
  }, [units, activeUnitId])

  useEffect(() => {
    if (units.length === 0 || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockUntilRef.current) return
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) {
          const id = visible[0].target.getAttribute("data-unit-id")
          if (id) setActiveUnitId(id)
        }
      },
      { rootMargin: "-90px 0px -55% 0px", threshold: 0.05 }
    )
    for (const u of units) {
      const el = document.getElementById(`unit-${u.id}`)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [units])

  function scrollToUnit(unitId: string) {
    scrollLockUntilRef.current = Date.now() + 900
    setActiveUnitId(unitId)
    const el = document.getElementById(`unit-${unitId}`)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const allNodes = units.flatMap((u) => u.nodes)
  const totalDone = allNodes.filter((n) => n.completed).length
  const activeUnit = units.find((u) => u.id === activeUnitId) ?? units[0]
  const currentTargetId =
    allNodes.find((n) => (n.unlocked || demoUnlockAll) && !n.completed)?.id ?? null

  let globalIdx = 0

  return (
    <div
      className="max-w-6xl mx-auto pb-24 lg:pb-12 overflow-x-clip px-1"
      style={{ overflowAnchor: "none" }}
    >
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Desktop sticky left sidebar for fast section navigation + Aičkův koutek */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-20 z-10 space-y-3">
          <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956]/90 backdrop-blur-md p-3.5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD621]">
                Sekce kurzu
              </span>
              <span className="text-[11px] font-bold text-[#b8b8ea]">
                {totalDone}/{allNodes.length}
              </span>
            </div>

            <nav className="space-y-1.5" aria-label="Navigace sekcí mapy">
            {units.map((unit) => {
              const done = unit.nodes.filter((n) => n.completed).length
              const total = Math.max(1, unit.nodes.length)
              const pct = Math.round((done / total) * 100)
              const isActive = activeUnitId === unit.id
              return (
                <button
                  key={`side-nav-${unit.id}`}
                  type="button"
                  onClick={() => scrollToUnit(unit.id)}
                  className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer space-y-1.5 ${
                    isActive
                      ? "bg-[#7F7FF0]/25 border-[#FFD621]/75 text-white shadow"
                      : "bg-[#070042]/45 border-[#7F7FF0]/20 text-[#EDEDFE]/80 hover:bg-[#070042]/75 hover:border-[#7F7FF0]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD621]">
                      Jednotka {unit.number}
                    </span>
                    <span className="text-[10px] font-bold text-[#b8b8ea]">
                      {done}/{unit.nodes.length}
                    </span>
                  </div>
                  <div className="text-xs font-bold leading-snug line-clamp-2">{unit.title}</div>
                  <div className="h-1 w-full rounded-full bg-[#070042] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#FFD621] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              )
            })}
            </nav>
          </div>

          <div className="rounded-2xl border border-[#FFD621]/35 bg-[#100956]/90 backdrop-blur-md p-3.5 space-y-2.5 shadow-xl text-center">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD621]">
                Aičkův koutek
              </span>
              <span className="text-[10px] font-bold text-[#b8b8ea]">
                {unlockedSkinsCount}/{totalSkinsCount}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenWardrobe}
              title="Otevřít šatník Aička"
              className="w-full py-2.5 px-2 rounded-xl bg-[#070042]/70 border border-[#7F7FF0]/25 hover:border-[#FFD621]/60 transition cursor-pointer group space-y-1"
            >
              <div className="size-24 mx-auto group-hover:scale-105 transition-transform">
                <AicekSvg mood="happy" className="w-full h-full" />
              </div>
              <div className="text-[11px] font-semibold text-[#b8b8ea] group-hover:text-[#FFD621] transition">
                Klikni pro změnu skinu
              </div>
            </button>
          </div>
        </aside>

        {/* Main Path Column */}
        <div className="flex-1 min-w-0 w-full space-y-7">
          {units.map((unit) => {
            const doneCount = unit.nodes.filter((n) => n.completed).length
            const isFirst = unit.theme === "indigo"
            const isRose = unit.theme === "rose" || unit.theme === "amber"
            const unitDecorations = decorations.filter(
              (d) => d.unit_id === unit.id && d.enabled !== 0
            )
            const unitStartIdx = globalIdx
            const unitOffsets = unit.nodes.map(
              (_, idx) => WAVE_OFFSETS[(unitStartIdx + idx) % WAVE_OFFSETS.length]
            )
            const avgOffset =
              unitOffsets.reduce((acc, v) => acc + v, 0) / Math.max(1, unitOffsets.length)
            const firstAutoSide = avgOffset <= 0 ? "right" : "left"
            const peakIdx = unitOffsets.reduce(
              (best, val, idx, arr) =>
                Math.abs(val) > Math.abs(arr[best] ?? 0) ? idx : best,
              0
            )
            const mobileCurveSide = (unitOffsets[peakIdx] ?? 0) <= 0 ? "right" : "left"
            const mobileCurveTopPct = Math.round(
              ((peakIdx + 0.5) / Math.max(1, unit.nodes.length)) * 100
            )

            return (
              <section
                key={unit.id}
                id={`unit-${unit.id}`}
                data-unit-id={unit.id}
                className="space-y-8 scroll-mt-24"
              >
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

            {/* Winding S-curve Nodes + Automatic Surrounding Vector Aiček Scenes */}
            <div className="relative flex flex-col items-center gap-7 py-2">
              {unitDecorations.map((dec, dIdx) => {
                const autoTopPct =
                  unitDecorations.length === 1
                    ? 50
                    : unitDecorations.length === 2
                    ? dIdx === 0
                      ? 28
                      : 74
                    : Math.round(((dIdx + 0.5) / unitDecorations.length) * 80 + 10)
                const autoSide =
                  dIdx % 2 === 0
                    ? firstAutoSide
                    : firstAutoSide === "right"
                    ? "left"
                    : "right"
                return (
                  <div
                    key={dec.id}
                    className="hidden sm:block absolute z-[1] -translate-y-1/2"
                    style={{
                      top: `${autoTopPct}%`,
                      width: "clamp(138px, 21vw, 185px)",
                      ...(autoSide === "left" ? { left: "0.25rem" } : { right: "0.25rem" }),
                    }}
                  >
                    <AicekMapScene decoration={dec} />
                  </div>
                )
              })}

              {unitDecorations[0] && (
                <div
                  className="sm:hidden absolute z-[2] -translate-y-1/2"
                  style={{
                    top: `${mobileCurveTopPct}%`,
                    width: "118px",
                    ...(mobileCurveSide === "left" ? { left: "0.25rem" } : { right: "0.25rem" }),
                  }}
                >
                  <AicekMapScene decoration={unitDecorations[0]} />
                </div>
              )}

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
                    className={`relative flex flex-col items-center ${isSelected ? "z-[15]" : "z-[5]"}`}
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
                        ref={(el) => {
                          nodeButtonRefs.current[node.id] = el
                        }}
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => handleSelectNode(node.id)}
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

              {unitDecorations[1] && (
                <div className="sm:hidden flex justify-center pt-1">
                  <div style={{ width: "136px" }}>
                    <AicekMapScene decoration={unitDecorations[1]} />
                  </div>
                </div>
              )}
            </div>
              </section>
            )
          })}
        </div>
      </div>

      {/* Mobile / Tablet floating bottom-left Aiček showing equipped skin */}
      <button
        type="button"
        onClick={onOpenWardrobe}
        title="Aičkův šatník - klikni pro změnu skinu"
        aria-label={`Otevřít šatník Aička (${unlockedSkinsCount}/${totalSkinsCount})`}
        className="lg:hidden fixed bottom-4 left-3 z-30 group cursor-pointer focus:outline-none"
      >
        <div className="relative size-16 rounded-2xl bg-[#100956]/92 backdrop-blur-md border border-[#FFD621]/50 shadow-[0_10px_28px_rgba(7,0,66,0.75)] p-1 transition-transform active:scale-95 group-hover:scale-105">
          <AicekSvg mood="happy" className="w-full h-full" />
          <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#FFD621] text-[#070042] px-1.5 py-0.5 text-[9px] font-black shadow">
            {unlockedSkinsCount}/{totalSkinsCount}
          </span>
        </div>
      </button>

      {/* Mobile / Tablet floating bottom-right section pill */}
      {units.length > 0 && activeUnit && (
        <button
          type="button"
          onClick={() => setMobileSectionsOpen(true)}
          aria-label="Otevřít výběr sekcí kurzu"
          className="lg:hidden fixed bottom-4 right-3 z-30 inline-flex items-center gap-2 rounded-2xl bg-[#100956]/95 backdrop-blur-md border border-[#7F7FF0]/55 hover:border-[#FFD621] shadow-[0_10px_28px_rgba(7,0,66,0.75)] px-3.5 py-3 text-xs font-extrabold text-[#EDEDFE] active:scale-95 transition cursor-pointer"
        >
          <Layers className="size-4 text-[#FFD621] shrink-0" />
          <span>
            Sekce {activeUnit.number}/{units.length}
          </span>
          <ChevronUp className="size-3.5 text-[#b8b8ea] shrink-0" />
        </button>
      )}

      {/* Mobile / Tablet Bottom Sheet for Sections */}
      {mobileSectionsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setMobileSectionsOpen(false)}
        >
          <div
            className="bottom-sheet-up w-full max-w-lg rounded-t-3xl border-t border-x border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] shadow-2xl p-4 pb-6 space-y-3 max-h-[78dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#7F7FF0]/45 mx-auto" />

            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFD621]">
                  Sekce kurzu
                </span>
                <span className="text-xs font-bold text-[#b8b8ea]">
                  {totalDone}/{allNodes.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileSectionsOpen(false)}
                aria-label="Zavřít výběr sekcí"
                className="size-8 rounded-full bg-[#070042]/80 border border-[#7F7FF0]/40 text-[#EDEDFE] flex items-center justify-center cursor-pointer hover:bg-[#7F7FF0]/25"
              >
                <X className="size-4" />
              </button>
            </div>

            <nav className="space-y-2" aria-label="Výběr sekce kurzu">
              {units.map((unit) => {
                const done = unit.nodes.filter((n) => n.completed).length
                const total = Math.max(1, unit.nodes.length)
                const pct = Math.round((done / total) * 100)
                const isActive = activeUnitId === unit.id
                return (
                  <button
                    key={`sheet-nav-${unit.id}`}
                    type="button"
                    onClick={() => {
                      setMobileSectionsOpen(false)
                      scrollToUnit(unit.id)
                    }}
                    className={`w-full text-left rounded-2xl p-3 border transition cursor-pointer space-y-1.5 ${
                      isActive
                        ? "bg-[#7F7FF0]/25 border-[#FFD621]/75 text-white shadow"
                        : "bg-[#070042]/55 border-[#7F7FF0]/25 text-[#EDEDFE]/85 hover:bg-[#070042]/85 hover:border-[#7F7FF0]/55"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD621]">
                        Jednotka {unit.number}
                      </span>
                      <span className="text-[11px] font-bold text-[#b8b8ea]">
                        {done}/{unit.nodes.length}
                      </span>
                    </div>
                    <div className="text-sm font-bold leading-snug">{unit.title}</div>
                    {unit.subtitle && (
                      <div className="text-[11px] text-[#b8b8ea] line-clamp-1">
                        {unit.subtitle}
                      </div>
                    )}
                    <div className="h-1.5 w-full rounded-full bg-[#070042] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FFD621] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  )
}
