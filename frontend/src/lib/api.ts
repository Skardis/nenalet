import { staticEngine } from "./staticEngine"

function detectApiOrigin(): string {
  // Optional ?api=https://... override for instant testing
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("api")
    if (param) {
      const cleaned = param.trim().replace(/\/+$/, "").replace(/\/api$/, "")
      localStorage.setItem("nenalet_api_origin", cleaned)
      return cleaned
    }
    const saved = localStorage.getItem("nenalet_api_origin")
    if (saved) return saved
  }
  const envUrl = (import.meta.env.VITE_API_URL || "").trim()
  if (envUrl) {
    return envUrl.replace(/\/+$/, "").replace(/\/api$/, "")
  }
  return ""
}

const API_ORIGIN = detectApiOrigin()
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : "/api"
const USE_STATIC = import.meta.env.VITE_STATIC_MODE === "true" && !API_ORIGIN

export function resolveMediaUrl(url: string): string {
  if (!url) return url
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url
  }
  if (API_ORIGIN && url.startsWith("/")) {
    return `${API_ORIGIN}${url}`
  }
  return url
}

export interface EarnedBadge {
  id: string
  name: string
  description: string
  icon: string
  earned_at?: string
}

export interface UserProfile {
  id: string
  username: string
  avatar: string
  xp: number
  level: number
  rank_title: string
  xp_current_level: number
  xp_next_level: number
  streak: number
  best_streak: number
  runs_won: number
  runs_total: number
  badges: EarnedBadge[]
}

export interface PhotoForensics {
  reverse_search_hits: number
  found_on: string[]
  exif_camera: string
  visual_clue: string
  verdict_hint: string
}

export interface PhotoAttachment {
  url: string
  caption: string
  is_stolen: boolean
  forensics: PhotoForensics
}

export interface ListingCard {
  title: string
  price: string
  condition: string
  city: string
  description: string
  seller_rating: string
  photo: PhotoAttachment
}

export interface ChatMessage {
  id: number
  run_id: string
  role: "user" | "assistant"
  content: string
  tactic?: string | null
  danger_note?: string | null
  image?: PhotoAttachment | null
  created_at: string
}

export interface LessonSlide {
  id: string
  kind: "info" | "quiz"
  title: string
  body: string
  highlight_example?: string | null
  options: string[]
  correct_index?: number | null
  explanation?: string | null
}

export interface Lesson {
  id: string
  title: string
  subtitle: string
  icon: string
  xp_reward: number
  slides: LessonSlide[]
}

export type ParodyPlatform = "facebazar" | "diecord" | "stream" | "whatzapp" | "vintex"

export interface PathNode {
  id: string
  kind: "lesson" | "scenario"
  title: string
  subtitle: string
  icon: string
  platform?: ParodyPlatform | null
  platform_display?: string | null
  difficulty?: string | null
  xp_reward: number
  completed: boolean
  unlocked: boolean
  best_score?: number | null
  lesson?: Lesson | null
}

export interface PathUnit {
  id: string
  number: number
  title: string
  subtitle: string
  theme: "indigo" | "emerald"
  nodes: PathNode[]
}

export interface ActiveRunSession {
  run_id: string
  scenario_id: string
  platform: ParodyPlatform
  platform_display: string
  title: string
  base_xp: number
  contact_name: string
  contact_handle: string
  contact_avatar: string
  briefing: string
  listing?: ListingCard | null
  messages: ChatMessage[]
}

export interface LeaderboardEntry {
  id: string
  username: string
  avatar: string
  xp: number
  level: number
  rank_title: string
  runs_won: number
  streak: number
}

export interface RunResult {
  run_id: string
  status: "won" | "lost"
  won: boolean
  verdict: "scam" | "safe" | "fell"
  is_scam: boolean
  score: number
  xp_earned: number
  leveled_up: boolean
  new_level: number
  new_badges: EarnedBadge[]
  summary: string
  learning_tip: string
  key_red_flags: string[]
  listing?: ListingCard | null
  messages: ChatMessage[]
  user: UserProfile
}

export interface LessonResult {
  lesson_id: string
  xp_earned: number
  leveled_up: boolean
  new_level: number
  new_badges: EarnedBadge[]
  user: UserProfile
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Chyba serveru (${res.status})`)
  }
  return data as T
}

export const api = {
  login: (username: string, pin: string, avatar: string) =>
    USE_STATIC
      ? staticEngine.login(username, pin, avatar)
      : request<{ is_new: boolean; user: UserProfile }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ username, pin, avatar }),
        }),

  getUser: (id: string) =>
    USE_STATIC ? staticEngine.getUser(id) : request<{ user: UserProfile }>(`/users/${id}`),

  getPath: (userId?: string) =>
    USE_STATIC
      ? staticEngine.getPath(userId)
      : request<{ units: PathUnit[] }>(`/path${userId ? `?user_id=${userId}` : ""}`),

  completeLesson: (lessonId: string, userId: string, score: number) =>
    USE_STATIC
      ? staticEngine.completeLesson(lessonId, userId, score)
      : request<LessonResult>(`/lessons/${lessonId}/complete`, {
          method: "POST",
          body: JSON.stringify({ user_id: userId, score }),
        }),

  getLeaderboard: () =>
    USE_STATIC ? staticEngine.getLeaderboard() : request<LeaderboardEntry[]>("/leaderboard"),

  startRun: (userId: string, scenarioId: string, forceMode?: "scam" | "legit") =>
    USE_STATIC
      ? staticEngine.startRun(userId, scenarioId, forceMode)
      : request<ActiveRunSession>("/runs/start", {
          method: "POST",
          body: JSON.stringify({
            user_id: userId,
            scenario_id: scenarioId,
            force_mode: forceMode,
          }),
        }),

  sendMessage: (runId: string, content: string) =>
    USE_STATIC
      ? staticEngine.sendMessage(runId, content)
      : request<{
          auto_finished: boolean
          used_fallback: boolean
          messages?: ChatMessage[]
          result?: RunResult
        }>(`/runs/${runId}/message`, {
          method: "POST",
          body: JSON.stringify({ content }),
        }),

  finishRun: (runId: string, verdict: "scam" | "safe") =>
    USE_STATIC
      ? staticEngine.finishRun(runId, verdict)
      : request<RunResult>(`/runs/${runId}/finish`, {
          method: "POST",
          body: JSON.stringify({ verdict }),
        }),
}
