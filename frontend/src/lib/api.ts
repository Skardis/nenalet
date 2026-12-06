import { staticEngine } from "./staticEngine"

function detectApiOrigin(): string {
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
export const USE_STATIC = import.meta.env.VITE_STATIC_MODE === "true" && !API_ORIGIN

export function resolveMediaUrl(url: string): string {
  if (!url) return url
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url
  }
  if (url.startsWith("/api/media/")) {
    return `${API_ORIGIN}${url}`
  }
  const clean = url.replace(/^\/+/, "")
  return `${import.meta.env.BASE_URL}${clean}`
}

export interface UserProfile {
  id: string
  username: string
  email?: string | null
  role: "student" | "teacher"
  avatar: string
  aicek_skin?: string
  room_id?: string | null
  class_id?: string | null
  room_name?: string | null
  room_code?: string | null
  class_name?: string | null
  class_code?: string | null
  xp: number
  level: number
  rank_title: string
  xp_current_level: number
  xp_next_level: number
  streak: number
  best_streak: number
  runs_won: number
  runs_total: number
}

export interface ProfileCard {
  display_name: string
  handle: string
  avatar: string
  joined_date: string
  bio: string
  location: string
  stats: [string, string][]
  recent_activity: string
}

export interface RoomInfo {
  id: string
  code: string
  name: string
  teacher_id: string
  active: number
  enabled_scenarios_json?: string
  session_status?: "waiting" | "running" | "ended" | string
  time_limit_sec?: number
  started_at?: string
  created_at: string
}

export interface RoomParticipantPreview {
  id: string
  username: string
  avatar: string
  aicek_skin?: string
}

export interface RoomSessionState {
  room_id: string
  room_name: string
  room_code: string
  status: "waiting" | "running" | "ended"
  time_limit_sec: number
  started_at?: string | null
  ends_at?: string | null
  remaining_sec?: number | null
  server_now: string
  participant_count: number
  participants: RoomParticipantPreview[]
}

export interface ClassInfo {
  id: string
  code: string
  name: string
  teacher_id: string
  whitelist_text: string
  enabled_scenarios_json?: string
  created_at: string
}

export interface TeacherScenarioOption {
  id: string
  unit_id: string
  sort_order: number
  title: string
  subtitle: string
  platform: string
  platform_display: string
  difficulty: string
}

export interface TeacherStudentRow {
  id: string
  username: string
  email?: string | null
  avatar: string
  aicek_skin?: string
  xp: number
  level: number
  rank_title: string
  streak: number
  runs_won: number
  runs_total: number
  avg_reasoning_score: number
}

export interface TeacherStudentRunAnalysis {
  run_id: string
  scenario_id: string
  title: string
  platform: string
  platform_display: string
  contact_name: string
  status: string
  is_scam: boolean
  player_verdict?: string | null
  player_reasoning: string
  reasoning_score: number
  ai_feedback: string
  hints_used: number
  xp_earned: number
  turns: number
  summary: string
  spotted_points: string[]
  wrong_points: string[]
  missed_points: string[]
  created_at: string
  finished_at?: string | null
  messages: ChatMessage[]
}

export interface TeacherStudentRunsResponse {
  student: TeacherStudentRow
  runs: TeacherStudentRunAnalysis[]
}

export interface PhotoAttachment {
  url: string
  caption: string
  is_stolen: boolean
  reveal_note: string
  proof_note?: string | null
}

export interface ListingCard {
  title: string
  price: string
  condition: string
  city: string
  description: string
  photo: PhotoAttachment
}

export interface ChatMessage {
  id: string | number
  seq?: number
  run_id: string
  role: "user" | "assistant"
  content: string
  tactic?: string | null
  danger_note?: string | null
  image?: PhotoAttachment | null
  contact_id?: string | null
  created_at: string
}

export interface LessonSlide {
  id: string
  kind: "info" | "practice" | "quiz"
  title: string
  body: string
  highlight_example?: string | null
  practice_image?: string | null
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
  quiz_pool?: LessonSlide[]
}

export type ParodyPlatform =
  | "facebazar"
  | "vintex"
  | "diecord"
  | "instakram"
  | "stream"
  | "whatzapp"
  | "banka"
  | (string & {})

export interface SideContactPublic {
  id: string
  name: string
  role_label: string
  avatar: string
  status: string
  quick_replies: string[]
}

export interface CmsTheme {
  id: string
  name: string
  tagline: string
  layout_style: string
  frame_border: string
  header_bg: string
  chat_bg: string
  bubble_other: string
  bubble_user: string
  accent_color: string
  badge_text: string
}

