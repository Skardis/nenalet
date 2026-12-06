import { useEffect, useMemo, useState } from "react"
import { Check, Info, Loader2, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PlatformLogo } from "@/components/PlatformLogos"
import type { TeacherScenarioOption } from "@/lib/api"

export const FALLBACK_TEACHER_SCENARIOS: TeacherScenarioOption[] = [
  {
    id: "facebazar",
    unit_id: "unit-1",
    sort_order: 10,
    title: "Podezřelý bazarový prodejce",
    subtitle: "Nabídka elektroniky na místním bazaru",
    platform: "facebazar",
    platform_display: "FaceBazar",
    difficulty: "Lehká",
  },
  {
    id: "vintex",
    unit_id: "unit-1",
    sort_order: 20,
    title: "Bazar oblečení a kurýr",
    subtitle: "Zájemce o tvoji věc přes apku",
    platform: "vintex",
    platform_display: "Vintex",
    difficulty: "Lehká",
  },
  {
    id: "diecord",
    unit_id: "unit-2",
    sort_order: 10,
    title: "Hráčský chat a hlasování",
    subtitle: "Zpráva od kamaráda ze serveru",
    platform: "diecord",
    platform_display: "Diecord",
    difficulty: "Střední",
  },
  {
    id: "instakram",
    unit_id: "unit-2",
    sort_order: 20,
    title: "Soutěž o ceny v DMs",
    subtitle: "Nová zpráva o výhře nebo spolupráci",
    platform: "instakram",
    platform_display: "Instakram",
    difficulty: "Střední",
  },
  {
    id: "stream",
    unit_id: "unit-2",
    sort_order: 30,
    title: "Herní obchod a skiny",
    subtitle: "Výhodná výměna herních předmětů",
    platform: "stream",
    platform_display: "Stream",
    difficulty: "Těžká",
  },
  {
    id: "whatzapp",
    unit_id: "unit-3",
    sort_order: 10,
    title: "Rodinná či školní prosba",
    subtitle: "Rychlá zpráva z cizího čísla",
    platform: "whatzapp",
    platform_display: "WhatZapp",
    difficulty: "Střední",
  },
  {
    id: "banka_policie",
    unit_id: "unit-3",
    sort_order: 20,
    title: "Falešný bankéř a policie",
    subtitle: "Urgentní varování z bankovního oddělení",
    platform: "banka",
    platform_display: "Banka / PČR",
    difficulty: "Těžká",
  },
]

interface AgePreset {
  id: "6-7" | "8-9" | "15+"
  label: string
  hint: string
  ids: string[] | null // null = all available scenarios
}

const AGE_PRESETS: AgePreset[] = [
  {
    id: "6-7",
    label: "6.–7. třída",
    hint: "Herní chaty, sítě a zprávy",
    ids: ["diecord", "instakram", "stream", "whatzapp"],
  },
  {
    id: "8-9",
    label: "8.–9. třída",
    hint: "Sítě, hry i bazary (bez banky)",
    ids: ["facebazar", "vintex", "diecord", "instakram", "stream", "whatzapp"],
  },
  {
    id: "15+",
    label: "15+ / Vše",
    hint: "Všechny scénáře včetně banky",
    ids: null,
  },
]

function parseEnabledIds(rawJson: string | undefined, allIds: string[]): string[] {
  const trimmed = (rawJson || "").trim()
  if (!trimmed) return [...allIds]
  try {
    const parsed = JSON.parse(trimmed)
    if (!Array.isArray(parsed)) return [...allIds]
    const valid = parsed
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim())
      .filter((s) => allIds.includes(s))
    return valid.length > 0 ? Array.from(new Set(valid)) : [...allIds]
  } catch {
    return [...allIds]
  }
}

function sameIdSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const setB = new Set(b)
  return a.every((id) => setB.has(id))
}

interface Props {
  targetKey: string
  targetLabel: string
  enabledScenariosJson?: string
  availableScenarios: TeacherScenarioOption[]
  onSave: (nextJson: string) => Promise<void>
}

