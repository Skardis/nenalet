import { useCallback, useEffect, useRef, useState } from "react"
import { BookOpen, Lightbulb, Music, Sparkles, X } from "lucide-react"
import { AicekSvg, type AicekActivity, type GuideMood } from "@/components/GuideAvatar"

const CYBER_TIPS: string[] = [
  "Když na tebe někdo v chatu tlačí slovy „honem, zbývají 2 minuty“, zpomal - spěch je trik č. 1.",
  "Nikdo na bazaru nepotřebuje číslo tvojí karty ani CVC kód k tomu, aby ti poslal peníze.",
  "Na falešné adrese stačí změnit jedno písmenko (diecord místo discord). Vždy zkontroluj doménu před prvním lomítkem.",
  "SMS může díky spoofingu spadnout i do pravého vlákna od banky. Podezřelý odkaz raději neotevírej.",
  "Požádej prodejce na bazaru o fotku zboží s papírkem, na kterém je tvoje jméno a dnešní datum.",
  "Zámeček HTTPS jen šifruje přenos dat - dnes ho má během minuty i většina podvodných webů.",
  "Když ti kamarád náhle píše o peníze nebo kód ze své přezdívky, ověř si ho raději hlasovkou nebo telefonátem.",
  "Velký varovný znak: „Dostaneš odměnu, ale nikomu to neříkej, ani rodičům!“ Skutečná výhra nepotřebuje tajemství.",
  "Žádná banka ani Policie ČR nikdy nechtějí převod peněz na „bezpečný nebo záchranný účet“.",
  "Pokud po tobě někdo chce přejít z bazaru na WhatsApp nebo e-mail kvůli „chybě tlačítka Koupit“, zbystři.",
  "Fotku drahého mobilu za podezřele nízkou cenu vždy prožeň přes Google Lens nebo TinEye.",
  "Ověřovací kód z SMS nebo aplikace je jen tvůj klíč - nikomu ho nediktuj ani nepřeposílej.",
  "Nikdy si do počítače nebo mobilu neinstaluj AnyDesk či TeamViewer na pokyn cizího člověka z telefonu.",
  "Čerstvě založený profil bez recenzí + třetinová cena + platba předem je klasická bazarová past.",
  "Když ti „bankéř“ zakazuje jít na pobočku nebo mluvit s rodiči, okamžitě zavěs a zavolej na číslo ze zadní strany karty.",
  "Získal jsi nový skin? Klikni na mě tady v koutku a vyzkoušej, co mi nejvíc sluší!",
  "U osobního předání z ruky do ruky se vyzkoušením zboží na veřejném místě nejlépe vyhneš podvodníkům.",
  "Herní skiny a herní měna zdarma výměnou za přihlášení na cizím webu vždy znamenají pokus o krádež účtu.",
]

