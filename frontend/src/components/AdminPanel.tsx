import { useEffect, useState } from "react"
import {
  ArrowLeft,
  Check,
  FolderKanban,
  Layers,
  Loader2,
  Lock,
  LogOut,
  MessageSquareCode,
  Palette,
  Plus,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AicekMapScene, BUILTIN_SCENE_PRESETS } from "@/components/AicekMapScene"
import {
  api,
  resolveMediaUrl,
  USE_STATIC,
  type AdminState,
  type CmsDecoration,
  type CmsItem,
  type CmsScenario,
  type CmsTheme,
  type CmsUnit,
} from "@/lib/api"

const SECRET_STORAGE_KEY = "nenalet_admin_secret"

type AdminTab = "scenarios" | "units" | "items" | "themes" | "decorations"

interface SideContactForm {
  id: string
  name: string
  role_label: string
  avatar: string
  status: string
  offline_when_legit: boolean
  offline_notice: string
  scam_system_prompt: string
  legit_system_prompt: string
  quick_replies: string[]
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.map(String)
  } catch {
    // ignore
  }
  return []
}

function linesToJsonArray(text: string): string {
  const arr = text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
  return JSON.stringify(arr)
}

function jsonArrayToLines(raw: string): string {
  return parseJsonStringArray(raw).join("\n")
}

function parseSideContacts(raw: string): SideContactForm[] {
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map((c) => ({
        id: String(c.id || ""),
        name: String(c.name || ""),
        role_label: String(c.role_label || ""),
        avatar: String(c.avatar || "👩"),
        status: String(c.status || "Online"),
        offline_when_legit: Boolean(c.offline_when_legit),
        offline_notice: String(c.offline_notice || ""),
        scam_system_prompt: String(c.scam_system_prompt || ""),
        legit_system_prompt: String(c.legit_system_prompt || ""),
        quick_replies: Array.isArray(c.quick_replies) ? c.quick_replies.map(String) : [],
      }))
    }
  } catch {
    // ignore
  }
  return []
}

async function compressImageToJpeg(file: File): Promise<{ contentType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Nepodařilo se načíst obrázek."))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error("Neplatný formát obrázku."))
      img.onload = () => {
        const maxW = 1000
        const scale = img.width > maxW ? maxW / img.width : 1
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("Canvas není podporován."))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82)
        resolve({ contentType: "image/jpeg", dataUrl })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

function emptyScenario(defaultUnitId: string, defaultPlatform: string): CmsScenario {
  return {
    id: "",
    unit_id: defaultUnitId || "unit-2",
    sort_order: 50,
    title: "",
    subtitle: "",
    platform: defaultPlatform || "whatzapp",
    platform_display: "WhatZapp",
    difficulty: "Střední",
    base_xp: 150,
    scam_chance_pct: 60,
    uses_items: 0,
    contact_name_scam: "",
    contact_name_legit: "",
    opening_scam: "",
    opening_legit: "",
    scam_prompt: "",
    legit_prompt: "",
    learning_tip_scam: "",
    learning_tip_legit: "",
    red_flags_json: "[]",
    safe_signs_json: "[]",
    clues_json: "[]",
    side_contacts_json: "[]",
    is_custom: 1,
    enabled: 1,
  }
}

function emptyUnit(nextNum: number): CmsUnit {
  return {
    id: "",
    number: nextNum,
    title: "",
    subtitle: "",
    theme: "emerald",
  }
}

function emptyItem(): CmsItem {
  return {
    id: "",
    name: "",
    legit_price: "",
    scam_price: "",
    condition: "Jako nový",
    description: "",
    city: "Praha",
    emoji_icon: "📱",
    legit_photo_url: "",
    scam_photo_url: "",
    proof_photo_url: "",
  }
}

function emptyTheme(): CmsTheme {
  return {
    id: "",
    name: "",
    tagline: "Komunikace",
    layout_style: "messenger",
    frame_border: "#6366f1",
    header_bg: "#1e1b4b",
    chat_bg: "#09081f",
    bubble_other: "#1e293b",
    bubble_user: "#4f46e5",
    accent_color: "#FFD621",
    badge_text: "Vlastní téma",
  }
}

function emptyDecoration(defaultUnitId: string): CmsDecoration {
  return {
    id: "",
    unit_id: defaultUnitId || "unit-1",
    title: "Nová animace Aička",
    side: "right",
    top_pct: 30,
    size_px: 155,
    scene_kind: "builtin",
    preset_id: "ball",
    custom_url: "",
    caption: "Ahoj! Hlídám cestu! 🐾",
    enabled: 1,
  }
}

async function readRawFileAsDataUrl(file: File): Promise<{ contentType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Nepodařilo se načíst soubor."))
    reader.onload = () => {
      const ext = file.name.split(".").pop()?.toLowerCase()
      const ct =
        file.type ||
        (ext === "svg"
          ? "image/svg+xml"
          : ext === "gif"
          ? "image/gif"
          : ext === "webp"
          ? "image/webp"
          : "image/png")
      resolve({ contentType: ct, dataUrl: String(reader.result) })
    }
    reader.readAsDataURL(file)
  })
}

