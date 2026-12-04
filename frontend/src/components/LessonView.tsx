import { useMemo, useState } from "react"
import {
  X,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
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
import { CopyPhotoButton } from "@/components/PhotoTools"
import { GuideAvatar } from "@/components/GuideAvatar"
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
  xShift: number // px horizontal shift for animated GuideAvatar climbing along the message
}

interface InteractiveExample {
  sender: string
  platformTag: string
  prefix: string
  hotspots: Hotspot[]
  suffix: string
}

const INTERACTIVE_EXAMPLES: Record<string, InteractiveExample> = {
  "l1-s1": {
    sender: "Marek_CZ (Diecord)",
    platformTag: "Ukázka manipulace",
    prefix: "Čau!! Prosím potřebuju rychle pomoct! ",
    hotspots: [
      {
        label: "Umělý spěch",
        snippet: "Končí to za 2 minuty!",
        tip: "Podvodník tě tlačí do kouta časem, aby ses nestihl(a) zamyslet nebo si zprávu ověřit.",
        xShift: 0,
      },
      {
        label: "Neověřený odkaz",
        snippet: "Klikni a přihlas se tady hned",
        tip: "Nikdy se nepřihlašuj svým účtem přes odkaz v naléhavé zprávě — radši zavolej!",
        xShift: 72,
      },
      {
        label: "FOMO návnada",
        snippet: "jinak propadne výhra 1 000 Kč!",
        tip: "Strach ze ztráty výhry vypíná opatrnost. Skutečná soutěž tě nebude takhle honit.",
        xShift: 144,
      },
    ],
    suffix: "",
  },
  "l1-s2": {
    sender: "+420 739 814 209 (WhatZapp)",
    platformTag: "Ukázka nátlaku",
    prefix: "",
    hotspots: [
      {
        label: "Falešná autorita",
        snippet: "Tady máma, rozbil se mi mobil.",
        tip: "Vydává se za rodiče z cizího čísla — vždy zavolej mámě na její původní číslo!",
        xShift: 0,
      },
      {
        label: "Strach a panika",
        snippet: "Jestli hned nezaplatíš, odpojí nám internet!",
        tip: "Strašení průšvihem má vyvolat paniku, abys jednal(a) bez ověření.",
        xShift: 80,
      },
      {
        label: "Pocit viny",
        snippet: "Myslel jsem, že mi pomůžeš!",
        tip: "Citové vydírání ('přece jsi moje dítě / kámoš') je klasický manipulační trik.",
        xShift: 150,
      },
    ],
    suffix: "",
  },
  "l2-s1": {
    sender: "Pro_Trader_CS (Stream)",
    platformTag: "Kontrola domény",
    prefix: "Mrkni na ten náš trade tady: ",
    hotspots: [
      {
        label: "Překlep v názvu",
        snippet: "https://stream-verify",
        tip: "Pozor na jedno písmenko navíc! Oficiální web je steamcommunity.com, ne 'stream' nebo 'diecord'!",
        xShift: 0,
      },
      {
        label: "Podezřelá koncovka",
        snippet: "-skins.top/login",
        tip: "Podvodníci milují levné koncovky jako .top, .xyz nebo .club pro falešné přihlašovací stránky.",
        xShift: 110,
      },
    ],
    suffix: " a potvrď účet.",
  },
  "l2-s2": {
    sender: "Admin_Helper (Herní chat)",
    platformTag: "Nebezpečné tajemství",
    prefix: "Vyhrál jsi 10 000 mincí! ",
    hotspots: [
      {
        label: "Nereálná odměna",
        snippet: "10 000 mincí zdarma",
        tip: "Nic drahého na internetu není úplně zadarmo — tohle je návnada na chamtivost.",
        xShift: 0,
      },
      {
        label: "Zákaz říct rodičům",
        snippet: "ale nikomu to neříkej, ani rodičům!",
        tip: "NEJVĚTŠÍ ČERVENÁ VLAJKA! Jakmile tě cizí člověk žádá o tajemství před rodiči, okamžitě konči chat.",
        xShift: 115,
      },
    ],
    suffix: "",
  },
  "l3-s1": {
    sender: "FaceBazar Inzerát",
    platformTag: "Ukázka z bazaru",
    prefix: "Prodám AirPods Pro. ",
    hotspots: [
      {
        label: "Podezřelá fotka",
        snippet: "[Kradená fotka z Wikipedie/e-shopu]",
        tip: "Podvodník věc nemá — fotku stáhne z internetu. V misích ji můžeš zkopírovat a vložit do Google Lens!",
        xShift: 0,
      },
      {
        label: "Profil bez historie",
        snippet: "Účet starý 3 dny · 0 recenzí",
        tip: "Vždy rozklikni profil prodejce! Čerstvý účet + extrémně nízká cena = velké varování.",
        xShift: 115,
      },
    ],
    suffix: "",
  },
  "l3-s2": {
    sender: "Jak použít Reverse Search",
    platformTag: "Návod krok za krokem",
    prefix: "1) ",
    hotspots: [
      {
        label: "Zkopíruj fotku",
        snippet: "Klikni na 📋 Zkopírovat obrázek",
        tip: "Tlačítko převede obrázek do schránky, takže ho nemusíš složitě ukládat.",
        xShift: 0,
      },
      {
        label: "Google Lens / TinEye",
        snippet: "Vlož (Ctrl+V) do lens.google.com nebo tineye.com",
        tip: "Pokud vyhledávač najde stejnou fotku na Wikipedii nebo v článcích, prodejce ji ukradl z webu!",
        xShift: 120,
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
  const [error, setError] = useState("")

  const slides = lesson.slides
  const slide = slides[index]
  const isQuestion = slide.kind === "quiz" || slide.kind === "practice"
  const totalQuizzes = slides.filter((s) => s.kind === "quiz" || s.kind === "practice").length
  const progress = Math.round(((index + (checked || !isQuestion ? 1 : 0)) / slides.length) * 100)

  const shuffledOptions = useMemo(
    () => shuffleOptions(slide.options || []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slide.id]
  )

  const interactiveExample = INTERACTIVE_EXAMPLES[slide.id]
  const activeHotspot = interactiveExample?.hotspots[hotspotIdx]

  const isCorrect =
    isQuestion &&
    selectedOrigIndex !== null &&
    slide.correct_index !== undefined &&
    slide.correct_index !== null &&
    selectedOrigIndex === slide.correct_index

  function handleCheckQuiz() {
    if (selectedOrigIndex === null || checked) return
    setChecked(true)
    if (isCorrect) {
      setCorrectCount((c) => c + 1)
    }
  }

  async function handleNext() {
    if (index + 1 < slides.length) {
      setIndex((i) => i + 1)
      setHotspotIdx(0)
      setSelectedOrigIndex(null)
      setChecked(false)
      return
    }

    setSubmitting(true)
    setError("")
    const score = totalQuizzes > 0 ? Math.round((correctCount / totalQuizzes) * 100) : 100
    try {
      const res = await api.completeLesson(lesson.id, userId, score)
      setFinishedResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se uložit kurz.")
    } finally {
      setSubmitting(false)
    }
  }

  if (finishedResult) {
    return (
      <div className="max-w-xl mx-auto py-8 space-y-6">
        <Card className="border-2 border-emerald-500/50 bg-gradient-to-b from-emerald-950/40 to-card text-center p-6 space-y-5">
          <GuideAvatar
            mood="proud"
            speech={`Skvělá práce! Právě jsi zvládl(a) kurz „${lesson.title}“. Jdeme na další krok!`}
            className="text-left"
          />

          <div className="flex items-center justify-center gap-4">
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-5 py-3">
              <div className="text-xs text-amber-200/80 uppercase font-semibold">Získané XP</div>
              <div className="text-2xl font-extrabold text-amber-300 flex items-center justify-center gap-1">
                <Sparkles className="size-5" /> +{finishedResult.xp_earned}
              </div>
            </div>
            {finishedResult.leveled_up && (
              <div className="rounded-xl bg-indigo-500/20 border border-indigo-400/40 px-5 py-3">
                <div className="text-xs text-indigo-200 uppercase font-semibold">Postup!</div>
                <div className="text-xl font-extrabold text-indigo-300">
                  🎉 Level {finishedResult.new_level}
                </div>
              </div>
            )}
          </div>

          <Button
            size="lg"
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold border-b-4 border-emerald-800 active:translate-y-0.5"
            onClick={() => onCompleted(finishedResult)}
          >
            Pokračovat na mapu <ArrowRight className="size-4" />
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-5">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
          title="Zavřít kurz"
        >
          <X className="size-5" />
        </button>
        <Progress value={progress} className="h-3.5 flex-1" />
        <Badge variant="warning" className="shrink-0">
          +{lesson.xp_reward} XP
        </Badge>
      </div>

      <Card className="border-border/80 shadow-xl">
        <CardContent className="p-5 sm:p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-[#19126a] border border-[#7F7FF0]/45 flex items-center justify-center shrink-0">
              <LessonHeaderIcon icon={lesson.icon} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-primary">
                {slide.kind === "info"
                  ? "Interaktivní rozbor"
                  : slide.kind === "practice"
                  ? "Praktický trénink"
                  : "Rychlý kvíz"}{" "}
                · {index + 1}/{slides.length}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold">{slide.title}</h2>
            </div>
          </div>

          {/* Interactive animated Guide climbing over highlighted message clues */}
          {slide.kind === "info" && interactiveExample ? (
            <div className="space-y-4">
              {/* Mock Message Card with clickable hotspots */}
              <div className="rounded-2xl border border-white/15 bg-slate-900/90 p-4 space-y-2.5 shadow-inner">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-bold text-slate-200">{interactiveExample.sender}</span>
                  <span className="flex items-center gap-1 text-sky-300">
                    <MousePointerClick className="size-3.5" /> Klikni na zvýrazněné části
                  </span>
                </div>

                <div className="rounded-xl bg-slate-800/90 border border-slate-700 p-3.5 text-sm leading-relaxed text-slate-100">
                  <span>{interactiveExample.prefix}</span>
                  {interactiveExample.hotspots.map((spot, idx) => {
                    const isActive = idx === hotspotIdx
                    return (
                      <button
                        key={spot.label}
                        type="button"
                        onClick={() => setHotspotIdx(idx)}
                        className={`inline mx-1 px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer border ${
                          isActive
                            ? "bg-amber-500/30 border-amber-400 text-amber-200 ring-2 ring-amber-400/50 scale-105"
                            : "bg-rose-500/15 border-rose-500/40 text-rose-200 hover:bg-rose-500/25"
                        }`}
                      >
                        {spot.snippet}
                      </button>
                    )
                  })}
                  <span>{interactiveExample.suffix}</span>
                </div>

                {/* Hotspot step pills */}
                <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                  <div className="flex gap-1.5 flex-wrap">
                    {interactiveExample.hotspots.map((spot, idx) => (
                      <button
                        key={spot.label}
                        type="button"
                        onClick={() => setHotspotIdx(idx)}
                        className={`text-[11px] px-2.5 py-1 rounded-full font-semibold cursor-pointer transition ${
                          idx === hotspotIdx
                            ? "bg-amber-500 text-slate-950"
                            : "bg-white/10 text-slate-300 hover:bg-white/20"
                        }`}
                      >
                        {idx + 1}. {spot.label}
                      </button>
                    ))}
                  </div>
                  {hotspotIdx + 1 < interactiveExample.hotspots.length && (
                    <button
                      type="button"
                      onClick={() => setHotspotIdx((i) => i + 1)}
                      className="text-xs font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Další stopa →
                    </button>
                  )}
                </div>
              </div>

              {/* Animated Guide Avatar moving horizontally along the hotspots */}
              {activeHotspot && (
                <div className="pt-1 overflow-hidden">
                  <div
                    className="transition-transform duration-500 ease-out mb-2 inline-block"
                    style={{
                      transform: `translateX(${Math.min(activeHotspot.xShift, 120)}px)`,
                    }}
                  >
                    <GuideAvatar mood="pointing" compact />
                  </div>
                  <div className="rounded-2xl border border-sky-400/35 bg-sky-950/55 px-4 py-3 text-xs sm:text-sm text-sky-50 leading-relaxed">
                    <span className="font-bold text-amber-300">
                      🔍 {activeHotspot.label}:{" "}
                    </span>
                    {activeHotspot.tip}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm sm:text-base leading-relaxed text-slate-200 whitespace-pre-line">
              {slide.body}
            </p>
          )}

          {slide.kind === "practice" && slide.practice_image && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/20 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={resolveMediaUrl(slide.practice_image)}
                  alt="Obrázek k ověření"
                  className="w-44 h-32 object-cover rounded-lg border border-white/15 shrink-0"
                />
                <div className="space-y-2.5 flex-1">
                  <div className="text-xs font-semibold text-sky-200">
                    Zkopíruj obrázek a zkus ho najít v jednom z nástrojů:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyPhotoButton photoUrl={slide.practice_image} />
                    <a
                      href="https://lens.google.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-600/25 border border-sky-400/40 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-600/40"
                    >
                      Otevřít Google Lens <ExternalLink className="size-3" />
                    </a>
                    <a
                      href="https://tineye.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/25 border border-indigo-400/40 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-600/40"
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
                  "border-border bg-secondary/40 hover:bg-secondary/80 text-foreground"
                if (checked) {
                  if (isAnswer) {
                    btnStyle = "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                  } else if (isSelected && !isAnswer) {
                    btnStyle = "border-red-500 bg-red-500/20 text-red-200"
                  } else {
                    btnStyle = "border-border/50 bg-secondary/20 text-muted-foreground opacity-60"
                  }
                } else if (isSelected) {
                  btnStyle = "border-primary bg-primary/20 text-white ring-2 ring-primary/40"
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

          {checked && slide.explanation && (
            <GuideAvatar
              mood={isCorrect ? "proud" : "sad"}
              compact
              speech={`${isCorrect ? "Správná odpověď! " : ""}${slide.explanation}`}
            />
          )}

          {error && (
            <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            {isQuestion && !checked ? (
              <Button
                size="lg"
                disabled={selectedOrigIndex === null}
                onClick={handleCheckQuiz}
                className="w-full sm:w-auto font-bold border-b-4 border-indigo-800 active:translate-y-0.5"
              >
                Zkontrolovat
              </Button>
            ) : (
              <Button
                size="lg"
                disabled={submitting}
                onClick={handleNext}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold border-b-4 border-emerald-800 active:translate-y-0.5"
              >
                {submitting
                  ? "Ukládám..."
                  : index + 1 < slides.length
                  ? "Pokračovat"
                  : "Dokončit kurz"}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