export interface CmsUnit {
  id: string
  number: number
  title: string
  subtitle: string
  theme: string
}

export interface CmsItem {
  id: string
  name: string
  legit_price: string
  scam_price: string
  condition: string
  description: string
  city: string
  emoji_icon: string
  legit_photo_url: string
  scam_photo_url: string
  proof_photo_url: string
}

export interface CmsScenario {
  id: string
  unit_id: string
  sort_order: number
  title: string
  subtitle: string
  platform: string
  platform_display: string
  difficulty: string
  base_xp: number
  scam_chance_pct: number
  uses_items: number
  contact_name_scam: string
  contact_name_legit: string
  opening_scam: string
  opening_legit: string
  scam_prompt: string
  legit_prompt: string
  learning_tip_scam: string
  learning_tip_legit: string
  red_flags_json: string
  safe_signs_json: string
  clues_json: string
  side_contacts_json: string
  is_custom: number
  enabled: number
}

export interface CmsDecoration {
  id: string
  unit_id: string
  title: string
  side: "left" | "right" | (string & {})
  top_pct: number
  size_px: number
  scene_kind: "builtin" | "custom" | (string & {})
  preset_id: string
  custom_url: string
  caption: string
  enabled: number
}

export const DEFAULT_MAP_DECORATIONS: CmsDecoration[] = [
  {
    id: "dec-u1-ball",
    unit_id: "unit-1",
    title: "Aiček si hraje s míčkem",
    side: "right",
    top_pct: 18,
    size_px: 185,
    scene_kind: "builtin",
    preset_id: "ball",
    custom_url: "",
    caption: "Chyť mě, jestli mě doženeš!",
    enabled: 1,
  },
  {
    id: "dec-u1-book",
    unit_id: "unit-1",
    title: "Aiček čte příručku",
    side: "left",
    top_pct: 66,
    size_px: 185,
    scene_kind: "builtin",
    preset_id: "book",
    custom_url: "",
    caption: "Studuju triky podvodníků",
    enabled: 1,
  },
  {
    id: "dec-u2-sleep",
    unit_id: "unit-2",
    title: "Aiček spinká",
    side: "left",
    top_pct: 20,
    size_px: 185,
    scene_kind: "builtin",
    preset_id: "sleep",
    custom_url: "",
    caption: "Zzz... hlídám i ve spánku",
    enabled: 1,
  },
  {
    id: "dec-u2-detective",
    unit_id: "unit-2",
    title: "Detektiv Aiček s lupou",
    side: "right",
    top_pct: 64,
    size_px: 185,
    scene_kind: "builtin",
    preset_id: "detective",
    custom_url: "",
    caption: "Prověřuju každou stopu!",
    enabled: 1,
  },
  {
    id: "dec-u3-shield",
    unit_id: "unit-3",
    title: "Aiček blokuje spoofing",
    side: "right",
    top_pct: 34,
    size_px: 185,
    scene_kind: "builtin",
    preset_id: "shield",
    custom_url: "",
    caption: "Podvržené číslo neprojde!",
    enabled: 1,
  },
]

export interface AdminState {
  units: CmsUnit[]
  themes: CmsTheme[]
  items: CmsItem[]
  scenarios: CmsScenario[]
  decorations: CmsDecoration[]
}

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
  theme: string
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
  contact_status: string
  contact_avatar: string
  profile: ProfileCard
  briefing: string
  listing?: ListingCard | null
  custom_clues?: string[]
  side_contacts?: SideContactPublic[]
  quick_replies?: string[]
  messages: ChatMessage[]
}

export interface LeaderboardEntry {
  id: string
  username: string
  avatar: string
  aicek_skin?: string
  xp: number
  level: number
  rank_title: string
  runs_won: number
  streak: number
}

export interface RunResult {
  run_id: string
  status: "won" | "lost" | "terminated"
  won: boolean
  verdict: "scam" | "safe" | "fell" | "terminated"
  is_scam: boolean
  score: number
  xp_earned: number
  max_xp?: number
  hints_used?: number
  leveled_up: boolean
  new_level: number
  reasoning_score: number
  ai_feedback: string
  spotted_points: string[]
  wrong_points?: string[]
  missed_points: string[]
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
  user: UserProfile
}

async function request<T>(path: string, init?: RequestInit, token?: string | null): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (token) headers["Authorization"] = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Chyba serveru (${res.status})`)
  }
  return data as T
}

async function adminRequest<T>(path: string, secret: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Secret": secret,
      ...(init?.headers as Record<string, string> | undefined),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Admin chyba (${res.status})`)
  }
  return data as T
}

