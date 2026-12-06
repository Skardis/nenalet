import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  X,
  Sparkles,
  CheckCircle2,
  XCircle,
  Circle,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  MousePointerClick,
  Brain,
  ShieldAlert,
  ScanSearch,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { CopyPhotoButton, getGoogleLensUrl } from "@/components/PhotoTools"
import { AicekSvg, GuideAvatar } from "@/components/GuideAvatar"
import { GlossaryText } from "@/components/GlossaryText"
import { getSkinUnlockedAtLevel } from "@/lib/aicekSkins"
import { api, resolveMediaUrl, type Lesson, type LessonResult } from "@/lib/api"

interface Props {
  lesson: Lesson
  userId: string
  onCompleted: (result: LessonResult) => void
  onClose: () => void
}

interface Hotspot {
  label: string
  snippet: string
  tip: string
}

interface InteractiveExample {
  sender: string
  prefix: string
  hotspots: Hotspot[]
  suffix: string
}

const INTERACTIVE_EXAMPLES: Record<string, InteractiveExample> = {
  "l1-s1": {
    sender: "Marek_CZ (Diecord)",
    prefix: "Čau!! Prosím potřebuju rychle pomoct! ",
    hotspots: [
      {
        label: "Umělý spěch",
        snippet: "Končí to za 2 minuty!",
        tip: "Tohle je jasný Redflag (varovný znak): manipulace časem! Scammer tě tlačí do kouta, aby ses nestihl(a) zamyslet nebo mu zavolat.",
      },
      {
        label: "Neověřený odkaz",
        snippet: "Klikni a přihlas se tady hned",
        tip: "Phishing trik: nikdy nezadávej heslo přes cizí odkaz ze zprávy. V misi i v reálném životě vždy nejdřív rozklikni profil odesílatele!",
      },
      {
        label: "FOMO návnada",
        snippet: "jinak propadne výhra 1 000 Kč!",
        tip: "FOMO (strach, že o něco přijdeš) vypíná opatrnost. Navíc se v misích můžeš kdykoli zeptat na kontrolní otázku nebo hlasovku.",
      },
    ],
    suffix: "",
  },
  "l1-s2": {
    sender: "+420 739 814 209 (WhatZapp)",
    prefix: "",
    hotspots: [
      {
        label: "Falešná autorita",
        snippet: "Tady máma, rozbil se mi mobil.",
        tip: "Tohle je Falešná autorita: podvodník se vydává za rodiče, učitele nebo admina z neznámého čísla bez společných skupin. Vždy zavolej na původní číslo nebo dej kontrolní otázku!",
      },
      {
        label: "Strach a panika",
        snippet: "Jestli hned nezaplatíš, odpojí nám internet!",
        tip: "Manipulace strachem má vyvolat paniku. Využij právo si protistranu prověřit - chtěj krátkou hlasovku, poctivý člověk nemá důvod se vymlouvat.",
      },
      {
        label: "Citové vydírání",
        snippet: "Myslela jsem, že mi pomůžeš!",
        tip: "Hraní na vinu je častá past. A kdyby sis v chatu nebyl(a) jistý(á), vždycky si můžeš zavolat mě (Aička) na pomoc!",
      },
    ],
    suffix: "",
  },
  "l2-s1": {
    sender: "Pro_Trader_CS (Stream)",
    prefix: "Mrkni na ten náš trade tady: ",
    hotspots: [
      {
        label: "Typosquatting v adrese",
        snippet: "https://stream-verify",
        tip: "Pozor na Typosquatting! Oficiální web je steamcommunity.com, ne „stream“, „diecord“ nebo „instakram“. Stačí jedno změněné písmenko.",
      },
      {
        label: "Podezřelá koncovka",
        snippet: "-skins.top/login",
        tip: "Scam weby často používají levné koncovky jako .top nebo .xyz. Vždy kontroluj celou doménu před prvním lomítkem!",
      },
    ],
    suffix: " a potvrď účet.",
  },
  "l2-s2": {
    sender: "Admin_Helper (Herní chat)",
    prefix: "Vyhrál jsi 10 000 mincí! ",
    hotspots: [
      {
        label: "Nereálná odměna",
        snippet: "10 000 mincí zdarma",
        tip: "Nic drahého na internetu není úplně zadarmo. Všechny herní obchody (Stream, Vintex) dělej výhradně přes oficiální tlačítka uvnitř appky!",
      },
      {
        label: "Zákaz říct rodičům",
        snippet: "ale nikomu to neříkej, ani rodičům!",
        tip: "Obrovský Redflag! Jakmile po tobě někdo chce tajemství před rodiči, chce tvůj e-mail nebo platbu předem, okamžitě konči.",
      },
    ],
    suffix: "",
  },
  "l3-s1": {
    sender: "FaceBazar / Vintex Inzerát",
    prefix: "Prodám PlayStation 5. ",
    hotspots: [
      {
        label: "Podezřelá fotka",
        snippet: "[Fotka z internetu / e-shopu]",
        tip: "Podvodník věc nemá doma a fotku stáhne z webu. V misích a hlavně v reálném životě na Bazoši či Vintedu ji ověř přes Reverse Image Search!",
      },
      {
        label: "Ověření fotkou s cedulkou",
        snippet: "Požádej o fotku s tvým jménem na papírku",
        tip: "Skvělý trik do života: napiš prodejci o novou fotku s tvým jménem a datem na papírku! Legit prodejce ji pošle, scammer se vymluví.",
      },
      {
        label: "Rozklikni profil",
        snippet: "Stáří účtu · Recenze · Chování",
        tip: "Nikdy nedej jen na cenu nebo jednu fotku! Vždy rozklikni profil prodejce, ale pozor, i starší účet může být kradený, rozhoduje chování v chatu.",
      },
    ],
    suffix: "",
  },
  "l3-s2": {
    sender: "Reverse Image Search v praxi",
    prefix: "Postup pro mise i reálný život: ",
    hotspots: [
      {
        label: "Zkopíruj obrázek",
        snippet: "Klikni na Zkopírovat obrázek",
        tip: "Tlačítko uloží fotku přímo do schránky. V reálném životě stačí kliknout pravým tlačítkem na obrázek v inzerátu a dát „Kopírovat obrázek“.",
      },
      {
        label: "Google Lens / TinEye",
        snippet: "Vlož (Ctrl+V) do Google Lens nebo TinEye",
        tip: "Pokud Google Lens nebo TinEye najde fotku na Wikipedii, v recenzích nebo na cizím bazaru, je to Redflag - prodejce ji jen ukradl z webu!",
      },
    ],
    suffix: "",
  },
  "l4-s1": {
    sender: "Příchozí SMS · BankaBohemia (+420 800 123 456)",
    prefix: "",
    hotspots: [
      {
        label: "Spoofing čísla",
        snippet: "BankaBohemia (+420 800 123 456)",
        tip: "Útočník umí pomocí tzv. spoofingu napodobit skutečné číslo banky i policie - SMS dokonce spadne do stejného vlákna! Nikdy proto nevěř jen zobrazenému číslu.",
      },
      {
        label: "Falešný úvěr",
        snippet: "Na váš účet byl schválen úvěr 80 000 Kč z Brna.",
        tip: "Vyvolá okamžitou paniku! Cílem je vyděsit tě tak, abys bez přemýšlení poslouchal(a) další pokyny podvodníka.",
      },
      {
        label: "Návnada na falešného policistu",
        snippet: "Vyčkejte na hovor kpt. Nováka z PČR.",
        tip: "Klasická kombinace „Banka × Policie“: nejdřív zavolá ‚bankéř‘, pak ‚kriminalista‘, aby vypadali maximálně důvěryhodně. Vždy hovor polož a sám zavolej na číslo ze zadní strany karty!",
      },
    ],
    suffix: "",
  },
  "l4-s2": {
    sender: "Hlasový hovor · „kpt. Novák (PČR)“",
    prefix: "Případ je přísně tajný! ",
    hotspots: [
      {
        label: "Izolace od rodičů",
        snippet: "Nikomu to neříkejte, ani rodičům!",
        tip: "Skutečná banka ani Policie ČR ti NIKDY nezakážou poradit se s rodiči nebo přijít osobně na pobočku. Zákaz tajemství = 100% podvod!",
      },
      {
        label: "Falešný „bezpečný účet“",
        snippet: "převeďte úspory na chráněný účet ČNB nebo vložte hotovost do bitcoinmatu!",
        tip: "Žádný ‚bezpečný účet ČNB‘ pro přesun tvých peněz neexistuje! Jakmile peníze odešleš nebo vložíš do bitcoinmatu, jdou rovnou útočníkovi.",
      },
    ],
    suffix: "",
  },
}

