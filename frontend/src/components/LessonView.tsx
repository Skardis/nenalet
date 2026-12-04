import { useState } from "react"
import { X, Sparkles, CheckCircle2, XCircle, ArrowRight, Lightbulb, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { CopyPhotoButton } from "@/components/PhotoTools"
import { api, resolveMediaUrl, type Lesson, type LessonResult } from "@/lib/api"

interface Props {
  lesson: Lesson
  userId: string
  isGuest: boolean
  onCompleted: (result: LessonResult) => void
  onClose: () => void
}

export function LessonView({ lesson, userId, isGuest, onCompleted, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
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

  const isCorrect =
    isQuestion &&
    selectedOption !== null &&
    slide.correct_index !== undefined &&
    slide.correct_index !== null &&
    selectedOption === slide.correct_index

  function handleCheckQuiz() {
    if (selectedOption === null || checked) return
    setChecked(true)
    if (isCorrect) {
      setCorrectCount((c) => c + 1)
    }
  }

  async function handleNext() {
    if (index + 1 < slides.length) {
      setIndex((i) => i + 1)
      setSelectedOption(null)
      setChecked(false)
      return
    }

    setSubmitting(true)
    setError("")
    const score = totalQuizzes > 0 ? Math.round((correctCount / totalQuizzes) * 100) : 100
    try {
      const res = await api.completeLesson(lesson.id, userId, score, isGuest)
      setFinishedResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se uložit lekci.")
    } finally {
      setSubmitting(false)
    }
  }

  if (finishedResult) {
    return (
      <div className="max-w-xl mx-auto py-8 space-y-6">
        <Card className="border-2 border-emerald-500/50 bg-gradient-to-b from-emerald-950/40 to-card text-center p-6 space-y-5">
          <div className="text-5xl">{lesson.icon}</div>
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold text-emerald-300">Kurz dokončen!</h2>
            <p className="text-sm text-muted-foreground">{lesson.title}</p>
          </div>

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
    <div className="max-w-2xl mx-auto py-4 space-y-6">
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
        <CardContent className="p-5 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{lesson.icon}</span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-primary">
                {slide.kind === "info"
                  ? "Tip do života"
                  : slide.kind === "practice"
                  ? "Praktický trénink"
                  : "Rychlý kvíz"}{" "}
                · {index + 1}/{slides.length}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold">{slide.title}</h2>
            </div>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-slate-200 whitespace-pre-line">
            {slide.body}
          </p>

          {slide.highlight_example && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-4 flex items-start gap-3">
              <Lightbulb className="size-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm font-medium text-amber-100 leading-relaxed">
                {slide.highlight_example}
              </div>
            </div>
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

          {isQuestion && (
            <div className="space-y-2.5 pt-1">
              {slide.options.map((opt, idx) => {
                const isSelected = selectedOption === idx
                const isAnswer = slide.correct_index === idx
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
                    key={idx}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left rounded-xl border-2 p-3.5 text-sm font-medium transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                  >
                    <span>{opt}</span>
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
            <div
              className={`rounded-xl p-4 border text-sm ${
                isCorrect
                  ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                  : "border-amber-500/40 bg-amber-950/30 text-amber-200"
              }`}
            >
              <div className="font-bold mb-1">
                {isCorrect ? "✅ Správná odpověď!" : "💡 Vysvětlení:"}
              </div>
              {slide.explanation}
            </div>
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
                disabled={selectedOption === null}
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