export const api = {
  register: (payload: {
    username: string
    email: string
    password: string
    role: "student" | "teacher"
    avatar?: string
    class_code?: string
  }) =>
    request<{ token: string; user: UserProfile }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  loginAccount: (identifier: string, password: string) =>
    request<{ token: string; user: UserProfile }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),

  loginGuest: (username: string, avatar: string) =>
    USE_STATIC
      ? staticEngine.loginGuest(username, avatar)
      : request<{ token: string; user: UserProfile }>("/auth/guest", {
          method: "POST",
          body: JSON.stringify({ username, avatar }),
        }),

  joinRoom: (code: string, username: string, avatar?: string) =>
    request<{ token: string; user: UserProfile; room: RoomInfo }>("/rooms/join", {
      method: "POST",
      body: JSON.stringify({ code, username, avatar }),
    }),

  createQuickRoom: (room_name: string, teacher_name?: string) =>
    request<{ token: string; user: UserProfile; room: RoomInfo }>("/rooms/quick", {
      method: "POST",
      body: JSON.stringify({ room_name, teacher_name }),
    }),

  joinClassWithToken: (code: string, token: string) =>
    request<{ user: UserProfile; class: ClassInfo }>(
      "/classes/join",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
      token
    ),

  getMe: (token: string) =>
    USE_STATIC
      ? staticEngine.getUser("guest")
      : request<{ user: UserProfile }>("/auth/me", undefined, token),

  updateProfile: (
    token: string | null,
    payload: {
      username?: string
      avatar?: string
      aicek_skin?: string
      email?: string
      current_password?: string
      new_password?: string
    }
  ) =>
    USE_STATIC
      ? staticEngine.updateProfile(payload)
      : request<{ user: UserProfile }>(
          "/auth/profile",
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
          token
        ),

  upgradeGuest: (
    token: string | null,
    payload: {
      username?: string
      avatar?: string
      email: string
      password: string
    }
  ) =>
    USE_STATIC
      ? staticEngine.upgradeGuest()
      : request<{ user: UserProfile }>(
          "/auth/upgrade-guest",
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
          token
        ),

  getUser: (id: string) =>
    USE_STATIC
      ? staticEngine.getUser(id)
      : request<{ user: UserProfile }>(`/users/${id}`),

  getPath: (userId?: string) =>
    USE_STATIC
      ? staticEngine.getPath(userId)
      : request<{ units: PathUnit[]; room_state?: RoomSessionState | null }>(
          `/path${userId ? `?user_id=${userId}` : ""}`
        ),

  completeLesson: (lessonId: string, userId: string, score: number) =>
    USE_STATIC
      ? staticEngine.completeLesson(lessonId, userId, score)
      : request<LessonResult>(`/lessons/${lessonId}/complete`, {
          method: "POST",
          body: JSON.stringify({ user_id: userId, score }),
        }),

  getLeaderboard: (token?: string | null) =>
    USE_STATIC
      ? staticEngine.getLeaderboard()
      : request<LeaderboardEntry[]>("/leaderboard", undefined, token),

  startRun: (userId: string, scenarioId: string) =>
    USE_STATIC
      ? staticEngine.startRun(userId, scenarioId)
      : request<ActiveRunSession>("/runs/start", {
          method: "POST",
          body: JSON.stringify({ user_id: userId, scenario_id: scenarioId }),
        }),

  sendMessage: (runId: string, content: string, contactId?: string | null) =>
    USE_STATIC
      ? staticEngine.sendMessage(runId, content, contactId)
      : request<{
          auto_finished: boolean
          used_fallback: boolean
          messages?: ChatMessage[]
          quick_replies?: string[]
          result?: RunResult
        }>(`/runs/${runId}/message`, {
          method: "POST",
          body: JSON.stringify({ content, contact_id: contactId || undefined }),
        }),

  requestHint: (runId: string) =>
    USE_STATIC
      ? staticEngine.requestHint(runId)
      : request<{ hint: string; hints_used: number; xp_penalty: number }>(
          `/runs/${runId}/hint`,
          { method: "POST" }
        ),

  finishRun: (runId: string, verdict: "scam" | "safe", reasoning: string) =>
    USE_STATIC
      ? staticEngine.finishRun(runId, verdict, reasoning)
      : request<RunResult>(`/runs/${runId}/finish`, {
          method: "POST",
          body: JSON.stringify({ verdict, reasoning }),
        }),

  // Teacher API
  teacherOverview: (token: string) =>
    request<{ rooms: RoomInfo[]; classes: ClassInfo[]; scenarios?: TeacherScenarioOption[] }>(
      "/teacher/overview",
      undefined,
      token
    ),

  createRoom: (token: string, name: string) =>
    request<RoomInfo>("/teacher/rooms", { method: "POST", body: JSON.stringify({ name }) }, token),

  updateRoom: (
    token: string,
    roomId: string,
    payload: { name?: string; enabled_scenarios_json?: string; time_limit_sec?: number }
  ) =>
    request<RoomInfo>(
      `/teacher/rooms/${roomId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),

  controlRoom: (
    token: string,
    roomId: string,
    payload: {
      action: "start" | "end" | "reset" | "extend"
      time_limit_sec?: number
      add_seconds?: number
    }
  ) =>
    request<{ room: RoomInfo; room_state: RoomSessionState }>(
      `/teacher/rooms/${roomId}/control`,
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),

  getRoomDetail: (token: string, roomId: string) =>
    request<{ room: RoomInfo; students: TeacherStudentRow[]; room_state?: RoomSessionState | null }>(
      `/teacher/rooms/${roomId}`,
      undefined,
      token
    ),

  createClass: (token: string, name: string, whitelist_text?: string) =>
    request<ClassInfo>(
      "/teacher/classes",
      { method: "POST", body: JSON.stringify({ name, whitelist_text }) },
      token
    ),

  getClassDetail: (token: string, classId: string) =>
    request<{ class: ClassInfo; students: TeacherStudentRow[] }>(
      `/teacher/classes/${classId}`,
      undefined,
      token
    ),

  updateClass: (
    token: string,
    classId: string,
    payload: { name?: string; whitelist_text?: string; enabled_scenarios_json?: string }
  ) =>
    request<ClassInfo>(
      `/teacher/classes/${classId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token
    ),

  removeStudentFromClass: (token: string, classId: string, studentId: string) =>
    request<{ ok: boolean }>(
      `/teacher/classes/${classId}/students/${studentId}`,
      { method: "DELETE" },
      token
    ),

  getTeacherStudentRuns: (token: string, studentId: string) =>
    request<TeacherStudentRunsResponse>(
      `/teacher/students/${studentId}/runs`,
      undefined,
      token
    ),

  getThemes: () =>
    USE_STATIC
      ? Promise.resolve([] as CmsTheme[])
      : request<CmsTheme[]>("/themes"),

  getDecorations: () =>
    USE_STATIC
      ? Promise.resolve(DEFAULT_MAP_DECORATIONS)
      : request<CmsDecoration[]>("/decorations"),

  admin: {
    verify: (secret: string) => adminRequest<{ ok: boolean }>("/admin/verify", secret),
    getState: (secret: string) => adminRequest<AdminState>("/admin/state", secret),
    upsertUnit: (secret: string, unit: CmsUnit) =>
      adminRequest<CmsUnit>("/admin/units", secret, { method: "POST", body: JSON.stringify(unit) }),
    deleteUnit: (secret: string, id: string) =>
      adminRequest<{ ok: boolean }>(`/admin/units/${id}`, secret, { method: "DELETE" }),
    upsertTheme: (secret: string, theme: CmsTheme) =>
      adminRequest<CmsTheme>("/admin/themes", secret, { method: "POST", body: JSON.stringify(theme) }),
    deleteTheme: (secret: string, id: string) =>
      adminRequest<{ ok: boolean }>(`/admin/themes/${id}`, secret, { method: "DELETE" }),
    upsertItem: (secret: string, item: CmsItem) =>
      adminRequest<CmsItem>("/admin/items", secret, { method: "POST", body: JSON.stringify(item) }),
    deleteItem: (secret: string, id: string) =>
      adminRequest<{ ok: boolean }>(`/admin/items/${id}`, secret, { method: "DELETE" }),
    upsertScenario: (secret: string, sc: CmsScenario) =>
      adminRequest<CmsScenario>("/admin/scenarios", secret, {
        method: "POST",
        body: JSON.stringify(sc),
      }),
    deleteScenario: (secret: string, id: string) =>
      adminRequest<{ ok: boolean }>(`/admin/scenarios/${id}`, secret, { method: "DELETE" }),
    upsertDecoration: (secret: string, dec: CmsDecoration) =>
      adminRequest<CmsDecoration>("/admin/decorations", secret, {
        method: "POST",
        body: JSON.stringify(dec),
      }),
    deleteDecoration: (secret: string, id: string) =>
      adminRequest<{ ok: boolean }>(`/admin/decorations/${id}`, secret, { method: "DELETE" }),
    uploadMedia: (secret: string, content_type: string, data_base64: string) =>
      adminRequest<{ id: string; url: string }>("/admin/media", secret, {
        method: "POST",
        body: JSON.stringify({ content_type, data_base64 }),
      }),
  },
}
