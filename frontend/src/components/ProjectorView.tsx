import { useCallback, useEffect, useState } from "react"
import {
  Clock,
  Maximize2,
  Minimize2,
  QrCode,
  Scale,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react"
import { JoinQrImage, JoinQrModal } from "@/components/JoinQrCode"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { NenaletLogo } from "@/components/NenaletBrand"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { AicekSvg } from "@/components/GuideAvatar"
import { PodiumView } from "@/components/PodiumView"
import { AICEK_SKINS, type AicekSkinId } from "@/lib/aicekSkins"
import {
  api,
  type RoomSessionState,
  type TeacherStudentRow,
} from "@/lib/api"

const TOKEN_KEY = "nenalet_auth_token"

interface Props {
  mode: "room" | "class"
  targetId: string
}

function formatClock(totalSeconds: number | null | undefined): string {
  if (totalSeconds === null || totalSeconds === undefined) return "Bez limitu"
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

function safeSkin(raw?: string | null): AicekSkinId {
  const clean = (raw || "default").trim() as AicekSkinId
  return AICEK_SKINS.some((s) => s.id === clean) ? clean : "default"
}

export function ProjectorView({ mode, targetId }: Props) {
  const [title, setTitle] = useState("Načítám místnost...")
  const [code, setCode] = useState("")
  const [students, setStudents] = useState<TeacherStudentRow[]>([])
  const [roomState, setRoomState] = useState<RoomSessionState | null>(null)
  const [remainingSec, setRemainingSec] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)

  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null

  const fetchSnapshot = useCallback(async () => {
    if (!token) {
      setError(
        "Otevřete zobrazení pro projektor přímo z učitelského panelu ve stejném prohlížeči."
      )
      return
    }
    try {
      if (mode === "room") {
        const res = await api.getRoomDetail(token, targetId)
        setTitle(res.room.name)
        setCode(res.room.code)
        setStudents(res.students)
        if (res.room_state) {
          setRoomState(res.room_state)
          setRemainingSec(res.room_state.remaining_sec ?? null)
        }
      } else {
        const res = await api.getClassDetail(token, targetId)
        setTitle(res.class.name)
        setCode(res.class.code)
        setStudents(res.students)
        setRoomState(null)
        setRemainingSec(null)
      }
      setError("")
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nepodařilo se načíst data pro projektor."
      )
    }
  }, [token, mode, targetId])

  useEffect(() => {
    fetchSnapshot()
    const id = window.setInterval(fetchSnapshot, 3000)
    return () => window.clearInterval(id)
  }, [fetchSnapshot])

  useEffect(() => {
    if (
      mode !== "room" ||
      roomState?.status !== "running" ||
      remainingSec === null ||
      remainingSec <= 0
    ) {
      return
    }
    const id = window.setInterval(() => {
      setRemainingSec((s) => (s !== null && s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [mode, roomState?.status, remainingSec])

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFs)
    return () => document.removeEventListener("fullscreenchange", onFs)
  }, [])

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  const effectiveStatus: "waiting" | "running" | "ended" =
    mode === "class"
      ? "running"
      : roomState?.status === "running" && remainingSec === 0
      ? "ended"
      : roomState?.status || "waiting"

  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${import.meta.env.BASE_URL}?${mode === "room" ? "room" : "class"}=${code}`
      : ""

  const totalWins = students.reduce((acc, s) => acc + s.runs_won, 0)
  const totalXp = students.reduce((acc, s) => acc + s.xp, 0)
  const activeJudged = students.filter((s) => s.runs_total > 0)
  const avgAiScore =
    activeJudged.length > 0
      ? Math.round(
          activeJudged.reduce((acc, s) => acc + s.avg_reasoning_score, 0) /
            activeJudged.length
        )
      : 0

  const timerDanger =
    effectiveStatus === "running" &&
    remainingSec !== null &&
    remainingSec <= 30
  const timerWarn =
    effectiveStatus === "running" &&
    remainingSec !== null &&
    remainingSec > 30 &&
    remainingSec <= 120

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(127,127,240,0.22),_#070042_62%)] text-[#EDEDFE] flex flex-col justify-between p-4 sm:p-8 gap-6 overflow-x-clip">
      {/* Top Projector Bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <NenaletLogo className="text-xl sm:text-2xl shrink-0" />
          <div className="h-8 w-px bg-[#7F7FF0]/35 hidden sm:block" />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-black truncate m-0">
              {title}
            </h1>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#b8b8ea] flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Users className="size-4 text-[#7F7FF0]" />
                <strong>{students.length}</strong> připojených žáků
              </span>
              {code && (
                <>
                  <span>·</span>
                  <span>
                    Kód:{" "}
                    <strong className="text-[#FFD621] tracking-widest">
                      {code}
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {mode === "room" && (
            <div
              className={`rounded-2xl border-2 px-4 py-2 flex items-center gap-2.5 font-black text-lg sm:text-2xl ${
                effectiveStatus === "waiting"
                  ? "border-[#7F7FF0]/50 bg-[#100956] text-[#EDEDFE]"
                  : effectiveStatus === "ended"
                  ? "border-[#FFD621] bg-[#FFD621]/20 text-[#FFD621]"
                  : timerDanger
                  ? "border-red-400 bg-red-500/20 text-red-200 animate-pulse"
                  : timerWarn
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
              }`}
            >
              <Clock className="size-5 sm:size-6 shrink-0" />
              <span>
                {effectiveStatus === "waiting"
                  ? "Čekárna"
                  : effectiveStatus === "ended"
                  ? "Čas vypršel!"
                  : formatClock(remainingSec)}
              </span>
            </div>
          )}

          {joinUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQrOpen(true)}
              className="border-[#FFD621]/50 bg-[#100956] text-[#FFD621] hover:bg-[#FFD621]/15"
            >
              <QrCode className="size-4" />
              <span className="hidden sm:inline">QR kód</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="border-[#7F7FF0]/45 bg-[#100956] hover:bg-[#19126a]"
          >
            {isFullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? "Ukončit celou obrazovku" : "Celá obrazovka"}
            </span>
          </Button>
        </div>
      </header>

      {/* Main Projector Stage */}
      <main className="max-w-6xl w-full mx-auto flex-1 flex flex-col justify-center gap-6 min-w-0">
        {error ? (
          <Card className="border-red-400/45 bg-red-500/10 p-8 text-center">
            <p className="text-base font-bold text-red-200">{error}</p>
          </Card>
        ) : effectiveStatus === "waiting" ? (
          <div className="space-y-6">
            <Card className="border-2 border-[#FFD621]/55 bg-[#100956]/90 p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-col md:flex-row items-center justify-center gap-6 sm:gap-10">
                {joinUrl && (
                  <div className="shrink-0 flex flex-col items-center gap-2">
                    <JoinQrImage url={joinUrl} size={196} />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD621]">
                      Naskenuj mobilem
                    </span>
                  </div>
                )}
                <div className="text-center md:text-left space-y-3">
                  <Badge variant="warning" className="text-xs sm:text-sm px-3 py-1">
                    Připojte se do hry
                  </Badge>
                  <div className="text-4xl sm:text-7xl font-black tracking-[0.22em] text-[#FFD621] drop-shadow">
                    {code || "------"}
                  </div>
                  {joinUrl && (
                    <p className="text-xs sm:text-base text-[#b8b8ea] break-all m-0">
                      Otevřete <strong className="text-white">{joinUrl.split("?")[0]}</strong> nebo naskenujte QR kód
                    </p>
                  )}
                  <p className="text-sm text-[#EDEDFE]/80 m-0">
                    Hra začne hned, jak ji učitel spustí. Vyberte si zatím svoji postavičku a skin Aička!
                  </p>
                </div>
              </div>
            </Card>

            <div className="space-y-3">
              <div className="text-center text-sm font-bold uppercase tracking-wider text-[#b8b8ea]">
                Připojení hráči v čekárně ({students.length})
              </div>
              {students.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#7F7FF0]/35 bg-[#100956]/50 py-10 text-center text-[#b8b8ea]">
                  Zatím se nikdo nepřipojil...
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-[#7F7FF0]/40 bg-[#100956]/85 p-3 flex flex-col items-center text-center gap-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-300"
                    >
                      <div className="flex items-end justify-center">
                        <PlayerAvatar avatar={s.avatar} className="size-12" />
                        <div className="size-10 -ml-1.5">
                          <AicekSvg
                            skin={safeSkin(s.aicek_skin)}
                            mood="happy"
                            animateFloat={false}
                          />
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-[#EDEDFE] truncate w-full">
                        {s.username}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {effectiveStatus === "ended" && (
              <div className="rounded-2xl border-2 border-[#FFD621] bg-[#FFD621]/15 px-6 py-3 text-center flex items-center justify-center gap-2.5 shadow-lg">
                <Trophy className="size-6 text-[#FFD621]" />
                <span className="text-lg sm:text-2xl font-black text-[#FFD621]">
                  Čas vypršel - finální pódium!
                </span>
              </div>
            )}

            <PodiumView
              entries={students.slice(0, 3)}
              large
              emptyMessage="Hra právě běží! První dokončené mise odemknou stupně vítězů."
            />
          </div>
        )}
      </main>

      {/* Anonymous Class-Wide Team Stats Footer */}
      <footer className="max-w-6xl w-full mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#7F7FF0]/30 bg-[#100956]/75 px-4 py-3 flex items-center gap-3">
          <ShieldCheck className="size-7 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b8b8ea] font-bold">
              Odhalených podvodů třídy
            </div>
            <div className="text-xl font-black text-emerald-300">{totalWins}</div>
          </div>
        </div>
        <div className="rounded-2xl border border-[#7F7FF0]/30 bg-[#100956]/75 px-4 py-3 flex items-center gap-3">
          <Scale className="size-7 text-[#7F7FF0] shrink-0" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b8b8ea] font-bold">
              Průměr AI Soudce třídy
            </div>
            <div className="text-xl font-black text-[#EDEDFE]">{avgAiScore} %</div>
          </div>
        </div>
        <div className="rounded-2xl border border-[#7F7FF0]/30 bg-[#100956]/75 px-4 py-3 flex items-center gap-3">
          <Sparkles className="size-7 text-[#FFD621] shrink-0" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#b8b8ea] font-bold">
              Týmové XP
            </div>
            <div className="text-xl font-black text-[#FFD621]">{totalXp} XP</div>
          </div>
        </div>
      </footer>
      <JoinQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title={title}
        code={code}
        url={joinUrl}
        kind={mode}
      />
    </div>
  )
}
