import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Copy,
  Check,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Sparkles,
  ShieldCheck,
  Monitor,
  ExternalLink,
  Clock,
  Play,
  Square,
  RotateCcw,
  PlusCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Loader2,
  MessageSquare,
  QrCode,
  Scale,
  X,
} from "lucide-react"
import { JoinQrModal } from "@/components/JoinQrCode"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { AicekSvg } from "@/components/GuideAvatar"
import { AICEK_SKINS, type AicekSkinId } from "@/lib/aicekSkins"
import {
  FALLBACK_TEACHER_SCENARIOS,
  ScenarioFilterCard,
} from "@/components/ScenarioFilterCard"
import {
  api,
  type ClassInfo,
  type RoomInfo,
  type RoomSessionState,
  type TeacherScenarioOption,
  type TeacherStudentRow,
  type TeacherStudentRunAnalysis,
} from "@/lib/api"

type StudentSortMode = "xp" | "help" | "name"

const TIME_LIMIT_OPTIONS: { sec: number; label: string }[] = [
  { sec: 300, label: "5 min" },
  { sec: 600, label: "10 min" },
  { sec: 900, label: "15 min" },
  { sec: 1200, label: "20 min" },
  { sec: 1800, label: "30 min" },
  { sec: 0, label: "Bez limitu" },
]

function formatDuration(sec: number | null | undefined): string {
  if (sec === null || sec === undefined) return "Bez limitu"
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
}

function safeSkin(raw?: string | null): AicekSkinId {
  const clean = (raw || "default").trim() as AicekSkinId
  return AICEK_SKINS.some((s) => s.id === clean) ? clean : "default"
}

function studentNeedsHelp(s: TeacherStudentRow, isLiveRunning: boolean): boolean {
  if (s.runs_total > 0 && (s.runs_won === 0 || s.avg_reasoning_score < 50)) {
    return true
  }
  if (isLiveRunning && s.runs_total === 0 && s.xp === 0) {
    return true
  }
  return false
}

function sortStudents(
  list: TeacherStudentRow[],
  mode: StudentSortMode,
  isLiveRunning: boolean
): TeacherStudentRow[] {
  const copy = [...list]
  if (mode === "name") {
    return copy.sort((a, b) => a.username.localeCompare(b.username, "cs"))
  }
  if (mode === "help") {
    return copy.sort((a, b) => {
      const ha = studentNeedsHelp(a, isLiveRunning) ? 0 : 1
      const hb = studentNeedsHelp(b, isLiveRunning) ? 0 : 1
      if (ha !== hb) return ha - hb
      if (a.avg_reasoning_score !== b.avg_reasoning_score) {
        return a.avg_reasoning_score - b.avg_reasoning_score
      }
      return a.xp - b.xp
    })
  }
  return copy.sort((a, b) => b.xp - a.xp || b.runs_won - a.runs_won)
}

interface Props {
  token: string
  isQuickTeacher?: boolean
}

