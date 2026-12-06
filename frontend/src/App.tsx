import { useCallback, useEffect, useState } from "react"
import { Trophy, Compass, LogOut, RefreshCw, Settings, Palette, Clock, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { NenaletLogo } from "@/components/NenaletBrand"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { AicekSvg, GuideAvatar } from "@/components/GuideAvatar"
import { LandingPage } from "@/components/LandingPage"
import { LearningPath } from "@/components/LearningPath"
import { LessonView } from "@/components/LessonView"
import { ChatView } from "@/components/ChatView"
import { ResultXRayView } from "@/components/ResultXRayView"
import { TeacherDashboard } from "@/components/TeacherDashboard"
import { AdminPanel } from "@/components/AdminPanel"
import { UserProfileModal } from "@/components/UserProfileModal"
import { AicekWardrobeModal } from "@/components/AicekWardrobeModal"
import { PodiumView } from "@/components/PodiumView"
import { ProjectorView } from "@/components/ProjectorView"
import {
  AICEK_SKINS,
  hydrateAicekSkinFromServer,
  syncAicekSkinAccess,
  type AicekSkinId,
} from "@/lib/aicekSkins"
import {
  api,
  type ActiveRunSession,
  type LeaderboardEntry,
  type Lesson,
  type LessonResult,
  type PathNode,
  type PathUnit,
  type RoomSessionState,
  type RunResult,
  type UserProfile,
} from "@/lib/api"

const TOKEN_KEY = "nenalet_auth_token"
const GUEST_FLAG_KEY = "nenalet_is_guest"

function isUnlockUrlActive(): boolean {
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase()
  const hash = window.location.hash.replace(/\/+$/, "").toLowerCase()
  const query = new URLSearchParams(window.location.search)
  return path.endsWith("/unlock") || hash.endsWith("/unlock") || query.has("unlock")
}

function isAdminUrlActive(): boolean {
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase()
  const hash = window.location.hash.replace(/\/+$/, "").toLowerCase()
  const query = new URLSearchParams(window.location.search)
  return path.endsWith("/admin") || hash.endsWith("/admin") || query.has("admin")
}

function formatTimerClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
}