function ThemeLivePreview({ theme }: { theme: CmsTheme }) {
  const isDiscord = theme.layout_style === "discord"
  return (
    <div className="rounded-xl border border-white/15 bg-black/30 p-3 space-y-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[#b8b8ea] flex items-center justify-between">
        <span>Živý náhled šablony ({theme.layout_style})</span>
        <span style={{ color: theme.accent_color }}>{theme.badge_text || "Název"}</span>
      </div>
      <div
        className="rounded-2xl border-2 overflow-hidden shadow-lg"
        style={{ borderColor: theme.frame_border, backgroundColor: theme.chat_bg }}
      >
        <div
          className="px-3 py-2 flex items-center justify-between text-xs text-white"
          style={{ backgroundColor: theme.header_bg }}
        >
          <div className="flex items-center gap-2 font-bold">
            <span className="size-6 rounded-full bg-white/15 flex items-center justify-center">💬</span>
            <span>{theme.name || "Nové téma"}</span>
          </div>
          <span className="text-[10px] font-extrabold" style={{ color: theme.accent_color }}>
            {theme.tagline || "Platforma"}
          </span>
        </div>

        <div className="p-3 space-y-2 text-xs">
          {isDiscord ? (
            <>
              <div className="flex items-start gap-2 text-slate-100">
                <span className="size-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">🕵️</span>
                <div>
                  <span className="font-bold mr-1.5" style={{ color: theme.accent_color }}>
                    Protistrana
                  </span>
                  <div className="text-slate-200">Ahoj! Mrkneš na tohle prosím?</div>
                </div>
              </div>
              <div className="flex items-start gap-2 text-slate-100">
                <span className="size-6 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">🧑</span>
                <div>
                  <span className="font-bold text-emerald-300 mr-1.5">Ty</span>
                  <div className="text-slate-200">Jasně, ale napřed si tě ověřím 🙂</div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-start">
                <div
                  className="max-w-[78%] rounded-2xl rounded-bl-sm px-3 py-1.5 text-white"
                  style={{ backgroundColor: theme.bubble_other }}
                >
                  Ahoj! Pošleš mi prosím potvrzení?
                </div>
              </div>
              <div className="flex justify-end">
                <div
                  className="max-w-[78%] rounded-2xl rounded-br-sm px-3 py-1.5 text-white"
                  style={{ backgroundColor: theme.bubble_user }}
                >
                  Nejdřív se radši ověřím v oficiální appce!
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function AdminPanel({ onBack }: { onBack: () => void }) {
  const [secret, setSecret] = useState(() => sessionStorage.getItem(SECRET_STORAGE_KEY) || "")
  const [passwordInput, setPasswordInput] = useState("")
  const [verified, setVerified] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState("")

  const [tab, setTab] = useState<AdminTab>("scenarios")
  const [state, setState] = useState<AdminState | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingField, setUploadingField] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState("")
  const [errMsg, setErrMsg] = useState("")

  // Selected entity forms
  const [scForm, setScForm] = useState<CmsScenario | null>(null)
  const [sideContacts, setSideContacts] = useState<SideContactForm[]>([])
  const [unitForm, setUnitForm] = useState<CmsUnit | null>(null)
  const [itemForm, setItemForm] = useState<CmsItem | null>(null)
  const [themeForm, setThemeForm] = useState<CmsTheme | null>(null)
  const [decForm, setDecForm] = useState<CmsDecoration | null>(null)

  async function loadAll(sec: string) {
    setLoading(true)
    setErrMsg("")
    try {
      const data = await api.admin.getState(sec)
      setState(data)
      if (!scForm && data.scenarios.length > 0) selectScenario(data.scenarios[0])
      if (!unitForm && data.units.length > 0) setUnitForm({ ...data.units[0] })
      if (!itemForm && data.items.length > 0) setItemForm({ ...data.items[0] })
      if (!themeForm && data.themes.length > 0) setThemeForm({ ...data.themes[0] })
      if (!decForm && data.decorations?.length > 0) setDecForm({ ...data.decorations[0] })
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Nepodařilo se načíst CMS data.")
    } finally {
      setLoading(false)
    }
  }

  function selectScenario(sc: CmsScenario) {
    setScForm({ ...sc })
    setSideContacts(parseSideContacts(sc.side_contacts_json))
  }

  useEffect(() => {
    if (!secret || USE_STATIC) return
    setAuthLoading(true)
    api.admin
      .verify(secret)
      .then(() => {
        setVerified(true)
        loadAll(secret)
      })
      .catch(() => {
        sessionStorage.removeItem(SECRET_STORAGE_KEY)
        setSecret("")
        setVerified(false)
      })
      .finally(() => setAuthLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    const pw = passwordInput.trim()
    if (!pw) return
    setAuthLoading(true)
    setAuthError("")
    try {
      await api.admin.verify(pw)
      sessionStorage.setItem(SECRET_STORAGE_KEY, pw)
      setSecret(pw)
      setVerified(true)
      await loadAll(pw)
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Neplatné admin heslo.")
    } finally {
      setAuthLoading(false)
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(SECRET_STORAGE_KEY)
    setSecret("")
    setVerified(false)
    setState(null)
  }

  function notify(msg: string) {
    setStatusMsg(msg)
    setErrMsg("")
    window.setTimeout(() => setStatusMsg(""), 3500)
  }

  async function handleSaveScenario(e: React.FormEvent) {
    e.preventDefault()
    if (!scForm) return
    setSaving(true)
    setErrMsg("")
    try {
      const payload: CmsScenario = {
        ...scForm,
        side_contacts_json: JSON.stringify(sideContacts),
      }
      const saved = await api.admin.upsertScenario(secret, payload)
      await loadAll(secret)
      selectScenario(saved)
      notify(`Scénář „${saved.title}“ uložen!`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při ukládání scénáře.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteScenario(id: string) {
    if (!id || !window.confirm(`Smazat scénář ${id}?`)) return
    setSaving(true)
    try {
      await api.admin.deleteScenario(secret, id)
      setScForm(null)
      await loadAll(secret)
      notify("Scénář smazán.")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při mazání.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveUnit(e: React.FormEvent) {
    e.preventDefault()
    if (!unitForm) return
    setSaving(true)
    try {
      const saved = await api.admin.upsertUnit(secret, unitForm)
      await loadAll(secret)
      setUnitForm(saved)
      notify(`Sekce „${saved.title}“ uložena!`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při ukládání sekce.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteUnit(id: string) {
    if (!id || !window.confirm(`Smazat sekci ${id}?`)) return
    setSaving(true)
    try {
      await api.admin.deleteUnit(secret, id)
      setUnitForm(null)
      await loadAll(secret)
      notify("Sekce smazána.")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při mazání sekce.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault()
    if (!itemForm) return
    setSaving(true)
    try {
      const saved = await api.admin.upsertItem(secret, itemForm)
      await loadAll(secret)
      setItemForm(saved)
      notify(`Předmět „${saved.name}“ uložen!`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při ukládání předmětu.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteItem(id: string) {
    if (!id || !window.confirm(`Smazat předmět ${id}?`)) return
    setSaving(true)
    try {
      await api.admin.deleteItem(secret, id)
      setItemForm(null)
      await loadAll(secret)
      notify("Předmět smazán.")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při mazání předmětu.")
    } finally {
      setSaving(false)
    }
  }

  async function handleUploadItemPhoto(
    field: "legit_photo_url" | "scam_photo_url" | "proof_photo_url",
    file: File | undefined
  ) {
    if (!file || !itemForm) return
    setUploadingField(field)
    setErrMsg("")
    try {
      const { contentType, dataUrl } = await compressImageToJpeg(file)
      const res = await api.admin.uploadMedia(secret, contentType, dataUrl)
      setItemForm({ ...itemForm, [field]: res.url })
      notify("Fotka nahrána!")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Nahrání fotky selhalo.")
    } finally {
      setUploadingField(null)
    }
  }

  async function handleSaveTheme(e: React.FormEvent) {
    e.preventDefault()
    if (!themeForm) return
    setSaving(true)
    try {
      const saved = await api.admin.upsertTheme(secret, themeForm)
      await loadAll(secret)
      setThemeForm(saved)
      notify(`Téma „${saved.name}“ uloženo!`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při ukládání tématu.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteTheme(id: string) {
    if (!id || !window.confirm(`Smazat téma ${id}?`)) return
    setSaving(true)
    try {
      await api.admin.deleteTheme(secret, id)
      setThemeForm(null)
      await loadAll(secret)
      notify("Téma smazáno.")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při mazání tématu.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveDecoration(e: React.FormEvent) {
    e.preventDefault()
    if (!decForm) return
    setSaving(true)
    try {
      const saved = await api.admin.upsertDecoration(secret, decForm)
      await loadAll(secret)
      setDecForm(saved)
      notify(`Animace „${saved.title}“ uložena!`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při ukládání animace.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteDecoration(id: string) {
    if (!id || !window.confirm(`Smazat animaci ${id}?`)) return
    setSaving(true)
    try {
      await api.admin.deleteDecoration(secret, id)
      setDecForm(null)
      await loadAll(secret)
      notify("Animace smazána.")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Chyba při mazání animace.")
    } finally {
      setSaving(false)
    }
  }

  async function handleUploadDecorationFile(file: File | undefined) {
    if (!file || !decForm) return
    setUploadingField("decoration")
    setErrMsg("")
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || ""
      const keepRaw =
        file.type === "image/svg+xml" ||
        file.type === "image/gif" ||
        file.type === "image/webp" ||
        ext === "svg" ||
        ext === "gif" ||
        ext === "webp"
      const { contentType, dataUrl } = keepRaw
        ? await readRawFileAsDataUrl(file)
        : await compressImageToJpeg(file)
      const res = await api.admin.uploadMedia(secret, contentType, dataUrl)
      setDecForm({ ...decForm, scene_kind: "custom", custom_url: res.url })
      notify("Animace / SVG nahráno!")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Nahrání animace selhalo.")
    } finally {
      setUploadingField(null)
    }
  }

  if (!verified) {
    return (
      <div className="min-h-screen bg-[#070042] text-[#EDEDFE] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#7F7FF0]/45 bg-[#100956] p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-10 rounded-xl bg-[#FFD621] text-[#070042] flex items-center justify-center font-black">
                <Lock className="size-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold leading-tight">NeNaleť! Admin CMS</h1>
                <p className="text-xs text-[#b8b8ea]">Správa scénářů, sekcí, fotek a témat</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="size-4" /> Hra
            </Button>
          </div>

          {USE_STATIC && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-3 text-xs text-amber-200 leading-relaxed">
              Statický režim bez připojeného backendu neumí ukládat CMS obsah do databáze. Připoj
              backend v URL parametru <code className="text-white">?api=https://tvuj-backend</code>.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <label className="block text-xs font-semibold text-[#b8b8ea]">
              Administrátorské heslo (<code className="text-[#FFD621]">ADMIN_SECRET</code>)
            </label>
            <Input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Zadej admin heslo..."
              className="bg-[#070042]/80 border-[#7F7FF0]/45"
              autoFocus
            />
            {authError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {authError}
              </div>
            )}
            <Button
              type="submit"
              disabled={authLoading || !passwordInput.trim()}
              className="w-full font-extrabold bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042]"
            >
              {authLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Ověřuji...
                </>
              ) : (
                "Vstoupit do administrace"
              )}
            </Button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#070042] text-[#EDEDFE] overflow-x-hidden">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-[#7F7FF0]/30 bg-[#0c0559]/95 backdrop-blur px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-lg bg-[#FFD621] text-[#070042] flex items-center justify-center font-black shrink-0 text-xs">
            N!
          </div>
          <span className="font-extrabold text-sm sm:text-base truncate">
            NeNaleť! Admin CMS
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {statusMsg && (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs text-emerald-200">
              <Check className="size-3.5" /> {statusMsg}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="size-4" /> Zpět do hry
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout} title="Odhlásit z adminu">
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-3 sm:p-6 space-y-4">
        {(statusMsg || errMsg) && (
          <div className="space-y-2">
            {statusMsg && (
              <div className="md:hidden rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-2 text-xs text-emerald-200 flex items-center gap-1.5">
                <Check className="size-4" /> {statusMsg}
              </div>
            )}
            {errMsg && (
              <div className="rounded-xl bg-red-500/20 border border-red-400/40 px-3 py-2 text-xs text-red-200">
                {errMsg}
              </div>
            )}
          </div>
        )}

        {/* Sidebar + Main Editor Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4 items-start">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-2">
            {[
              { id: "scenarios" as const, label: "Scénáře", icon: MessageSquareCode, count: state?.scenarios.length },
              { id: "units" as const, label: "Sekce", icon: Layers, count: state?.units.length },
              { id: "items" as const, label: "Předměty & fotky", icon: ShoppingBag, count: state?.items.length },
              { id: "themes" as const, label: "Témata chatu", icon: Palette, count: state?.themes.length },
              { id: "decorations" as const, label: "Animace Aička", icon: Sparkles, count: state?.decorations?.length ?? 0 },
            ].map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#7F7FF0] text-[#070042]"
                      : "text-[#EDEDFE]/80 hover:bg-white/10"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-4" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? "bg-[#070042]/20" : "bg-black/30"}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          <main className="min-w-0">
            {loading && !state ? (
              <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-10 text-center text-sm text-[#b8b8ea] flex items-center justify-center gap-2">
                <Loader2 className="size-5 animate-spin text-[#FFD621]" /> Načítám CMS databázi...
              </div>
            ) : null}

            {/* ---- TAB: SCENARIOS ---- */}
            {tab === "scenarios" && state && (
              <div className="grid grid-cols-1 xl:grid-cols-[270px_1fr] gap-4 items-start">
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b8b8ea]">
                      Seznam scénářů
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() =>
                        selectScenario(
                          emptyScenario(state.units[0]?.id || "unit-2", state.themes[0]?.id || "whatzapp")
                        )
                      }
                      className="h-7 px-2 text-xs bg-[#FFD621] text-[#070042] hover:bg-[#ffe14d]"
                    >
                      <Plus className="size-3.5" /> Nový
                    </Button>
                  </div>

                  <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                    {state.scenarios.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectScenario(s)}
                        className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                          scForm?.id === s.id
                            ? "border-[#FFD621] bg-[#1e1573]"
                            : "border-[#7F7FF0]/25 bg-[#070042]/55 hover:bg-[#19126a]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs truncate">{s.title}</span>
                          {!s.enabled && <span className="text-[10px] text-rose-300">Skrytý</span>}
                        </div>
                        <div className="text-[10px] text-[#b8b8ea] flex items-center justify-between mt-0.5">
                          <span>{s.platform_display}</span>
                          <span>+{s.base_xp} XP · {s.scam_chance_pct}% scam</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {scForm && (
                  <form
                    onSubmit={handleSaveScenario}
                    className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#7F7FF0]/25 pb-3">
                      <div>
                        <h2 className="text-base font-extrabold">
                          {scForm.id ? `Úprava scénáře: ${scForm.id}` : "Nový scénář"}
                        </h2>
                        <p className="text-xs text-[#b8b8ea]">
                          Nastav obě role (podvodník i legit) + AI prompty, stopy a vedlejší kontakty.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {scForm.id && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={saving}
                            onClick={() => handleDeleteScenario(scForm.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          disabled={saving}
                          className="bg-[#FFD621] text-[#070042] hover:bg-[#ffe14d] font-extrabold"
                        >
                          <Save className="size-3.5" /> Uložit scénář
                        </Button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">ID scénáře (slug)</label>
                        <Input
                          value={scForm.id}
                          onChange={(e) => setScForm({ ...scForm, id: e.target.value })}
                          placeholder="napr. vinted_kuryr_2"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Název</label>
                        <Input
                          value={scForm.title}
                          onChange={(e) => setScForm({ ...scForm, title: e.target.value })}
                          placeholder="Název mise na mapě"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Podtitulek</label>
                        <Input
                          value={scForm.subtitle}
                          onChange={(e) => setScForm({ ...scForm, subtitle: e.target.value })}
                          placeholder="Krátký popis"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Sekce (Jednotka)</label>
                        <select
                          value={scForm.unit_id}
                          onChange={(e) => setScForm({ ...scForm, unit_id: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          {state.units.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.number}. {u.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Téma / Platforma</label>
                        <select
                          value={scForm.platform}
                          onChange={(e) => {
                            const t = state.themes.find((th) => th.id === e.target.value)
                            setScForm({
                              ...scForm,
                              platform: e.target.value,
                              platform_display: t ? t.name : scForm.platform_display,
                            })
                          }}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          {state.themes.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.id})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Zobrazený název platformy</label>
                        <Input
                          value={scForm.platform_display}
                          onChange={(e) => setScForm({ ...scForm, platform_display: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Pořadí · XP · % Scam</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          <Input
                            type="number"
                            value={scForm.sort_order}
                            onChange={(e) => setScForm({ ...scForm, sort_order: Number(e.target.value) || 0 })}
                            title="Pořadí"
                          />
                          <Input
                            type="number"
                            value={scForm.base_xp}
                            onChange={(e) => setScForm({ ...scForm, base_xp: Number(e.target.value) || 100 })}
                            title="Max XP"
                          />
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={scForm.scam_chance_pct}
                            onChange={(e) =>
                              setScForm({ ...scForm, scam_chance_pct: Number(e.target.value) || 0 })
                            }
                            title="Šance na scam v %"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Obtížnost</label>
                        <Input
                          value={scForm.difficulty}
                          onChange={(e) => setScForm({ ...scForm, difficulty: e.target.value })}
                        />
                      </div>

                      <div className="flex items-end gap-4 pb-2 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={scForm.uses_items !== 0}
                            onChange={(e) => setScForm({ ...scForm, uses_items: e.target.checked ? 1 : 0 })}
                          />
                          Bazarový předmět + fotka
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={scForm.enabled !== 0}
                            onChange={(e) => setScForm({ ...scForm, enabled: e.target.checked ? 1 : 0 })}
                          />
                          Aktivní
                        </label>
                      </div>
                    </div>

                    {/* Dual SCAM vs LEGIT section */}
                    <div className="grid md:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-xl border border-rose-500/35 bg-rose-950/20 p-3 space-y-2.5">
                        <div className="text-xs font-extrabold text-rose-300">Varianta PODVOD (Scam)</div>
                        <Input
                          value={scForm.contact_name_scam}
                          onChange={(e) => setScForm({ ...scForm, contact_name_scam: e.target.value })}
                          placeholder="Jméno / číslo podvodníka"
                        />
                        <textarea
                          rows={2}
                          value={scForm.opening_scam}
                          onChange={(e) => setScForm({ ...scForm, opening_scam: e.target.value })}
                          placeholder="Úvodní zpráva podvodníka..."
                          className="w-full rounded-xl border border-rose-500/30 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                        <label className="block text-[11px] font-bold text-rose-200">
                          AI System Prompt pro scammera
                        </label>
                        <textarea
                          rows={5}
                          value={scForm.scam_prompt}
                          onChange={(e) => setScForm({ ...scForm, scam_prompt: e.target.value })}
                          placeholder="Detailní chování AI když hraje podvodníka..."
                          className="w-full rounded-xl border border-rose-500/30 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                        <Input
                          value={scForm.learning_tip_scam}
                          onChange={(e) => setScForm({ ...scForm, learning_tip_scam: e.target.value })}
                          placeholder="Ponaučení po skončení (scam)"
                        />
                      </div>

                      <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3 space-y-2.5">
                        <div className="text-xs font-extrabold text-emerald-300">Varianta BEZPEČNÉ (Legit)</div>
                        <Input
                          value={scForm.contact_name_legit}
                          onChange={(e) => setScForm({ ...scForm, contact_name_legit: e.target.value })}
                          placeholder="Jméno / číslo poctivého člověka"
                        />
                        <textarea
                          rows={2}
                          value={scForm.opening_legit}
                          onChange={(e) => setScForm({ ...scForm, opening_legit: e.target.value })}
                          placeholder="Úvodní zpráva poctivého člověka..."
                          className="w-full rounded-xl border border-emerald-500/30 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                        <label className="block text-[11px] font-bold text-emerald-200">
                          AI System Prompt pro poctivého člověka
                        </label>
                        <textarea
                          rows={5}
                          value={scForm.legit_prompt}
                          onChange={(e) => setScForm({ ...scForm, legit_prompt: e.target.value })}
                          placeholder="Detailní chování AI když je protistrana poctivá..."
                          className="w-full rounded-xl border border-emerald-500/30 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                        <Input
                          value={scForm.learning_tip_legit}
                          onChange={(e) => setScForm({ ...scForm, learning_tip_legit: e.target.value })}
                          placeholder="Ponaučení po skončení (legit)"
                        />
                      </div>
                    </div>

                    {/* Red flags / Safe signs / Clues */}
                    <div className="grid md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-rose-200">
                          Red flags (1 na řádek)
                        </label>
                        <textarea
                          rows={4}
                          value={jsonArrayToLines(scForm.red_flags_json)}
                          onChange={(e) =>
                            setScForm({ ...scForm, red_flags_json: linesToJsonArray(e.target.value) })
                          }
                          className="w-full rounded-xl border border-[#7F7FF0]/35 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-emerald-200">
                          Legit znaky (1 na řádek)
                        </label>
                        <textarea
                          rows={4}
                          value={jsonArrayToLines(scForm.safe_signs_json)}
                          onChange={(e) =>
                            setScForm({ ...scForm, safe_signs_json: linesToJsonArray(e.target.value) })
                          }
                          className="w-full rounded-xl border border-[#7F7FF0]/35 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#FFD621]">
                          Karty do verdiktu (1 na řádek, volitelné)
                        </label>
                        <textarea
                          rows={4}
                          value={jsonArrayToLines(scForm.clues_json)}
                          onChange={(e) =>
                            setScForm({ ...scForm, clues_json: linesToJsonArray(e.target.value) })
                          }
                          placeholder="Prázdné = použije se výchozí sada tématu"
                          className="w-full rounded-xl border border-[#7F7FF0]/35 bg-[#070042]/80 p-2 text-xs text-white"
                        />
                      </div>
                    </div>

                    {/* Side Contacts Editor */}
                    <div className="rounded-xl border border-[#7F7FF0]/35 bg-[#070042]/60 p-3 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold flex items-center gap-1.5 text-[#FFD621]">
                          <Users className="size-4" /> Vedlejší kontakty pro ověření ({sideContacts.length})
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setSideContacts((prev) => [
                              ...prev,
                              {
                                id: `contact-${prev.length + 1}`,
                                name: "Uložený kontakt",
                                role_label: "Ověření",
                                avatar: "📞",
                                status: "Online",
                                offline_when_legit: false,
                                offline_notice: "",
                                scam_system_prompt: "",
                                legit_system_prompt: "",
                                quick_replies: ["Je tohle pravda?"],
                              },
                            ])
                          }
                          className="h-7 text-xs"
                        >
                          <Plus className="size-3.5" /> Přidat kontakt
                        </Button>
                      </div>

                      {sideContacts.map((sc, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-white/10 bg-[#100956]/80 p-3 space-y-2"
                        >
                          <div className="grid sm:grid-cols-5 gap-2">
                            <Input
                              value={sc.id}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, id: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="id"
                            />
                            <Input
                              value={sc.name}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, name: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="Jméno"
                            />
                            <Input
                              value={sc.role_label}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, role_label: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="Role (např. Máma)"
                            />
                            <Input
                              value={sc.avatar}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, avatar: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="Emoji"
                            />
                            <div className="flex items-center justify-between gap-2">
                              <Input
                                value={sc.status}
                                onChange={(e) => {
                                  const next = [...sideContacts]
                                  next[idx] = { ...sc, status: e.target.value }
                                  setSideContacts(next)
                                }}
                                placeholder="Status"
                              />
                              <button
                                type="button"
                                onClick={() => setSideContacts((prev) => prev.filter((_, i) => i !== idx))}
                                className="p-2 text-rose-300 hover:text-rose-100 cursor-pointer"
                                title="Odebrat kontakt"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid md:grid-cols-2 gap-2">
                            <textarea
                              rows={2}
                              value={sc.scam_system_prompt}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, scam_system_prompt: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="Prompt kontaktu když je hlavní chat PODVOD..."
                              className="w-full rounded-xl border border-white/15 bg-[#070042]/75 p-2 text-xs text-white"
                            />
                            <textarea
                              rows={2}
                              value={sc.legit_system_prompt}
                              onChange={(e) => {
                                const next = [...sideContacts]
                                next[idx] = { ...sc, legit_system_prompt: e.target.value }
                                setSideContacts(next)
                              }}
                              placeholder="Prompt kontaktu když je hlavní chat LEGIT..."
                              className="w-full rounded-xl border border-white/15 bg-[#070042]/75 p-2 text-xs text-white"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sc.offline_when_legit}
                                onChange={(e) => {
                                  const next = [...sideContacts]
                                  next[idx] = { ...sc, offline_when_legit: e.target.checked }
                                  setSideContacts(next)
                                }}
                              />
                              Nedostupný při Legit variantě
                            </label>
                            {sc.offline_when_legit && (
                              <Input
                                value={sc.offline_notice}
                                onChange={(e) => {
                                  const next = [...sideContacts]
                                  next[idx] = { ...sc, offline_notice: e.target.value }
                                  setSideContacts(next)
                                }}
                                placeholder="Hláška nedostupnosti..."
                                className="flex-1 min-w-[200px]"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ---- TAB: UNITS ---- */}
            {tab === "units" && state && (
              <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 items-start">
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b8b8ea]">
                      Sekce (Jednotky)
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => setUnitForm(emptyUnit((state.units.length || 0) + 1))}
                      className="h-7 px-2 text-xs bg-[#FFD621] text-[#070042]"
                    >
                      <Plus className="size-3.5" /> Nová
                    </Button>
                  </div>
                  {state.units.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUnitForm({ ...u })}
                      className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                        unitForm?.id === u.id
                          ? "border-[#FFD621] bg-[#1e1573]"
                          : "border-[#7F7FF0]/25 bg-[#070042]/55 hover:bg-[#19126a]"
                      }`}
                    >
                      <div className="text-xs font-bold">
                        {u.number}. {u.title}
                      </div>
                      <div className="text-[10px] text-[#b8b8ea] truncate">{u.subtitle}</div>
                    </button>
                  ))}
                </div>

                {unitForm && (
                  <form
                    onSubmit={handleSaveUnit}
                    className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-[#7F7FF0]/25 pb-3">
                      <h2 className="text-base font-extrabold flex items-center gap-2">
                        <FolderKanban className="size-4 text-[#FFD621]" />
                        {unitForm.id ? `Sekce ${unitForm.id}` : "Nová sekce"}
                      </h2>
                      <div className="flex items-center gap-2">
                        {unitForm.id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUnit(unitForm.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          disabled={saving}
                          className="bg-[#FFD621] text-[#070042] font-extrabold"
                        >
                          <Save className="size-3.5" /> Uložit sekci
                        </Button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">ID sekce</label>
                        <Input
                          value={unitForm.id}
                          onChange={(e) => setUnitForm({ ...unitForm, id: e.target.value })}
                          placeholder="unit-4"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Pořadové číslo</label>
                        <Input
                          type="number"
                          value={unitForm.number}
                          onChange={(e) =>
                            setUnitForm({ ...unitForm, number: Number(e.target.value) || 1 })
                          }
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Název sekce</label>
                        <Input
                          value={unitForm.title}
                          onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Podtitulek</label>
                        <Input
                          value={unitForm.subtitle}
                          onChange={(e) => setUnitForm({ ...unitForm, subtitle: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Barevný styl banneru</label>
                        <select
                          value={unitForm.theme}
                          onChange={(e) => setUnitForm({ ...unitForm, theme: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          <option value="indigo">Indigo</option>
                          <option value="emerald">Tmavě fialová / Emerald</option>
                          <option value="rose">Bankovní modrá (Rose/Sky)</option>
                        </select>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ---- TAB: ITEMS ---- */}
            {tab === "items" && state && (
              <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-4 items-start">
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b8b8ea]">
                      Předměty a fotky
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => setItemForm(emptyItem())}
                      className="h-7 px-2 text-xs bg-[#FFD621] text-[#070042]"
                    >
                      <Plus className="size-3.5" /> Nový
                    </Button>
                  </div>
                  {state.items.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setItemForm({ ...it })}
                      className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                        itemForm?.id === it.id
                          ? "border-[#FFD621] bg-[#1e1573]"
                          : "border-[#7F7FF0]/25 bg-[#070042]/55 hover:bg-[#19126a]"
                      }`}
                    >
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <span>{it.emoji_icon}</span>
                        <span className="truncate">{it.name}</span>
                      </div>
                      <div className="text-[10px] text-[#b8b8ea]">
                        Legit: {it.legit_price} · Scam: {it.scam_price}
                      </div>
                    </button>
                  ))}
                </div>

                {itemForm && (
                  <form
                    onSubmit={handleSaveItem}
                    className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#7F7FF0]/25 pb-3">
                      <h2 className="text-base font-extrabold">
                        {itemForm.id ? `Předmět: ${itemForm.name}` : "Nový předmět do bazaru"}
                      </h2>
                      <div className="flex items-center gap-2">
                        {itemForm.id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteItem(itemForm.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          disabled={saving}
                          className="bg-[#FFD621] text-[#070042] font-extrabold"
                        >
                          <Save className="size-3.5" /> Uložit předmět
                        </Button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <Input
                        value={itemForm.id}
                        onChange={(e) => setItemForm({ ...itemForm, id: e.target.value })}
                        placeholder="ID (napr. bike)"
                      />
                      <Input
                        value={itemForm.name}
                        onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                        placeholder="Název předmětu"
                        required
                      />
                      <Input
                        value={itemForm.emoji_icon}
                        onChange={(e) => setItemForm({ ...itemForm, emoji_icon: e.target.value })}
                        placeholder="Emoji (např. 📱)"
                      />
                      <Input
                        value={itemForm.legit_price}
                        onChange={(e) => setItemForm({ ...itemForm, legit_price: e.target.value })}
                        placeholder="Legit cena (např. 6 500 Kč)"
                      />
                      <Input
                        value={itemForm.scam_price}
                        onChange={(e) => setItemForm({ ...itemForm, scam_price: e.target.value })}
                        placeholder="Podezřelá scam cena (např. 2 200 Kč)"
                      />
                      <Input
                        value={itemForm.city}
                        onChange={(e) => setItemForm({ ...itemForm, city: e.target.value })}
                        placeholder="Město"
                      />
                      <Input
                        value={itemForm.condition}
                        onChange={(e) => setItemForm({ ...itemForm, condition: e.target.value })}
                        placeholder="Stav"
                      />
                      <Input
                        value={itemForm.description}
                        onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                        placeholder="Krátký popis inzerátu"
                        className="sm:col-span-2"
                      />
                    </div>

                    {/* Photo uploaders with preview */}
                    <div className="grid md:grid-cols-3 gap-3">
                      {(
                        [
                          { key: "legit_photo_url", label: "Real (Legit) fotka" },
                          { key: "scam_photo_url", label: "Fake (Kradená) fotka" },
                          { key: "proof_photo_url", label: "Ověřovací fotka s papírkem" },
                        ] as const
                      ).map(({ key, label }) => {
                        const url = itemForm[key]
                        return (
                          <div
                            key={key}
                            className="rounded-xl border border-[#7F7FF0]/30 bg-[#070042]/65 p-3 space-y-2"
                          >
                            <div className="text-xs font-bold">{label}</div>
                            {url ? (
                              <img
                                src={resolveMediaUrl(url)}
                                alt={label}
                                className="w-full h-32 object-cover rounded-lg border border-white/10"
                              />
                            ) : (
                              <div className="w-full h-32 rounded-lg border border-dashed border-white/20 flex items-center justify-center text-[11px] text-[#b8b8ea]">
                                Bez fotky
                              </div>
                            )}
                            <Input
                              value={url}
                              onChange={(e) => setItemForm({ ...itemForm, [key]: e.target.value })}
                              placeholder="URL nebo nahraj níže..."
                              className="h-8 text-[11px]"
                            />
                            <label className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#7F7FF0]/45 bg-[#19126a] hover:bg-[#241b88] py-1.5 text-xs font-bold cursor-pointer">
                              {uploadingField === key ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Upload className="size-3.5" />
                              )}
                              Nahrát PNG/JPG
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleUploadItemPhoto(key, e.target.files?.[0])}
                              />
                            </label>
                          </div>
                        )
                      })}
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ---- TAB: THEMES ---- */}
            {tab === "themes" && state && (
              <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-4 items-start">
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b8b8ea]">
                      Šablony & Témata
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => setThemeForm(emptyTheme())}
                      className="h-7 px-2 text-xs bg-[#FFD621] text-[#070042]"
                    >
                      <Plus className="size-3.5" /> Nové
                    </Button>
                  </div>
                  {state.themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeForm({ ...t })}
                      className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer flex items-center gap-2.5 ${
                        themeForm?.id === t.id
                          ? "border-[#FFD621] bg-[#1e1573]"
                          : "border-[#7F7FF0]/25 bg-[#070042]/55 hover:bg-[#19126a]"
                      }`}
                    >
                      <span
                        className="size-5 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: t.bubble_user }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{t.name}</div>
                        <div className="text-[10px] text-[#b8b8ea]">{t.layout_style}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {themeForm && (
                  <form
                    onSubmit={handleSaveTheme}
                    className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#7F7FF0]/25 pb-3">
                      <h2 className="text-base font-extrabold flex items-center gap-2">
                        <Sparkles className="size-4 text-[#FFD621]" />
                        {themeForm.id ? `Téma: ${themeForm.name}` : "Nové téma chatu"}
                      </h2>
                      <div className="flex items-center gap-2">
                        {themeForm.id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteTheme(themeForm.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          disabled={saving}
                          className="bg-[#FFD621] text-[#070042] font-extrabold"
                        >
                          <Save className="size-3.5" /> Uložit téma
                        </Button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">ID tématu (slug)</label>
                        <Input
                          value={themeForm.id}
                          onChange={(e) => setThemeForm({ ...themeForm, id: e.target.value })}
                          placeholder="napr. snapchat_parody"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Název</label>
                        <Input
                          value={themeForm.name}
                          onChange={(e) => setThemeForm({ ...themeForm, name: e.target.value })}
                          placeholder="Např. SnapChatik"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Rozložení (šablona)</label>
                        <select
                          value={themeForm.layout_style}
                          onChange={(e) => setThemeForm({ ...themeForm, layout_style: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          <option value="messenger">Bubliny (Messenger / WhatZapp)</option>
                          <option value="discord">Řádkové zprávy (Diecord)</option>
                          <option value="sms">Banka / SMS</option>
                          <option value="bazar">Bazarová inzerce (FaceBazar / Vintex)</option>
                          <option value="instagram">Direct Messages (Instakram)</option>
                        </select>
                      </div>
                      <Input
                        value={themeForm.tagline}
                        onChange={(e) => setThemeForm({ ...themeForm, tagline: e.target.value })}
                        placeholder="Podtitulek"
                      />
                      <Input
                        value={themeForm.badge_text}
                        onChange={(e) => setThemeForm({ ...themeForm, badge_text: e.target.value })}
                        placeholder="Štítek v náhledu"
                      />
                    </div>

                    {/* Color pickers */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(
                        [
                          { key: "frame_border", label: "Rámeček" },
                          { key: "header_bg", label: "Hlavička" },
                          { key: "chat_bg", label: "Pozadí chatu" },
                          { key: "bubble_other", label: "Bublina protistrany" },
                          { key: "bubble_user", label: "Bublina hráče" },
                          { key: "accent_color", label: "Akcent" },
                        ] as const
                      ).map(({ key, label }) => (
                        <label
                          key={key}
                          className="rounded-xl border border-white/10 bg-[#070042]/60 p-2.5 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="font-semibold">{label}</span>
                          <input
                            type="color"
                            value={themeForm[key]}
                            onChange={(e) => setThemeForm({ ...themeForm, [key]: e.target.value })}
                            className="h-7 w-10 rounded cursor-pointer bg-transparent border-0"
                          />
                        </label>
                      ))}
                    </div>

                    <ThemeLivePreview theme={themeForm} />
                  </form>
                )}
              </div>
            )}

            {/* ---- TAB: AIČEK MAP ANIMATIONS ---- */}
            {tab === "decorations" && state && (
              <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-4 items-start">
                <div className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b8b8ea]">
                      Animace kolem mapy
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => setDecForm(emptyDecoration(state.units[0]?.id || "unit-1"))}
                      className="h-7 px-2 text-xs bg-[#FFD621] text-[#070042]"
                    >
                      <Plus className="size-3.5" /> Nová
                    </Button>
                  </div>
                  {(state.decorations || []).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDecForm({ ...d })}
                      className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                        decForm?.id === d.id
                          ? "border-[#FFD621] bg-[#1e1573]"
                          : "border-[#7F7FF0]/25 bg-[#070042]/55 hover:bg-[#19126a]"
                      }`}
                    >
                      <div className="text-xs font-bold flex items-center justify-between gap-1">
                        <span className="truncate">{d.title}</span>
                        {!d.enabled && <span className="text-[10px] text-rose-300">Skrytá</span>}
                      </div>
                      <div className="text-[10px] text-[#b8b8ea] flex items-center justify-between mt-0.5">
                        <span>{d.unit_id} · {d.side === "left" ? "Vlevo" : "Vpravo"} ({d.top_pct}%)</span>
                        <span>{d.scene_kind === "custom" ? "Vlastní" : d.preset_id}</span>
                      </div>
                    </button>
                  ))}
                </div>

                {decForm && (
                  <form
                    onSubmit={handleSaveDecoration}
                    className="rounded-2xl border border-[#7F7FF0]/35 bg-[#100956] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#7F7FF0]/25 pb-3 gap-2 flex-wrap">
                      <div>
                        <h2 className="text-base font-extrabold flex items-center gap-2">
                          <Sparkles className="size-4 text-[#FFD621]" />
                          {decForm.id ? `Animace: ${decForm.title}` : "Nová animace kolem kurzů"}
                        </h2>
                        <p className="text-xs text-[#b8b8ea]">
                          Použij vestavěnou vektorovou scénu Aička (nosí skin hráče) nebo nahraj vlastní animované SVG / GIF / WebP.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {decForm.id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteDecoration(decForm.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          disabled={saving}
                          className="bg-[#FFD621] text-[#070042] font-extrabold"
                        >
                          <Save className="size-3.5" /> Uložit animaci
                        </Button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Název</label>
                        <Input
                          value={decForm.title}
                          onChange={(e) => setDecForm({ ...decForm, title: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Sekce na mapě</label>
                        <select
                          value={decForm.unit_id}
                          onChange={(e) => setDecForm({ ...decForm, unit_id: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          {state.units.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.number}. {u.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Strana u kurzů</label>
                        <select
                          value={decForm.side}
                          onChange={(e) => setDecForm({ ...decForm, side: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          <option value="left">Vlevo od cesty</option>
                          <option value="right">Vpravo od cesty</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">
                          Svislá pozice ({decForm.top_pct}%)
                        </label>
                        <Input
                          type="number"
                          min={5}
                          max={92}
                          value={decForm.top_pct}
                          onChange={(e) =>
                            setDecForm({ ...decForm, top_pct: Number(e.target.value) || 30 })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">
                          Velikost ({decForm.size_px} px)
                        </label>
                        <Input
                          type="number"
                          min={80}
                          max={260}
                          value={decForm.size_px}
                          onChange={(e) =>
                            setDecForm({ ...decForm, size_px: Number(e.target.value) || 155 })
                          }
                        />
                      </div>
                      <div className="flex items-end pb-2 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={decForm.enabled !== 0}
                            onChange={(e) => setDecForm({ ...decForm, enabled: e.target.checked ? 1 : 0 })}
                          />
                          Zobrazit na mapě
                        </label>
                      </div>
                      <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">
                          Hláška v bublině (po najetí nebo kliknutí na Aička)
                        </label>
                        <Input
                          value={decForm.caption}
                          onChange={(e) => setDecForm({ ...decForm, caption: e.target.value })}
                          placeholder="Např. Chyť mě, jestli mě doženeš! ⚽"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070042]/70 border border-[#7F7FF0]/35 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setDecForm({ ...decForm, scene_kind: "builtin" })}
                        className={`py-2 px-3 rounded-lg cursor-pointer transition ${
                          decForm.scene_kind !== "custom"
                            ? "bg-[#7F7FF0] text-[#070042]"
                            : "text-[#EDEDFE]/75 hover:text-white"
                        }`}
                      >
                        Vestavěná vektorová scéna (se skinem)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecForm({ ...decForm, scene_kind: "custom" })}
                        className={`py-2 px-3 rounded-lg cursor-pointer transition ${
                          decForm.scene_kind === "custom"
                            ? "bg-[#FFD621] text-[#070042]"
                            : "text-[#EDEDFE]/75 hover:text-white"
                        }`}
                      >
                        Vlastní nahraná animace (.svg / .gif / .webp)
                      </button>
                    </div>

                    {decForm.scene_kind !== "custom" ? (
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#b8b8ea]">Vyber vektorovou scénu</label>
                        <select
                          value={decForm.preset_id}
                          onChange={(e) => setDecForm({ ...decForm, preset_id: e.target.value })}
                          className="w-full h-10 rounded-xl border border-input bg-[#070042] px-3 text-xs text-white"
                        >
                          {BUILTIN_SCENE_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#7F7FF0]/30 bg-[#070042]/65 p-3 space-y-2">
                        <div className="text-xs font-bold">Nahrát vektorové SVG nebo GIF/WebP/PNG</div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Input
                            value={decForm.custom_url}
                            onChange={(e) => setDecForm({ ...decForm, custom_url: e.target.value })}
                            placeholder="URL obrázku nebo nahraj soubor..."
                            className="flex-1 text-xs"
                          />
                          <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#7F7FF0]/45 bg-[#19126a] hover:bg-[#241b88] px-4 py-2 text-xs font-bold cursor-pointer shrink-0">
                            {uploadingField === "decoration" ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Upload className="size-3.5" />
                            )}
                            Nahrát .svg / .gif / .png
                            <input
                              type="file"
                              accept="image/svg+xml,image/gif,image/webp,image/png,image/jpeg,.svg"
                              className="hidden"
                              onChange={(e) => handleUploadDecorationFile(e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Live Preview on dark backdrop */}
                    <div className="rounded-2xl border border-[#7F7FF0]/30 bg-[#070042] p-5 flex flex-col items-center gap-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#b8b8ea]">
                        Živý náhled (klikni nebo najeď myší)
                      </div>
                      <div style={{ width: `${decForm.size_px}px` }}>
                        <AicekMapScene decoration={decForm} />
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
