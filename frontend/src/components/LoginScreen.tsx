import { useState } from "react"
import { ShieldAlert, Sparkles, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { api, type UserProfile } from "@/lib/api"

const AVATARS = ["🦊", "🐺", "🐱", "🐼", "🤖", "🦁", "🐉", "🦉"]

interface Props {
  onLogin: (user: UserProfile) => void
}

export function LoginScreen({ onLogin }: Props) {
  const [username, setUsername] = useState("")
  const [pin, setPin] = useState("")
  const [avatar, setAvatar] = useState("🦊")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await api.login(username, pin, avatar)
      onLogin(res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se přihlásit.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/60 via-background to-background">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center size-14 rounded-2xl bg-primary/20 border border-primary/40 text-primary mb-2">
            <ShieldAlert className="size-8" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
            NeNaleť!
          </h1>
          <p className="text-sm text-muted-foreground">
            Interaktivní chat s manipulátorem. Odhal podvody dřív, než tě dostanou, sbírej XP a leveluj!
          </p>
        </div>

        <Card className="border-primary/20 shadow-xl shadow-indigo-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="size-5 text-primary" />
              Vstup do hry
            </CardTitle>
            <CardDescription>
              Zadej přezdívku a tajný 4místný PIN. Pokud tu jsi poprvé, profil se rovnou vytvoří!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Vyber si avatara
                </label>
                <div className="grid grid-cols-8 gap-1.5">
                  {AVATARS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAvatar(a)}
                      className={`h-10 rounded-lg text-xl flex items-center justify-center transition-all cursor-pointer border ${
                        avatar === a
                          ? "bg-primary/25 border-primary scale-105"
                          : "bg-secondary/50 border-transparent hover:bg-secondary"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Přezdívka
                </label>
                <Input
                  placeholder="např. KyberLiska07"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={2}
                  maxLength={24}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Lock className="size-3" /> 4místný PIN
                </label>
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="např. 1234"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  minLength={4}
                  maxLength={8}
                  required
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Připojování..." : "Spustit misi"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