function safeSkinId(raw?: string | null): AicekSkinId {
  const clean = (raw || "default").trim() as AicekSkinId
  return AICEK_SKINS.some((s) => s.id === clean) ? clean : "default"
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [units, setUnits] = useState<PathUnit[]>([])
  const [roomState, setRoomState] = useState<RoomSessionState | null>(null)
  const [roomRemainingSec, setRoomRemainingSec] = useState<number | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [demoUnlockAll, setDemoUnlockAll] = useState<boolean>(() => isUnlockUrlActive())
  const [adminOpen, setAdminOpen] = useState<boolean>(() => isAdminUrlActive())
  const [startingNodeId, setStartingNodeId] = useState<string | null>(null)

  useEffect(() => {
    syncAicekSkinAccess(user?.id ?? null, user?.level ?? 1, demoUnlockAll)
    if (user?.id && user?.aicek_skin) {
      hydrateAicekSkinFromServer(user.id, user.aicek_skin, user.level, demoUnlockAll)
    }
  }, [user?.id, user?.level, user?.aicek_skin, demoUnlockAll])

  useEffect(() => {
    const syncUrls = () => {
      setDemoUnlockAll(isUnlockUrlActive())
      setAdminOpen(isAdminUrlActive())
    }
    window.addEventListener("popstate", syncUrls)
    window.addEventListener("hashchange", syncUrls)
    return () => {
      window.removeEventListener("popstate", syncUrls)
      window.removeEventListener("hashchange", syncUrls)
    }
  }, [])

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null)
  const [activeRun, setActiveRun] = useState<ActiveRunSession | null>(null)
  const [lastResult, setLastResult] = useState<{
    session: ActiveRunSession
    result: RunResult
  } | null>(null)
  const [error, setError] = useState("")
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [wardrobeOpen, setWardrobeOpen] = useState(false)
  const [navView, setNavView] = useState<"path" | "leaderboard">("path")

  const params = new URLSearchParams(window.location.search)
  const inviteRoom = params.get("room") || undefined
  const inviteClass = params.get("class") || undefined
  const projectorType = params.get("projector")
  const projectorTargetId = params.get("id")

  const applyPathResponse = useCallback((pathRes: { units: PathUnit[]; room_state?: RoomSessionState | null }) => {
    setUnits((prev) =>
      JSON.stringify(prev) === JSON.stringify(pathRes.units) ? prev : pathRes.units
    )
    if (pathRes.room_state !== undefined) {
      setRoomState(pathRes.room_state ?? null)
      setRoomRemainingSec(pathRes.room_state?.remaining_sec ?? null)
    }
  }, [])

  const refreshData = useCallback(async (uid: string, authToken: string | null) => {
    try {
      const [uRes, pathRes, lbRes] = await Promise.all([
        api.getUser(uid),
        api.getPath(uid),
        api.getLeaderboard(authToken),
      ])
      setUser(uRes.user)
      applyPathResponse(pathRes)
      setLeaderboard(lbRes.slice(0, 3))
    } catch {
      // ignore
    }
  }, [applyPathResponse])

  // Real-time 3s sync for students in a room or class (courses changes + room start/timer/end)
  useEffect(() => {
    if (!user || user.role === "teacher" || (!user.room_id && !user.class_id)) return

    const syncLive = async () => {
      try {
        const pathRes = await api.getPath(user.id)
        applyPathResponse(pathRes)
        if (user.room_id || navView === "leaderboard") {
          const lbRes = await api.getLeaderboard(token)
          setLeaderboard(lbRes.slice(0, 3))
        }
      } catch {
        // ignore transient polling errors
      }
    }

    const intervalId = window.setInterval(syncLive, 3000)
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        syncLive()
      }
    }
    window.addEventListener("focus", syncLive)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener("focus", syncLive)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [user, token, navView, applyPathResponse])

  // Smooth 1s local countdown inside a running timed room
  useEffect(() => {
    if (
      roomState?.status !== "running" ||
      roomRemainingSec === null ||
      roomRemainingSec <= 0
    ) {
      return
    }
    const id = window.setInterval(() => {
      setRoomRemainingSec((s) => (s !== null && s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [roomState?.status, roomRemainingSec])

  // If timed room ended while student was inside a lesson or chat, transition cleanly to Podium
  const effectiveRoomStatus: "waiting" | "running" | "ended" | null =
    user?.room_id && roomState
      ? roomState.status === "running" && roomRemainingSec === 0
        ? "ended"
        : roomState.status
      : null

  useEffect(() => {
    if (effectiveRoomStatus === "ended" && (activeLesson || activeRun)) {
      setActiveLesson(null)
      setActiveRun(null)
      if (user) {
        refreshData(user.id, token)
      }
    }
  }, [effectiveRoomStatus, activeLesson, activeRun, user, token, refreshData])

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY)
    const savedGuest = localStorage.getItem(GUEST_FLAG_KEY) === "1"
    if (savedToken && savedToken !== "static-guest-token") {
      api
        .getMe(savedToken)
        .then((res) => {
          setUser(res.user)
          setToken(savedToken)
          setIsGuest(savedGuest)
          if (res.user.role !== "teacher") {
            refreshData(res.user.id, savedToken)
          }
        })
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY)
          localStorage.removeItem(GUEST_FLAG_KEY)
        })
    } else if (savedGuest) {
      api.getUser("guest").then((res) => {
        setUser(res.user)
        setIsGuest(true)
        refreshData(res.user.id, null)
      })
    }
  }, [refreshData])

  function handleAuthenticated(u: UserProfile, newToken: string | null, guest: boolean) {
    setUser(u)
    setToken(newToken)
    setIsGuest(guest)
    if (guest) {
      localStorage.setItem(GUEST_FLAG_KEY, "1")
    } else {
      localStorage.removeItem(GUEST_FLAG_KEY)
    }
    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
    if (u.role !== "teacher") {
      refreshData(u.id, newToken)
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(GUEST_FLAG_KEY)
    setUser(null)
    setToken(null)
    setIsGuest(false)
    setUnits([])
    setRoomState(null)
    setRoomRemainingSec(null)
    setActiveLesson(null)
    setActiveRun(null)
    setLastResult(null)
    setNavView("path")
  }

  function handleStartLesson(node: PathNode) {
    if (!node.lesson) return
    setError("")
    setActiveRun(null)
    setLastResult(null)
    setActiveLesson(node.lesson)
  }

  function handleLessonCompleted(res: LessonResult) {
    setUser(res.user)
    setActiveLesson(null)
    refreshData(res.user.id, token)
  }

  async function handleStartScenario(node: PathNode) {
    if (!user) return
    setError("")
    setStartingNodeId(node.id)
    try {
      const session = await api.startRun(user.id, node.id)
      setActiveLesson(null)
      setLastResult(null)
      setActiveRun(session)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se spustit misi.")
    } finally {
      setStartingNodeId(null)
    }
  }

  function handleRunFinished(result: RunResult) {
    if (!activeRun) return
    setUser(result.user)
    setLastResult({ session: activeRun, result })
    setActiveRun(null)
    refreshData(result.user.id, token)
  }

  if ((projectorType === "room" || projectorType === "class") && projectorTargetId) {
    return <ProjectorView mode={projectorType} targetId={projectorTargetId} />
  }

  if (adminOpen) {
    return (
      <AdminPanel
        onBack={() => {
          setAdminOpen(false)
          if (window.location.pathname.toLowerCase().endsWith("/admin")) {
            window.history.pushState({}, "", import.meta.env.BASE_URL || "/")
          } else if (window.location.hash.toLowerCase().endsWith("/admin")) {
            window.location.hash = ""
          } else {
            const url = new URL(window.location.href)
            url.searchParams.delete("admin")
            window.history.replaceState({}, "", url.toString())
          }
          if (user && user.role !== "teacher") {
            refreshData(user.id, token)
          }
        }}
      />
    )
  }

  if (!user) {
    return (
      <LandingPage
        initialRoomCode={inviteRoom}
        initialClassCode={inviteClass}
        onAuthenticated={handleAuthenticated}
      />
    )
  }

  const inGroup = Boolean(user.room_id || user.class_id)
  const unlockedSkinsCount = demoUnlockAll
    ? AICEK_SKINS.length
    : AICEK_SKINS.filter((s) => user.level >= s.unlockLevel).length
  const showGroupNav =
    inGroup &&
    user.role !== "teacher" &&
    !activeLesson &&
    !activeRun &&
    !lastResult &&
    effectiveRoomStatus !== "waiting" &&
    effectiveRoomStatus !== "ended"

  const levelSpan = Math.max(1, user.xp_next_level - user.xp_current_level)
  const levelProgress = Math.min(
    100,
    Math.max(0, Math.round(((user.xp - user.xp_current_level) / levelSpan) * 100))
  )

  return (
    <div className="min-h-screen overflow-x-clip bg-[radial-gradient(ellipse_at_top,_rgba(127,127,240,0.18),_#070042_60%)] text-[#EDEDFE]">
      <UserProfileModal
        open={profileModalOpen}
        user={user}
        token={token}
        isGuest={isGuest}
        onClose={() => setProfileModalOpen(false)}
        onUpdated={(updated) => {
          setUser(updated)
          if (updated.email && isGuest) {
            setIsGuest(false)
            localStorage.removeItem(GUEST_FLAG_KEY)
          }
          if (updated.role !== "teacher") {
            refreshData(updated.id, token)
          }
        }}
        onLogout={handleLogout}
      />

      <AicekWardrobeModal
        open={wardrobeOpen}
        userLevel={user.level}
        demoUnlockAll={demoUnlockAll}
        onSkinSelected={(skinId) => {
          setUser((prev) => (prev ? { ...prev, aicek_skin: skinId } : prev))
          if (token) {
            api.updateProfile(token, { aicek_skin: skinId }).catch(() => {})
          }
        }}
        onClose={() => setWardrobeOpen(false)}
      />

      {/* Sticky Top Navbar with Group Navigation, Aiček Skins & Clickable Profile */}
      <header className="sticky top-0 z-30 border-b border-[#7F7FF0]/30 bg-[#070042]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveLesson(null)
              setActiveRun(null)
              setLastResult(null)
              setNavView("path")
            }}
            className="flex flex-col items-start gap-0.5 cursor-pointer group shrink-0"
          >
            <NenaletLogo className="text-base sm:text-lg transition-transform group-hover:scale-[1.02]" />
            <div className="text-[10px] sm:text-[11px] text-[#b8b8ea] pl-0.5">
              {user.role === "teacher"
                ? "Učitelský panel"
                : user.room_name
                ? `Místnost: ${user.room_name}`
                : user.class_name
                ? `Třída: ${user.class_name}`
                : isGuest
                ? "Rychlá hra"
                : "Osobní profil"}
            </div>
          </button>

          {/* Group Mode Navigation (Cesta | TOP 3 Žebříček) directly in navbar */}
          {showGroupNav && (
            <div className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#100956] border border-[#7F7FF0]/40 p-1">
              <button
                type="button"
                onClick={() => setNavView("path")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold cursor-pointer transition ${
                  navView === "path"
                    ? "bg-[#7F7FF0] text-[#070042] shadow"
                    : "text-[#EDEDFE]/80 hover:text-white"
                }`}
              >
                <Compass className="size-3.5" /> Cesta
              </button>
              <button
                type="button"
                onClick={() => setNavView("leaderboard")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold cursor-pointer transition ${
                  navView === "leaderboard"
                    ? "bg-[#FFD621] text-[#070042] shadow"
                    : "text-[#EDEDFE]/80 hover:text-white"
                }`}
              >
                <Trophy className="size-3.5" /> TOP 3 Pódium
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {user.role !== "teacher" && (
              <button
                type="button"
                onClick={() => setWardrobeOpen(true)}
                title="Šatník a skiny pro Aička"
                className="lg:hidden inline-flex items-center gap-1.5 rounded-2xl bg-[#100956] border border-[#FFD621]/45 hover:border-[#FFD621] hover:bg-[#191170] px-2.5 py-1.5 text-xs font-bold text-[#FFD621] cursor-pointer transition"
              >
                <Palette className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">Skiny</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#FFD621]/15 text-[#FFD621] font-extrabold">
                  {unlockedSkinsCount}/{AICEK_SKINS.length}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title="Upravit profil, přezdívku a ikonu"
              className="flex items-center gap-2 rounded-2xl bg-[#100956] border border-[#7F7FF0]/45 hover:border-[#FFD621]/75 hover:bg-[#16106c] pl-1.5 pr-2.5 sm:pr-3 py-1 text-left transition cursor-pointer group"
            >
              <PlayerAvatar avatar={user.avatar} className="size-8 shrink-0" />
              <div className="leading-tight min-w-[82px] sm:min-w-[132px]">
                <div className="text-xs font-bold flex items-center justify-between gap-1.5">
                  <span className="max-w-[74px] sm:max-w-[105px] truncate text-[#EDEDFE] group-hover:text-white">
                    {user.username}
                  </span>
                  {user.role !== "teacher" ? (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#7F7FF0]/30 text-[#EDEDFE] font-extrabold shrink-0">
                      Lv.{user.level}
                    </span>
                  ) : (
                    <Settings className="size-3.5 text-[#b8b8ea] group-hover:text-[#FFD621] shrink-0" />
                  )}
                </div>
                {user.role !== "teacher" && (
                  <div className="mt-1 space-y-0.5">
                    <div className="text-[10px] font-semibold flex items-center justify-between gap-1">
                      <span>
                        <span className="text-[#FFD621]">{user.xp}</span>
                        <span className="text-[#b8b8ea]"> / {user.xp_next_level} XP</span>
                      </span>
                      <Settings className="size-2.5 text-[#b8b8ea]/75 group-hover:text-[#FFD621] shrink-0" />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#070042] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FFD621] transition-all duration-300"
                        style={{ width: `${levelProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </button>

            <Button variant="ghost" size="icon" onClick={handleLogout} title="Odhlásit se">
              <LogOut className="size-4 text-[#EDEDFE]" />
            </Button>
          </div>
        </div>

        {/* Mobile sub-row inside sticky navbar ONLY when in a room/class */}
        {showGroupNav && (
          <div className="md:hidden border-t border-[#7F7FF0]/20 px-3 py-1.5 grid grid-cols-2 gap-1.5 bg-[#070042]/95">
            <button
              type="button"
              onClick={() => setNavView("path")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-extrabold cursor-pointer transition ${
                navView === "path"
                  ? "bg-[#7F7FF0] text-[#070042]"
                  : "bg-[#100956] text-[#EDEDFE]/80"
              }`}
            >
              <Compass className="size-3.5" /> Cesta
            </button>
            <button
              type="button"
              onClick={() => setNavView("leaderboard")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-extrabold cursor-pointer transition ${
                navView === "leaderboard"
                  ? "bg-[#FFD621] text-[#070042]"
                  : "bg-[#100956] text-[#EDEDFE]/80"
              }`}
            >
              <Trophy className="size-3.5" /> TOP 3 Pódium
            </button>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {/* Live Room Countdown Bar when game is running with a time limit */}
        {user.role !== "teacher" &&
          effectiveRoomStatus === "running" &&
          roomRemainingSec !== null && (
            <div
              className={`mb-4 rounded-2xl border px-4 py-2 flex items-center justify-between gap-3 flex-wrap ${
                roomRemainingSec <= 30
                  ? "border-red-400/70 bg-red-500/15 text-red-200 animate-pulse"
                  : roomRemainingSec <= 120
                  ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                  : "border-[#7F7FF0]/40 bg-[#100956]/85 text-[#EDEDFE]"
              }`}
            >
              <span className="text-xs font-bold flex items-center gap-2">
                <Clock className="size-4 text-[#FFD621] shrink-0" />
                Místnost {roomState?.room_name || user.room_name}
              </span>
              <span className="text-sm sm:text-base font-black tracking-wider">
                Zbývající čas: {formatTimerClock(roomRemainingSec)}
              </span>
            </div>
          )}

        {user.role === "teacher" && token ? (
          <TeacherDashboard token={token} isQuickTeacher={!user.email} />
        ) : effectiveRoomStatus === "waiting" ? (
          <div className="max-w-3xl mx-auto py-4 sm:py-8 space-y-5">
            <Card className="border-2 border-[#7F7FF0]/45 bg-[#100956]/90 shadow-2xl">
              <CardHeader className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 mx-auto rounded-full bg-[#FFD621]/15 border border-[#FFD621]/45 px-3.5 py-1 text-xs font-extrabold text-[#FFD621]">
                  <Clock className="size-3.5" /> Čekárna místnosti
                </div>
                <CardTitle className="text-2xl sm:text-3xl font-black text-[#EDEDFE]">
                  {roomState?.room_name || user.room_name || "Živá místnost"}
                </CardTitle>
                <CardDescription className="text-sm text-[#b8b8ea]">
                  Kód místnosti:{" "}
                  <strong className="text-[#FFD621] tracking-widest">
                    {roomState?.room_code || user.room_code}
                  </strong>{" "}
                  · Čekáme, až učitel hru spustí pro všechny najednou.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <GuideAvatar
                  mood="happy"
                  typewriter
                  speech="Všichni začnete přesně ve stejnou chvíli! Mezitím si nahoře v profilu můžeš doladit postavičku nebo zkontrolovat skin."
                />

                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProfileModalOpen(true)}
                    className="border-[#7F7FF0]/50 bg-[#070042]/70"
                  >
                    Upravit postavičku
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setWardrobeOpen(true)}
                    className="border-[#FFD621]/50 text-[#FFD621] bg-[#070042]/70"
                  >
                    <Palette className="size-4" /> Skiny Aička
                  </Button>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#7F7FF0]/25">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#b8b8ea] flex items-center justify-center gap-1.5">
                    <Users className="size-3.5 text-[#7F7FF0]" />
                    Připojení hráči ({roomState?.participant_count ?? 1})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {(roomState?.participants || []).map((p) => {
                      const isMe = p.id === user.id
                      return (
                        <div
                          key={p.id}
                          className={`rounded-xl border p-2.5 flex flex-col items-center text-center gap-1 ${
                            isMe
                              ? "border-[#FFD621] bg-[#FFD621]/10"
                              : "border-[#7F7FF0]/30 bg-[#070042]/65"
                          }`}
                        >
                          <div className="flex items-end justify-center">
                            <PlayerAvatar avatar={p.avatar} className="size-10" />
                            <div className="size-8 -ml-1.5">
                              <AicekSvg
                                skin={safeSkinId(p.aicek_skin)}
                                mood="happy"
                                animateFloat={false}
                              />
                            </div>
                          </div>
                          <div className="text-xs font-bold text-[#EDEDFE] truncate w-full">
                            {p.username}
                            {isMe ? " (Ty)" : ""}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : effectiveRoomStatus === "ended" && !lastResult ? (
          <div className="max-w-3xl mx-auto py-4 sm:py-6 space-y-5">
            <Card className="border-2 border-[#FFD621]/60 bg-[#100956]/90 shadow-2xl">
              <CardHeader className="text-center space-y-1">
                <div className="inline-flex items-center gap-2 mx-auto rounded-full bg-[#FFD621]/15 border border-[#FFD621]/45 px-3.5 py-1 text-xs font-extrabold text-[#FFD621]">
                  <Trophy className="size-3.5" /> Konec kola
                </div>
                <CardTitle className="text-2xl sm:text-3xl font-black text-[#EDEDFE]">
                  Čas vypršel! Tady je finální pódium
                </CardTitle>
                <CardDescription>
                  Tvůj výsledek: <strong className="text-[#FFD621]">{user.xp} XP</strong> · Lv.{user.level} · {user.runs_won} výher
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <PodiumView entries={leaderboard.slice(0, 3)} currentUserId={user.id} />
              </CardContent>
            </Card>
          </div>
        ) : activeLesson ? (
          <LessonView
            lesson={activeLesson}
            userId={user.id}
            onCompleted={handleLessonCompleted}
            onClose={() => setActiveLesson(null)}
          />
        ) : activeRun ? (
          <ChatView
            session={activeRun}
            onFinish={handleRunFinished}
            onBack={() => setActiveRun(null)}
          />
        ) : lastResult ? (
          <ResultXRayView
            session={lastResult.session}
            result={lastResult.result}
            onContinue={() => setLastResult(null)}
          />
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-4 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            {inGroup && navView === "leaderboard" ? (
              <Card className="max-w-3xl mx-auto">
                <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="size-5 text-amber-400" />
                      TOP 3 Pódium
                    </CardTitle>
                    <CardDescription>
                      Žáci vidí jen první 3 místa na pódiu - kompletní přehled vidí pouze učitel.
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refreshData(user.id, token)}
                  >
                    <RefreshCw className="size-3.5" /> Obnovit
                  </Button>
                </CardHeader>
                <CardContent>
                  <PodiumView entries={leaderboard.slice(0, 3)} currentUserId={user.id} />
                </CardContent>
              </Card>
            ) : (
              <LearningPath
                units={units}
                demoUnlockAll={demoUnlockAll}
                onStartLesson={handleStartLesson}
                onStartScenario={handleStartScenario}
                startingNodeId={startingNodeId}
                unlockedSkinsCount={unlockedSkinsCount}
                totalSkinsCount={AICEK_SKINS.length}
                onOpenWardrobe={() => setWardrobeOpen(true)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  )
}
