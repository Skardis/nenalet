import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  Lock,
  Pencil,
  Play,
  ScanSearch,
  School,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react"
import { NenaletTypewriterLogo } from "@/components/NenaletBrand"
import { AicekSvg } from "@/components/GuideAvatar"
import { BuiltinFullBodyScene } from "@/components/AicekMapScene"
import { PlatformLogo } from "@/components/PlatformLogos"
import {
  AvatarPickerModal,
  formatPlayerAvatarLabel,
  PlayerAvatar,
  randomPlayerAvatar,
} from "@/components/PlayerAvatar"
import { api, type ParodyPlatform, type UserProfile } from "@/lib/api"
import "@/landing.css"

const TEAM = [
  {
    name: "Jakub Hrabák",
    info: "Jsem student z G+SOŠ Rokycany, jsem z Rokycan. V tomto týmu jsem tvořil prezentace, pracovní listy a scénáře.",
  },
  {
    name: "Iryna Lytvyn",
    info: "Jsem studentka G+SOŠ Rokycany, a jsem z Kyjeva. Vytvořila jsem tuto stránku a její grafiku.",
  },
  {
    name: "Bořivoj Rada",
    info: "Jsem student G+SOŠ Rokycany, a jsem z Rokycan. Podílel jsem se na vývoji grafické stránky aplikace a vedl jsem tento tým.",
  },
  {
    name: "Martin Škarda",
    info: "Jsem student z VOŠ a SPŠE Plzeň a jsem z okolí Plzně. Programoval jsem backend, propojení s AI, vytvořil logo.",
  },
]

const LANDING_PLATFORMS: Array<{ id: ParodyPlatform; name: string }> = [
  { id: "facebazar", name: "FaceBazar" },
  { id: "vintex", name: "Vintex" },
  { id: "whatzapp", name: "WhatZapp" },
  { id: "diecord", name: "Diecord" },
  { id: "instakram", name: "Instakram" },
  { id: "stream", name: "Stream" },
]

