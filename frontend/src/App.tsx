import { useCallback, useEffect, useState } from "react"
import { Flame, Trophy, Compass, LogOut, RefreshCw, Share2, Check, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NenaletLogo } from "@/components/NenaletBrand"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { LandingPage } from "@/components/LandingPage"
import { LearningPath } from "@/components/LearningPath"
import { LessonView } from "@/components/LessonView"
import { ChatView } from "@/components/ChatView"
import { ResultXRayView } from "@/components/ResultXRayView"
import { TeacherDashboard } from "@/components/TeacherDashboard"
import { AdminPanel } from "@/components/AdminPanel"
import { UserProfileModal } from "@/components/UserProfileModal"
import { syncAicekSkinAccess } from "@/lib/aicekSkins"
import {
  api,
  type ActiveRunSession,
  type LeaderboardEntry,
  type Lesson,
  type LessonResult,
  type PathNode,
  type PathUnit,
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

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [units, setUnits] = useState<PathUnit[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [demoUnlockAll, setDemoUnlockAll] = useState<boolean>(() => isUnlockUrlActive())
  const [adminOpen, setAdminOpen] = useState<boolean>(() => isAdminUrlActive())
  const [startingNodeId, setStartingNodeId] = useState<string | null>(null)

  useEffect(() => {
    syncAicekSkinAccess(user?.id ?? null, user?.level ?? 1, demoUnlockAll)
  }, [user?.id, user?.level, demoUnlockAll])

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
  const [sharedCopied, setSharedCopied] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)

  const params = new URLSearchParams(window.location.search)
  const inviteRoom = params.get("room") || undefined
  const inviteClass = params.get("class") || undefined

  const refreshData = useCallback(async (uid: string, authToken: string | null) => {
    try {
      const [uRes, pathRes, lbRes] = await Promise.all([
        api.getUser(uid),
        api.getPath(uid),
        api.getLeaderboard(authToken),
      ])
      setUser(uRes.user)
      setUnits(pathRes.units)
      setLeaderboard(lbRes.slice(0, 3))
    } catch {
      // ignore
    }
  }, [])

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
    setActiveLesson(null)
    setActiveRun(null)
    setLastResult(null)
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

  async function handleShareScore() {
    if (!user) return
    const summary = `🛡️ NeNaleť! · ${user.username} | Lv.${user.level} (${user.xp} XP) · Výhry: ${user.runs_won}/${user.runs_total} · Série: ${user.streak} 🔥\nZkus si odhalit podvodné zprávy taky: ${window.location.origin}${import.meta.env.BASE_URL}`
    if (navigator.share) {
      try {
        await navigator.share({ title: "Moje skóre v NeNaleť!", text: summary })
        return
      } catch {
        // user cancelled or unsupported -> fall back to clipboard copy
      }
    }
    try {
      await navigator.clipboard?.writeText(summary)
      setSharedCopied(true)
      window.setTimeout(() => setSharedCopied(false), 2500)
    } catch {
      // ignore
    }
  }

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

      {/* Sticky Top Navbar with clickable profile pill */}
      <header className="sticky top-0 z-30 border-b border-[#7F7FF0]/30 bg-[#070042]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveLesson(null)
              setActiveRun(null)
              setLastResult(null)
            }}
            className="flex flex-col items-start gap-0.5 cursor-pointer group"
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
                ? "Rychlá hra (Host)"
                : "Osobní profil"}
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {user.role !== "teacher" && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#100956] border border-[#7F7FF0]/35 px-3 py-1.5 text-xs">
                <Flame className="size-3.5 text-[#FFD621]" />
                <span className="font-bold text-[#EDEDFE]">{user.streak}</span>
                <span className="text-[#b8b8ea]">série</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title="Upravit profil, přezdívku a ikonu"
              className="flex items-center gap-2.5 rounded-2xl bg-[#100956] border border-[#7F7FF0]/45 hover:border-[#FFD621]/75 hover:bg-[#16106c] pl-2 pr-2.5 sm:pr-3 py-1.5 text-left transition cursor-pointer group"
            >
              <PlayerAvatar avatar={user.avatar} className="size-8 shrink-0" />
              <div className="leading-tight min-w-[92px] sm:min-w-[138px]">
                <div className="text-xs font-bold flex items-center justify-between gap-1.5">
                  <span className="max-w-[80px] sm:max-w-[110px] truncate text-[#EDEDFE] group-hover:text-white">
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
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {user.role === "teacher" && token ? (
          <TeacherDashboard token={token} isQuickTeacher={!user.email} />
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
          <div className="space-y-5">
            {error && (
              <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-4 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            {inGroup ? (
              <Tabs defaultValue="path">
                <div className="lg:pl-[264px] mb-3">
                  <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2">
                    <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex bg-[#100956] border border-[#7F7FF0]/35">
                      <TabsTrigger value="path" className="gap-1.5">
                        <Compass className="size-4" />
                        <span>Cesta</span>
                      </TabsTrigger>
                      <TabsTrigger value="leaderboard" className="gap-1.5">
                        <Trophy className="size-4 text-[#FFD621]" />
                        <span>TOP 3 Žebříček</span>
                      </TabsTrigger>
                    </TabsList>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleShareScore}
                      className="border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] hover:bg-[#19126a]"
                    >
                      {sharedCopied ? (
                        <>
                          <Check className="size-3.5 text-[#FFD621]" /> Skóre zkopírováno!
                        </>
                      ) : (
                        <>
                          <Share2 className="size-3.5 text-[#FFD621]" /> Sdílet skóre
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <TabsContent value="path">
                  <LearningPath
                    units={units}
                    userLevel={user.level}
                    demoUnlockAll={demoUnlockAll}
                    onStartLesson={handleStartLesson}
                    onStartScenario={handleStartScenario}
                    startingNodeId={startingNodeId}
                  />
                </TabsContent>

                <TabsContent value="leaderboard">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Trophy className="size-5 text-amber-400" />
                          TOP 3 Žebříček
                        </CardTitle>
                        <CardDescription>
                          Žáci vidí jen první 3 místa — kompletní přehled vidí pouze učitel.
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
                    <CardContent className="space-y-2.5">
                      {leaderboard.slice(0, 3).map((entry, idx) => {
                        const isMe = entry.id === user.id
                        return (
                          <div
                            key={entry.id}
                            className={`flex items-center justify-between rounded-xl px-4 py-3 border ${
                              isMe
                                ? "bg-primary/15 border-primary/40"
                                : "bg-secondary/30 border-border/60"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-7 text-center font-extrabold text-lg">
                                {idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉"}
                              </div>
                              <PlayerAvatar avatar={entry.avatar} className="size-9 shrink-0" />
                              <div>
                                <div className="font-semibold text-sm flex items-center gap-2">
                                  {entry.username}
                                  {isMe && (
                                    <Badge variant="default" className="text-[10px]">
                                      Ty
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  Lv.{entry.level} {entry.rank_title} · {entry.runs_won} výher
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-amber-300 text-sm">{entry.xp} XP</div>
                              <div className="text-[11px] text-muted-foreground">
                                {entry.streak} 🔥 série
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            ) : (
              <div className="space-y-4">
                <div className="lg:pl-[264px]">
                  <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 rounded-xl bg-[#100956] border border-[#7F7FF0]/35 px-3 py-1.5 text-xs font-bold text-[#EDEDFE]">
                      <Compass className="size-4 text-[#FFD621]" />
                      <span>Sólo mise</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleShareScore}
                      className="border-[#7F7FF0]/45 bg-[#100956] text-[#EDEDFE] hover:bg-[#19126a]"
                    >
                      {sharedCopied ? (
                        <>
                          <Check className="size-3.5 text-[#FFD621]" /> Skóre zkopírováno!
                        </>
                      ) : (
                        <>
                          <Share2 className="size-3.5 text-[#FFD621]" /> Sdílet skóre
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <LearningPath
                  units={units}
                  userLevel={user.level}
                  demoUnlockAll={demoUnlockAll}
                  onStartLesson={handleStartLesson}
                  onStartScenario={handleStartScenario}
                  startingNodeId={startingNodeId}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
