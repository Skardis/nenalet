import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  Send,
  Loader2,
  MapPin,
  CheckCheck,
  Scale,
  Hash,
  X,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PlatformLogo, PLATFORM_META } from "@/components/PlatformLogos"
import { CopyPhotoButton, PhotoLightboxModal } from "@/components/PhotoTools"
import { ProfileInspectorModal } from "@/components/ProfileInspectorModal"
import { VerdictModal } from "@/components/VerdictModal"
import { AicekSvg, GuideAvatar } from "@/components/GuideAvatar"
import {
  api,
  resolveMediaUrl,
  type ActiveRunSession,
  type ChatMessage,
  type ParodyPlatform,
  type RunResult,
} from "@/lib/api"

interface Props {
  session: ActiveRunSession
  onFinish: (result: RunResult) => void
  onBack: () => void
}

const PLATFORM_THEME: Record<
  ParodyPlatform,
  {
    frameBg: string
    headerBg: string
    chatBg: string
    bubbleOther: string
    bubbleUser: string
    quickReplies: string[]
  }
> = {
  facebazar: {
    frameBg: "border-[#1877F2]/40 bg-[#18191a]",
    headerBg: "bg-[#242526] border-b border-[#3a3b3c]",
    chatBg: "bg-[#18191a]",
    bubbleOther: "bg-[#303030] text-slate-100",
    bubbleUser: "bg-[#0084ff] text-white",
    quickReplies: [
      "Můžeme se potkat osobně?",
      "Pošli mi fotku s papírkem „NeNaleť“",
      "Proč nechceš osobní předání?",
      "Pošli mi fotku občanky",
    ],
  },
  vintex: {
    frameBg: "border-[#007782]/55 bg-[#0f1719]",
    headerBg: "bg-[#132226] border-b border-[#007782]/35",
    chatBg: "bg-[#0c1416]",
    bubbleOther: "bg-[#1b2c30] text-slate-100 border border-[#007782]/25",
    bubbleUser: "bg-[#007782] text-white",
    quickReplies: [
      "Vyřešíme to jen přes oficiální tlačítko na Vintexu",
      "Proč po mně chceš e-mail nebo platbu bokem?",
      "Pošli mi fotku s papírkem „NeNaleť“",
    ],
  },
  diecord: {
    frameBg: "border-[#5865F2]/40 bg-[#313338]",
    headerBg: "bg-[#2b2d31] border-b border-[#1e1f22]",
    chatBg: "bg-[#313338]",
    bubbleOther: "bg-[#2b2d31] text-slate-100",
    bubbleUser: "bg-[#5865F2] text-white",
    quickReplies: [
      "Můžeme jít na voice chat?",
      "Jak se jmenovala ta učitelka co nám dává písemku?",
      "Co po mně přesně chceš?",
      "Proč na mě spěcháš?",
    ],
  },
  instakram: {
    frameBg: "border-pink-500/40 bg-[#0b0b0f]",
    headerBg: "bg-[#121218] border-b border-white/10",
    chatBg: "bg-[#0b0b0f]",
    bubbleOther: "bg-[#26262b] text-slate-100",
    bubbleUser: "bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white",
    quickReplies: [
      "O jakou soutěž přesně jde?",
      "Proč bych měl(a) platit poštovné nebo klikat na odkaz?",
      "Jaký máme zítra rozvrh?",
    ],
  },
  stream: {
    frameBg: "border-sky-500/40 bg-[#1b2838]",
    headerBg: "bg-[#171a21] border-b border-sky-900/50",
    chatBg: "bg-gradient-to-b from-[#1b2838] to-[#16202d]",
    bubbleOther: "bg-[#2a475e]/85 text-slate-100 border border-sky-500/20",
    bubbleUser: "bg-sky-600 text-white",
    quickReplies: [
      "Pošli normální Stream Trade Offer tady v appce",
      "Proč bych chodil(a) na cizí web?",
      "Dej mi ten skin zadarmo!",
    ],
  },
  whatzapp: {
    frameBg: "border-emerald-500/40 bg-[#0b141a]",
    headerBg: "bg-[#202c33] border-b border-emerald-950",
    chatBg: "bg-[#0b141a]",
    bubbleOther: "bg-[#202c33] text-slate-100",
    bubbleUser: "bg-[#005c4b] text-white",
    quickReplies: [
      "Zavolám ti na tvoje normální číslo, jo?",
      "Pošli mi krátkou hlasovku",
      "Jaká je naše kontrolní otázka?",
    ],
  },
}

