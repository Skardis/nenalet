import { useEffect, useState } from "react"
import { NenaletLogo } from "@/components/NenaletBrand"
import { api, type UserProfile } from "@/lib/api"
import "@/landing.css"

const AVATARS = ["🦊", "🐺", "🐱", "🐼", "🤖", "🦁", "🐉", "🦉"]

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

export function LandingPage({ initialRoomCode, initialClassCode, onAuthenticated }: Props) {
  const [roleSwitchTeacher, setRoleSwitchTeacher] = useState(false)
  const [overlay, setOverlay] = useState<"none" | "about" | "rules" | "play" | "teacher">("none")
  const [openMember, setOpenMember] = useState<string | null>(null)

  // Play modal mode: individual | room | class
  const [playTab, setPlayTab] = useState<"individual" | "room" | "class">("individual")
  const [authSubTab, setAuthSubTab] = useState<"login" | "register">("register")
  const [teacherAuthTab, setTeacherAuthTab] = useState<"login" | "register">("login")

  // Form states
  const [avatar, setAvatar] = useState("🦊")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [identifier, setIdentifier] = useState("")
  const [roomCode, setRoomCode] = useState(initialRoomCode || "")
  const [classCode, setClassCode] = useState(initialClassCode || "")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (initialRoomCode) {
      setRoleSwitchTeacher(false)
      setPlayTab("room")
      setRoomCode(initialRoomCode.toUpperCase())
      setOverlay("play")
    } else if (initialClassCode) {
      setRoleSwitchTeacher(false)
      setPlayTab("class")
      setClassCode(initialClassCode.toUpperCase())
      setOverlay("play")
    }
  }, [initialRoomCode, initialClassCode])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlay("none")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function openStart() {
    setError("")
    setOverlay(roleSwitchTeacher ? "teacher" : "play")
  }

  async function handleGuestPlay() {
    setError("")
    const guestName = username.trim() || "Host"
    const guestUser: UserProfile = {
      id: `guest-${Date.now()}`,
      username: guestName,
      role: "student",
      avatar,
      xp: 0,
      level: 1,
      rank_title: "Nováček",
      xp_current_level: 0,
      xp_next_level: 150,
      streak: 0,
      best_streak: 0,
      runs_won: 0,
      runs_total: 0,
    }
    onAuthenticated(guestUser, null, true)
  }

  async function handleRoomJoin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await api.joinRoom(roomCode.trim().toUpperCase(), username.trim(), avatar)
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
          avatar: "🎓",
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

  return (
    <div className={`landing-root ${roleSwitchTeacher ? "teacher-theme" : ""}`}>
      {overlay !== "none" && (
        <div className="backdrop-overlay" onClick={() => setOverlay("none")} />
      )}

      {/* O nás slide-out drawer */}
      {overlay === "about" && (
        <aside className="about-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3.5 mb-4 border-b border-white/15">
            <h2 className="text-xl font-bold text-white m-0">O nás</h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center cursor-pointer hover:bg-white/20"
            >
              ×
            </button>
          </div>

          <p className="mb-4 p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/25 border-l-4 border-l-sky-400 text-xs leading-relaxed text-slate-200">
            Přijeli jsme z G+SOŠ Rokycany a VOŠ a SPŠE Plzeň, jsme tady jelikož nás zajímá kyberbezpečnost. Toto téma jsme si vybrali, protože nás nejvíce zaujalo. Náš nápad se z pouhé myšlenky dokázal převést do realizovaného projektu.
          </p>

          <div className="space-y-2.5">
            {TEAM.map((m) => {
              const isOpen = openMember === m.name
              return (
                <div
                  key={m.name}
                  className="rounded-lg bg-white/5 border border-white/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenMember(isOpen ? null : m.name)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm font-semibold text-white cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="size-1.5 rounded-full bg-sky-400" />
                      {m.name}
                    </span>
                    <span className="text-xs text-slate-400">{isOpen ? "▴" : "▾"}</span>
                  </button>
                  {isOpen && (
                    <p className="px-4 pb-3 text-xs leading-relaxed text-slate-300 m-0">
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
          <div className="flex justify-between items-center pb-3.5 mb-4 border-b border-white/15">
            <h2 className="text-xl font-bold text-white m-0">Jak hrát</h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center cursor-pointer hover:bg-white/20"
            >
              ×
            </button>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <div className="font-bold text-sm text-sky-300 mb-1">1. Vyber si režim</div>
              <p className="text-xs text-slate-300 m-0 leading-relaxed">
                Můžeš hrát <strong>individuálně</strong> (jako host nebo s účtem), připojit se do živé <strong>Kahoot místnosti</strong> přes kód, nebo do dlouhodobé <strong>třídy</strong>.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <div className="font-bold text-sm text-sky-300 mb-1">2. Prověřuj fotky a komunikuj</div>
              <p className="text-xs text-slate-300 m-0 leading-relaxed">
                V kurzu Reverse Image Search se naučíš zkopírovat fotku do Google Lens / TinEye. V chatu pak musíš zjistit, jestli je protistrana poctivá, nebo manipuluje.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <div className="font-bold text-sm text-sky-300 mb-1">3. Obhaj svůj verdikt před AI soudcem</div>
              <p className="text-xs text-slate-300 m-0 leading-relaxed">
                Nestačí jen tipnout! Na konci napíšeš, proč si myslíš, že šlo o podvod nebo legit zprávu, a AI soudce tvé uvažování ohodnotí.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Play Modal (3 Modes) */}
      {overlay === "play" && (
        <div className="center-modal" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3 mb-4 border-b border-white/15">
            <h2 className="text-lg font-bold text-white m-0">Vstoupit do hry</h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>

          {/* 3-mode selector */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10 mb-4 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setPlayTab("individual"); setError("") }}
              className={`py-2 rounded-lg cursor-pointer transition ${playTab === "individual" ? "bg-sky-600 text-white" : "text-slate-300 hover:text-white"}`}
            >
              Hrát sám
            </button>
            <button
              type="button"
              onClick={() => { setPlayTab("room"); setError("") }}
              className={`py-2 rounded-lg cursor-pointer transition ${playTab === "room" ? "bg-sky-600 text-white" : "text-slate-300 hover:text-white"}`}
            >
              Místnost
            </button>
            <button
              type="button"
              onClick={() => { setPlayTab("class"); setError("") }}
              className={`py-2 rounded-lg cursor-pointer transition ${playTab === "class" ? "bg-sky-600 text-white" : "text-slate-300 hover:text-white"}`}
            >
              Třída
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-lg bg-red-500/20 border border-red-400/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          {/* Avatar picker */}
          <div className="mb-3">
            <div className="text-[11px] font-semibold text-sky-200 mb-1.5">Vyber si avatara</div>
            <div className="grid grid-cols-8 gap-1">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={`h-9 rounded-lg text-lg flex items-center justify-center cursor-pointer border ${
                    avatar === a ? "bg-sky-500/30 border-sky-400" : "bg-white/5 border-transparent"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {playTab === "room" && (
            <form onSubmit={handleRoomJoin} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-sky-200 block mb-1">Kód místnosti (Kahoot styl)</label>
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
                <label className="text-xs font-semibold text-sky-200 block mb-1">Tvoje přezdívka</label>
                <input
                  className="modal-input"
                  placeholder="např. KyberLiska"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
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

          {(playTab === "individual" || playTab === "class") && (
            <div className="space-y-3">
              {playTab === "individual" && (
                <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-200">Rychlá hra bez registrace (ukládá se jen v tomto prohlížeči)</div>
                  <div className="flex gap-2">
                    <input
                      className="modal-input !py-2 !text-xs flex-1"
                      placeholder="Přezdívka (nepovinné)"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleGuestPlay}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Hrát jako host
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-2 text-xs font-bold pt-1">
                <button
                  type="button"
                  onClick={() => setAuthSubTab("register")}
                  className={`flex-1 py-1.5 rounded-lg border cursor-pointer ${authSubTab === "register" ? "bg-sky-500/25 border-sky-400 text-white" : "border-white/15 text-slate-300"}`}
                >
                  Nový účet
                </button>
                <button
                  type="button"
                  onClick={() => setAuthSubTab("login")}
                  className={`flex-1 py-1.5 rounded-lg border cursor-pointer ${authSubTab === "login" ? "bg-sky-500/25 border-sky-400 text-white" : "border-white/15 text-slate-300"}`}
                >
                  Už mám účet
                </button>
              </div>

              <form onSubmit={(e) => handleStudentAccount(e, playTab === "class")} className="space-y-2.5">
                {playTab === "class" && (
                  <div>
                    <label className="text-xs font-semibold text-sky-200 block mb-1">Kód třídy od učitele</label>
                    <input
                      className="modal-input uppercase tracking-widest"
                      placeholder="např. TRIDA7B"
                      value={classCode}
                      onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                      required
                    />
                  </div>
                )}

                {authSubTab === "register" ? (
                  <>
                    <input
                      className="modal-input"
                      placeholder="Přezdívka / Jméno"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      minLength={2}
                      maxLength={24}
                      required
                    />
                    <input
                      type="email"
                      className="modal-input"
                      placeholder="Školní nebo osobní e-mail"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <input
                      type="password"
                      className="modal-input"
                      placeholder="Heslo (min. 6 znaků)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </>
                ) : (
                  <>
                    <input
                      className="modal-input"
                      placeholder="E-mail nebo přezdívka"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                    <input
                      type="password"
                      className="modal-input"
                      placeholder="Heslo"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </>
                )}

                <button type="submit" disabled={loading} className="join-submit-btn">
                  {loading ? "Ověřuji..." : playTab === "class" ? "Vstoupit do třídy" : "Vstoupit do hry"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Teacher Modal */}
      {overlay === "teacher" && (
        <div className="center-modal" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center pb-3 mb-4 border-b border-white/15">
            <h2 className="text-lg font-bold text-white m-0">Učitel · Vytvořit místnost / třídu</h2>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="size-8 rounded-full bg-white/10 border border-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>

          <div className="flex gap-2 text-xs font-bold mb-4">
            <button
              type="button"
              onClick={() => { setTeacherAuthTab("login"); setError("") }}
              className={`flex-1 py-2 rounded-lg border cursor-pointer ${teacherAuthTab === "login" ? "bg-rose-600/30 border-rose-400 text-white" : "border-white/15 text-slate-300"}`}
            >
              Přihlásit se
            </button>
            <button
              type="button"
              onClick={() => { setTeacherAuthTab("register"); setError("") }}
              className={`flex-1 py-2 rounded-lg border cursor-pointer ${teacherAuthTab === "register" ? "bg-rose-600/30 border-rose-400 text-white" : "border-white/15 text-slate-300"}`}
            >
              Nový učitelský účet
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-lg bg-red-500/20 border border-red-400/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleTeacherAccount} className="space-y-3">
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
                <input
                  type="password"
                  className="modal-input"
                  placeholder="Heslo (min. 6 znaků)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                <input
                  type="password"
                  className="modal-input"
                  placeholder="Heslo"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

      {/* Hero Banner */}
      <div className="hero-banner">
        <div className="top-left-bar">
          <button type="button" onClick={() => setOverlay("about")} className="top-corner-btn">
            O nás
          </button>
        </div>

        <div className="top-right-bar">
          <button
            type="button"
            onClick={() => setOverlay("rules")}
            className="top-corner-btn rules-trigger-btn"
          >
            <span>? Jak hrát</span>
          </button>
        </div>

        <div className="top-title-container flex flex-col items-center">
          <NenaletLogo className="h-14 sm:h-20 w-auto text-white drop-shadow-[0_4px_18px_rgba(102,184,255,0.45)] mb-1" />
          <h1 className="hero-title">Manipulace a podvodné zprávy</h1>
          <p className="hero-subtitle">Interaktivní simulátor digitální bezpečnosti a kritického myšlení</p>
        </div>

        <img src={`${base}podvody-na-internetu.jpg`} alt="Podvody na internetu" />
      </div>

      {/* Bottom Controls */}
      <div className="bottom-controls">
        <button type="button" onClick={openStart} className="start-btn">
          Začít
        </button>

        <p className="status-hint">
          {roleSwitchTeacher
            ? "Režim Vytvořit místnost: Založte Kahoot místnost nebo dlouhodobou třídu"
            : "Režim Hrát: Stiskněte Začít pro vstup do hry, místnosti nebo třídy"}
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
          <span className={`role-option ${!roleSwitchTeacher ? "text-white" : "text-sky-300"}`}>
            Hrát
          </span>
          <span className={`role-option ${roleSwitchTeacher ? "text-white" : "text-rose-200"}`}>
            Učitel
          </span>
        </div>
      </div>
    </div>
  )
}