function shuffleDeck(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function randRange(minMs: number, maxMs: number): number {
  return Math.round(minMs + Math.random() * (maxMs - minMs))
}

function pickWeighted(options: { state: AicekActivity; weight: number }[]): AicekActivity {
  const total = options.reduce((acc, o) => acc + o.weight, 0)
  let r = Math.random() * total
  for (const o of options) {
    r -= o.weight
    if (r <= 0) return o.state
  }
  return options[0].state
}

function nextOrganicState(current: AicekActivity): { next: AicekActivity; durationMs: number } {
  switch (current) {
    case "idle": {
      const next = pickWeighted([
        { state: "peeking", weight: 30 },
        { state: "reading", weight: 28 },
        { state: "whistling", weight: 26 },
        { state: "stretching", weight: 16 },
      ])
      return {
        next,
        durationMs:
          next === "reading"
            ? randRange(4800, 7200)
            : next === "whistling"
            ? randRange(4500, 6800)
            : next === "stretching"
            ? randRange(2600, 3800)
            : randRange(4200, 6500),
      }
    }
    case "peeking": {
      const next = pickWeighted([
        { state: "idle", weight: 32 },
        { state: "reading", weight: 28 },
        { state: "whistling", weight: 22 },
        { state: "alert_tip", weight: 18 },
      ])
      return {
        next,
        durationMs:
          next === "alert_tip"
            ? randRange(9000, 12000)
            : next === "reading"
            ? randRange(4800, 7200)
            : randRange(4500, 7500),
      }
    }
    case "reading": {
      const next = pickWeighted([
        { state: "alert_tip", weight: 65 },
        { state: "idle", weight: 20 },
        { state: "whistling", weight: 15 },
      ])
      return {
        next,
        durationMs:
          next === "alert_tip" ? randRange(9500, 12500) : randRange(4500, 7500),
      }
    }
    case "whistling": {
      const next = pickWeighted([
        { state: "idle", weight: 45 },
        { state: "peeking", weight: 35 },
        { state: "stretching", weight: 20 },
      ])
      return {
        next,
        durationMs: next === "stretching" ? randRange(2600, 3600) : randRange(4500, 7500),
      }
    }
    case "stretching": {
      const next = pickWeighted([
        { state: "idle", weight: 50 },
        { state: "whistling", weight: 30 },
        { state: "peeking", weight: 20 },
      ])
      return { next, durationMs: randRange(4500, 7200) }
    }
    case "alert_tip":
    default: {
      const next = pickWeighted([
        { state: "idle", weight: 60 },
        { state: "peeking", weight: 25 },
        { state: "whistling", weight: 15 },
      ])
      return { next, durationMs: randRange(5000, 8200) }
    }
  }
}

export function useAliveAicek() {
  const [activity, setActivity] = useState<AicekActivity>("idle")
  const [tipText, setTipText] = useState<string | null>(null)
  const [typedLen, setTypedLen] = useState(0)

  const tipDeckRef = useRef<number[]>(shuffleDeck(CYBER_TIPS.length))
  const timerRef = useRef<number | null>(null)

  const drawTip = useCallback((): string => {
    if (tipDeckRef.current.length === 0) {
      tipDeckRef.current = shuffleDeck(CYBER_TIPS.length)
    }
    const idx = tipDeckRef.current.pop() ?? 0
    return CYBER_TIPS[idx]
  }, [])

  const scheduleNext = useCallback(
    (fromState: AicekActivity, customDelayMs?: number) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      const { next, durationMs } = nextOrganicState(fromState)
      const wait = customDelayMs ?? durationMs
      timerRef.current = window.setTimeout(() => {
        if (next === "alert_tip") {
          setTipText(drawTip())
        } else if (fromState === "alert_tip") {
          setTipText(null)
        }
        setActivity(next)
        scheduleNext(next)
      }, wait)
    },
    [drawTip]
  )

  useEffect(() => {
    // Initial calm idle pause before first organic behavior (3.5-6s)
    const initialDelay = randRange(3500, 6000)
    timerRef.current = window.setTimeout(() => {
      const { next, durationMs } = nextOrganicState("idle")
      if (next === "alert_tip") {
        setTipText(drawTip())
      }
      setActivity(next)
      scheduleNext(next, durationMs)
    }, initialDelay)

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [drawTip, scheduleNext])

  useEffect(() => {
    if (!tipText) {
      setTypedLen(0)
      return
    }
    setTypedLen(0)
    let cur = 0
    const id = window.setInterval(() => {
      cur += 2
      if (cur >= tipText.length) {
        setTypedLen(tipText.length)
        window.clearInterval(id)
      } else {
        setTypedLen(cur)
      }
    }, 24)
    return () => window.clearInterval(id)
  }, [tipText])

  const askTipNow = useCallback(() => {
    setTipText(drawTip())
    setActivity("alert_tip")
    scheduleNext("alert_tip", 11000)
  }, [drawTip, scheduleNext])

  const finishTyping = useCallback(() => {
    if (tipText) setTypedLen(tipText.length)
  }, [tipText])

  const dismissTip = useCallback(() => {
    setTipText(null)
    setActivity("idle")
    scheduleNext("idle", 5500)
  }, [scheduleNext])

  const isTypingTip = Boolean(tipText && typedLen < tipText.length)
  const mood: GuideMood =
    activity === "alert_tip"
      ? "hint"
      : activity === "whistling" || activity === "stretching"
      ? "happy"
      : "idle"

  return {
    activity,
    mood,
    tipText,
    shownTip: tipText ? tipText.slice(0, typedLen) : null,
    isTypingTip,
    finishTyping,
    askTipNow,
    dismissTip,
  }
}

interface CornerProps {
  unlockedSkinsCount: number
  totalSkinsCount: number
  onOpenWardrobe: () => void
  aliveState?: ReturnType<typeof useAliveAicek>
}

export function AliveAicekCorner({
  unlockedSkinsCount,
  totalSkinsCount,
  onOpenWardrobe,
  aliveState,
}: CornerProps) {
  const internalState = useAliveAicek()
  const state = aliveState ?? internalState

  const statusLabel =
    state.activity === "reading"
      ? "Listuju příručkou..."
      : state.activity === "whistling"
      ? "Píská si melodii"
      : state.activity === "alert_tip"
      ? "Mám rychlý tip!"
      : state.activity === "stretching"
      ? "Krátké protažení"
      : "Klikni pro změnu skinu"

  return (
    <div className="relative rounded-2xl border border-[#FFD621]/35 bg-[#100956]/90 backdrop-blur-md p-3.5 space-y-2.5 shadow-xl text-center">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD621] flex items-center gap-1.5">
          <Sparkles className="size-3 text-[#FFD621]" />
          Aičkův koutek
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={state.askTipNow}
            title="Zeptat se Aička na tip proti podvodníkům"
            className="size-6 rounded-lg bg-[#070042]/80 border border-[#7F7FF0]/35 hover:border-[#FFD621]/70 text-[#FFD621] inline-flex items-center justify-center cursor-pointer transition"
          >
            <Lightbulb className="size-3.5" />
          </button>
          <span className="text-[10px] font-bold text-[#b8b8ea]">
            {unlockedSkinsCount}/{totalSkinsCount}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenWardrobe}
        title="Otevřít šatník Aička"
        className="w-full py-2.5 px-2 rounded-xl bg-[#070042]/70 border border-[#7F7FF0]/25 hover:border-[#FFD621]/60 transition cursor-pointer group space-y-1.5"
      >
        <div className="size-24 mx-auto group-hover:scale-105 transition-transform">
          <AicekSvg
            mood={state.mood}
            activity={state.activity}
            isTalking={state.isTypingTip}
            className="w-full h-full"
          />
        </div>
        <div className="text-[11px] font-semibold text-[#b8b8ea] group-hover:text-[#FFD621] transition flex items-center justify-center gap-1">
          {state.activity === "reading" && <BookOpen className="size-3 text-[#7F7FF0]" />}
          {state.activity === "whistling" && <Music className="size-3 text-[#FFD621]" />}
          <span>{statusLabel}</span>
        </div>
      </button>

      {/* Floating Comic Chat Bubble extending to the right straight from Aiček */}
      {state.tipText && state.shownTip !== null && (
        <div
          onClick={() => {
            if (state.isTypingTip) state.finishTyping()
          }}
          title={state.isTypingTip ? "Klikni pro zobrazení celého tipu" : undefined}
          className={`absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 w-64 z-40 rounded-2xl border-2 border-[#7F7FF0]/75 bg-[#100956]/95 backdrop-blur-md px-3.5 py-2.5 text-left text-xs leading-relaxed text-[#EDEDFE] shadow-[0_14px_36px_rgba(3,0,33,0.8)] animate-in fade-in zoom-in-95 duration-200 ${
            state.isTypingTip ? "cursor-pointer" : ""
          }`}
        >
          <div className="absolute -left-2.5 top-1/2 -translate-y-1/2 size-4 rotate-45 border-l-2 border-b-2 border-[#7F7FF0]/75 bg-[#100956]" />
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD621] flex items-center gap-1">
              <Lightbulb className="size-3 shrink-0" /> Aičkův tip
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                state.dismissTip()
              }}
              aria-label="Zavřít tip"
              className="size-5 rounded-md hover:bg-white/10 text-[#b8b8ea] hover:text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="size-3" />
            </button>
          </div>
          <div className="break-words">
            {state.shownTip}
            {state.isTypingTip && (
              <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#FFD621] animate-pulse align-middle" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
