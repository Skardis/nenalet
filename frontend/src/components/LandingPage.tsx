import { useEffect, useRef, useState } from "react"
import { Eye, EyeOff, HelpCircle, Users, Sparkles, Lock, Gamepad2, School, Shuffle, ChevronDown } from "lucide-react"
import { NenaletLogo } from "@/components/NenaletBrand"
import { PLAYER_AVATAR_IDS, PLAYER_AVATAR_LABELS, PlayerAvatar } from "@/components/PlayerAvatar"
import { api, type UserProfile } from "@/lib/api"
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

export function LandingPage({ initialRoomCode, initialClassCode, onAuthenticated }: Props) {
  const [roleSwitchTeacher, setRoleSwitchTeacher] = useState(false)
  const [overlay, setOverlay] = useState<"none" | "about" | "rules" | "play" | "teacher">("none")
  const [zoomModal, setZoomModal] = useState<"play" | "teacher" | null>(null)
  const [zoomClosing, setZoomClosing] = useState(false)
  const closeTimerRef = useRef<number | null>(null)
  const isZoomOpenRef = useRef(false)
  isZoomOpenRef.current = overlay === "play" || overlay === "teacher"
  const [openMember, setOpenMember] = useState<string | null>(null)

  // Separated Play modal modes: guest (Rychlá hra) | account (Účet) | room (Místnost) | class (Třída)
  const [playTab, setPlayTab] = useState<"guest" | "account" | "room" | "class">("guest")
  const [authSubTab, setAuthSubTab] = useState<"login" | "register">("register")

  // Teacher modal modes: quick (Rychlá místnost bez registrace) | account (Účet pro třídy)
  const [teacherMode, setTeacherMode] = useState<"quick" | "account">("quick")
  const [teacherAuthTab, setTeacherAuthTab] = useState<"login" | "register">("login")

  // Dedicated form states
  const [avatar, setAvatar] = useState<string>(
    () => PLAYER_AVATAR_IDS[Math.floor(Math.random() * PLAYER_AVATAR_IDS.length)]
  )
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  const [guestUsername, setGuestUsername] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [identifier, setIdentifier] = useState("")
  const [roomCode, setRoomCode] = useState(initialRoomCode || "")
  const [classCode, setClassCode] = useState(initialClassCode || "")

  // Quick Teacher room states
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
      if (e.key === "Escape") closeOverlay()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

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
      const res = await api.joinRoom(roomCode.trim().toUpperCase(), guestUsername.trim() || username.trim(), avatar)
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

  const base = import.meta.env.BASE_URL

  const isCameraZoomed = overlay === "play" || overlay === "teacher"

  return (
    <div
      className={`landing-root ${roleSwitchTeacher ? "teacher-theme" : ""} ${isCameraZoomed ? "is-camera-zoomed" : ""}`}
    >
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

      {/* Jak hrát modal */}
      {overlay === "rules" && (
        <div className="center-modal" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3.5 mb-4 border-b border-[#7F7FF0]/30">
            <h2 className="text-xl font-bold text-[#EDEDFE] m-0 flex items-center gap-2">
              <HelpCircle className="size-5 text-[#FFD621]" /> Jak hrát
            </h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-[#7F7FF0]/20 border border-[#7F7FF0]/45 text-[#EDEDFE] flex items-center justify-center cursor-pointer hover:bg-[#7F7FF0]/35 transition"
            >
              ×
            </button>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-[#070042]/65 border border-[#7F7FF0]/30 p-3.5">
              <div className="font-bold text-sm text-[#FFD621] mb-1">1. Vyber si režim</div>
              <p className="text-xs text-[#EDEDFE]/90 m-0 leading-relaxed">
                Můžeš dát <strong>Rychlou hru</strong> bez registrace, uložit si postup na <strong>Účet</strong>, připojit se do živé <strong>třídní místnosti</strong> přes kód, nebo do <strong>Třídy</strong>.
              </p>
            </div>
            <div className="rounded-xl bg-[#070042]/65 border border-[#7F7FF0]/30 p-3.5">
              <div className="font-bold text-sm text-[#FFD621] mb-1">2. Prověřuj profily, fotky a chování</div>
              <p className="text-xs text-[#EDEDFE]/90 m-0 leading-relaxed">
                S pejskem Aičkem se naučíš ověřovat fotky přes Google Lens / TinEye. V chatu rozklikni profil druhé strany a zjisti, jestli jde o poctivého člověka, nebo manipulaci.
              </p>
            </div>
            <div className="rounded-xl bg-[#070042]/65 border border-[#7F7FF0]/30 p-3.5">
              <div className="font-bold text-sm text-[#FFD621] mb-1">3. Obhaj verdikt před AI soudcem</div>
              <p className="text-xs text-[#EDEDFE]/90 m-0 leading-relaxed">
                Za špatný verdikt je 0 XP! Když odpovíš správně, získáš tolik % z maximálních XP, jak dobře své rozhodnutí odůvodníš AI soudci.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Play Modal (4 Clean Modes: Rychlá hra | Účet | Místnost | Třída) */}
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

          {/* 4-mode selector */}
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

          {/* Compact SVG Avatar row (random by default, expandable picker on click) */}
          {(playTab === "guest" || playTab === "room" || authSubTab === "register") && (
            <div className="mb-3 rounded-xl bg-[#070042]/55 border border-[#7F7FF0]/30 p-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen((v) => !v)}
                  className="flex items-center gap-2.5 text-left cursor-pointer group min-w-0"
                >
                  <PlayerAvatar avatar={avatar} className="size-9 shrink-0 transition-transform group-hover:scale-105" />
                  <div className="leading-tight min-w-0">
                    <div className="text-[10px] text-[#b8b8ea]">Tvoje ikona</div>
                    <div className="text-xs font-bold text-[#EDEDFE] truncate">
                      {PLAYER_AVATAR_LABELS[avatar] || "Liška"}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const others = PLAYER_AVATAR_IDS.filter((id) => id !== avatar)
                      setAvatar(others[Math.floor(Math.random() * others.length)])
                    }}
                    title="Náhodná ikona"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#7F7FF0]/35 bg-[#100956] hover:border-[#FFD621]/70 px-2 py-1 text-[11px] font-semibold text-[#EDEDFE] cursor-pointer transition"
                  >
                    <Shuffle className="size-3 text-[#FFD621]" /> Jiná
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarPickerOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#7F7FF0]/35 bg-[#100956] hover:border-[#7F7FF0] px-2 py-1 text-[11px] font-semibold text-[#EDEDFE] cursor-pointer transition"
                  >
                    <span>Vybrat</span>
                    <ChevronDown className={`size-3 transition-transform ${avatarPickerOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>
              </div>

              {avatarPickerOpen && (
                <div className="grid grid-cols-5 gap-1.5 pt-1 border-t border-[#7F7FF0]/20">
                  {PLAYER_AVATAR_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setAvatar(id)
                        setAvatarPickerOpen(false)
                      }}
                      title={PLAYER_AVATAR_LABELS[id]}
                      className={`p-1 rounded-xl flex items-center justify-center cursor-pointer border transition ${
                        avatar === id
                          ? "bg-[#7F7FF0]/35 border-[#FFD621] scale-105 shadow"
                          : "bg-[#070042]/50 border-[#7F7FF0]/25 hover:border-[#7F7FF0]/60"
                      }`}
                    >
                      <PlayerAvatar avatar={id} className="size-7" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 1. Rychlá hra (odděleno od účtu!) */}
          {playTab === "guest" && (
            <form onSubmit={handleGuestPlay} className="space-y-2.5">
              <div className="rounded-xl bg-[#070042]/55 border border-[#7F7FF0]/30 p-2.5 text-xs text-[#EDEDFE]/85 flex items-center gap-2.5">
                <Gamepad2 className="size-5 text-[#FFD621] shrink-0" />
                <span>Hraj hned bez registrace a hesla — tvoje přezdívka i XP platí rovnou v živé AI hře.</span>
              </div>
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

          {/* 2. Živá místnost */}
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

          {/* 3 & 4. Účet nebo Třída */}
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

      {/* Teacher Modal: Quick Room WITHOUT registration OR Account for persistent classes */}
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
                Vytvořte živou místnost na 1 kliknutí <strong>bez registrace a hesla</strong> — hned dostanete kód pro tabuli!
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

      {/* Full-viewport Camera Stage */}
      <div className="landing-stage">
        <div className="hero-bg-layer">
          <img className="hero-bg-img" src={`${base}hero_hacker_4k.webp`} alt="Podvody na internetu" />
          <div className="hero-theme-layer is-player" aria-hidden="true" />
          <div className="hero-theme-layer is-teacher" aria-hidden="true" />
        </div>

        <div className="top-left-bar">
          <div className="top-logo-pill inline-flex items-center rounded-full bg-[#100956]/65 backdrop-blur-md px-2.5 py-1.5 sm:px-4 sm:py-2 shadow-lg">
            <NenaletLogo className="text-sm sm:text-xl" />
          </div>
        </div>

        <div className="top-right-bar flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setOverlay("about")} className="top-corner-btn">
            <Users className="size-3.5 sm:size-4 text-[#FFD621]" /> O nás
          </button>
          <button
            type="button"
            onClick={() => setOverlay("rules")}
            className="top-corner-btn rules-trigger-btn"
          >
            <HelpCircle className="size-3.5 sm:size-4 text-[#FFD621]" /> Jak hrát
          </button>
        </div>

        <div className="top-title-container flex flex-col items-center">
          <h1 className="hero-title">Manipulace a podvodné zprávy</h1>
          <p className="hero-subtitle">Interaktivní simulátor digitální bezpečnosti a kritického myšlení</p>
        </div>

        {/* Sleek Bottom Controls */}
        <div className="bottom-controls">
          <button type="button" onClick={openStart} className="start-btn">
            <span className="relative z-10">Začít</span>
          </button>

          <p className="status-hint">
            {roleSwitchTeacher
              ? "Režim Učitel: Vytvořte rychlou místnost bez registrace nebo spravujte třídy"
              : "Režim Hrát: Stiskněte Začít pro rychlou hru, místnost nebo třídu"}
          </p>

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
    </div>
  )
}
