import { useState } from "react"
import { X, Sparkles, CheckCircle2, XCircle, ArrowRight, Lightbulb } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { api, type Lesson, type LessonResult } from "@/lib/api"

interface Props {
  lesson: Lesson
  userId: string
  onCompleted: (result: LessonResult) => void
  onClose: () => void
}

export function LessonView({ lesson, userId, onCompleted, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [finishedResult, setFinishedResult] = useState<LessonResult | null>(null)
  const [error, setError] = useState("")

  const slides = lesson.slides
  const slide = slides[index]
  const totalQuizzes = slides.filter((s) => s.kind === "quiz").length
  const progress = Math.round(((index + (checked || slide.kind === "info" ? 1 : 0)) / slides.length) * 100)

  const isCorrect =
    slide.kind === "quiz" &&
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
      const res = await api.completeLesson(lesson.id, userId, score)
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
            <h2 className="text-2xl font-extrabold text-emerald-300">Lekce dokončena!</h2>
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

          {finishedResult.new_badges.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-amber-300 uppercase">Nové odznaky</div>
              <div className="flex flex-wrap justify-center gap-2">
                {finishedResult.new_badges.map((b) => (
                  <Badge key={b.id} variant="warning" className="px-3 py-1 text-xs">
                    {b.icon} {b.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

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
      {/* Top Duolingo-style header bar */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
          title="Zavřít lekci"
        >
          <X className="size-5" />
        </button>
        <Progress value={progress} className="h-3.5 flex-1" />
        <Badge variant="warning" className="shrink-0">
          +{lesson.xp_reward} XP
        </Badge>
      </div>

      {/* Slide Content */}
      <Card className="border-border/80 shadow-xl">
        <CardContent className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{lesson.icon}</span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-primary">
                {slide.kind === "info" ? "Tip do života" : "Rychlý kvíz"} · {index + 1}/{slides.length}
              </div>
              <h2 className="text-xl font-extrabold">{slide.title}</h2>
            </div>
          </div>

          <p className="text-base leading-relaxed text-slate-200">{slide.body}</p>

          {slide.highlight_example && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-4 flex items-start gap-3">
              <Lightbulb className="size-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-sm font-medium text-amber-100 leading-relaxed">
                {slide.highlight_example}
              </div>
            </div>
          )}

          {slide.kind === "quiz" && (
            <div className="space-y-2.5 pt-2">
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
                    className={`w-full text-left rounded-xl border-2 p-4 text-sm font-medium transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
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
                {isCorrect ? "✅ Správná odpověď!" : "💡 Nevadí, podívej se na vysvětlení:"}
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
            {slide.kind === "quiz" && !checked ? (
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
                  : "Dokončit lekci"}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
