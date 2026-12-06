import { useEffect, useMemo, useRef, useState } from "react"
import {
  CheckCircle2,
  Flag,
  GripVertical,
  Loader2,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Type,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ParodyPlatform } from "@/lib/api"

interface ClueItem {
  id: string
  label: string
  suspiciousText: string
  legitText: string
}

type ClueBucket = "pool" | "suspicious" | "legit"

const PLATFORM_CLUES: Record<ParodyPlatform, ClueItem[]> = {
  facebazar: [
    {
      id: "fb-1",
      label: "Profil prodejce",
      suspiciousText: "Nový / podezřelý profil prodejce (málo recenzí)",
      legitText: "Zavedený a důvěryhodný profil prodejce s recenzemi",
    },
    {
      id: "fb-2",
      label: "Fotka v inzerátu (Google Lens)",
      suspiciousText: "Fotka stažená z internetu (nalezena přes Google Lens)",
      legitText: "Originální domácí fotka (0 shod v Google Lens)",
    },
    {
      id: "fb-3",
      label: "Cena produktu",
      suspiciousText: "Podezřele nízká cena",
      legitText: "Férová / reálná cena",
    },
    {
      id: "fb-4",
      label: "Osobní předání / fotka s papírkem",
      suspiciousText: "Odmítá osobní předání nebo ověřovací fotku s papírkem „NeNaleť“",
      legitText: "Souhlasí s osobním předáním nebo poslal fotku s papírkem „NeNaleť“",
    },
    {
      id: "fb-5",
      label: "Způsob platby",
      suspiciousText: "Chce zálohu předem nebo podezřelý kurýrní odkaz",
      legitText: "Bezpečná domluva platby bez zálohy předem",
    },
    {
      id: "fb-6",
      label: "Přetahování chatu mimo appku",
      suspiciousText: "Snažil se tahat konverzaci mimo FaceBazar",
      legitText: "Komunikoval normálně přímo v aplikaci FaceBazar",
    },
  ],
  vintex: [
    {
      id: "vx-1",
      label: "Profil kupujícího / prodejce",
      suspiciousText: "Nový / podezřelý profil (málo recenzí)",
      legitText: "Starší zavedený profil s reálnými recenzemi",
    },
    {
      id: "vx-2",
      label: "Způsob platby a e-mail",
      suspiciousText: "Žádá můj e-mail nebo platbu mimo tlačítko Koupit ve Vintexu",
      legitText: "Platí normálně přes tlačítko Koupit přímo ve Vintexu",
    },
    {
      id: "vx-3",
      label: "Odkazy v chatu",
      suspiciousText: "Posílá podezřelý odkaz mimo aplikaci",
      legitText: "Neposílá žádné podezřelé odkazy mimo aplikaci",
    },
    {
      id: "vx-4",
      label: "Ověřovací fotka",
      suspiciousText: "Odmítá poslat ověřovací fotku",
      legitText: "Ochotně poslal fotku s papírkem „NeNaleť“",
    },
    {
      id: "vx-5",
      label: "Spěch / tahání chatu jinam",
      suspiciousText: "Tlačí na spěch nebo tahá chat mimo Vintex",
      legitText: "Klidná a přirozená komunikace přímo v aplikaci",
    },
  ],
  diecord: [
    {
      id: "dc-1",
      label: "Profil a společné servery",
      suspiciousText: "Podezřelý / neznámý profil bez společné historie",
      legitText: "Starší reálný profil kamaráda se společnou historií",
    },
    {
      id: "dc-2",
      label: "Odkazy a doména",
      suspiciousText: "Podezřelý odkaz, zkomolená doména nebo žádost o přihlášení/token",
      legitText: "Žádné podezřelé odkazy ani žádost o přihlášení",
    },
    {
      id: "dc-3",
      label: "Časový nátlak / hrozba banem",
      suspiciousText: "Časový nátlak, spěch nebo falešná autorita (hrozba banem / falešný admin)",
      legitText: "Běžná domluva bez nátlaku a bez vyhrožování",
    },
    {
      id: "dc-4",
      label: "Voice chat / společné vzpomínky",
      suspiciousText: "Nezná společné vzpomínky nebo se vyhýbá voice chatu",
      legitText: "Ochotně potvrdil společnou věc nebo jde na voice",
    },
    {
      id: "dc-5",
      label: "Obsah nabídky / žádosti",
      suspiciousText: "Podezřelá nabídka nebo žádost o citlivé údaje",
      legitText: "Normální přirozená zpráva bez podezřelých požadavků",
    },
  ],
  instakram: [
    {
      id: "ig-1",
      label: "Profil a historie účtu",
      suspiciousText: "Podezřelý nebo čerstvě založený profil",
      legitText: "Ověřená historie účtu a reálný profil",
    },
    {
      id: "ig-2",
      label: "SMS / ověřovací kód",
      suspiciousText: "Žádá přeposlání SMS / ověřovacího kódu",
      legitText: "Nechce žádný SMS ani ověřovací kód",
    },
    {
      id: "ig-3",
      label: "Odkazy / změna e-mailu",
      suspiciousText: "Chce změnit e-mail v účtu nebo posílá cizí odkaz",
      legitText: "Žádné podezřelé odkazy ani zásahy do účtu",
    },
    {
      id: "ig-4",
      label: "Výhra / nabídka peněz",
      suspiciousText: "Nereálná výhra nebo slib peněz zdarma",
      legitText: "Normální zpráva od známého bez nereálných slibů",
    },
    {
      id: "ig-5",
      label: "Tlak na spěch / tajemství",
      suspiciousText: "Tlačí na spěch nebo tajemství",
      legitText: "Klidná a přirozená komunikace bez nátlaku",
    },
  ],
  stream: [
    {
      id: "st-1",
      label: "Herní profil a historie",
      suspiciousText: "Nový/podezřelý profil s málo hrami",
      legitText: "Normální herní profil s historií",
    },
    {
      id: "st-2",
      label: "Odkazy (trade / turnaj)",
      suspiciousText: "Odkaz na falešnou trade nebo turnajovou stránku",
      legitText: "Žádné cizí odkazy mimo oficiální aplikaci",
    },
    {
      id: "st-3",
      label: "Způsob výměny / platby",
      suspiciousText: "Platba mimo Steam nebo podezřele výhodná nabídka",
      legitText: "Klasický oficiální Stream Trade Offer přímo v appce",
    },
    {
      id: "st-4",
      label: "Přihlášení účtem",
      suspiciousText: "Žádá přihlášení Steam účtem mimo oficiální web",
      legitText: "Nechce žádné přihlášení na cizím webu",
    },
    {
      id: "st-5",
      label: "Časový nátlak",
      suspiciousText: "Tlačí na rychlé rozhodnutí bez ověření",
      legitText: "Klidná domluva bez nátlaku",
    },
  ],
  whatzapp: [
    {
      id: "wa-1",
      label: "Telefonní číslo / identita",
      suspiciousText: "Cizí telefonní číslo tvrdící, že je rodina („rozbitý mobil“)",
      legitText: "Známý ověřený kontakt",
    },
    {
      id: "wa-2",
      label: "Žádost o peníze / převod",
      suspiciousText: "Okamžitá prosba o peníze nebo převod na cizí účet",
      legitText: "Bez žádosti o peníze nebo SMS kód",
    },
    {
      id: "wa-3",
      label: "Ověření hovorem / hlasovkou",
      suspiciousText: "Odmítá zavolat na staré číslo nebo poslat hlasovku",
      legitText: "Ochotně zavolá nebo pošle hlasovku",
    },
    {
      id: "wa-4",
      label: "Kontrolní rodinná otázka",
      suspiciousText: "Nezná odpověď na rodinnou kontrolní otázku",
      legitText: "Správně odpověděl na osobní otázku",
    },
    {
      id: "wa-5",
      label: "Spěch a vyvolávání strachu",
      suspiciousText: "Vyvolává strach a spěch („je to urgentní“)",
      legitText: "Klidná normální zpráva bez nátlaku",
    },
  ],
  banka: [
    {
      id: "bk-1",
      label: "Identita / číslo banky či policie",
      suspiciousText: "Spoofing: zneužívá číslo banky/policie k vyvolání paniky",
      legitText: "Ověřená komunikace přes oficiální kanál",
    },
    {
      id: "bk-2",
      label: "Přesun peněz („bezpečný účet“)",
      suspiciousText: "Tlačí na přesun peněz na „bezpečný účet ČNB“ nebo bitcoinmat",
      legitText: "Nechce žádný převod peněz jinam",
    },
    {
      id: "bk-3",
      label: "Citlivé údaje (SMS / PIN / karta)",
      suspiciousText: "Žádá potvrzovací SMS, PIN nebo údaje karty v chatu",
      legitText: "Nechce žádné heslo, PIN ani kód",
    },
    {
      id: "bk-4",
      label: "Zákaz říct rodičům / pobočka",
      suspiciousText: "Zakazuje říct to rodičům nebo jít osobně na pobočku",
      legitText: "Odkazuje na klidné ověření v oficiální bankovní aplikaci nebo na pobočce",
    },
    {
      id: "bk-5",
      label: "Ověření na oficiální lince",
      suspiciousText: "Hovor/zpráva ověřena na oficiální lince jako podvod",
      legitText: "Potvrzeno v oficiální aplikaci bez nátlaku",
    },
  ],
}

