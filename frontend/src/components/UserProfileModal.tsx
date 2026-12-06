import { useEffect, useState } from "react"
import {
  Check,
  CloudUpload,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AvatarBuilder,
  formatPlayerAvatarLabel,
  PlayerAvatar,
} from "@/components/PlayerAvatar"
import { api, type UserProfile } from "@/lib/api"

interface Props {
  open: boolean
  user: UserProfile
  token: string | null
  isGuest: boolean
  onClose: () => void
  onUpdated: (user: UserProfile) => void
  onLogout: () => void
}

export function UserProfileModal({
  open,
  user,
  token,
  isGuest,
  onClose,
  onUpdated,
  onLogout,
}: Props) {
  const [username, setUsername] = useState(user.username)
  const [avatar, setAvatar] = useState(user.avatar)
  const [avatarEditorOpen, setAvatarEditorOpen] = useState(false)

  // Account settings (already registered)
  const [email, setEmail] = useState(user.email ?? "")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPasswords, setShowPasswords] = useState(false)

  // Cross-device guest upgrade state
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [upgradeEmail, setUpgradeEmail] = useState("")
  const [upgradePassword, setUpgradePassword] = useState("")
  const [upgradeConfirm, setUpgradeConfirm] = useState("")
  const [upgrading, setUpgrading] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [savedNotice, setSavedNotice] = useState("")

  useEffect(() => {
    if (open) {
      setUsername(user.username)
      setAvatar(user.avatar)
      setAvatarEditorOpen(false)
      setEmail(user.email ?? "")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setUpgradeOpen(false)
      setUpgradeEmail("")
      setUpgradePassword("")
      setUpgradeConfirm("")
      setError("")
      setSavedNotice("")
    }
  }, [open, user])

  if (!open) return null

  const isRegistered = Boolean(user.email)
  const canUpgradeGuest = !isRegistered && user.role !== "teacher"

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSavedNotice("")

    const cleanName = username.trim()
    if (cleanName.length < 2 || cleanName.length > 24) {
      setError("Přezdívka musí mít 2 až 24 znaků.")
      return
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        setError("Nové heslo musí mít alespoň 6 znaků.")
        return
      }
      if (newPassword !== confirmPassword) {
        setError("Nová hesla se neshodují.")
        return
      }
      if (!currentPassword) {
        setError("Pro změnu hesla zadej své současné heslo.")
        return
      }
    }

    setSaving(true)
    try {
      const payload: {
        username?: string
        avatar?: string
        email?: string
        current_password?: string
        new_password?: string
      } = {
        username: cleanName,
        avatar,
      }
      if (isRegistered) {
        payload.email = email.trim()
        if (newPassword) {
          payload.current_password = currentPassword
          payload.new_password = newPassword
        }
      }

      const res = await api.updateProfile(token, payload)
      onUpdated(res.user)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setAvatarEditorOpen(false)
      setSavedNotice("Změny uloženy!")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se uložit profil.")
    } finally {
      setSaving(false)
    }
  }

  async function handleUpgradeGuest(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSavedNotice("")

    const cleanName = username.trim()
    if (cleanName.length < 2 || cleanName.length > 24) {
      setError("Přezdívka musí mít 2 až 24 znaků.")
      return
    }
    if (upgradePassword.length < 6) {
      setError("Heslo musí mít alespoň 6 znaků.")
      return
    }
    if (upgradePassword !== upgradeConfirm) {
      setError("Hesla se neshodují.")
      return
    }

    setUpgrading(true)
    try {
      const res = await api.upgradeGuest(token, {
        username: cleanName,
        avatar,
        email: upgradeEmail.trim(),
        password: upgradePassword,
      })
      onUpdated(res.user)
      setUpgradeOpen(false)
      setUpgradePassword("")
      setUpgradeConfirm("")
      setSavedNotice("Účet vytvořen! Tvůj postup i XP jsou nyní uložené napříč zařízeními.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se vytvořit účet.")
    } finally {
      setUpgrading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-[#7F7FF0]/55 bg-[#100956] text-[#EDEDFE] shadow-2xl p-4 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with clickable avatar trigger */}
        <div className="flex items-start justify-between gap-3 border-b border-[#7F7FF0]/25 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setAvatarEditorOpen((v) => !v)}
              title="Klikni pro změnu ikony a doplňku"
              className="relative group shrink-0 cursor-pointer rounded-2xl focus:outline-none"
            >
              <PlayerAvatar
                avatar={avatar}
                className="size-14 transition-transform group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#FFD621] rounded-2xl"
              />
              <span className="absolute -bottom-1 -right-1 size-6 rounded-full bg-[#FFD621] text-[#070042] border-2 border-[#100956] flex items-center justify-center shadow">
                <Pencil className="size-3" />
              </span>
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {user.username}
              </h2>
              <button
                type="button"
                onClick={() => setAvatarEditorOpen((v) => !v)}
                className="text-[11px] text-[#FFD621] hover:underline cursor-pointer block"
              >
                {formatPlayerAvatarLabel(avatar)} · klikni na ikonu pro změnu
              </button>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#b8b8ea] mt-1">
                <span className="px-2 py-0.5 rounded-full bg-[#7F7FF0]/25 text-[#EDEDFE] font-bold">
                  {user.role === "teacher" ? "Učitel" : `Lv.${user.level} · ${user.rank_title}`}
                </span>
                {user.class_name && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 font-semibold">
                    Třída: {user.class_name}
                  </span>
                )}
                {user.room_name && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 font-semibold">
                    Místnost: {user.room_name}
                  </span>
                )}
                {!user.class_name && !user.room_name && isGuest && (
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                    Rychlá hra (Host)
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full bg-[#070042]/80 border border-[#7F7FF0]/40 text-[#EDEDFE] hover:bg-[#7F7FF0]/30 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Zavřít profil"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Avatar Builder (only opened when clicking the avatar!) */}
        {avatarEditorOpen && (
          <div className="rounded-xl bg-[#070042]/65 border border-[#FFD621]/40 p-3">
            <AvatarBuilder
              value={avatar}
              onChange={setAvatar}
              onDone={() => setAvatarEditorOpen(false)}
            />
          </div>
        )}

        {/* Stats strip */}
        {user.role !== "teacher" && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#070042]/75 border border-[#7F7FF0]/25 p-2.5">
              <div className="text-sm sm:text-base font-extrabold text-[#FFD621]">{user.xp} XP</div>
              <div className="text-[10px] text-[#b8b8ea]">Celkem zkušeností</div>
            </div>
            <div className="rounded-xl bg-[#070042]/75 border border-[#7F7FF0]/25 p-2.5">
              <div className="text-sm sm:text-base font-extrabold text-emerald-300 flex items-center justify-center gap-1">
                <Trophy className="size-3.5" /> {user.runs_won}/{user.runs_total}
              </div>
              <div className="text-[10px] text-[#b8b8ea]">Úspěšné mise</div>
            </div>
            <div className="rounded-xl bg-[#070042]/75 border border-[#7F7FF0]/25 p-2.5">
              <div className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1">
                <Flame className="size-3.5" /> {user.streak}
              </div>
              <div className="text-[10px] text-[#b8b8ea]">Nejlepší: {user.best_streak}</div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-500/20 border border-red-400/40 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}
        {savedNotice && (
          <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/45 px-3 py-2 text-xs text-emerald-200 flex items-center gap-1.5 font-semibold">
            <Check className="size-4" /> {savedNotice}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3.5">
          {/* Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#EDEDFE] flex items-center gap-1.5">
              <UserIcon className="size-3.5 text-[#7F7FF0]" /> Přezdívka / Jméno
            </label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={2}
              maxLength={24}
              required
              className="bg-[#070042]/80 border-[#7F7FF0]/45 text-white"
            />
          </div>

          {/* Registered Account Settings */}
          {isRegistered && (
            <div className="space-y-3 rounded-xl border border-[#7F7FF0]/30 bg-[#070042]/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#FFD621] flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" /> Nastavení účtu
                </span>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="text-[11px] text-[#b8b8ea] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                  {showPasswords ? "Skrýt hesla" : "Zobrazit hesla"}
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#b8b8ea] flex items-center gap-1">
                  <Mail className="size-3" /> E-mail
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-[#100956] border-[#7F7FF0]/40 text-white h-9 text-xs"
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-[#7F7FF0]/20">
                <div className="text-[11px] font-semibold text-[#b8b8ea] flex items-center gap-1">
                  <KeyRound className="size-3" /> Změna hesla (nepovinné)
                </div>
                <Input
                  type={showPasswords ? "text" : "password"}
                  placeholder="Současné heslo"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="bg-[#100956] border-[#7F7FF0]/40 text-white h-9 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Nové heslo (min. 6 znaků)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-[#100956] border-[#7F7FF0]/40 text-white h-9 text-xs"
                  />
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Potvrdit nové heslo"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-[#100956] border-[#7F7FF0]/40 text-white h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Save profile row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onClose()
                onLogout()
              }}
              className="border-red-400/40 bg-red-500/10 text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="size-3.5" /> Odhlásit se
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Zavřít
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold"
              >
                {saving ? "Ukládám..." : "Uložit změny"}
              </Button>
            </div>
          </div>
        </form>

        {/* Cross-device Guest Upgrade Card */}
        {canUpgradeGuest && (
          <div className="rounded-xl border border-[#FFD621]/45 bg-[#070042]/65 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-[#FFD621] flex items-center gap-1.5">
                  <CloudUpload className="size-4" /> Uložit postup napříč zařízeními
                </div>
                <p className="text-[11px] text-[#b8b8ea] leading-snug">
                  Teď hraješ jako host. Přidej si e-mail a heslo a o své {user.xp} XP nepřijdeš ani na mobilu či jiném počítači.
                </p>
              </div>
              {!upgradeOpen && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setUpgradeOpen(true)}
                  className="shrink-0 bg-[#7F7FF0] hover:bg-[#9393f7] text-[#070042] font-extrabold text-xs"
                >
                  Vytvořit účet
                </Button>
              )}
            </div>

            {upgradeOpen && (
              <form onSubmit={handleUpgradeGuest} className="space-y-2 pt-2 border-t border-[#7F7FF0]/25">
                <Input
                  type="email"
                  placeholder="Školní nebo osobní e-mail"
                  value={upgradeEmail}
                  onChange={(e) => setUpgradeEmail(e.target.value)}
                  required
                  className="bg-[#100956] border-[#7F7FF0]/45 text-white h-9 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Heslo (min. 6 znaků)"
                    value={upgradePassword}
                    onChange={(e) => setUpgradePassword(e.target.value)}
                    minLength={6}
                    required
                    className="bg-[#100956] border-[#7F7FF0]/45 text-white h-9 text-xs"
                  />
                  <Input
                    type={showPasswords ? "text" : "password"}
                    placeholder="Potvrdit heslo"
                    value={upgradeConfirm}
                    onChange={(e) => setUpgradeConfirm(e.target.value)}
                    minLength={6}
                    required
                    className="bg-[#100956] border-[#7F7FF0]/45 text-white h-9 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setUpgradeOpen(false)}
                  >
                    Zrušit
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={upgrading}
                    className="bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold text-xs"
                  >
                    {upgrading ? "Ukládám účet..." : "Uložit účet a XP"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