interface Props {
  initialRoomCode?: string
  initialClassCode?: string
  onAuthenticated: (user: UserProfile, token: string | null, isGuest: boolean) => void
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  minLength,
  required,
}: {
  value: string
  onChange: (val: string) => void
  placeholder: string
  minLength?: number
  required?: boolean
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        className="modal-input pr-11"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minLength={minLength}
        required={required}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#EDEDFE]/70 hover:text-[#FFD621] p-1 cursor-pointer transition-colors"
        aria-label={visible ? "Skrýt heslo" : "Zobrazit heslo"}
        title={visible ? "Skrýt heslo" : "Zobrazit heslo"}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

function InteractiveHowToPlay({ onStartNow }: { onStartNow: () => void }) {
  const [step, setStep] = useState(0)
  const [foundClues, setFoundClues] = useState<string[]>([])
  const [lensChecked, setLensChecked] = useState(false)
  const [demoVerdict, setDemoVerdict] = useState<"scam" | "safe" | null>(null)

  const toggleClue = (id: string) => {
    setFoundClues((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const clues = [
    {
      id: "num",
      text: "píšu z cizího čísla",
      why: "Falešná identita - zkontroluj ve vedlejších kontaktech, jestli máma opravdu ztratila mobil!",
    },
    {
      id: "rush",
      text: "hned / odpojí nám internet",
      why: "Časový nátlak a strach - podvodník nechce, abys v klidu přemýšlel(a).",
    },
    {
      id: "code",
      text: "pošli kód z SMS",
      why: "Nikdy nikomu nepřeposílej ověřovací SMS kódy ani údaje z karty!",
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                step === idx ? "w-7 bg-[#FFD621]" : "w-2 bg-[#7F7FF0]/40 hover:bg-[#7F7FF0]"
              }`}
              aria-label={`Krok ${idx + 1}`}
            />
          ))}
        </div>
        <span className="text-[11px] font-bold text-[#FFD621]">Krok {step + 1} / 3</span>
      </div>

      {step === 0 && (
        <div className="space-y-3">
          <div>
            <div className="text-sm font-extrabold text-white">1. Odhal manipulaci v chatu</div>
            <p className="text-xs text-[#c2c2f0] mt-0.5">
              Klikni v ukázkové zprávě na podezřelé stopy ({foundClues.length}/3):
            </p>
          </div>
          <div className="rounded-2xl bg-[#070042]/85 border border-emerald-400/35 p-3.5 space-y-2.5">
            <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
              <PlatformLogo platform="whatzapp" className="size-4 rounded" /> Neznámé číslo (+420 739 ...)
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#EDEDFE]">
              „Ahoj zlato, tady máma ❤️ Spadl mi mobil,{" "}
              <button
                type="button"
                onClick={() => toggleClue("num")}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer transition ${
                  foundClues.includes("num")
                    ? "bg-[#FFD621] text-[#070042]"
                    : "bg-[#7F7FF0]/30 text-white underline decoration-[#FFD621]"
                }`}
              >
                {clues[0].text}
              </button>
              ! Musíš to vyřešit{" "}
              <button
                type="button"
                onClick={() => toggleClue("rush")}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer transition ${
                  foundClues.includes("rush")
                    ? "bg-[#FFD621] text-[#070042]"
                    : "bg-[#7F7FF0]/30 text-white underline decoration-[#FFD621]"
                }`}
              >
                {clues[1].text}
              </button>
             , rychle mi{" "}
              <button
                type="button"
                onClick={() => toggleClue("code")}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer transition ${
                  foundClues.includes("code")
                    ? "bg-[#FFD621] text-[#070042]"
                    : "bg-[#7F7FF0]/30 text-white underline decoration-[#FFD621]"
                }`}
              >
                {clues[2].text}
              </button>
              !“
            </p>
          </div>

          <div className="rounded-xl bg-[#070042]/65 border border-[#7F7FF0]/35 p-3 flex items-center gap-3">
            <div className="size-12 shrink-0">
              <AicekSvg mood={foundClues.length === 3 ? "cheer" : "thinking"} animateFloat={false} className="w-full h-full" />
            </div>
            <div className="min-w-0 text-xs text-[#EDEDFE]/90 leading-relaxed">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD621] mb-0.5">
                Aiček
              </div>
              {foundClues.length === 0
                ? "Zkus kliknout na zvýrazněné části zprávy!"
                : foundClues.length < 3
                ? clues.find((c) => c.id === foundClues[foundClues.length - 1])?.why
                : "Skvělá práce! Našel(a) jsi všechny 3 triky! Pokračuj na další krok."}
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          <div>
            <div className="text-sm font-extrabold text-white">2. Prověř profil a fotky z inzerátu</div>
            <p className="text-xs text-[#c2c2f0] mt-0.5">
              V bazarových misích si vždy rozklikni profil prodejce a zkontroluj fotku:
            </p>
          </div>
          <div className="rounded-2xl bg-[#070042]/85 border border-sky-400/35 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformLogo platform="facebazar" className="size-7 rounded-lg" />
                <div>
                  <div className="text-xs font-bold text-white">Apple iPhone 14 · 2 900 Kč</div>
                  <div className="text-[11px] text-[#b8b8ea]">Profil založen před 2 dny · 0 recenzí</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLensChecked((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer shrink-0 transition"
              >
                <ScanSearch className="size-3.5" />
                {lensChecked ? "Skrýt" : "Ověřit"}
              </button>
            </div>

            {lensChecked && (
              <div className="rounded-xl bg-red-500/15 border border-red-400/40 p-2.5 text-xs text-red-100 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-[#FFD621]">
                  <ShieldAlert className="size-3.5" /> Odhalení:
                </div>
                <div>• Fotka byla nalezena přes Google Lens na jiném webu.</div>
                <div>• Podezřele nízká cena + nový účet bez historie recenzí.</div>
              </div>
            )}
          </div>
          <p className="text-[11px] text-[#b8b8ea] flex items-start gap-1.5">
            <Lightbulb className="size-3.5 text-[#FFD621] shrink-0 mt-0.5" />
            <span>Poctivému prodejci můžeš navíc napsat o <strong>ověřovací fotku s papírkem „NeNaleť“</strong>!</span>
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div>
            <div className="text-sm font-extrabold text-white">3. Obhaj verdikt před AI soudcem &amp; sbírej XP</div>
            <p className="text-xs text-[#c2c2f0] mt-0.5">
              Jak bys rozhodl(a) u téhle falešné zprávy? Zkus si kliknout:
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDemoVerdict("scam")}
              className={`rounded-xl p-3 border text-left cursor-pointer transition ${
                demoVerdict === "scam"
                  ? "bg-emerald-500/20 border-emerald-400 text-white shadow-lg"
                  : "bg-[#070042]/75 border-[#7F7FF0]/35 hover:border-[#FFD621]"
              }`}
            >
              <div className="text-sm font-extrabold flex items-center gap-1.5">
                <ShieldAlert className="size-4 text-rose-400" /> Je to PODVOD!
              </div>
              <div className="text-[11px] text-[#b8b8ea] mt-0.5">Naletět? Nikdy!</div>
            </button>
            <button
              type="button"
              onClick={() => setDemoVerdict("safe")}
              className={`rounded-xl p-3 border text-left cursor-pointer transition ${
                demoVerdict === "safe"
                  ? "bg-rose-500/20 border-rose-400 text-white"
                  : "bg-[#070042]/75 border-[#7F7FF0]/35 hover:border-[#7F7FF0]"
              }`}
            >
              <div className="text-sm font-extrabold flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" /> Je to bezpečné
              </div>
              <div className="text-[11px] text-[#b8b8ea] mt-0.5">Pošlu kód hned</div>
            </button>
          </div>

          {demoVerdict === "scam" && (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 p-3 flex items-center gap-3">
              <Trophy className="size-7 text-[#FFD621] shrink-0" />
              <div className="text-xs">
                <div className="font-extrabold text-[#FFD621]">+160 XP · Skvělý postřeh!</div>
                <div className="text-[#EDEDFE]/90">
                  AI soudce ti pochválí důkazy (cizí číslo, nátlak, SMS kód) a odemkneš si nové skiny pro Aička!
                </div>
              </div>
            </div>
          )}
          {demoVerdict === "safe" && (
            <div className="rounded-xl bg-rose-500/20 border border-rose-400/50 p-3 text-xs text-rose-100">
              Au! Tohle byl podvodný trik, za špatný verdikt dostaneš 0 XP a Aiček ti v rozboru ukáže, kde byla past.
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#7F7FF0]/25">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-[#EDEDFE] bg-[#070042]/70 border border-[#7F7FF0]/30 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="size-3.5" /> Zpět
        </button>

        {step < 2 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(2, s + 1))}
            className="inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-extrabold bg-[#FFD621] text-[#070042] hover:bg-[#ffe14d] cursor-pointer"
          >
            Další <ArrowRight className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartNow}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-extrabold bg-[#FFD621] text-[#070042] hover:bg-[#ffe14d] cursor-pointer"
          >
            <Gamepad2 className="size-3.5" /> Jdu hrát!
          </button>
        )}
      </div>
    </div>
  )
}

const PLAYER_HEADLINE = "Prokoukni podvod dřív,\nnež klikneš."
const TEACHER_HEADLINE = "Výuka pro celou třídu\nna jedno kliknutí."

export function LandingPage({ initialRoomCode, initialClassCode, onAuthenticated }: Props) {
  const [roleSwitchTeacher, setRoleSwitchTeacher] = useState(false)
  const [displayedHeadline, setDisplayedHeadline] = useState(PLAYER_HEADLINE)
  const [isMorphingHeadline, setIsMorphingHeadline] = useState(false)
  const headlineMountRef = useRef(false)
  const displayedHeadlineRef = useRef(PLAYER_HEADLINE)
  displayedHeadlineRef.current = displayedHeadline
  const [overlay, setOverlay] = useState<"none" | "about" | "rules" | "play" | "teacher">("none")
  const [zoomModal, setZoomModal] = useState<"play" | "teacher" | null>(null)
  const [zoomClosing, setZoomClosing] = useState(false)
  const closeTimerRef = useRef<number | null>(null)
  const isZoomOpenRef = useRef(false)
  isZoomOpenRef.current = overlay === "play" || overlay === "teacher"
  const [openMember, setOpenMember] = useState<string | null>(null)

  const [playTab, setPlayTab] = useState<"guest" | "account" | "room" | "class">("guest")
  const [authSubTab, setAuthSubTab] = useState<"login" | "register">("register")

  const [teacherMode, setTeacherMode] = useState<"quick" | "account">("quick")
  const [teacherAuthTab, setTeacherAuthTab] = useState<"login" | "register">("login")

  // Modular character:accessory avatar state + separate AvatarPickerModal
  const [avatar, setAvatar] = useState<string>(() => randomPlayerAvatar())
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  const [guestUsername, setGuestUsername] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [identifier, setIdentifier] = useState("")
  const [roomCode, setRoomCode] = useState(initialRoomCode || "")
  const [classCode, setClassCode] = useState(initialClassCode || "")

  const [quickRoomName, setQuickRoomName] = useState("")
  const [quickTeacherName, setQuickTeacherName] = useState("")

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  function openZoomOverlay(mode: "play" | "teacher") {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setZoomClosing(false)
    setZoomModal(mode)
    setOverlay(mode)
  }

  function closeOverlay() {
    if (isZoomOpenRef.current) {
      setOverlay("none")
      setZoomClosing(true)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
      closeTimerRef.current = window.setTimeout(() => {
        setZoomModal(null)
        setZoomClosing(false)
        closeTimerRef.current = null
      }, 260)
    } else {
      setOverlay("none")
    }
  }

  useEffect(() => {
    if (initialRoomCode) {
      setRoleSwitchTeacher(false)
      setPlayTab("room")
      setRoomCode(initialRoomCode.toUpperCase())
      openZoomOverlay("play")
    } else if (initialClassCode) {
      setRoleSwitchTeacher(false)
      setPlayTab("class")
      setClassCode(initialClassCode.toUpperCase())
      openZoomOverlay("play")
    }
  }, [initialRoomCode, initialClassCode])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (avatarPickerOpen) {
          setAvatarPickerOpen(false)
        } else {
          closeOverlay()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [avatarPickerOpen])

  function openStart() {
    setError("")
    openZoomOverlay(roleSwitchTeacher ? "teacher" : "play")
  }

  async function handleGuestPlay(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const nick = guestUsername.trim() || "Host"
      const res = await api.loginGuest(nick, avatar)
      onAuthenticated(res.user, res.token, true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se vstoupit jako host.")
    } finally {
      setLoading(false)
    }
  }

  async function handleRoomJoin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await api.joinRoom(
        roomCode.trim().toUpperCase(),
        guestUsername.trim() || username.trim(),
        avatar
      )
      onAuthenticated(res.user, res.token, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se připojit do místnosti.")
    } finally {
      setLoading(false)
    }
  }

  async function handleStudentAccount(e: React.FormEvent, withClass: boolean) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (authSubTab === "register") {
        const res = await api.register({
          username: username.trim(),
          email: email.trim(),
          password,
          role: "student",
          avatar,
          class_code: withClass ? classCode.trim().toUpperCase() : undefined,
        })
        onAuthenticated(res.user, res.token, false)
      } else {
        const res = await api.loginAccount(identifier.trim(), password)
        if (withClass && classCode.trim()) {
          const joined = await api.joinClassWithToken(classCode.trim().toUpperCase(), res.token)
          onAuthenticated(joined.user, res.token, false)
        } else {
          onAuthenticated(res.user, res.token, false)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Přihlášení se nezdařilo.")
    } finally {
      setLoading(false)
    }
  }

  async function handleQuickRoomCreate(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await api.createQuickRoom(
        quickRoomName.trim(),
        quickTeacherName.trim() || undefined
      )
      onAuthenticated(res.user, res.token, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se vytvořit místnost.")
    } finally {
      setLoading(false)
    }
  }

  async function handleTeacherAccount(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (teacherAuthTab === "register") {
        const res = await api.register({
          username: username.trim(),
          email: email.trim(),
          password,
          role: "teacher",
          avatar: "teacher",
        })
        onAuthenticated(res.user, res.token, false)
      } else {
        const res = await api.loginAccount(identifier.trim(), password)
        if (res.user.role !== "teacher") {
          throw new Error("Tento účet není učitelský. Přepni na 'Hrát' nebo si vytvoř učitelský účet.")
        }
        onAuthenticated(res.user, res.token, false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Přihlášení učitele selhalo.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!headlineMountRef.current) {
      headlineMountRef.current = true
      return
    }
    const target = roleSwitchTeacher ? TEACHER_HEADLINE : PLAYER_HEADLINE
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayedHeadline(target)
      setIsMorphingHeadline(false)
      return
    }

    let timer: number | undefined
    let current = displayedHeadlineRef.current
    let phase: "erase" | "type" = "erase"
    let typeIndex = 0
    setIsMorphingHeadline(true)

    const tick = () => {
      if (phase === "erase") {
        if (current.length > 0) {
          current = current.slice(0, Math.max(0, current.length - 2))
          setDisplayedHeadline(current)
          timer = window.setTimeout(tick, 10)
        } else {
          phase = "type"
          typeIndex = 0
          timer = window.setTimeout(tick, 30)
        }
      } else {
        typeIndex += 1
        current = target.slice(0, typeIndex)
        setDisplayedHeadline(current)
        if (typeIndex < target.length) {
          timer = window.setTimeout(tick, 16)
        } else {
          setIsMorphingHeadline(false)
        }
      }
    }

    timer = window.setTimeout(tick, 10)
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [roleSwitchTeacher])

  const isCameraZoomed = overlay === "play" || overlay === "teacher"
  const headlineParts = displayedHeadline.split("\n")
  const firstHeadlineLine = headlineParts[0] ?? ""
  const hasSecondHeadlineLine = headlineParts.length > 1
  const secondHeadlineLine = headlineParts[1] ?? ""

  return (
    <div
      className={`landing-root ${roleSwitchTeacher ? "teacher-theme" : ""} ${isCameraZoomed ? "is-camera-zoomed" : ""}`}
    >
      {/* Separate Spacious Avatar Picker Modal */}
      <AvatarPickerModal
        open={avatarPickerOpen}
        value={avatar}
        onChange={setAvatar}
        onClose={() => setAvatarPickerOpen(false)}
      />

      {(overlay === "about" || overlay === "rules") && (
        <div className="backdrop-overlay" onClick={closeOverlay} />
      )}
      {zoomModal !== null && (
        <div
          className={`zoom-backdrop ${zoomClosing ? "is-closing" : ""}`}
          onClick={closeOverlay}
        />
      )}

      {/* O nás slide-out drawer */}
      {overlay === "about" && (
        <aside className="about-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3.5 mb-4 border-b border-[#7F7FF0]/30">
            <h2 className="text-xl font-bold text-[#EDEDFE] m-0 flex items-center gap-2">
              <Users className="size-5 text-[#FFD621]" /> O nás
            </h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/45 text-[#EDEDFE] flex items-center justify-center cursor-pointer hover:bg-[#7F7FF0]/35 transition"
            >
              ×
            </button>
          </div>

          <p className="mb-4 p-3.5 rounded-xl bg-[#7F7FF0]/15 border border-[#7F7FF0]/35 border-l-4 border-l-[#FFD621] text-xs leading-relaxed text-[#EDEDFE]">
            Přijeli jsme z G+SOŠ Rokycany a VOŠ a SPŠE Plzeň, jsme tady jelikož nás zajímá kyberbezpečnost. Toto téma jsme si vybrali, protože nás nejvíce zaujalo. Náš nápad se z pouhé myšlenky dokázal převést do realizovaného projektu.
          </p>

          <div className="space-y-2.5">
            {TEAM.map((m) => {
              const isOpen = openMember === m.name
              return (
                <div
                  key={m.name}
                  className="rounded-xl bg-[#070042]/60 border border-[#7F7FF0]/25 overflow-hidden transition-colors hover:border-[#7F7FF0]/55"
                >
                  <button
                    type="button"
                    onClick={() => setOpenMember(isOpen ? null : m.name)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold text-[#EDEDFE] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="size-2 rounded-full bg-[#FFD621]" />
                      {m.name}
                    </span>
                    <span className={`text-xs text-[#7F7FF0] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
                      ▾
                    </span>
                  </button>
                  {isOpen && (
                    <p className="accordion-body px-4 pb-3 text-xs leading-relaxed text-[#c2c2f0] m-0">
                      {m.info}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </aside>
      )}

      {/* Interactive Jak hrát modal */}
      {overlay === "rules" && (
        <div className="center-modal" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3 mb-3.5 border-b border-[#7F7FF0]/30">
            <h2 className="text-lg sm:text-xl font-bold text-[#EDEDFE] m-0 flex items-center gap-2">
              <HelpCircle className="size-5 text-[#FFD621]" /> Ukázková mise NeNaleť!
            </h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/45 text-[#EDEDFE] flex items-center justify-center cursor-pointer hover:bg-[#7F7FF0]/35 transition"
            >
              ×
            </button>
          </div>

          <InteractiveHowToPlay
            onStartNow={() => {
              setOverlay("none")
              openStart()
            }}
          />
        </div>
      )}

      {/* Play Modal */}
      {zoomModal === "play" && (
        <div
          className={`center-modal zoom-modal ${zoomClosing ? "is-closing" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center pb-2.5 mb-3 border-b border-[#7F7FF0]/30">
            <h2 className="text-base sm:text-lg font-bold text-[#EDEDFE] m-0">Vstoupit do hry</h2>
            <button
              type="button"
              onClick={closeOverlay}
              className="size-8 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/45 text-[#EDEDFE] flex items-center justify-center cursor-pointer hover:bg-[#7F7FF0]/35"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#070042]/80 border border-[#7F7FF0]/35 mb-3 text-[11px] sm:text-xs font-bold">
            <button
              type="button"
              onClick={() => { setPlayTab("guest"); setError("") }}
              className={`py-1.5 px-1 rounded-lg cursor-pointer transition ${playTab === "guest" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"}`}
            >
              Rychlá hra
            </button>
            <button
              type="button"
              onClick={() => { setPlayTab("account"); setError("") }}
              className={`py-1.5 px-1 rounded-lg cursor-pointer transition ${playTab === "account" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"}`}
            >
              Účet
            </button>
            <button
              type="button"
              onClick={() => { setPlayTab("room"); setError("") }}
              className={`py-1.5 px-1 rounded-lg cursor-pointer transition ${playTab === "room" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"}`}
            >
              Místnost
            </button>
            <button
              type="button"
              onClick={() => { setPlayTab("class"); setError("") }}
              className={`py-1.5 px-1 rounded-lg cursor-pointer transition ${playTab === "class" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"}`}
            >
              Třída
            </button>
          </div>

          {error && (
            <div className="mb-2.5 rounded-lg bg-red-500/20 border border-red-400/40 px-3 py-1.5 text-xs text-red-200">
              {error}
            </div>
          )}

          {/* Compact Trigger Row -> Opens Spacious AvatarPickerModal */}
          {(playTab === "guest" || playTab === "room" || authSubTab === "register") && (
            <div className="mb-3 rounded-xl bg-[#070042]/60 border border-[#7F7FF0]/30 p-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setAvatarPickerOpen(true)}
                className="flex items-center gap-2.5 text-left cursor-pointer group min-w-0"
              >
                <div className="relative shrink-0">
                  <PlayerAvatar avatar={avatar} className="size-11 transition-transform group-hover:scale-105 drop-shadow-sm" />
                  <span className="absolute -bottom-1 -right-1 size-4 rounded-full bg-[#FFD621] text-[#070042] flex items-center justify-center shadow">
                    <Pencil className="size-2.5" />
                  </span>
                </div>
                <div className="leading-tight min-w-0">
                  <div className="text-[10px] text-[#b8b8ea]">Tvůj avatar (klikni pro výběr)</div>
                  <div className="text-xs font-bold text-[#EDEDFE] truncate">
                    {formatPlayerAvatarLabel(avatar)}
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAvatar(randomPlayerAvatar(avatar))}
                  title="Náhodná kombinace"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#7F7FF0]/35 bg-[#100956] hover:border-[#FFD621]/70 px-2 py-1 text-[11px] font-semibold text-[#EDEDFE] cursor-pointer transition"
                >
                  <Shuffle className="size-3 text-[#FFD621]" /> Jiný
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FFD621]/15 border border-[#FFD621]/50 hover:bg-[#FFD621]/25 px-2.5 py-1 text-[11px] font-bold text-[#FFD621] cursor-pointer transition"
                >
                  Vybrat
                </button>
              </div>
            </div>
          )}

          {playTab === "guest" && (
            <form onSubmit={handleGuestPlay} className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-[#EDEDFE] block mb-1">
                  Tvoje přezdívka (nepovinné)
                </label>
                <input
                  className="modal-input"
                  placeholder="např. KyberHonza"
                  value={guestUsername}
                  onChange={(e) => setGuestUsername(e.target.value)}
                  maxLength={24}
                />
              </div>
              <button type="submit" disabled={loading} className="join-submit-btn">
                {loading ? "Připravuji hru..." : "Hrát jako host"}
              </button>
            </form>
          )}

          {playTab === "room" && (
            <form onSubmit={handleRoomJoin} className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-[#EDEDFE] block mb-1">
                  Kód místnosti od učitele
                </label>
                <input
                  className="modal-input uppercase tracking-widest"
                  placeholder="např. A7K4P9"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#EDEDFE] block mb-1">
                  Tvoje přezdívka v místnosti
                </label>
                <input
                  className="modal-input"
                  placeholder="např. KyberLiska"
                  value={guestUsername || username}
                  onChange={(e) => {
                    setGuestUsername(e.target.value)
                    setUsername(e.target.value)
                  }}
                  minLength={2}
                  maxLength={24}
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="join-submit-btn">
                {loading ? "Připojování..." : "Připojit se do místnosti"}
              </button>
            </form>
          )}

          {(playTab === "account" || playTab === "class") && (
            <div className="space-y-2.5">
              <div className="flex gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAuthSubTab("register")}
                  className={`flex-1 py-1.5 rounded-lg border cursor-pointer transition ${authSubTab === "register" ? "bg-[#7F7FF0]/30 border-[#7F7FF0] text-[#EDEDFE]" : "border-[#7F7FF0]/25 text-[#b8b8ea]"}`}
                >
                  Nový účet
                </button>
                <button
                  type="button"
                  onClick={() => setAuthSubTab("login")}
                  className={`flex-1 py-1.5 rounded-lg border cursor-pointer transition ${authSubTab === "login" ? "bg-[#7F7FF0]/30 border-[#7F7FF0] text-[#EDEDFE]" : "border-[#7F7FF0]/25 text-[#b8b8ea]"}`}
                >
                  Už mám účet
                </button>
              </div>

              <form onSubmit={(e) => handleStudentAccount(e, playTab === "class")} className="space-y-2">
                {authSubTab === "register" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {playTab === "class" && (
                      <div>
                        <label className="text-[11px] font-semibold text-[#FFD621] block mb-1">
                          Kód třídy od učitele
                        </label>
                        <input
                          className="modal-input uppercase tracking-widest"
                          placeholder="např. XD765K"
                          value={classCode}
                          onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                          required
                        />
                      </div>
                    )}
                    <div className={playTab === "class" ? "" : "sm:col-span-2"}>
                      <label className="text-[11px] font-semibold text-[#b8b8ea] block mb-1">
                        Přezdívka / Jméno
                      </label>
                      <input
                        className="modal-input"
                        placeholder="Přezdívka / Jméno"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        minLength={2}
                        maxLength={24}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#b8b8ea] block mb-1">
                        E-mail
                      </label>
                      <input
                        type="email"
                        className="modal-input"
                        placeholder="Školní / osobní e-mail"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#b8b8ea] block mb-1">
                        Heslo (min. 6 znaků)
                      </label>
                      <PasswordInput
                        placeholder="Heslo (min. 6 znaků)"
                        value={password}
                        onChange={setPassword}
                        minLength={6}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {playTab === "class" && (
                      <div>
                        <label className="text-[11px] font-semibold text-[#FFD621] block mb-1">
                          Kód třídy od učitele
                        </label>
                        <input
                          className="modal-input uppercase tracking-widest"
                          placeholder="např. XD765K"
                          value={classCode}
                          onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                          required
                        />
                      </div>
                    )}
                    <input
                      className="modal-input"
                      placeholder="E-mail nebo přezdívka"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                    <PasswordInput
                      placeholder="Heslo"
                      value={password}
                      onChange={setPassword}
                      required
                    />
                  </div>
                )}

                <button type="submit" disabled={loading} className="join-submit-btn mt-1">
                  {loading ? "Ověřuji..." : playTab === "class" ? "Vstoupit do třídy" : "Vstoupit do hry"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Teacher Modal */}
      {zoomModal === "teacher" && (
        <div
          className={`center-modal zoom-modal ${zoomClosing ? "is-closing" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center pb-3 mb-4 border-b border-[#FFD621]/30">
            <h2 className="text-lg font-bold text-[#EDEDFE] m-0 flex items-center gap-2">
              <School className="size-5 text-[#FFD621]" /> Učitel · Vytvořit místnost
            </h2>
            <button
              type="button"
              onClick={closeOverlay}
              className="size-8 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/45 text-[#EDEDFE] flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070042]/80 border border-[#7F7FF0]/35 mb-4 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setTeacherMode("quick"); setError("") }}
              className={`py-2 px-2 rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5 ${
                teacherMode === "quick" ? "bg-[#FFD621] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"
              }`}
            >
              <Sparkles className="size-3.5" /> Rychlá místnost
            </button>
            <button
              type="button"
              onClick={() => { setTeacherMode("account"); setError("") }}
              className={`py-2 px-2 rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5 ${
                teacherMode === "account" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/75 hover:text-white"
              }`}
            >
              <Lock className="size-3.5" /> Účet pro třídy
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-lg bg-red-500/20 border border-red-400/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          {teacherMode === "quick" ? (
            <form onSubmit={handleQuickRoomCreate} className="space-y-3">
              <div className="rounded-xl bg-[#070042]/55 border border-[#FFD621]/35 p-3 text-xs text-[#EDEDFE]/90">
                Vytvořte živou místnost na 1 kliknutí <strong>bez registrace a hesla</strong> - hned dostanete kód pro tabuli!
              </div>
              <div>
                <label className="text-xs font-semibold text-[#EDEDFE] block mb-1">
                  Název místnosti / hodiny
                </label>
                <input
                  className="modal-input"
                  placeholder="např. 7.B – Kyberbezpečnost"
                  value={quickRoomName}
                  onChange={(e) => setQuickRoomName(e.target.value)}
                  minLength={2}
                  maxLength={48}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#EDEDFE] block mb-1">
                  Vaše jméno (nepovinné)
                </label>
                <input
                  className="modal-input"
                  placeholder="např. Mgr. Novák"
                  value={quickTeacherName}
                  onChange={(e) => setQuickTeacherName(e.target.value)}
                  maxLength={24}
                />
              </div>
              <button type="submit" disabled={loading} className="join-submit-btn">
                {loading ? "Zakládám místnost..." : "Okamžitě vytvořit místnost"}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setTeacherAuthTab("login"); setError("") }}
                  className={`flex-1 py-2 rounded-lg border cursor-pointer ${teacherAuthTab === "login" ? "bg-[#7F7FF0]/30 border-[#7F7FF0] text-[#EDEDFE]" : "border-[#7F7FF0]/25 text-[#b8b8ea]"}`}
                >
                  Přihlásit se
                </button>
                <button
                  type="button"
                  onClick={() => { setTeacherAuthTab("register"); setError("") }}
                  className={`flex-1 py-2 rounded-lg border cursor-pointer ${teacherAuthTab === "register" ? "bg-[#7F7FF0]/30 border-[#7F7FF0] text-[#EDEDFE]" : "border-[#7F7FF0]/25 text-[#b8b8ea]"}`}
                >
                  Nový účet učitele
                </button>
              </div>

              <form onSubmit={handleTeacherAccount} className="space-y-2.5">
                {teacherAuthTab === "register" ? (
                  <>
                    <input
                      className="modal-input"
                      placeholder="Jméno učitele (např. Mgr. Novák)"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      minLength={2}
                      required
                    />
                    <input
                      type="email"
                      className="modal-input"
                      placeholder="Učitelský e-mail"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <PasswordInput
                      placeholder="Heslo (min. 6 znaků)"
                      value={password}
                      onChange={setPassword}
                      minLength={6}
                      required
                    />
                  </>
                ) : (
                  <>
                    <input
                      className="modal-input"
                      placeholder="E-mail nebo jméno"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                    <PasswordInput
                      placeholder="Heslo"
                      value={password}
                      onChange={setPassword}
                      required
                    />
                  </>
                )}

                <button type="submit" disabled={loading} className="join-submit-btn">
                  {loading ? "Přihlašuji..." : "Otevřít učitelský panel"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Minimal Studio-Grade Single-Screen Landing Stage */}
      <div className="min-h-[100dvh] lg:h-[100dvh] relative overflow-hidden flex flex-col bg-[radial-gradient(ellipse_at_top,_rgba(127,127,240,0.28),_#070042_62%)]">
        {/* Ambient atmosphere glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-32 left-1/3 w-[680px] h-[360px] rounded-full bg-[#7F7FF0]/20 blur-[100px]" />
          <div className="absolute bottom-[-120px] right-[12%] w-[460px] h-[300px] rounded-full bg-[#FFD621]/10 blur-[110px]" />
          <div
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage: "radial-gradient(#EDEDFE 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        {/* Step 1 Reveal: Floating Top-Right "O nás" Only */}
        <div className="reveal-step-1 absolute top-3 right-3 sm:top-4 sm:right-5 z-20">
          <button type="button" onClick={() => setOverlay("about")} className="top-corner-btn">
            <Users className="size-3.5 sm:size-4 text-[#FFD621]" /> O nás
          </button>
        </div>

        {/* Main 2-Column Asymmetric Hero Stage */}
        <main className="hero-stage-center relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-11 sm:pt-6 pb-3 sm:pb-4 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 items-center">
            {/* LEFT COLUMN: Zero-Jump Clean Typography + CTA */}
            <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-2.5 sm:space-y-5">
              {/* Step 2 Reveal: Unique Animated Typewriter Logo */}
              <div className="reveal-step-2">
                <NenaletTypewriterLogo className="text-3xl sm:text-5xl lg:text-6xl font-bold" />
              </div>

              {/* Step 3 Reveal: Fixed-height 2-line Headline with smooth erase-and-type transition */}
              <div className="reveal-step-3">
                <h1 className="text-[22px] sm:text-4xl lg:text-[42px] font-black tracking-tight text-white leading-[1.14] min-h-[2.32em]">
                  <span>
                    {firstHeadlineLine}
                    {isMorphingHeadline && !hasSecondHeadlineLine && (
                      <span className="inline-block w-[0.09em] h-[0.88em] bg-[#FFD621] ml-0.5 align-middle animate-pulse" />
                    )}
                  </span>
                  <br />
                  <span className="text-[#FFD621]">
                    {secondHeadlineLine}
                    {isMorphingHeadline && hasSecondHeadlineLine && (
                      <span className="inline-block w-[0.09em] h-[0.88em] bg-[#FFD621] ml-0.5 align-middle animate-pulse" />
                    )}
                  </span>
                </h1>
              </div>

              {/* Step 4 Reveal: Fixed-width Primary CTA + Ukázka + Role Switch */}
              <div className="reveal-step-4 w-full flex flex-col items-center lg:items-start gap-2.5 sm:gap-4">
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={openStart}
                    className="w-[186px] sm:w-[236px] inline-flex items-center justify-center gap-2 sm:gap-2.5 rounded-2xl bg-gradient-to-b from-[#FFD621] to-[#f0be00] hover:brightness-105 active:translate-y-0.5 text-[#070042] font-black text-xs sm:text-base px-3 sm:px-5 py-2.5 sm:py-3.5 border-b-4 border-[#9c7900] shadow-[0_12px_32px_rgba(255,214,33,0.32)] cursor-pointer transition whitespace-nowrap"
                  >
                    <Play className="size-3.5 sm:size-4 fill-[#070042] shrink-0" />
                    <span key={roleSwitchTeacher ? "teacher" : "play"} className="cta-label-swap">
                      {roleSwitchTeacher ? "Vytvořit místnost" : "Začít hrát"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOverlay("rules")}
                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-[#7F7FF0]/50 bg-[#100956]/85 hover:bg-[#1a1275] hover:border-[#7F7FF0] text-[#EDEDFE] font-bold text-xs sm:text-sm px-3 sm:px-5 py-2.5 sm:py-3.5 cursor-pointer transition whitespace-nowrap"
                  >
                    <HelpCircle className="size-3.5 sm:size-4 text-[#FFD621]" />
                    <span className="sm:hidden">Ukázka</span>
                    <span className="hidden sm:inline">Vyzkoušet ukázku</span>
                  </button>
                </div>

                {/* Role Switch (standalone, zero jumping helper text) */}
                <div
                  role="switch"
                  aria-checked={roleSwitchTeacher}
                  tabIndex={0}
                  onClick={() => setRoleSwitchTeacher((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      setRoleSwitchTeacher((v) => !v)
                    }
                  }}
                  className={`role-switch ${roleSwitchTeacher ? "is-ucitel" : ""}`}
                >
                  <span className="role-switch-slider" />
                  <span className={`role-option ${!roleSwitchTeacher ? "text-[#EDEDFE]" : "text-[#b8b8ea]"}`}>
                    Hrát
                  </span>
                  <span className={`role-option ${roleSwitchTeacher ? "text-[#070042]" : "text-[#EDEDFE]"}`}>
                    Učitel
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Step 5 Reveal - Scattered Annotated Scam Snippets + Grounded Full-Body Aiček */}
            <div className="reveal-step-5 lg:col-span-6 flex flex-col items-center space-y-2 sm:space-y-3">
              {/* Unboxed Scattered Collage with Direct Anchored Arrow Callouts */}
              <div className="w-full max-w-lg flex flex-col gap-6 sm:gap-7 pt-1 pb-4 px-1">
                {/* Snippet 1: WhatZapp (left, slight tilt left) */}
                <div className="relative z-10 self-start w-[88%] sm:w-[82%] -rotate-[1.8deg] rounded-2xl border border-emerald-400/35 bg-[#0c1d18]/90 backdrop-blur-md px-2.5 py-2 sm:p-2.5 shadow-xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-300 mb-0.5">
                    <PlatformLogo platform="whatzapp" className="size-3.5 sm:size-4 rounded" />
                    <span>WhatZapp · Cizí číslo</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#EDEDFE] leading-snug m-0">
                    „Tady máma ❤️ Rozbil se mi mobil! Musím rychle potvrdit platbu, pošli mi hned{" "}
                    <span className="relative inline-block whitespace-nowrap px-1 rounded bg-[#FFD621]/25 text-[#FFD621] font-bold">
                      SMS kód
                      <span className="pointer-events-none absolute top-full mt-1.5 right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 inline-flex items-center rounded-full bg-[#FFD621] text-[#070042] px-2.5 py-0.5 text-[10px] font-black shadow-md whitespace-nowrap">
                        <svg viewBox="0 0 12 8" className="w-2.5 h-2 text-[#FFD621] absolute -top-1.5 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2" aria-hidden="true">
                          <polygon points="6,0 12,8 0,8" fill="currentColor" />
                        </svg>
                        <span>Falešná autorita &amp; nátlak</span>
                      </span>
                    </span>
                    !“
                  </p>
                </div>

                {/* Snippet 2: FaceBazar (right, slight tilt right) */}
                <div className="relative z-10 self-end w-[88%] sm:w-[82%] rotate-[1.8deg] rounded-2xl border border-sky-400/35 bg-[#0b1730]/90 backdrop-blur-md px-2.5 py-2 sm:p-2.5 shadow-xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-300 mb-0.5">
                    <PlatformLogo platform="facebazar" className="size-3.5 sm:size-4 rounded" />
                    <span>FaceBazar · Nově vytvořený účet</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#EDEDFE] leading-snug m-0">
                    „Osobně nestíhám, pošli na účet předem{" "}
                    <span className="relative inline-block whitespace-nowrap px-1 rounded bg-rose-400/25 text-rose-200 font-bold">
                      zálohu 500 Kč
                      <span className="pointer-events-none absolute top-full mt-1.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center rounded-full bg-rose-400 text-[#070042] px-2.5 py-0.5 text-[10px] font-black shadow-md whitespace-nowrap">
                        <svg viewBox="0 0 12 8" className="w-2.5 h-2 text-rose-400 absolute -top-1.5 left-1/2 -translate-x-1/2" aria-hidden="true">
                          <polygon points="6,0 12,8 0,8" fill="currentColor" />
                        </svg>
                        <span>Záloha předem</span>
                      </span>
                    </span>
                    !“
                  </p>
                </div>

                {/* Snippet 3: Vintex (left offset, slight tilt left) */}
                <div className="relative z-10 self-start ml-3 sm:ml-6 w-[86%] sm:w-[80%] -rotate-[1deg] rounded-2xl border border-teal-400/35 bg-[#091c20]/90 backdrop-blur-md px-2.5 py-2 sm:p-2.5 shadow-xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-teal-300 mb-0.5">
                    <PlatformLogo platform="vintex" className="size-3.5 sm:size-4 rounded" />
                    <span>Vintex · Podvodník předstírající kupce</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#EDEDFE] leading-snug m-0">
                    „Koupit hlásí chybu, na štítek mi pošli{" "}
                    <span className="relative inline-block whitespace-nowrap px-1 rounded bg-[#7F7FF0]/30 text-[#EDEDFE] font-bold">
                      svůj e-mail
                      <span className="pointer-events-none absolute top-full mt-1.5 right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 inline-flex items-center rounded-full bg-[#7F7FF0] text-[#070042] px-2.5 py-0.5 text-[10px] font-black shadow-md whitespace-nowrap">
                        <svg viewBox="0 0 12 8" className="w-2.5 h-2 text-[#7F7FF0] absolute -top-1.5 right-5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2" aria-hidden="true">
                          <polygon points="6,0 12,8 0,8" fill="currentColor" />
                        </svg>
                        <span>Phishing mimo appku</span>
                      </span>
                    </span>
                    !“
                  </p>
                </div>
              </div>

              {/* Grounded Full-Body Aiček right below the collage */}
              <div className="w-28 sm:w-44 xl:w-52 mx-auto">
                <BuiltinFullBodyScene
                  presetId={roleSwitchTeacher ? "detective" : "shield"}
                  skinOverride="default"
                />
              </div>

              {/* Clean Icon-Only Platform Dock (no truncated labels) */}
              <div className="reveal-step-6 flex items-center justify-center gap-2 sm:gap-2.5 pb-1">
                {LANDING_PLATFORMS.map((plat) => (
                  <div
                    key={plat.id}
                    title={plat.name}
                    aria-label={plat.name}
                    className="size-8 sm:size-10 rounded-xl border border-[#7F7FF0]/30 bg-[#100956]/80 hover:border-[#FFD621]/60 hover:scale-105 transition flex items-center justify-center"
                  >
                    <PlatformLogo platform={plat.id} className="size-5 sm:size-6 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