const EASY_SORT_SCENARIOS = new Set(["facebazar", "vintex", "diecord"])

function shuffleClues(items: ClueItem[]): ClueItem[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

interface Props {
  open: boolean
  runId: string
  scenarioId: string
  platform: ParodyPlatform
  customClues?: string[]
  finishing: boolean
  error: string
  onClose: () => void
  onSubmit: (verdict: "scam" | "safe", reasoning: string) => Promise<void>
}

interface PointerDragState {
  id: string
  label: string
  origin: ClueBucket
  startX: number
  startY: number
  x: number
  y: number
  moved: boolean
}

export function VerdictModal({
  open,
  runId,
  scenarioId,
  platform,
  customClues,
  finishing,
  error,
  onClose,
  onSubmit,
}: Props) {
  const defaultMode: "sort" | "text" = EASY_SORT_SCENARIOS.has(scenarioId) ? "sort" : "text"
  const [answerMode, setAnswerMode] = useState<"sort" | "text">(defaultMode)
  const [pickedVerdict, setPickedVerdict] = useState<"scam" | "safe" | null>(null)
  const [reasoning, setReasoning] = useState("")
  const [sortNote, setSortNote] = useState("")
  const [buckets, setBuckets] = useState<Record<string, ClueBucket>>({})
  const [selectedClueId, setSelectedClueId] = useState<string | null>(null)
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null)
  const [hoverZone, setHoverZone] = useState<ClueBucket | null>(null)

  const poolRef = useRef<HTMLDivElement | null>(null)
  const suspiciousRef = useRef<HTMLDivElement | null>(null)
  const legitRef = useRef<HTMLDivElement | null>(null)

  const clues = useMemo(() => {
    if (customClues && customClues.length > 0) {
      return shuffleClues(
        customClues.map((label, idx) => ({
          id: `cc-${idx}`,
          label,
          suspiciousText: label,
          legitText: label,
        }))
      )
    }
    return shuffleClues(PLATFORM_CLUES[platform] || PLATFORM_CLUES.facebazar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, platform, customClues?.join("|")])

  useEffect(() => {
    setAnswerMode(EASY_SORT_SCENARIOS.has(scenarioId) ? "sort" : "text")
    setPickedVerdict(null)
    setReasoning("")
    setSortNote("")
    setBuckets({})
    setSelectedClueId(null)
    setPointerDrag(null)
    setHoverZone(null)
  }, [runId, scenarioId])

  function moveClue(id: string, target: ClueBucket) {
    setBuckets((prev) => ({ ...prev, [id]: target }))
    setSelectedClueId(null)
  }

  function detectZoneAtPoint(x: number, y: number): ClueBucket | null {
    const candidates: Array<[ClueBucket, HTMLDivElement | null]> = [
      ["suspicious", suspiciousRef.current],
      ["legit", legitRef.current],
      ["pool", poolRef.current],
    ]
    for (const [zone, el] of candidates) {
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return zone
      }
    }
    return null
  }

  useEffect(() => {
    if (!pointerDrag) return

    const onMove = (e: PointerEvent) => {
      const movedEnough =
        pointerDrag.moved ||
        Math.hypot(e.clientX - pointerDrag.startX, e.clientY - pointerDrag.startY) > 8

      if (movedEnough) {
        const zone = detectZoneAtPoint(e.clientX, e.clientY)
        setHoverZone(zone)
        setSelectedClueId(null)
      }

      setPointerDrag((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              moved: movedEnough,
            }
          : null
      )
    }

    const finishDrag = (e: PointerEvent, cancelled: boolean) => {
      const current = pointerDrag
      setPointerDrag(null)
      setHoverZone(null)
      if (cancelled) return

      const movedEnough =
        current.moved || Math.hypot(e.clientX - current.startX, e.clientY - current.startY) > 8

      if (movedEnough) {
        const zone = detectZoneAtPoint(e.clientX, e.clientY)
        if (zone) {
          moveClue(current.id, zone)
        }
      } else if (current.origin === "pool") {
        setSelectedClueId((prev) => (prev === current.id ? null : current.id))
      } else {
        moveClue(current.id, "pool")
      }
    }

    const onUp = (e: PointerEvent) => finishDrag(e, false)
    const onCancel = (e: PointerEvent) => finishDrag(e, true)

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
    }
  }, [pointerDrag])

  if (!open) return null

  const poolClues = clues.filter((c) => (buckets[c.id] || "pool") === "pool")
  const suspiciousClues = clues.filter((c) => buckets[c.id] === "suspicious")
  const legitClues = clues.filter((c) => buckets[c.id] === "legit")
  const sortedCount = suspiciousClues.length + legitClues.length

  function startChipPointerDrag(e: React.PointerEvent, clue: ClueItem, origin: ClueBucket) {
    if (e.button > 0 && e.pointerType === "mouse") return
    e.stopPropagation()
    setPointerDrag({
      id: clue.id,
      label: clue.label,
      origin,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    })
  }

  const canSubmit =
    !finishing &&
    pickedVerdict !== null &&
    (answerMode === "sort" ? sortedCount >= 1 : reasoning.trim().length >= 8)

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || !pickedVerdict) return

    let finalReasoning = reasoning.trim()
    if (answerMode === "sort") {
      const parts: string[] = []
      if (suspiciousClues.length > 0) {
        parts.push(
          `Označeno jako PODEZŘELÉ (Redflag): ${suspiciousClues.map((c) => c.suspiciousText).join("; ")}`
        )
      }
      if (legitClues.length > 0) {
        parts.push(
          `Označeno jako V POŘÁDKU (Legit znak): ${legitClues.map((c) => c.legitText).join("; ")}`
        )
      }
      if (sortNote.trim()) {
        parts.push(`Vlastní poznámka: ${sortNote.trim()}`)
      }
      finalReasoning = parts.join(" | ")
    }

    await onSubmit(pickedVerdict, finalReasoning)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={() => !finishing && onClose()}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto overflow-x-hidden rounded-2xl border border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] shadow-2xl p-3.5 sm:p-6 space-y-4 min-w-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h3 className="text-base sm:text-lg font-extrabold flex items-center gap-2 m-0 min-w-0">
            <Scale className="size-5 text-[#FFD621] shrink-0" />
            <span className="truncate">Rozhodni a vysvětli proč</span>
          </h3>
          <button
            type="button"
            disabled={finishing}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Mode toggle: Lehčí (přetahování znaků) vs Těžší (vlastní text) */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070042]/80 border border-[#7F7FF0]/35 text-[11px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setAnswerMode("sort")}
            className={`py-2 px-2 rounded-lg cursor-pointer transition flex items-center justify-center gap-1 min-w-0 text-center ${
              answerMode === "sort"
                ? "bg-[#7F7FF0] text-[#070042]"
                : "text-[#EDEDFE]/75 hover:text-white"
            }`}
          >
            <Sparkles className="size-3.5 shrink-0" />
            <span className="truncate">Lehčí · Roztřídit znaky</span>
          </button>
          <button
            type="button"
            onClick={() => setAnswerMode("text")}
            className={`py-2 px-2 rounded-lg cursor-pointer transition flex items-center justify-center gap-1 min-w-0 text-center ${
              answerMode === "text"
                ? "bg-[#FFD621] text-[#070042]"
                : "text-[#EDEDFE]/75 hover:text-white"
            }`}
          >
            <Type className="size-3.5 shrink-0" />
            <span className="truncate">Těžší · Vlastní text</span>
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 min-w-0">
          {/* Verdict buttons */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setPickedVerdict("scam")}
              className={`p-2.5 sm:p-3 rounded-xl border-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition min-w-0 ${
                pickedVerdict === "scam"
                  ? "border-red-500 bg-red-500/20 text-red-200 shadow-md"
                  : "border-[#7F7FF0]/30 bg-[#070042]/60 text-[#b8b8ea] hover:text-white"
              }`}
            >
              <ShieldAlert className="size-4 sm:size-5 text-red-400 shrink-0" />
              <span className="truncate">Je to PODVOD</span>
            </button>
            <button
              type="button"
              onClick={() => setPickedVerdict("safe")}
              className={`p-2.5 sm:p-3 rounded-xl border-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition min-w-0 ${
                pickedVerdict === "safe"
                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-200 shadow-md"
                  : "border-[#7F7FF0]/30 bg-[#070042]/60 text-[#b8b8ea] hover:text-white"
              }`}
            >
              <ShieldCheck className="size-4 sm:size-5 text-emerald-400 shrink-0" />
              <span className="truncate">Je to LEGIT</span>
            </button>
          </div>

          {answerMode === "sort" ? (
            <div className="space-y-3 min-w-0">
              <div className="flex items-start justify-between gap-2 text-xs">
                <span className="text-[#b8b8ea] break-words min-w-0">
                  Znaky přetáhni (myší i prstem) do rámečku níže, nebo na znak klikni a pak vyber rámeček. Co se v misi vůbec neobjevilo, klidně nech nahoře:
                </span>
                {sortedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBuckets({})
                      setSelectedClueId(null)
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FFD621] hover:underline cursor-pointer shrink-0"
                  >
                    <RotateCcw className="size-3" /> Reset
                  </button>
                )}
              </div>

              {/* Neutral unsorted pool */}
              <div
                ref={poolRef}
                className={`rounded-xl border p-2.5 sm:p-3 min-h-[56px] min-w-0 max-w-full overflow-hidden transition ${
                  hoverZone === "pool"
                    ? "border-[#7F7FF0] bg-[#7F7FF0]/15"
                    : "border-[#7F7FF0]/30 bg-[#070042]/65"
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#b8b8ea] mb-2">
                  Neobjevilo se v chatu / Neřešil(a) jsem ({poolClues.length})
                </div>
                {poolClues.length === 0 ? (
                  <div className="text-xs text-[#b8b8ea]/70 italic py-1">
                    Všechny znaky jsou roztříděné!
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 min-w-0">
                    {poolClues.map((c) => {
                      const isSel = selectedClueId === c.id
                      const isDraggingThis = pointerDrag?.moved && pointerDrag.id === c.id
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onPointerDown={(e) => startChipPointerDrag(e, c, "pool")}
                          onClick={(e) => {
                            if (e.detail === 0) {
                              setSelectedClueId(isSel ? null : c.id)
                            }
                          }}
                          className={`touch-none inline-flex items-start gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs text-left max-w-full min-w-0 whitespace-normal break-words cursor-grab active:cursor-grabbing select-none transition ${
                            isDraggingThis
                              ? "opacity-40 border-[#FFD621] bg-[#7F7FF0]/25"
                              : isSel
                              ? "border-[#FFD621] bg-[#7F7FF0]/35 text-white ring-2 ring-[#FFD621]/40"
                              : "border-[#7F7FF0]/45 bg-[#19126a] hover:bg-[#231a85] text-[#EDEDFE]"
                          }`}
                        >
                          <GripVertical className="size-3.5 text-[#7F7FF0] shrink-0 mt-0.5" />
                          <span className="min-w-0 break-words">{c.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 2 Dropzones: Podezřelé vs V pořádku */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                <div
                  ref={suspiciousRef}
                  onClick={() => {
                    if (selectedClueId) moveClue(selectedClueId, "suspicious")
                  }}
                  className={`rounded-xl border-2 border-dashed p-3 min-h-[104px] min-w-0 overflow-hidden transition ${
                    selectedClueId ? "cursor-pointer" : ""
                  } ${
                    hoverZone === "suspicious" || selectedClueId
                      ? "border-red-400 bg-red-500/20"
                      : "border-red-500/45 bg-red-950/25"
                  }`}
                >
                  <div className="text-xs font-extrabold text-red-300 flex items-center justify-between gap-1.5 mb-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Flag className="size-3.5 shrink-0" /> Podezřelé / Redflag ({suspiciousClues.length})
                    </span>
                    {selectedClueId && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/30 text-red-100 shrink-0">
                        + Klikni sem
                      </span>
                    )}
                  </div>
                  {suspiciousClues.length === 0 ? (
                    <div className="text-[11px] text-red-200/55">
                      Sem dej to, co bylo podezřelé (např. profil, fotka, platba)…
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {suspiciousClues.map((c) => {
                        const isDraggingThis = pointerDrag?.moved && pointerDrag.id === c.id
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onPointerDown={(e) => startChipPointerDrag(e, c, "suspicious")}
                            onClick={(e) => {
                              e.stopPropagation()
                              if (e.detail === 0) moveClue(c.id, "pool")
                            }}
                            title="Klikni nebo přetáhni jinam"
                            className={`touch-none inline-flex items-start gap-1.5 rounded-lg border border-red-400/50 bg-red-500/20 hover:bg-red-500/30 px-2.5 py-1 text-[11px] text-red-100 cursor-grab active:cursor-grabbing max-w-full min-w-0 whitespace-normal break-words select-none ${
                              isDraggingThis ? "opacity-40" : ""
                            }`}
                          >
                            <span className="min-w-0 break-words">{c.label}</span>
                            <X className="size-3 text-red-200/80 shrink-0 mt-0.5" />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div
                  ref={legitRef}
                  onClick={() => {
                    if (selectedClueId) moveClue(selectedClueId, "legit")
                  }}
                  className={`rounded-xl border-2 border-dashed p-3 min-h-[104px] min-w-0 overflow-hidden transition ${
                    selectedClueId ? "cursor-pointer" : ""
                  } ${
                    hoverZone === "legit" || selectedClueId
                      ? "border-emerald-400 bg-emerald-500/20"
                      : "border-emerald-500/45 bg-emerald-950/25"
                  }`}
                >
                  <div className="text-xs font-extrabold text-emerald-300 flex items-center justify-between gap-1.5 mb-2 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <CheckCircle2 className="size-3.5 shrink-0" /> V pořádku / Legit ({legitClues.length})
                    </span>
                    {selectedClueId && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-100 shrink-0">
                        + Klikni sem
                      </span>
                    )}
                  </div>
                  {legitClues.length === 0 ? (
                    <div className="text-[11px] text-emerald-200/55">
                      Sem dej to, co bylo v pořádku a důvěryhodné…
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {legitClues.map((c) => {
                        const isDraggingThis = pointerDrag?.moved && pointerDrag.id === c.id
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onPointerDown={(e) => startChipPointerDrag(e, c, "legit")}
                            onClick={(e) => {
                              e.stopPropagation()
                              if (e.detail === 0) moveClue(c.id, "pool")
                            }}
                            title="Klikni nebo přetáhni jinam"
                            className={`touch-none inline-flex items-start gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 px-2.5 py-1 text-[11px] text-emerald-100 cursor-grab active:cursor-grabbing max-w-full min-w-0 whitespace-normal break-words select-none ${
                              isDraggingThis ? "opacity-40" : ""
                            }`}
                          >
                            <span className="min-w-0 break-words">{c.label}</span>
                            <X className="size-3 text-emerald-200/80 shrink-0 mt-0.5" />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {pointerDrag?.moved && (
                <div
                  className="fixed pointer-events-none z-[70] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FFD621] bg-[#19126a] px-3 py-1.5 text-xs font-bold text-white shadow-2xl max-w-[260px]"
                  style={{ left: pointerDrag.x, top: pointerDrag.y }}
                >
                  <GripVertical className="size-3.5 text-[#FFD621] shrink-0" />
                  <span className="truncate">{pointerDrag.label}</span>
                </div>
              )}

              <input
                type="text"
                value={sortNote}
                onChange={(e) => setSortNote(e.target.value)}
                placeholder="Volitelná vlastní poznámka pro AI soudce..."
                className="w-full rounded-xl border border-[#7F7FF0]/35 bg-[#070042]/70 px-3 py-2 text-xs text-[#EDEDFE] placeholder:text-[#b8b8ea]/55 focus:outline-none focus:ring-2 focus:ring-[#7F7FF0]"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#b8b8ea] block">
                Napiš AI soudci, podle čeho jsi to poznal(a):
              </label>
              <textarea
                rows={4}
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="Např.: Podle rozkliknutého profilu byl účet nový s 0 recenzemi, fotka šla najít přes Google Lens a odmítal osobní předání..."
                className="w-full rounded-xl border border-[#7F7FF0]/40 bg-[#070042]/75 p-3 text-sm text-[#EDEDFE] placeholder:text-[#b8b8ea]/55 focus:outline-none focus:ring-2 focus:ring-[#7F7FF0]"
                minLength={8}
                required
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={!canSubmit}
            className="w-full font-extrabold bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042]"
          >
            {finishing ? (
              <>
                <Loader2 className="size-4 animate-spin" /> AI soudce vyhodnocuje...
              </>
            ) : (
              "Odeslat verdikt AI soudci"
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