interface ShuffledOption {
  text: string
  origIndex: number
}

function shuffleOptions(options: string[]): ShuffledOption[] {
  const arr = options.map((text, origIndex) => ({ text, origIndex }))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function shuffleIndices(length: number, avoidFirst?: number | null): number[] {
  const arr = Array.from({ length }, (_, i) => i)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  if (avoidFirst !== null && avoidFirst !== undefined && arr.length > 1 && arr[0] === avoidFirst) {
    const swapIdx = arr.length - 1
    ;[arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]]
  }
  return arr
}

const QUIZ_STREAK_TARGET = 2

function LessonHeaderIcon({ icon }: { icon: string }) {
  switch (icon) {
    case "brain":
    case "🧠":
      return <Brain className="size-7 text-[#FFD621]" />
    case "shield":
    case "🕵️":
      return <ShieldAlert className="size-7 text-[#7F7FF0]" />
    default:
      return <ScanSearch className="size-7 text-[#FFD621]" />
  }
}

export function LessonView({ lesson, userId, onCompleted, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [hotspotIdx, setHotspotIdx] = useState(0)
  const [selectedOrigIndex, setSelectedOrigIndex] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [finishedResult, setFinishedResult] = useState<LessonResult | null>(null)
  const [finalLessonScore, setFinalLessonScore] = useState(100)
  const [error, setError] = useState("")

  // Adaptive quiz state (2 consecutive correct answers from randomized 10-question pool)
  const [phase, setPhase] = useState<"slides" | "quiz">("slides")
  const [quizQueue, setQuizQueue] = useState<number[]>([])
  const [currentQuizIdx, setCurrentQuizIdx] = useState<number | null>(null)
  const [quizStreak, setQuizStreak] = useState(0)
  const [quizAttempts, setQuizAttempts] = useState(0)
  const [quizCorrect, setQuizCorrect] = useState(0)
  const [quizRoundKey, setQuizRoundKey] = useState(0)

  // Flying Aiček position + typewriter synced state
  const railRef = useRef<HTMLDivElement>(null)
  const hotspotRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [aicekX, setAicekX] = useState(32)
  const [isFlying, setIsFlying] = useState(false)
  const [typedLen, setTypedLen] = useState(0)

  const quizPool = lesson.quiz_pool ?? []
  const hasAdaptiveQuiz = quizPool.length > 0
  const walkthroughSlides = useMemo(
    () => (hasAdaptiveQuiz ? lesson.slides.filter((s) => s.kind !== "quiz") : lesson.slides),
    [hasAdaptiveQuiz, lesson.slides]
  )

  const activeSlide =
    phase === "quiz" && hasAdaptiveQuiz && currentQuizIdx !== null
      ? quizPool[currentQuizIdx]
      : walkthroughSlides[index]
  const slide = activeSlide ?? walkthroughSlides[0] ?? quizPool[0]
  const isQuestion = slide.kind === "quiz" || slide.kind === "practice"

  const totalLinearQuizzes = walkthroughSlides.filter(
    (s) => s.kind === "quiz" || s.kind === "practice"
  ).length
  const totalSteps = walkthroughSlides.length + (hasAdaptiveQuiz ? QUIZ_STREAK_TARGET : 0)
  const completedSteps =
    phase === "slides"
      ? index + (checked || !isQuestion ? 1 : 0)
      : walkthroughSlides.length + quizStreak
  const progress = Math.min(100, Math.round((completedSteps / Math.max(1, totalSteps)) * 100))

  const shuffledOptions = useMemo(
    () => shuffleOptions(slide.options || []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slide.id, quizRoundKey]
  )

  const interactiveExample = slide.kind === "info" ? INTERACTIVE_EXAMPLES[slide.id] : undefined
  const activeHotspot = interactiveExample?.hotspots[hotspotIdx]
  const activeTip = activeHotspot?.tip || ""

  // Measure horizontal target under the active highlighted clue so Aiček literally flies to it
  useLayoutEffect(() => {
    if (!interactiveExample) return
    const updatePos = () => {
      const railEl = railRef.current
      const btnEl = hotspotRefs.current[hotspotIdx]
      if (!railEl || !btnEl) return
      const railRect = railEl.getBoundingClientRect()
      const btnRect = btnEl.getBoundingClientRect()
      const center = btnRect.left - railRect.left + btnRect.width / 2 - 36
      const clamped = Math.max(8, Math.min(center, railRect.width - 80))
      setAicekX(clamped)
    }
    updatePos()
    window.addEventListener("resize", updatePos)
    return () => window.removeEventListener("resize", updatePos)
  }, [interactiveExample, hotspotIdx, slide.id])

  // Brief flight tilt when moving between clues
  useEffect(() => {
    if (!interactiveExample) return
    setIsFlying(true)
    const t = window.setTimeout(() => setIsFlying(false), 450)
    return () => window.clearTimeout(t)
  }, [interactiveExample, hotspotIdx, slide.id])

  // Typewriter reveal for Aiček's explanation while his mouth animates talking
  useEffect(() => {
    if (!activeTip) {
      setTypedLen(0)
      return
    }
    setTypedLen(0)
    let cur = 0
    const id = window.setInterval(() => {
      cur += 2
      if (cur >= activeTip.length) {
        setTypedLen(activeTip.length)
        window.clearInterval(id)
      } else {
        setTypedLen(cur)
      }
    }, 22)
    return () => window.clearInterval(id)
  }, [activeTip, slide.id, hotspotIdx])

  const stillTypingTip = Boolean(activeTip && typedLen < activeTip.length)
  const isLastHotspot = Boolean(
    interactiveExample && hotspotIdx + 1 >= interactiveExample.hotspots.length
  )

  const isCorrect =
    isQuestion &&
    selectedOrigIndex !== null &&
    slide.correct_index !== undefined &&
    slide.correct_index !== null &&
    selectedOrigIndex === slide.correct_index

  function drawFromPool(queue: number[], lastIdx: number | null) {
    const source =
      queue.length > 0 ? queue : shuffleIndices(quizPool.length, lastIdx)
    const [nextIdx, ...rest] = source
    setCurrentQuizIdx(nextIdx)
    setQuizQueue(rest)
    setQuizRoundKey((k) => k + 1)
    setSelectedOrigIndex(null)
    setChecked(false)
  }

  function startAdaptiveQuiz() {
    setPhase("quiz")
    setQuizStreak(0)
    setQuizAttempts(0)
    setQuizCorrect(0)
    const initial = shuffleIndices(quizPool.length)
    drawFromPool(initial, null)
  }

  function handleCheckQuiz() {
    if (selectedOrigIndex === null || checked) return
    setChecked(true)
    if (phase === "quiz" && hasAdaptiveQuiz) {
      setQuizAttempts((a) => a + 1)
      if (isCorrect) {
        setQuizCorrect((c) => c + 1)
        setQuizStreak((s) => s + 1)
      } else {
        setQuizStreak(0)
      }
      return
    }
    if (isCorrect) {
      setCorrectCount((c) => c + 1)
    }
  }

  function resetLesson() {
    setIndex(0)
    setHotspotIdx(0)
    setSelectedOrigIndex(null)
    setChecked(false)
    setCorrectCount(0)
    setPhase("slides")
    setQuizQueue([])
    setCurrentQuizIdx(null)
    setQuizStreak(0)
    setQuizAttempts(0)
    setQuizCorrect(0)
    setQuizRoundKey(0)
    setFinishedResult(null)
    setFinalLessonScore(100)
    setError("")
  }

  async function finishLessonWithScore(score: number) {
    setSubmitting(true)
    setError("")
    setFinalLessonScore(score)
    try {
      const res = await api.completeLesson(lesson.id, userId, score)
      setFinishedResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se uložit kurz.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleNext() {
    if (phase === "slides") {
      if (index + 1 < walkthroughSlides.length) {
        setIndex((i) => i + 1)
        setHotspotIdx(0)
        setSelectedOrigIndex(null)
        setChecked(false)
        return
      }
      if (hasAdaptiveQuiz) {
        startAdaptiveQuiz()
        return
      }
      const linearScore =
        totalLinearQuizzes > 0 ? Math.round((correctCount / totalLinearQuizzes) * 100) : 100
      await finishLessonWithScore(linearScore)
      return
    }

    // Adaptive quiz phase: advance until QUIZ_STREAK_TARGET (2) consecutive correct answers
    if (quizStreak >= QUIZ_STREAK_TARGET) {
      const adaptiveScore =
        quizAttempts <= QUIZ_STREAK_TARGET
          ? 100
          : Math.max(60, Math.round((quizCorrect / Math.max(1, quizAttempts)) * 100))
      await finishLessonWithScore(adaptiveScore)
      return
    }

    drawFromPool(quizQueue, currentQuizIdx)
  }

  const finalScore = finishedResult ? finalLessonScore : 100

  if (finishedResult) {
    const perfect = finalScore >= 100
    return (
      <div className="max-w-xl mx-auto py-8 space-y-6">
        <Card className={`border-2 ${perfect ? "border-[#FFD621]/60" : "border-[#7F7FF0]/60"} bg-[#100956] text-center p-6 space-y-5 shadow-2xl`}>
          <GuideAvatar
            mood={perfect ? "proud" : "hint"}
            typewriter
            speech={
              perfect
                ? `Skvělá práce! Právě jsi zvládl(a) kurz „${lesson.title}“ na 100 %. Jdeme na další krok!`
                : `Kurz „${lesson.title}“ máš projitý (${finalScore} % správně). Pro plný počet XP si ho můžeš zopakovat!`
            }
            className="text-left"
          />

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <div className="rounded-xl bg-[#070042] border border-[#7F7FF0]/45 px-5 py-3">
              <div className="text-xs text-[#b8b8ea] uppercase font-semibold">Úspěšnost</div>
              <div className={`text-2xl font-extrabold ${perfect ? "text-emerald-300" : "text-amber-300"}`}>
                {finalScore} %
              </div>
            </div>
            <div className="rounded-xl bg-[#070042] border border-[#FFD621]/45 px-5 py-3">
              <div className="text-xs text-[#b8b8ea] uppercase font-semibold">Získané XP</div>
              <div className="text-2xl font-extrabold text-[#FFD621] flex items-center justify-center gap-1">
                <Sparkles className="size-5" /> +{finishedResult.xp_earned}
              </div>
            </div>
            {finishedResult.leveled_up && (() => {
              const unlockedSkin = getSkinUnlockedAtLevel(finishedResult.new_level)
              return (
                <>
                  <div className="rounded-xl bg-[#7F7FF0]/25 border border-[#7F7FF0]/55 px-5 py-3">
                    <div className="text-xs text-[#EDEDFE] uppercase font-semibold">Postup!</div>
                    <div className="text-xl font-extrabold text-[#FFD621]">
                      Level {finishedResult.new_level}
                    </div>
                  </div>
                  {unlockedSkin && (
                    <div className="rounded-xl bg-[#070042] border border-[#FFD621]/55 px-4 py-2 flex items-center gap-2.5 text-left">
                      <div className="size-10 shrink-0">
                        <AicekSvg skin={unlockedSkin.id} animateFloat={false} />
                      </div>
                      <div className="leading-tight">
                        <div className="text-[10px] text-[#FFD621] uppercase font-bold">Nový skin!</div>
                        <div className="text-xs font-extrabold text-[#EDEDFE]">{unlockedSkin.name}</div>
                      </div>
                    </div>
                  )}
                </>
              )
            })()}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            {!perfect && (
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={resetLesson}
                className="sm:flex-1 border-[#7F7FF0]/50 bg-[#070042]/70 text-[#EDEDFE] hover:bg-[#19126a]"
              >
                Zopakovat kurz
              </Button>
            )}
            <Button
              size="lg"
              className="sm:flex-1 bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold border-b-4 border-[#b89400] active:translate-y-0.5"
              onClick={() => onCompleted(finishedResult)}
            >
              Pokračovat na mapu <ArrowRight className="size-4" />
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-5 min-w-0 max-w-full overflow-x-hidden px-1">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          title="Zavřít kurz"
        >
          <X className="size-5" />
        </button>
        <Progress value={progress} className="h-3.5 flex-1 min-w-0" />
        <Badge variant="warning" className="shrink-0">
          +{lesson.xp_reward} XP
        </Badge>
      </div>

      <Card className="border-[#7F7FF0]/45 bg-[#100956] shadow-2xl overflow-hidden">
        <CardContent className="p-4 sm:p-7 space-y-5 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-11 sm:size-12 rounded-2xl bg-[#19126a] border border-[#7F7FF0]/45 flex items-center justify-center shrink-0">
              <LessonHeaderIcon icon={lesson.icon} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-bold uppercase tracking-wider text-[#FFD621] break-words">
                  {phase === "quiz"
                    ? `Ověřovací kvíz · Otázka #${quizAttempts + (checked ? 0 : 1)}`
                    : slide.kind === "info"
                    ? `Interaktivní rozbor · ${index + 1}/${walkthroughSlides.length}`
                    : slide.kind === "practice"
                    ? `Praktický trénink · ${index + 1}/${walkthroughSlides.length}`
                    : `Rychlý kvíz · ${index + 1}/${walkthroughSlides.length}`}
                </div>
                {phase === "quiz" && (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#7F7FF0]/45 bg-[#070042]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#EDEDFE]">
                    <span>Série:</span>
                    {[0, 1].map((slot) =>
                      slot < quizStreak ? (
                        <CheckCircle2 key={slot} className="size-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle key={slot} className="size-3.5 text-[#7F7FF0]/60 shrink-0" />
                      )
                    )}
                    <span className={quizStreak >= QUIZ_STREAK_TARGET ? "text-emerald-300" : "text-[#FFD621]"}>
                      {quizStreak}/{QUIZ_STREAK_TARGET}
                    </span>
                  </div>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#EDEDFE] break-words">{slide.title}</h2>
              {phase === "quiz" && (
                <p className="text-[11px] text-[#b8b8ea] mt-0.5">
                  Odpověz 2x správně po sobě z náhodné sady otázek a máš kurz splněný.
                </p>
              )}
            </div>
          </div>

          {/* Interactive Flying Aiček Walkthrough (no skip button!) */}
          {slide.kind === "info" && interactiveExample ? (
            <div className="space-y-3 min-w-0" ref={railRef}>
              <div className="rounded-2xl border border-[#7F7FF0]/40 bg-[#070042]/80 p-3.5 sm:p-4 space-y-3 shadow-inner min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-[#b8b8ea]">
                  <span className="font-bold text-[#EDEDFE] break-words">{interactiveExample.sender}</span>
                  <span className="flex items-center gap-1 text-[#FFD621]">
                    <MousePointerClick className="size-3.5 shrink-0" /> Klikni na stopu nebo použij Další stopa
                  </span>
                </div>

                <div className="rounded-xl bg-[#140d66]/90 border border-[#7F7FF0]/35 p-3 sm:p-3.5 text-sm leading-loose text-[#EDEDFE] break-words">
                  <span>{interactiveExample.prefix}</span>
                  {interactiveExample.hotspots.map((spot, idx) => {
                    const isActive = idx === hotspotIdx
                    return (
                      <button
                        key={spot.label}
                        ref={(el) => {
                          hotspotRefs.current[idx] = el
                        }}
                        type="button"
                        onClick={() => setHotspotIdx(idx)}
                        className={`inline max-w-full whitespace-normal break-words text-left mx-1 px-2.5 py-0.5 rounded-lg font-bold transition-all cursor-pointer border ${
                          isActive
                            ? "bg-[#FFD621] border-[#fff2a8] text-[#070042] ring-2 ring-[#FFD621]/50 shadow-lg"
                            : idx < hotspotIdx
                            ? "bg-[#7F7FF0]/30 border-[#7F7FF0] text-[#EDEDFE]"
                            : "bg-rose-500/20 border-rose-400/50 text-rose-200 hover:bg-rose-500/30"
                        }`}
                      >
                        {spot.snippet}
                      </button>
                    )
                  })}
                  <span>{interactiveExample.suffix}</span>
                </div>

                <div className="flex gap-1.5 flex-wrap">
                  {interactiveExample.hotspots.map((spot, idx) => (
                    <button
                      key={spot.label}
                      type="button"
                      onClick={() => setHotspotIdx(idx)}
                      className={`text-[11px] px-2.5 py-1 rounded-full font-bold cursor-pointer transition ${
                        idx === hotspotIdx
                          ? "bg-[#FFD621] text-[#070042]"
                          : "bg-[#19126a] text-[#b8b8ea] hover:text-white border border-[#7F7FF0]/30"
                      }`}
                    >
                      {idx + 1}. {spot.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Flying SVG Aiček positioning smoothly right under the active clue */}
              <div className="relative h-[74px] w-full overflow-visible">
                <div
                  className="absolute top-0 left-0 size-[72px] will-change-transform transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `translateX(${aicekX}px)` }}
                >
                  <AicekSvg
                    mood={hotspotIdx % 2 === 0 ? "hint" : "pointing"}
                    isTalking={stillTypingTip}
                    isFlying={isFlying}
                  />
                </div>
              </div>

              {/* Attached Aiček Chatbox with Typewriter, Glossary Tooltips, Zpět & Další */}
              {activeHotspot && (
                <div className="relative rounded-2xl border-2 border-[#7F7FF0]/60 bg-[#070042]/95 p-4 shadow-xl space-y-3">
                  {/* Speech pointer triangle tracking Aiček */}
                  <div
                    className="absolute -top-2.5 size-4 rotate-45 border-l-2 border-t-2 border-[#7F7FF0]/60 bg-[#070042] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ left: `${aicekX + 28}px` }}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD621]">
                      Aiček · Stopa {hotspotIdx + 1}/{interactiveExample.hotspots.length}: {activeHotspot.label}
                    </span>
                    <span className="text-[10px] text-[#b8b8ea]">
                      Najeď na podtržené pojmy pro význam
                    </span>
                  </div>

                  <div
                    onClick={() => {
                      if (stillTypingTip) setTypedLen(activeTip.length)
                    }}
                    className={`text-sm text-[#EDEDFE] leading-relaxed min-h-[3.2rem] ${
                      stillTypingTip ? "cursor-pointer" : ""
                    }`}
                  >
                    {stillTypingTip ? (
                      <>
                        {activeTip.slice(0, typedLen)}
                        <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#FFD621] animate-pulse align-middle" />
                      </>
                    ) : (
                      <GlossaryText text={activeTip} />
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#7F7FF0]/25">
                    <div>
                      {hotspotIdx > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setHotspotIdx((i) => Math.max(0, i - 1))}
                          className="border-[#7F7FF0]/45 text-[#EDEDFE] hover:bg-[#7F7FF0]/20"
                        >
                          <ArrowLeft className="size-3.5" /> Zpět
                        </Button>
                      )}
                    </div>

                    {!isLastHotspot ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setHotspotIdx((i) => i + 1)}
                        className="bg-[#7F7FF0] hover:bg-[#9393f7] text-[#070042] font-extrabold"
                      >
                        Další stopa <ArrowRight className="size-3.5" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={submitting}
                        onClick={handleNext}
                        className="bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold border-b-2 border-[#b89400]"
                      >
                        {index + 1 < walkthroughSlides.length
                          ? "Další krok"
                          : hasAdaptiveQuiz
                          ? "Spustit ověřovací kvíz"
                          : "Dokončit kurz"}{" "}
                        <ArrowRight className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm sm:text-base leading-relaxed text-[#EDEDFE] whitespace-pre-line">
              <GlossaryText text={slide.body} />
            </div>
          )}

          {slide.kind === "practice" && slide.practice_image && (
            <div className="rounded-xl border border-[#7F7FF0]/45 bg-[#070042]/75 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={resolveMediaUrl(slide.practice_image)}
                  alt="Obrázek k ověření"
                  className="w-44 h-32 object-cover rounded-lg border border-[#7F7FF0]/40 shrink-0"
                />
                <div className="space-y-2.5 flex-1">
                  <div className="text-xs font-semibold text-[#EDEDFE]">
                    Zkopíruj obrázek a zkus ho najít v Google Lens nebo TinEye (stejně jako v reálném životě při nákupu!):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyPhotoButton photoUrl={slide.practice_image} />
                    <a
                      href={getGoogleLensUrl(slide.practice_image)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7F7FF0]/25 border border-[#7F7FF0]/55 px-3 py-1.5 text-xs font-semibold text-[#EDEDFE] hover:bg-[#7F7FF0]/40"
                    >
                      Otevřít Google Lens <ExternalLink className="size-3" />
                    </a>
                    <a
                      href="https://tineye.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFD621]/15 border border-[#FFD621]/50 px-3 py-1.5 text-xs font-semibold text-[#FFD621] hover:bg-[#FFD621]/25"
                    >
                      Otevřít TinEye <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Shuffled Quiz Options */}
          {isQuestion && (
            <div className="space-y-2.5 pt-1">
              {shuffledOptions.map((opt) => {
                const isSelected = selectedOrigIndex === opt.origIndex
                const isAnswer = slide.correct_index === opt.origIndex
                let btnStyle =
                  "border-[#7F7FF0]/30 bg-[#070042]/60 hover:bg-[#19126a] text-[#EDEDFE]"
                if (checked) {
                  if (isAnswer) {
                    btnStyle = "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                  } else if (isSelected && !isAnswer) {
                    btnStyle = "border-red-400 bg-red-500/20 text-red-200"
                  } else {
                    btnStyle = "border-[#7F7FF0]/15 bg-[#070042]/30 text-[#b8b8ea] opacity-60"
                  }
                } else if (isSelected) {
                  btnStyle = "border-[#FFD621] bg-[#7F7FF0]/25 text-white ring-2 ring-[#FFD621]/40"
                }

                return (
                  <button
                    key={opt.origIndex}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelectedOrigIndex(opt.origIndex)}
                    className={`w-full text-left rounded-xl border-2 p-3.5 text-sm font-medium transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                  >
                    <span>{opt.text}</span>
                    {checked && isAnswer && <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />}
                    {checked && isSelected && !isAnswer && (
                      <XCircle className="size-5 text-red-400 shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {checked && (
            <div
              className={`rounded-xl border p-1 ${
                isCorrect
                  ? "border-emerald-400/45 bg-emerald-500/10"
                  : "border-red-400/45 bg-red-500/10"
              }`}
            >
              <GuideAvatar
                mood={isCorrect ? "proud" : "sad"}
                compact
                typewriter
                speech={
                  phase === "quiz" && hasAdaptiveQuiz
                    ? isCorrect
                      ? quizStreak >= QUIZ_STREAK_TARGET
                        ? `Skvělá práce, 2 správně po sobě! ${slide.explanation || ""}`
                        : `Správně! Ještě 1 správná v řadě a máš hotovo. ${slide.explanation || ""}`
                      : `Špatně, série se vynulovala - dostaneš další otázku navíc! ${slide.explanation || ""}`
                    : isCorrect
                    ? `Správně! ${slide.explanation || ""}`
                    : `Špatně - tohle by byla chyba! ${slide.explanation || ""}`
                }
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Only render bottom action button on non-walkthrough slides so walkthrough cannot be skipped! */}
          {!(slide.kind === "info" && interactiveExample) && (
            <div className="pt-2 flex justify-end">
              {isQuestion && !checked ? (
                <Button
                  size="lg"
                  disabled={selectedOrigIndex === null}
                  onClick={handleCheckQuiz}
                  className="w-full sm:w-auto bg-[#7F7FF0] hover:bg-[#9393f7] text-[#070042] font-extrabold border-b-4 border-[#4d4dc2] active:translate-y-0.5"
                >
                  Zkontrolovat
                </Button>
              ) : (
                <Button
                  size="lg"
                  disabled={submitting}
                  onClick={handleNext}
                  className="w-full sm:w-auto bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold border-b-4 border-[#b89400] active:translate-y-0.5"
                >
                  {submitting
                    ? "Ukládám..."
                    : phase === "slides"
                    ? index + 1 < walkthroughSlides.length
                      ? "Pokračovat"
                      : hasAdaptiveQuiz
                      ? "Spustit ověřovací kvíz"
                      : "Dokončit kurz"
                    : quizStreak >= QUIZ_STREAK_TARGET
                    ? "Dokončit kurz"
                    : isCorrect
                    ? "Další otázka (ještě 1 správně)"
                    : "Zkusit další otázku"}
                  <ArrowRight className="size-4" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