export function TeacherDashboard({ token, isQuickTeacher = false }: Props) {
  const [rooms, setRooms] = useState<RoomInfo[]>([])
  const [classes, setClasses] = useState<ClassInfo[]>([])
  const [availableScenarios, setAvailableScenarios] = useState<TeacherScenarioOption[]>(
    FALLBACK_TEACHER_SCENARIOS
  )
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [roomStudents, setRoomStudents] = useState<TeacherStudentRow[]>([])
  const [roomState, setRoomState] = useState<RoomSessionState | null>(null)
  const [roomRemainingSec, setRoomRemainingSec] = useState<number | null>(null)
  const [roomSortMode, setRoomSortMode] = useState<StudentSortMode>("xp")
  const [roomActionBusy, setRoomActionBusy] = useState(false)
  const [classStudents, setClassStudents] = useState<TeacherStudentRow[]>([])
  const [classSortMode, setClassSortMode] = useState<StudentSortMode>("xp")
  const [whitelistDraft, setWhitelistDraft] = useState("")
  const [newRoomName, setNewRoomName] = useState("")
  const [newClassName, setNewClassName] = useState("")
  const [newClassWhitelist, setNewClassWhitelist] = useState("")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState("")
  const [qrTarget, setQrTarget] = useState<{
    title: string
    code: string
    url: string
    kind: "room" | "class"
  } | null>(null)

  // Student run analysis modal state
  const [inspectStudent, setInspectStudent] = useState<TeacherStudentRow | null>(null)
  const [studentRuns, setStudentRuns] = useState<TeacherStudentRunAnalysis[]>([])
  const [studentLoading, setStudentLoading] = useState(false)
  const [studentError, setStudentError] = useState("")
  const [expandedChatIds, setExpandedChatIds] = useState<Record<string, boolean>>({})

  async function openStudentDetail(student: TeacherStudentRow) {
    setInspectStudent(student)
    setStudentRuns([])
    setStudentError("")
    setExpandedChatIds({})
    setStudentLoading(true)
    try {
      const res = await api.getTeacherStudentRuns(token, student.id)
      setInspectStudent(res.student)
      setStudentRuns(res.runs)
    } catch (err) {
      setStudentError(err instanceof Error ? err.message : "Nepodařilo se načíst rozbory žáka.")
    } finally {
      setStudentLoading(false)
    }
  }

  const loadOverview = useCallback(async () => {
    const res = await api.teacherOverview(token)
    setRooms(res.rooms)
    setClasses(res.classes)
    if (res.scenarios && res.scenarios.length > 0) {
      setAvailableScenarios(res.scenarios)
    }
    if (!selectedRoomId && res.rooms.length > 0) setSelectedRoomId(res.rooms[0].id)
    if (!selectedClassId && res.classes.length > 0) setSelectedClassId(res.classes[0].id)
  }, [token, selectedRoomId, selectedClassId])

  const loadRoomDetail = useCallback(async (rid: string) => {
    const res = await api.getRoomDetail(token, rid)
    setRoomStudents(res.students)
    setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)))
    if (res.room_state) {
      setRoomState(res.room_state)
      setRoomRemainingSec(res.room_state.remaining_sec ?? null)
    }
  }, [token])

  const loadClassDetail = useCallback(async (cid: string) => {
    const res = await api.getClassDetail(token, cid)
    setClassStudents(res.students)
    setWhitelistDraft(res.class.whitelist_text || "")
  }, [token])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  useEffect(() => {
    if (!selectedRoomId) return
    loadRoomDetail(selectedRoomId)
    const id = setInterval(() => loadRoomDetail(selectedRoomId), 3000)
    return () => clearInterval(id)
  }, [selectedRoomId, loadRoomDetail])

  useEffect(() => {
    if (roomState?.status !== "running" || roomRemainingSec === null || roomRemainingSec <= 0) {
      return
    }
    const id = setInterval(() => {
      setRoomRemainingSec((s) => (s !== null && s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [roomState?.status, roomRemainingSec])

  useEffect(() => {
    if (!selectedClassId) return
    loadClassDetail(selectedClassId)
  }, [selectedClassId, loadClassDetail])

  function copyText(text: string, id: string) {
    navigator.clipboard?.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault()
    if (!newRoomName.trim()) return
    const r = await api.createRoom(token, newRoomName.trim())
    setNewRoomName("")
    setSelectedRoomId(r.id)
    await loadOverview()
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault()
    if (!newClassName.trim()) return
    const c = await api.createClass(token, newClassName.trim(), newClassWhitelist)
    setNewClassName("")
    setNewClassWhitelist("")
    setSelectedClassId(c.id)
    await loadOverview()
  }

  async function handleSaveWhitelist() {
    if (!selectedClassId) return
    await api.updateClass(token, selectedClassId, { whitelist_text: whitelistDraft })
    setStatusMsg("Whitelist uložen!")
    setTimeout(() => setStatusMsg(""), 2500)
    await loadOverview()
  }

  async function handleSaveRoomScenarios(nextJson: string) {
    if (!activeRoom) return
    const updated = await api.updateRoom(token, activeRoom.id, {
      enabled_scenarios_json: nextJson,
    })
    setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
  }

  async function handleSaveClassScenarios(nextJson: string) {
    if (!activeClass) return
    const updated = await api.updateClass(token, activeClass.id, {
      enabled_scenarios_json: nextJson,
    })
    setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
  }

  async function handleControlRoom(
    action: "start" | "end" | "reset" | "extend",
    opts?: { time_limit_sec?: number; add_seconds?: number }
  ) {
    if (!activeRoom) return
    setRoomActionBusy(true)
    try {
      const res = await api.controlRoom(token, activeRoom.id, {
        action,
        time_limit_sec: opts?.time_limit_sec ?? activeRoom.time_limit_sec ?? 900,
        add_seconds: opts?.add_seconds,
      })
      setRooms((prev) => prev.map((r) => (r.id === res.room.id ? res.room : r)))
      setRoomState(res.room_state)
      setRoomRemainingSec(res.room_state.remaining_sec ?? null)
    } finally {
      setRoomActionBusy(false)
    }
  }

  async function handleUpdateRoomTimeLimit(sec: number) {
    if (!activeRoom) return
    const updated = await api.updateRoom(token, activeRoom.id, {
      time_limit_sec: sec,
    })
    setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    await loadRoomDetail(activeRoom.id)
  }

  function openProjectorWindow(mode: "room" | "class", id: string) {
    const url = `${baseUrl}?projector=${mode}&id=${encodeURIComponent(id)}`
    window.open(url, "_blank", "noopener")
  }

  async function handleRemoveStudent(studentId: string) {
    if (!selectedClassId) return
    await api.removeStudentFromClass(token, selectedClassId, studentId)
    await loadClassDetail(selectedClassId)
  }

  const activeRoom = rooms.find((r) => r.id === selectedRoomId)
  const activeClass = classes.find((c) => c.id === selectedClassId)
  const baseUrl = window.location.origin + import.meta.env.BASE_URL

  const effectiveRoomStatus: "waiting" | "running" | "ended" =
    roomState && roomState.room_id === activeRoom?.id
      ? roomState.status === "running" && roomRemainingSec === 0
        ? "ended"
        : roomState.status
      : (activeRoom?.session_status as "waiting" | "running" | "ended") || "waiting"

  const displayedRoomStudents = useMemo(
    () =>
      sortStudents(
        roomStudents,
        roomSortMode,
        effectiveRoomStatus === "running"
      ),
    [roomStudents, roomSortMode, effectiveRoomStatus]
  )

  const displayedClassStudents = useMemo(
    () => sortStudents(classStudents, classSortMode, false),
    [classStudents, classSortMode]
  )

  return (
    <div className="space-y-6">
      <Tabs defaultValue="rooms">
        <TabsList className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex">
          <TabsTrigger value="rooms" className="gap-2">
            <Sparkles className="size-4" /> Živé místnosti
          </TabsTrigger>
          <TabsTrigger value="classes" className="gap-2">
            <Users className="size-4" /> Dlouhodobé třídy
          </TabsTrigger>
        </TabsList>

        {/* LIVE ROOMS */}
        <TabsContent value="rooms" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Vytvořit novou živou místnost</CardTitle>
              <CardDescription>
                Žáci se připojí jen přezdívkou a 6místným kódem - výsledky uvidíte živě na tabuli.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateRoom} className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Název místnosti (např. 7.B – Hodina Kyberbezpečnosti)"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  required
                />
                <Button type="submit" className="shrink-0">
                  <Plus className="size-4" /> Vytvořit místnost
                </Button>
              </form>
            </CardContent>
          </Card>

          {rooms.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {rooms.map((r) => (
                <Button
                  key={r.id}
                  size="sm"
                  variant={r.id === selectedRoomId ? "default" : "outline"}
                  onClick={() => setSelectedRoomId(r.id)}
                >
                  {r.name} ({r.code})
                </Button>
              ))}
            </div>
          )}

          {activeRoom && (
            <div className="space-y-4 min-w-0 max-w-full overflow-x-clip">
              <Card className="border-rose-500/35">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{activeRoom.name}</CardTitle>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-2xl font-black tracking-widest text-amber-300 bg-black/40 px-3 py-1 rounded-xl border border-amber-500/30">
                      {activeRoom.code}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyText(`${baseUrl}?room=${activeRoom.code}`, "room-link")}
                    >
                      {copiedId === "room-link" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      {copiedId === "room-link" ? "Odkaz zkopírován!" : "Kopírovat pozvánku"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setQrTarget({
                          title: activeRoom.name,
                          code: activeRoom.code,
                          url: `${baseUrl}?room=${activeRoom.code}`,
                          kind: "room",
                        })
                      }
                    >
                      <QrCode className="size-3.5" />
                      QR kód
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openProjectorWindow("room", activeRoom.id)}
                    className="border-[#FFD621]/50 text-[#FFD621] hover:bg-[#FFD621]/15"
                  >
                    <Monitor className="size-3.5" />
                    Zobrazení pro projektor
                    <ExternalLink className="size-3" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => loadRoomDetail(activeRoom.id)}>
                    <RefreshCw className="size-3.5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Room Game Control & Timer Bar */}
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#070042]/60 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          effectiveRoomStatus === "running"
                            ? "default"
                            : effectiveRoomStatus === "ended"
                            ? "warning"
                            : "secondary"
                        }
                        className="gap-1.5"
                      >
                        <Clock className="size-3" />
                        {effectiveRoomStatus === "waiting"
                          ? "Čekárna (žáci čekají na start)"
                          : effectiveRoomStatus === "ended"
                          ? "Čas vypršel"
                          : `Hra běží · ${formatDuration(roomRemainingSec)}`}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Připojeno žáků: <strong className="text-[#EDEDFE]">{roomStudents.length}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-semibold text-muted-foreground mr-1">
                        Časový limit:
                      </span>
                      {TIME_LIMIT_OPTIONS.map((opt) => {
                        const isSelected = (activeRoom.time_limit_sec ?? 900) === opt.sec
                        return (
                          <button
                            key={opt.sec}
                            type="button"
                            disabled={roomActionBusy || effectiveRoomStatus === "running"}
                            onClick={() => handleUpdateRoomTimeLimit(opt.sec)}
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              isSelected
                                ? "border-[#FFD621] bg-[#FFD621]/20 text-[#FFD621]"
                                : "border-border bg-background/40 text-muted-foreground hover:text-[#EDEDFE]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {effectiveRoomStatus === "waiting" ? (
                      <Button
                        type="button"
                        disabled={roomActionBusy}
                        onClick={() =>
                          handleControlRoom("start", {
                            time_limit_sec: activeRoom.time_limit_sec ?? 900,
                          })
                        }
                        className="bg-emerald-500 hover:bg-emerald-400 text-[#070042] font-extrabold"
                      >
                        <Play className="size-4" /> Spustit hru pro všechny
                      </Button>
                    ) : effectiveRoomStatus === "running" ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={roomActionBusy || (activeRoom.time_limit_sec ?? 900) <= 0}
                          onClick={() => handleControlRoom("extend", { add_seconds: 300 })}
                        >
                          <PlusCircle className="size-3.5" /> +5 min
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={roomActionBusy}
                          onClick={() => handleControlRoom("end")}
                        >
                          <Square className="size-3.5" /> Ukončit hru
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={roomActionBusy}
                          onClick={() =>
                            handleControlRoom("start", {
                              time_limit_sec: activeRoom.time_limit_sec ?? 900,
                            })
                          }
                          className="bg-emerald-500 hover:bg-emerald-400 text-[#070042] font-extrabold"
                        >
                          <RotateCcw className="size-3.5" /> Spustit nové kolo
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={roomActionBusy}
                          onClick={() => handleControlRoom("reset")}
                        >
                          Vrátit do čekárny
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Teacher Full Roster + Help Triage Filter */}
                {roomStudents.length > 0 && (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs text-muted-foreground font-semibold">
                      Všichni žáci ({roomStudents.length})
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          ["xp", "Podle XP"],
                          ["help", "Potřebují pomoc"],
                          ["name", "Podle jména"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setRoomSortMode(mode)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition ${
                            roomSortMode === mode
                              ? "border-[#7F7FF0] bg-[#7F7FF0]/25 text-[#EDEDFE]"
                              : "border-border bg-secondary/25 text-muted-foreground hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {displayedRoomStudents.length === 0 ? (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    Zatím se nikdo nepřipojil. Promítněte kód <strong>{activeRoom.code}</strong> nebo otevřete{" "}
                    <strong>Zobrazení pro projektor</strong>!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {displayedRoomStudents.map((s, idx) => {
                      const needHelp = studentNeedsHelp(s, effectiveRoomStatus === "running")
                      return (
                        <div
                          key={s.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openStudentDetail(s)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              openStudentDetail(s)
                            }
                          }}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 cursor-pointer transition ${
                            needHelp
                              ? "border-amber-400/55 bg-amber-500/10 hover:bg-amber-500/15"
                              : "border-border bg-secondary/30 hover:bg-secondary/55 hover:border-[#7F7FF0]/60"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 flex items-center justify-center shrink-0">
                              <span className="font-bold text-xs text-muted-foreground">#{idx + 1}</span>
                            </span>
                            <PlayerAvatar avatar={s.avatar} className="size-8 shrink-0" />
                            <div className="size-7 shrink-0 hidden sm:block">
                              <AicekSvg skin={safeSkin(s.aicek_skin)} animateFloat={false} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm truncate flex items-center gap-2">
                                <span className="truncate">{s.username}</span>
                                {needHelp && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300 shrink-0">
                                    <AlertTriangle className="size-2.5" /> Potřebuje pomoc
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Výhry: {s.runs_won}/{s.runs_total} · AI Soudce: {s.avg_reasoning_score} %
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#EDEDFE]">
                              Rozbory <ChevronRight className="size-3" />
                            </span>
                            <div className="text-right">
                              <div className="font-extrabold text-amber-300">{s.xp} XP</div>
                              <div className="text-[11px] text-muted-foreground">Lv.{s.level}</div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
              </Card>

              <ScenarioFilterCard
                targetKey={`room:${activeRoom.id}`}
                targetLabel="místnost"
                enabledScenariosJson={activeRoom.enabled_scenarios_json}
                availableScenarios={availableScenarios}
                onSave={handleSaveRoomScenarios}
              />
            </div>
          )}
        </TabsContent>

        {/* LONG-TERM CLASSES */}
        <TabsContent value="classes" className="space-y-5">
          {isQuickTeacher && (
            <div className="rounded-xl border border-[#FFD621]/45 bg-[#FFD621]/10 px-4 py-3 text-xs text-[#EDEDFE]">
              <strong className="text-[#FFD621]">Tip:</strong> Jste přihlášen(a) v režimu rychlé místnosti bez registrace. Pokud chcete spravovat dlouhodobé třídy napříč více hodinami a přihlášeními, založte si prosím zdarma učitelský účet.
            </div>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Vytvořit dlouhodobou třídu</CardTitle>
              <CardDescription>
                Žáci se připojí s účtem přes kód nebo pozvánkový odkaz. Můžete omezit přístup e-mailovým whitelistem.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateClass} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    placeholder="Název třídy (např. 8.A Informatika)"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    required
                  />
                  <Button type="submit" className="shrink-0">
                    <Plus className="size-4" /> Založit třídu
                  </Button>
                </div>
                <textarea
                  rows={2}
                  value={newClassWhitelist}
                  onChange={(e) => setNewClassWhitelist(e.target.value)}
                  placeholder="Nepovinný whitelist e-mailů (každý na řádek, např. @skola.cz nebo pepa@skola.cz)"
                  className="w-full rounded-lg border border-input bg-background/60 p-2.5 text-xs text-foreground"
                />
              </form>
            </CardContent>
          </Card>

          {classes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => (
                <Button
                  key={c.id}
                  size="sm"
                  variant={c.id === selectedClassId ? "default" : "outline"}
                  onClick={() => setSelectedClassId(c.id)}
                >
                  {c.name} ({c.code})
                </Button>
              ))}
            </div>
          )}

          {activeClass && (
            <div className="space-y-4 min-w-0 max-w-full overflow-x-clip">
            <div className="grid lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="size-4 text-emerald-400" />
                    Pozvánka &amp; Whitelist
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-black/30 p-3 border border-border flex-wrap">
                    <span className="font-black tracking-widest text-lg text-amber-300">
                      {activeClass.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(`${baseUrl}?class=${activeClass.code}`, "cls-link")}
                      >
                        {copiedId === "cls-link" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                        Odkaz
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setQrTarget({
                            title: activeClass.name,
                            code: activeClass.code,
                            url: `${baseUrl}?class=${activeClass.code}`,
                            kind: "class",
                          })
                        }
                      >
                        <QrCode className="size-3.5" />
                        QR
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Povolené e-maily / domény (prázdné = kdokoli s kódem)
                    </label>
                    <textarea
                      rows={5}
                      value={whitelistDraft}
                      onChange={(e) => setWhitelistDraft(e.target.value)}
                      placeholder="@mojeskola.cz&#10;jan.novak@gmail.com"
                      className="w-full rounded-lg border border-input bg-background/60 p-2.5 text-xs text-foreground font-mono"
                    />
                    <Button size="sm" onClick={handleSaveWhitelist} className="w-full">
                      Uložit whitelist
                    </Button>
                    {statusMsg && (
                      <p className="text-xs text-emerald-400 font-semibold">{statusMsg}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      Žáci ve třídě ({classStudents.length})
                    </CardTitle>
                    <CardDescription>Kompletní přehled všech žáků (žáci vidí jen TOP 3 Pódium)</CardDescription>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openProjectorWindow("class", activeClass.id)}
                      className="border-[#FFD621]/50 text-[#FFD621] hover:bg-[#FFD621]/15"
                    >
                      <Monitor className="size-3.5" />
                      Zobrazení pro projektor
                      <ExternalLink className="size-3" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => loadClassDetail(activeClass.id)}>
                      <RefreshCw className="size-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {classStudents.length > 0 && (
                    <div className="flex items-center justify-end gap-1.5 flex-wrap pb-1">
                      {(
                        [
                          ["xp", "Podle XP"],
                          ["help", "Potřebují pomoc"],
                          ["name", "Podle jména"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setClassSortMode(mode)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition ${
                            classSortMode === mode
                              ? "border-[#7F7FF0] bg-[#7F7FF0]/25 text-[#EDEDFE]"
                              : "border-border bg-secondary/25 text-muted-foreground hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {displayedClassStudents.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      Ve třídě zatím nikdo není. Pošlete žákům pozvánkový odkaz!
                    </div>
                  ) : (
                    displayedClassStudents.map((s, idx) => {
                      const needHelp = studentNeedsHelp(s, false)
                      return (
                        <div
                          key={s.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openStudentDetail(s)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              openStudentDetail(s)
                            }
                          }}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 cursor-pointer transition ${
                            needHelp
                              ? "border-amber-400/55 bg-amber-500/10 hover:bg-amber-500/15"
                              : "border-border bg-secondary/30 hover:bg-secondary/55 hover:border-[#7F7FF0]/60"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xs font-bold w-6 text-center text-muted-foreground">
                              #{idx + 1}
                            </span>
                            <PlayerAvatar avatar={s.avatar} className="size-7 shrink-0" />
                            <div className="size-6 shrink-0 hidden sm:block">
                              <AicekSvg skin={safeSkin(s.aicek_skin)} animateFloat={false} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm truncate flex items-center gap-2">
                                <span className="truncate">{s.username}</span>
                                {needHelp && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300 shrink-0">
                                    <AlertTriangle className="size-2.5" /> Potřebuje pomoc
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {s.email || "bez e-mailu"} · Výhry: {s.runs_won}/{s.runs_total} · AI: {s.avg_reasoning_score} %
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#EDEDFE]">
                              Rozbory <ChevronRight className="size-3" />
                            </span>
                            <Badge variant="warning">{s.xp} XP</Badge>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleRemoveStudent(s.id)
                              }}
                              title="Odebrat žáka ze třídy"
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/15"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </CardContent>
              </Card>
            </div>

            <ScenarioFilterCard
              targetKey={`class:${activeClass.id}`}
              targetLabel="třídu"
              enabledScenariosJson={activeClass.enabled_scenarios_json}
              availableScenarios={availableScenarios}
              onSave={handleSaveClassScenarios}
            />
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Student Run Analysis Modal */}
      {inspectStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setInspectStudent(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] shadow-2xl p-4 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#7F7FF0]/30">
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar avatar={inspectStudent.avatar} className="size-11 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold truncate m-0">
                    {inspectStudent.username}
                  </h3>
                  <div className="text-xs text-[#b8b8ea] flex flex-wrap gap-2">
                    <span>Lv.{inspectStudent.level} ({inspectStudent.rank_title})</span>
                    <span>·</span>
                    <span className="text-[#FFD621] font-bold">{inspectStudent.xp} XP</span>
                    <span>·</span>
                    <span>Výhry: {inspectStudent.runs_won}/{inspectStudent.runs_total}</span>
                    <span>·</span>
                    <span>AI Soudce Ø {inspectStudent.avg_reasoning_score} %</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="size-4" />
              </button>
            </div>

            {studentLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#b8b8ea]">
                <Loader2 className="size-4 animate-spin text-[#FFD621]" /> Načítám rozbory žáka...
              </div>
            ) : studentError ? (
              <div className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-3 text-sm text-red-200">
                {studentError}
              </div>
            ) : studentRuns.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#b8b8ea]">
                Tento žák zatím nedokončil žádnou misi.
              </div>
            ) : (
              <div className="space-y-3">
                {studentRuns.map((r) => {
                  const won = r.status === "won"
                  const chatOpen = Boolean(expandedChatIds[r.run_id])
                  const verdictLabel =
                    r.player_verdict === "scam"
                      ? "PODVOD"
                      : r.player_verdict === "safe"
                      ? "LEGIT"
                      : r.player_verdict === "fell"
                      ? "NALETĚL V CHATU"
                      : r.player_verdict === "terminated"
                      ? "UKONČENO (TROLLING)"
                      : "-"

                  return (
                    <div
                      key={r.run_id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        won
                          ? "border-emerald-400/40 bg-emerald-950/20"
                          : "border-red-400/40 bg-red-950/20"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm sm:text-base">{r.title}</div>
                          <div className="text-xs text-[#b8b8ea]">
                            {r.platform_display} · Kontakt: {r.contact_name} · Pravda:{" "}
                            <strong>{r.is_scam ? "PODVOD" : "LEGIT"}</strong> · Žák zvolil:{" "}
                            <strong>{verdictLabel}</strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={won ? "default" : "destructive"}>
                            {won ? "Správně" : "Špatně"}
                          </Badge>
                          <Badge variant="outline">AI: {r.reasoning_score} %</Badge>
                          <Badge variant="warning">+{r.xp_earned} XP</Badge>
                          {r.hints_used > 0 && (
                            <Badge variant="outline">Rady: {r.hints_used}</Badge>
                          )}
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#070042]/70 border border-[#7F7FF0]/30 p-3 space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFD621]">
                          Žákovo zdůvodnění / rozbor
                        </div>
                        <p className="text-xs sm:text-sm text-[#EDEDFE] m-0 whitespace-pre-wrap">
                          {r.player_reasoning ? r.player_reasoning : "(bez textového zdůvodnění)"}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#070042]/60 border border-[#7F7FF0]/25 p-3 space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#7F7FF0] flex items-center gap-1.5">
                          <Scale className="size-3.5 text-[#FFD621]" /> Hodnocení AI soudce
                        </div>
                        {r.ai_feedback && (
                          <p className="text-xs text-[#EDEDFE]/90 m-0 leading-relaxed">
                            {r.ai_feedback}
                          </p>
                        )}
                        <div className="grid sm:grid-cols-3 gap-2 text-[11px]">
                          {r.spotted_points.length > 0 && (
                            <div className="space-y-1">
                              <div className="font-bold text-emerald-300">Trefil(a):</div>
                              {r.spotted_points.map((pt, idx) => (
                                <div key={idx} className="text-emerald-200/90">
                                  ✓ {pt}
                                </div>
                              ))}
                            </div>
                          )}
                          {r.wrong_points.length > 0 && (
                            <div className="space-y-1">
                              <div className="font-bold text-red-300">Špatně / nepřesně:</div>
                              {r.wrong_points.map((pt, idx) => (
                                <div key={idx} className="text-red-200/90">
                                  ✗ {pt}
                                </div>
                              ))}
                            </div>
                          )}
                          {r.missed_points.length > 0 && (
                            <div className="space-y-1">
                              <div className="font-bold text-amber-300">Přehlédl(a):</div>
                              {r.missed_points.map((pt, idx) => (
                                <div key={idx} className="text-amber-200/90">
                                  • {pt}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChatIds((prev) => ({
                              ...prev,
                              [r.run_id]: !prev[r.run_id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7F7FF0] hover:text-[#EDEDFE] cursor-pointer"
                        >
                          <MessageSquare className="size-3.5" />
                          {chatOpen
                            ? `Skrýt přepis chatu (${r.messages.length} zpráv)`
                            : `Zobrazit přepis chatu (${r.messages.length} zpráv)`}
                          <ChevronDown
                            className={`size-3.5 transition-transform ${chatOpen ? "rotate-180" : ""}`}
                          />
                        </button>

                        {chatOpen && (
                          <div className="mt-2 rounded-lg bg-black/35 border border-white/10 p-3 space-y-1.5 max-h-60 overflow-y-auto text-xs">
                            {r.messages.map((m) => (
                              <div key={m.id} className="flex gap-2">
                                <span
                                  className={`font-bold shrink-0 ${
                                    m.role === "user" ? "text-[#7F7FF0]" : "text-[#FFD621]"
                                  }`}
                                >
                                  {m.role === "user" ? `${inspectStudent.username}:` : `${r.contact_name}:`}
                                </span>
                                <span className="text-[#EDEDFE]/90 whitespace-pre-wrap break-words">
                                  {m.content}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <JoinQrModal
        open={Boolean(qrTarget)}
        onClose={() => setQrTarget(null)}
        title={qrTarget?.title || ""}
        code={qrTarget?.code || ""}
        url={qrTarget?.url || ""}
        kind={qrTarget?.kind || "room"}
      />
    </div>
  )
}
