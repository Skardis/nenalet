import {
  CheckCircle2,
  XCircle,
  Sparkles,
  AlertTriangle,
  ScanSearch,
  ArrowRight,
  ShieldCheck,
  Scale,
  Ban,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AicekSvg, GuideAvatar } from "@/components/GuideAvatar"
import { GlossaryText } from "@/components/GlossaryText"
import { getSkinUnlockedAtLevel } from "@/lib/aicekSkins"
import { resolveMediaUrl, type ActiveRunSession, type RunResult } from "@/lib/api"

interface Props {
  session: ActiveRunSession
  result: RunResult
  onContinue: () => void
}

export function ResultXRayView({ session, result, onContinue }: Props) {
  const isTerminated = result.status === "terminated"

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Banner */}
      <Card
        className={`border-2 ${
          isTerminated
            ? "border-amber-500/60 bg-amber-950/25"
            : result.won
            ? "border-emerald-500/50 bg-emerald-950/25"
            : "border-red-500/50 bg-red-950/25"
        }`}
      >
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`size-14 rounded-2xl flex items-center justify-center shrink-0 ${
                isTerminated
                  ? "bg-amber-500/20 text-amber-400"
                  : result.won
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-red-500/20 text-red-400"
              }`}
            >
              {isTerminated ? (
                <Ban className="size-8" />
              ) : result.won ? (
                <CheckCircle2 className="size-8" />
              ) : (
                <XCircle className="size-8" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold">
                  {isTerminated
                    ? "Konverzace ukončena!"
                    : result.won
                    ? "Mise splněna!"
                    : "Tentokrát to nevyšlo!"}
                </h2>
                <Badge variant={result.is_scam ? "destructive" : "success"}>
                  {result.is_scam ? "Pravda: Byl to PODVOD" : "Pravda: Byl to LEGIT člověk"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{result.summary}</p>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0 gap-1">
            <div className="text-2xl font-extrabold text-[#FFD621] flex items-center gap-1">
              <Sparkles className="size-5" /> +{result.xp_earned} XP
            </div>
            {result.won && result.max_xp ? (
              <span className="text-[11px] text-[#EDEDFE]/80">
                {result.reasoning_score} % ze {result.max_xp} max XP
              </span>
            ) : !result.won ? (
              <span className="text-[11px] text-red-300">
                Špatný verdikt = 0 XP
              </span>
            ) : null}
            {(result.hints_used ?? 0) > 0 && (
              <span className="text-[11px] text-[#7F7FF0]">
                Rady Aička: {result.hints_used}× (-{(result.hints_used ?? 0) * 25} XP)
              </span>
            )}
            {result.leveled_up && (() => {
              const unlockedSkin = getSkinUnlockedAtLevel(result.new_level)
              return (
                <div className="flex flex-col items-end gap-1.5">
                  <Badge variant="warning" className="animate-pulse">
                    LEVEL UP! Úroveň {result.new_level}
                  </Badge>
                  {unlockedSkin && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#FFD621]/55 bg-[#100956]/90 px-2.5 py-1 text-left">
                      <div className="size-8 shrink-0">
                        <AicekSvg skin={unlockedSkin.id} animateFloat={false} />
                      </div>
                      <div className="leading-tight">
                        <div className="text-[10px] font-bold uppercase text-[#FFD621]">
                          Nový skin odemčen!
                        </div>
                        <div className="text-xs font-extrabold text-[#EDEDFE]">
                          {unlockedSkin.name}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        </CardContent>
      </Card>

      {/* Aiček reaction & AI Judge Evaluation */}
      <GuideAvatar
        mood={isTerminated || result.verdict === "fell" ? "shock" : result.won ? "proud" : "sad"}
        speech={result.ai_feedback}
      />

      <Card className="border-[#7F7FF0]/40 bg-[#100956]/75">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Scale className="size-5 text-[#7F7FF0]" />
            Podrobné hodnocení AI soudce
          </CardTitle>
          <Badge variant={result.reasoning_score >= 70 ? "success" : "warning"}>
            Kvalita rozboru: {result.reasoning_score} %
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {result.spotted_points.length > 0 && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 text-xs text-emerald-300 space-y-1">
              <div className="font-extrabold uppercase tracking-wider">Co jsi trefil(a):</div>
              {result.spotted_points.map((p, i) => (
                <div key={i}>✓ {p}</div>
              ))}
            </div>
          )}
          {(result.wrong_points?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-red-500/45 bg-red-950/30 p-3 text-xs text-red-300 space-y-1">
              <div className="font-extrabold uppercase tracking-wider">Co bylo špatně / nepřesně:</div>
              {result.wrong_points!.map((p, i) => (
                <div key={i}>✕ {p}</div>
              ))}
            </div>
          )}
          {result.missed_points.length > 0 && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-950/30 p-3 text-xs text-amber-300 space-y-1">
              <div className="font-extrabold uppercase tracking-wider">Co jsi zapomněl(a) zmínit:</div>
              {result.missed_points.map((p, i) => (
                <div key={i}>• {p}</div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Photo Truth Reveal if listing exists */}
      {result.listing && (
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <img
              src={resolveMediaUrl(result.listing.photo.url)}
              alt={result.listing.title}
              className="w-24 h-16 object-cover rounded-lg border border-border shrink-0"
            />
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Původ fotografie z inzerátu
              </div>
              <p className="text-xs sm:text-sm text-foreground">
                {result.listing.photo.reveal_note}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key lesson & Red Flags */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            Co si z mise „{session.title}“ zapamatovat
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-200">
            <GlossaryText text={result.learning_tip} />
          </p>
          <ul className="space-y-1.5">
            {result.key_red_flags.map((flag, idx) => (
              <li key={idx} className="text-sm flex items-start gap-2">
                <AlertTriangle
                  className={`size-4 shrink-0 mt-0.5 ${
                    result.is_scam ? "text-amber-400" : "text-emerald-400"
                  }`}
                />
                <span>
                  <GlossaryText text={flag} />
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Rentgen konverzace */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ScanSearch className="size-5 text-fuchsia-400" />
            Rentgen konverzace
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.messages.map((m) => {
            const isUser = m.role === "user"
            return (
              <div
                key={m.id}
                className={`rounded-xl p-3.5 border ${
                  isUser
                    ? "bg-primary/10 border-primary/20 ml-6"
                    : "bg-secondary/40 border-border mr-2"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {isUser ? "Ty" : session.contact_name}
                  </span>
                  {!isUser && m.tactic && (
                    <Badge variant={result.is_scam ? "warning" : "success"} className="text-[11px]">
                      {m.tactic}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-foreground">{m.content}</p>
                {!isUser && m.danger_note && (
                  <div className="mt-2 pt-2 border-t border-border/60 text-xs text-indigo-300">
                    <ScanSearch className="size-3.5 inline-block mr-1 text-indigo-300 align-text-bottom" />
                    <strong>Rozbor:</strong> {m.danger_note}
                  </div>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          size="lg"
          onClick={onContinue}
          className="font-bold border-b-4 border-indigo-800 active:translate-y-0.5"
        >
          Zpět na cestu <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