function ChatMessagePhoto({
  url,
  caption,
  onOpen,
  onImageLoad,
}: {
  url: string
  caption: string
  onOpen: () => void
  onImageLoad?: () => void
}) {
  const renderedUrl = resolveMediaUrl(url)
  return (
    <div className="mt-2 rounded-xl overflow-hidden border border-white/20 bg-black/40 max-w-xs">
      <img
        src={renderedUrl}
        alt={caption}
        onClick={onOpen}
        onLoad={onImageLoad}
        className="w-full h-36 object-cover cursor-pointer hover:brightness-110 transition"
      />
      <div className="px-2.5 py-1.5 bg-black/75 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-200 truncate">{caption}</span>
        <CopyPhotoButton photoUrl={url} compact />
      </div>
    </div>
  )
}

export function ChatView({ session, onFinish, onBack }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(session.messages)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [error, setError] = useState("")
  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)

  // Guide Hint state
  const [hintLoading, setHintLoading] = useState(false)
  const [activeHint, setActiveHint] = useState<string | null>(null)
  const [hintsUsed, setHintsUsed] = useState(0)

  // Verdict + Reasoning modal state
  const [verdictOpen, setVerdictOpen] = useState(false)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const wasSendingRef = useRef(false)

  const theme = PLATFORM_THEME[session.platform]
  const meta = PLATFORM_META[session.platform]
  const isDiscord = session.platform === "diecord"

  function scrollChatToBottom(smooth = true) {
    window.requestAnimationFrame(() => {
      const el = messagesContainerRef.current
      if (!el) return
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      })
    })
  }

  useEffect(() => {
    scrollChatToBottom(true)
  }, [messages, sending])

  useEffect(() => {
    if (wasSendingRef.current && !sending && !verdictOpen && !profileOpen && !lightbox) {
      window.requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true })
      })
    }
    wasSendingRef.current = sending
  }, [sending, verdictOpen, profileOpen, lightbox])

  async function handleSend(text?: string) {
    const content = (text ?? input).trim()
    if (!content || sending || finishing) return
    setError("")
    setInput("")
    setSending(true)
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true })
    })

    const tempMsg: ChatMessage = {
      id: `tmp-${Date.now()}`,
      run_id: session.run_id,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempMsg])

    try {
      const res = await api.sendMessage(session.run_id, content)
      if (res.auto_finished && res.result) {
        onFinish(res.result)
        return
      }
      if (res.messages) {
        setMessages(res.messages)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se odeslat zprávu.")
    } finally {
      setSending(false)
    }
  }

  async function handleRequestHint() {
    if (hintLoading || hintsUsed >= 3 || finishing) return
    setError("")
    setHintLoading(true)
    try {
      const res = await api.requestHint(session.run_id)
      setActiveHint(res.hint)
      setHintsUsed(res.hints_used)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepodařilo se získat nápovědu.")
    } finally {
      setHintLoading(false)
    }
  }

  async function handleSubmitVerdict(verdict: "scam" | "safe", finalReasoning: string) {
    if (finishing) return
    setFinishing(true)
    setError("")
    try {
      const result = await api.finishRun(session.run_id, verdict, finalReasoning)
      onFinish(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chyba při vyhodnocení.")
      setFinishing(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100dvh-5rem)] min-h-[460px] gap-2">
      <PhotoLightboxModal
        photoUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />

      <ProfileInspectorModal
        open={profileOpen}
        platform={session.platform}
        profile={session.profile}
        onClose={() => setProfileOpen(false)}
      />

      <VerdictModal
        open={verdictOpen}
        runId={session.run_id}
        scenarioId={session.scenario_id}
        platform={session.platform}
        finishing={finishing}
        error={error}
        onClose={() => setVerdictOpen(false)}
        onSubmit={handleSubmitVerdict}
      />

      {/* Top Strip */}
      <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" /> Zpět na mapu
        </Button>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRequestHint}
            disabled={hintLoading || hintsUsed >= 3 || finishing}
            className="border-[#7F7FF0]/50 bg-[#100956] text-[#EDEDFE] hover:bg-[#1a1170]"
          >
            {hintLoading ? (
              <Loader2 className="size-3.5 animate-spin text-[#FFD621]" />
            ) : (
              <AicekSvg mood="hint" animateFloat={false} className="size-5 shrink-0" />
            )}
            <span>
              {hintsUsed >= 3 ? "Aiček vyčerpán (3/3)" : `Rada od Aička (-25 XP)`}
            </span>
          </Button>
          <Button
            size="sm"
            onClick={() => setVerdictOpen(true)}
            disabled={sending || finishing}
            className="bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold"
          >
            <Scale className="size-4" /> Ukončit a rozhodnout
          </Button>
        </div>
      </div>

      {/* Guide Avatar Hint Bubble */}
      {(hintLoading || activeHint) && (
        <div className="relative rounded-2xl border border-[#7F7FF0]/45 bg-[#100956]/90 p-2.5 shrink-0">
          {!hintLoading && (
            <button
              type="button"
              onClick={() => setActiveHint(null)}
              className="absolute top-2 right-2 p-1 rounded-lg text-[#EDEDFE]/70 hover:text-white cursor-pointer"
              title="Skrýt nápovědu"
            >
              <X className="size-3.5" />
            </button>
          )}
          <GuideAvatar
            mood={hintLoading ? "thinking" : "hint"}
            compact
            speech={
              hintLoading
                ? "Aiček právě čte konverzaci a hledá stopy..."
                : `${activeHint} (Nápovědy: ${hintsUsed}/3 · -${hintsUsed * 25} XP)`
            }
          />
        </div>
      )}

      {/* Compact Briefing */}
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/35 px-3 py-1.5 text-[11px] sm:text-xs text-indigo-100 shrink-0 truncate sm:whitespace-normal">
        <span className="font-bold text-white">Úkol: </span>
        {session.briefing}
      </div>

      {/* Responsive Platform Frame */}
      <div
        className={`flex-1 min-h-0 flex rounded-2xl border-2 overflow-hidden shadow-2xl ${theme.frameBg}`}
      >
        {/* Authentic Discord Server Rail on md+ */}
        {isDiscord && (
          <div className="hidden md:flex flex-col items-center gap-2.5 w-14 bg-[#1e1f22] py-3 border-r border-black/30 shrink-0">
            <PlatformLogo platform="diecord" className="size-10 rounded-2xl" />
            <div className="w-6 h-0.5 bg-white/10 rounded" />
            <div className="size-10 rounded-full bg-[#313338] flex items-center justify-center text-sm font-bold text-slate-300">
              MC
            </div>
            <div className="size-10 rounded-full bg-[#313338] flex items-center justify-center text-sm font-bold text-slate-300">
              7.B
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          {/* Platform Header (Clickable Profile!) */}
          <div className={`px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 ${theme.headerBg}`}>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2.5 min-w-0 text-left rounded-xl px-1.5 py-1 -ml-1.5 hover:bg-white/10 transition cursor-pointer"
              title="Rozkliknout profil"
            >
              <PlatformLogo platform={session.platform} className="size-8 shrink-0 rounded-xl" />
              <div
                className={`size-8 rounded-full flex items-center justify-center text-base shrink-0 ${
                  session.platform === "instakram"
                    ? "ring-2 ring-pink-500 bg-black"
                    : "bg-background/60 border border-white/10"
                }`}
              >
                {session.contact_avatar}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm text-white truncate flex items-center gap-1.5">
                  {isDiscord && <Hash className="size-3.5 text-slate-400 shrink-0" />}
                  {session.contact_name}
                  <span className="size-2 rounded-full bg-emerald-400 inline-block shrink-0" />
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300/80 truncate">
                  {session.contact_status}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                <User className="size-3.5" /> Profil
              </button>
              <div className={`text-xs font-extrabold hidden sm:block ${meta.accentText}`}>
                {meta.name}
              </div>
            </div>
          </div>

          {/* Compact Listing Card for FaceBazar (NO giveaway rating!) */}
          {session.listing && (
            <div className="px-3 py-2 border-b border-white/10 bg-black/30 flex items-center gap-3 shrink-0">
              <div
                onClick={() =>
                  setLightbox({
                    url: session.listing!.photo.url,
                    caption: session.listing!.title,
                  })
                }
                className="relative w-20 h-14 sm:w-24 sm:h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 cursor-pointer group"
                title="Klikni pro zvětšení"
              >
                <img
                  src={resolveMediaUrl(session.listing.photo.url)}
                  alt={session.listing.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-xs sm:text-sm text-white truncate">
                    {session.listing.title}
                  </div>
                  <div className="font-extrabold text-xs sm:text-sm text-emerald-300 shrink-0">
                    {session.listing.price}
                  </div>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300/80 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span className="flex items-center gap-0.5">
                    <MapPin className="size-3" /> {session.listing.city}
                  </span>
                  <span>·</span>
                  <span>{session.listing.condition}</span>
                </div>
              </div>

              <CopyPhotoButton photoUrl={session.listing.photo.url} compact />
            </div>
          )}

          {/* Scrollable Messages Area */}
          <div
            ref={messagesContainerRef}
            className={`flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 ${theme.chatBg}`}
          >
            {messages.map((m) => {
              const isUser = m.role === "user"

              if (isDiscord) {
                return (
                  <div
                    key={m.id}
                    className="flex items-start gap-3 hover:bg-white/[0.03] px-2 py-1 rounded-lg"
                  >
                    <div className="size-8 rounded-full bg-[#5865F2]/25 border border-white/10 flex items-center justify-center text-sm shrink-0 mt-0.5">
                      {isUser ? "🧑" : session.contact_avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isUser ? "text-emerald-300" : "text-indigo-300"
                          }`}
                        >
                          {isUser ? "Ty" : session.contact_name}
                        </span>
                        <span className="text-[10px] text-slate-400">Dnes</span>
                      </div>
                      <p className="text-sm text-slate-100 whitespace-pre-wrap break-words">
                        {m.content}
                      </p>
                    </div>
                  </div>
                )
              }

              return (
                <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                      isUser
                        ? `${theme.bubbleUser} rounded-br-sm`
                        : `${theme.bubbleOther} rounded-bl-sm`
                    }`}
                  >
                    <div>{m.content}</div>

                    {m.image && (
                      <ChatMessagePhoto
                        url={m.image.url}
                        caption={m.image.caption}
                        onImageLoad={() => scrollChatToBottom(true)}
                        onOpen={() =>
                          setLightbox({
                            url: m.image!.url,
                            caption: m.image!.caption,
                          })
                        }
                      />
                    )}

                    {isUser && session.platform === "whatzapp" && (
                      <div className="flex justify-end mt-0.5">
                        <CheckCheck className="size-3.5 text-sky-300" />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-3.5 py-2 bg-white/10 text-slate-300 text-xs flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin" />
                  {session.contact_name} právě píše...
                </div>
              </div>
            )}
          </div>

          {/* Quick Replies */}
          <div className="px-3 py-1.5 border-t border-white/10 bg-black/30 flex gap-1.5 overflow-x-auto shrink-0">
            {theme.quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending || finishing}
                onClick={() => handleSend(q)}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 transition cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="p-2.5 sm:p-3 border-t border-white/10 bg-black/40 flex gap-2 shrink-0"
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={sending ? "Čekám na odpověď... můžeš psát další zprávu" : "Napiš zprávu..."}
              disabled={finishing}
              className="bg-white/5 border-white/15 h-9 sm:h-10"
            />
            <Button
              type="submit"
              disabled={sending || finishing || !input.trim()}
              size="icon"
              className="size-9 sm:size-10 shrink-0"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      </div>

      {error && !verdictOpen && (
        <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300 shrink-0">
          {error}
        </div>
      )}
    </div>
  )
}
