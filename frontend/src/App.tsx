import { useCallback, useEffect, useState } from "react"
import { Flame, Trophy, Compass, LogOut, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NenaletNIcon } from "@/components/NenaletBrand"
import { LandingPage } from "@/components/LandingPage"
import { LearningPath } from "@/components/LearningPath"
import { LessonView } from "@/components/LessonView"
import { ChatView } from "@/components/ChatView"
import { ResultXRayView } from "@/components/ResultXRayView"
import { TeacherDashboard } from "@/components/TeacherDashboard"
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

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [units, setUnits] = useState<PathUnit[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [demoUnlockAll, setDemoUnlockAll] = useState(false)
  const [startingNodeId, setStartingNodeId] = useState<string | null>(null)

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null)
  const [activeRun, setActiveRun] = useState<ActiveRunSession | null>(null)
  const [lastResult, setLastResult] = useState<{
    session: ActiveRunSession
    result: RunResult
  } | null>(null)
  const [error, setError] = useState("")

  // Parse ?room= or ?class= invite links
  const params = new URLSearchParams(window.location.search)
  const inviteRoom = params.get("room") || undefined
  const inviteClass = params.get("class") || undefined

  const refreshData = useCallback(
    async (uid: string, authToken: string | null, guest: boolean) => {
      try {
        const [uRes, pathRes, lbRes] = await Promise.all([
          api.getUser(uid, guest),
          api.getPath(uid, guest),
          api.getLeaderboard(authToken, guest),
        ])
        setUser(uRes.user)
        setUnits(pathRes.units)
        setLeaderboard(lbRes.slice(0, 3))
      } catch {
        // fallback if session invalid
      }
    },
    []
  )

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY)
    const savedGuest = localStorage.getItem(GUEST_FLAG_KEY) === "1"
    if (savedGuest) {
      api.getUser("guest", true).then((res) => {
        setUser(res.user)
        setIsGuest(true)
        refreshData(res.user.id, null, true)
      })
    } else if (savedToken) {
      api
        .getMe(savedToken)
        .then((res) => {
          setUser(res.user)
          setToken(savedToken)
          setIsGuest(false)
          if (res.user.role !== "teacher") {
            refreshData(res.user.id, savedToken, false)
          }
        })
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY)
        })
    }
  }, [refreshData])

  function handleAuthenticated(u: UserProfile, newToken: string | null, guest: boolean) {
    setUser(u)
    setToken(newToken)
    setIsGuest(guest)
    if (guest) {
      localStorage.setItem(GUEST_FLAG_KEY, "1")
      localStorage.removeItem(TOKEN_KEY)
    } else if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken)
      localStorage.removeItem(GUEST_FLAG_KEY)
    }
    if (u.role !== "teacher") {
      refreshData(u.id, newToken, guest)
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
    refreshData(res.user.id, token, isGuest)
  }

  async function handleStartScenario(node: PathNode) {
    if (!user) return
    setError("")
    setStartingNodeId(node.id)
    try {
      const session = await api.startRun(user.id, node.id, isGuest)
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
    refreshData(result.user.id, token, isGuest)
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

  const levelSpan = Math.max(1, user.xp_next_level - user.xp_current_level)
  const levelProgress = Math.min(
    100,
    Math.max(0, Math.round(((user.xp - user.xp_current_level) / levelSpan) * 100))
  )

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/50 via-background to-background">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveLesson(null)
              setActiveRun(null)
              setLastResult(null)
            }}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="size-9 rounded-xl bg-gradient-to-br from-[#0b253a] to-[#154970] border border-sky-400/40 flex items-center justify-center text-white shadow-md">
              <NenaletNIcon className="size-6" />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-sm sm:text-base leading-none tracking-tight">
                NeNaleť!
              </div>
              <div className="text-[10px] sm:text-[11px] text-muted-foreground">
                {user.role === "teacher"
                  ? "Učitelský panel"
                  : user.room_name
                  ? `Místnost: ${user.room_name}`
                  : user.class_name
                  ? `Třída: ${user.class_name}`
                  : isGuest
                  ? "Režim hosta"
                  : "Osobní profil"}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {user.role !== "teacher" && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-secondary/80 border border-border px-3 py-1 text-xs">
                <Flame className="size-3.5 text-orange-400" />
                <span className="font-bold">{user.streak}</span>
                <span className="text-muted-foreground">série</span>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-full bg-secondary/80 border border-border pl-2 pr-3 py-1">
              <span className="text-base sm:text-lg">{user.avatar}</span>
              <div className="leading-tight">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span className="max-w-[90px] sm:max-w-none truncate">{user.username}</span>
                  {user.role !== "teacher" && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/25 text-primary font-extrabold">
                      Lv.{user.level}
                    </span>
                  )}
                </div>
                {user.role !== "teacher" && (
                  <div className="text-[10px] text-amber-300 font-semibold">{user.xp} XP</div>
                )}
              </div>
            </div>

            <Button variant="ghost" size="icon" onClick={handleLogout} title="Odhlásit se">
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {user.role === "teacher" && token ? (
          <TeacherDashboard token={token} />
        ) : activeLesson ? (
          <LessonView
            lesson={activeLesson}
            userId={user.id}
            isGuest={isGuest}
            onCompleted={handleLessonCompleted}
            onClose={() => setActiveLesson(null)}
          />
        ) : activeRun ? (
          <ChatView
            session={activeRun}
            isGuest={isGuest}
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
          <div className="space-y-6">
            {/* Player XP Hero Card (NO BADGES) */}
            <Card className="border-primary/25 bg-gradient-to-br from-indigo-950/50 via-card to-card shadow-xl">
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="size-14 sm:size-16 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-3xl sm:text-4xl shadow-inner">
                    {user.avatar}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-lg sm:text-xl font-extrabold">{user.username}</h1>
                      <Badge variant="default">
                        Lv.{user.level} · {user.rank_title}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                      <span>
                        Vyhrané mise:{" "}
                        <strong className="text-foreground">
                          {user.runs_won}/{user.runs_total}
                        </strong>
                      </span>
                      <span>
                        Nejlepší série:{" "}
                        <strong className="text-foreground">{user.best_streak} 🔥</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-72 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-indigo-300">
                      Postup na Lv.{user.level + 1}
                    </span>
                    <span className="text-muted-foreground">
                      {user.xp} / {user.xp_next_level} XP
                    </span>
                  </div>
                  <Progress value={levelProgress} />
                </div>
              </CardContent>
            </Card>

            {error && (
              <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-4 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            <Tabs defaultValue="path">
              <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex">
                <TabsTrigger value="path" className="gap-1.5">
                  <Compass className="size-4" />
                  <span>Cesta</span>
                </TabsTrigger>
                <TabsTrigger value="leaderboard" className="gap-1.5">
                  <Trophy className="size-4" />
                  <span>TOP 3 Žebříček</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="path">
                <LearningPath
                  units={units}
                  demoUnlockAll={demoUnlockAll}
                  onToggleDemoUnlock={() => setDemoUnlockAll((v) => !v)}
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
                      onClick={() => refreshData(user.id, token, isGuest)}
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
                            <span className="text-2xl">{entry.avatar}</span>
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
          </div>
        )}
      </main>
    </div>
  )
}