export function ScenarioFilterCard({
  targetKey,
  targetLabel,
  enabledScenariosJson,
  availableScenarios,
  onSave,
}: Props) {
  const scenarios = availableScenarios.length > 0 ? availableScenarios : FALLBACK_TEACHER_SCENARIOS
  const allIds = useMemo(() => scenarios.map((s) => s.id), [scenarios])

  const savedIds = useMemo(
    () => parseEnabledIds(enabledScenariosJson, allIds),
    [enabledScenariosJson, allIds]
  )

  const [draftIds, setDraftIds] = useState<string[]>(savedIds)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [warnMsg, setWarnMsg] = useState("")

  useEffect(() => {
    setDraftIds(parseEnabledIds(enabledScenariosJson, allIds))
    setWarnMsg("")
    setSavedNotice(false)
  }, [targetKey, enabledScenariosJson, allIds])

  const draftSet = useMemo(() => new Set(draftIds), [draftIds])
  const isDirty = !sameIdSet(draftIds, savedIds)

  const activePresetId = useMemo(() => {
    for (const preset of AGE_PRESETS) {
      const targetIds =
        preset.ids === null ? allIds : preset.ids.filter((id) => allIds.includes(id))
      if (targetIds.length > 0 && sameIdSet(draftIds, targetIds)) {
        return preset.id
      }
    }
    return "custom" as const
  }, [draftIds, allIds])

  function applyPreset(preset: AgePreset) {
    setWarnMsg("")
    setSavedNotice(false)
    if (preset.ids === null) {
      setDraftIds([...allIds])
      return
    }
    const next = preset.ids.filter((id) => allIds.includes(id))
    setDraftIds(next.length > 0 ? next : [...allIds])
  }

  function toggleScenario(id: string) {
    setWarnMsg("")
    setSavedNotice(false)
    setDraftIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) {
          setWarnMsg("Alespoň jeden scénář musí zůstat aktivní.")
          return prev
        }
        return prev.filter((item) => item !== id)
      }
      return [...prev, id]
    })
  }

  async function handleSave() {
    if (draftIds.length === 0) {
      setWarnMsg("Alespoň jeden scénář musí zůstat aktivní.")
      return
    }
    setSaving(true)
    setWarnMsg("")
    try {
      const ordered = allIds.filter((id) => draftSet.has(id))
      const payload = ordered.length >= allIds.length ? "" : JSON.stringify(ordered)
      await onSave(payload)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 2500)
    } catch (err) {
      setWarnMsg(err instanceof Error ? err.message : "Nepodařilo se uložit filtr scénářů.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="border-[#7F7FF0]/35 min-w-0 max-w-full overflow-x-clip">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <CardTitle className="text-base flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-[#FFD621] shrink-0" />
              <span className="break-words">Aktivní scénáře a věkový filtr</span>
            </CardTitle>
            <CardDescription className="mt-1 break-words">
              Vybráno{" "}
              <strong className="text-[#EDEDFE]">
                {draftIds.length} z {scenarios.length}
              </strong>{" "}
              scénářů pro tuto {targetLabel}.
            </CardDescription>
          </div>
          <Badge variant={activePresetId === "custom" ? "secondary" : "warning"} className="shrink-0">
            {activePresetId === "6-7"
              ? "Preset: 6.–7. třída"
              : activePresetId === "8-9"
              ? "Preset: 8.–9. třída"
              : activePresetId === "15+"
              ? "Preset: 15+ / Vše"
              : "Vlastní výběr"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 min-w-0">
        <div className="rounded-xl border border-[#7F7FF0]/30 bg-[#070042]/55 px-3.5 py-2.5 text-xs text-[#b8b8ea] flex items-start gap-2.5 leading-relaxed">
          <Info className="size-4 text-[#7F7FF0] shrink-0 mt-0.5" />
          <span className="break-words">
            I když jsou sociální sítě většinou od 13 let, mladší žáci je běžně používají. Tady můžete jedním kliknutím zvolit věkový preset nebo ručně zapnout a vypnout jednotlivé scénáře pro tuto {targetLabel}.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {AGE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`text-left rounded-xl border px-3 py-2.5 transition cursor-pointer min-w-0 ${
                  active
                    ? "border-[#FFD621] bg-[#FFD621]/15 text-[#EDEDFE] ring-1 ring-[#FFD621]/50"
                    : "border-border bg-secondary/35 hover:bg-secondary/60 text-[#EDEDFE]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm">{preset.label}</span>
                  {active && <Check className="size-4 text-[#FFD621] shrink-0" />}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5 break-words">
                  {preset.hint}
                </div>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {scenarios.map((sc) => {
            const enabled = draftSet.has(sc.id)
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => toggleScenario(sc.id)}
                className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition cursor-pointer min-w-0 ${
                  enabled
                    ? "border-emerald-400/55 bg-emerald-500/10 text-[#EDEDFE]"
                    : "border-border/70 bg-background/40 text-muted-foreground opacity-65 hover:opacity-90"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlatformLogo platform={sc.platform} className="size-8 rounded-lg shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{sc.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {sc.platform_display} · {sc.difficulty}
                    </div>
                  </div>
                </div>
                <span
                  className={`size-5 rounded-md border flex items-center justify-center shrink-0 ${
                    enabled
                      ? "bg-emerald-500 border-emerald-400 text-[#070042]"
                      : "border-border bg-background/50"
                  }`}
                >
                  {enabled && <Check className="size-3.5 stroke-[3]" />}
                </span>
              </button>
            )
          })}
        </div>

        {warnMsg && (
          <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {warnMsg}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
          <div className="text-xs text-emerald-400 font-semibold min-h-[1rem]">
            {savedNotice ? "Výběr scénářů byl uložen!" : ""}
          </div>
          <Button
            type="button"
            size="sm"
            disabled={saving || !isDirty}
            onClick={handleSave}
            className="shrink-0"
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {saving ? "Ukládám..." : "Uložit výběr scénářů"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
