import { useState } from "react"
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  AlertTriangle,
  ScanSearch,
  ArrowRight,
  ShieldCheck,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PhotoVerifierModal } from "@/components/PhotoVerifierModal"
import type { ActiveRunSession, PhotoAttachment, RunResult } from "@/lib/api"

interface Props {
  session: ActiveRunSession
  result: RunResult
  onContinue: () => void
}

export function ResultXRayView({ session, result, onContinue }: Props) {
  const [inspectPhoto, setInspectPhoto] = useState<PhotoAttachment | null>(null)

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <PhotoVerifierModal photo={inspectPhoto} onClose={() => setInspectPhoto(null)} />

      {/* Victory / Defeat Banner */}
      <Card
        className={`border-2 ${
          result.won
            ? "border-emerald-500/50 bg-emerald-950/25"
            : "border-red-500/50 bg-red-950/25"
        }`}
      >
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`size-14 rounded-2xl flex items-center justify-center shrink-0 ${
                result.won
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-red-500/20 text-red-400"
              }`}
            >
              {result.won ? (
                <CheckCircle2 className="size-8" />
              ) : (
                <XCircle className="size-8" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold">
                  {result.won ? "Mise splněna!" : "Tentokrát to nevyšlo!"}
                </h2>
                <Badge variant={result.is_scam ? "destructive" : "success"}>
                  {result.is_scam
                    ? "Pravda: Byl to PODVOD"
                    : "Pravda: Byl to LEGIT člověk"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{result.summary}</p>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0 gap-1">
            <div className="text-2xl font-extrabold text-amber-300 flex items-center gap-1">
              <Sparkles className="size-5" /> +{result.xp_earned} XP
            </div>
            {result.leveled_up && (
              <Badge variant="warning" className="animate-pulse">
                🎉 LEVEL UP! Úroveň {result.new_level}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Newly unlocked badges */}
      {result.new_badges.length > 0 && (
        <Card className="border-amber-500/40 bg-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-amber-300">
              🏆 Nově odemčené odznaky!
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {result.new_badges.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-2.5 rounded-xl bg-background/60 border border-amber-500/30 px-3.5 py-2"
              >
                <span className="text-2xl">{b.icon}</span>
                <div>
                  <div className="text-sm font-semibold">{b.name}</div>
                  <div className="text-xs text-muted-foreground">{b.description}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Key lesson & Red Flags / Safe Signs */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            Co si z mise „{session.title}“ zapamatovat
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-200">{result.learning_tip}</p>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {result.is_scam ? "Varovné signály v tomto chatu:" : "Proč byl tento chat v pořádku:"}
            </div>
            <ul className="space-y-1.5">
              {result.key_red_flags.map((flag, idx) => (
                <li key={idx} className="text-sm flex items-start gap-2">
                  <AlertTriangle
                    className={`size-4 shrink-0 mt-0.5 ${
                      result.is_scam ? "text-amber-400" : "text-emerald-400"
                    }`}
                  />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Rentgen konverzace */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ScanSearch className="size-5 text-fuchsia-400" />
            Rentgen konverzace — rozbor každé zprávy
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
                {m.image && (
                  <button
                    type="button"
                    onClick={() => setInspectPhoto(m.image!)}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-xs text-sky-300 hover:bg-background cursor-pointer"
                  >
                    <Search className="size-3.5" />
                    Zobrazit / ověřit fotku ({m.image.is_stolen ? "stažená z internetu" : "originální"})
                  </button>
                )}
                {!isUser && m.danger_note && (
                  <div className="mt-2 pt-2 border-t border-border/60 text-xs text-indigo-300">
                    🔍 <strong>Rozbor:</strong> {m.danger_note}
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
