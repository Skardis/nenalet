import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  Send,
  ShieldAlert,
  ShieldCheck,
  Info,
  Loader2,
  Search,
  MapPin,
  Star,
  CheckCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { PlatformLogo, PLATFORM_META } from "@/components/PlatformLogos"
import { PhotoVerifierModal } from "@/components/PhotoVerifierModal"
import {
  api,
  resolveMediaUrl,
  type ActiveRunSession,
  type ChatMessage,
  type ParodyPlatform,
  type PhotoAttachment,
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
      "Pošli mi prosím fotku s mým jménem na papírku",
      "Můžeme se potkat osobně?",
      "Proč je ta cena tak nízká?",
      "Pošli mi radši fotku občanky, ať ti věřím",
    ],
  },
  diecord: {
    frameBg: "border-[#5865F2]/40 bg-[#313338]",
    headerBg: "bg-[#2b2d31] border-b border-[#1e1f22]",
    chatBg: "bg-[#313338]",
    bubbleOther: "bg-[#2b2d31] text-slate-100 border border-slate-700/50",
    bubbleUser: "bg-[#5865F2] text-white",
    quickReplies: [
      "Můžeme jít na chvilku na voice chat?",
      "Jak se jmenovala ta učitelka co nám dává písemku?",
      "Počkej, co po mně přesně chceš?",
      "Proč na mě tak spěcháš?",
    ],
  },
  stream: {
    frameBg: "border-sky-500/40 bg-[#1b2838]",
    headerBg: "bg-[#171a21] border-b border-sky-900/50",
    chatBg: "bg-gradient-to-b from-[#1b2838] to-[#16202d]",
    bubbleOther: "bg-[#2a475e]/80 text-slate-100 border border-sky-500/20",
    bubbleUser: "bg-sky-600 text-white",
    quickReplies: [
      "Pošli mi normální Stream Trade Offer tady v appce",
      "Ukaž ještě fotku toho skinu",
      "Proč bych měl(a) chodit na cizí web?",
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
      "Jaká je naše tajná rodinná věc / ze třídy?",
      "Proč to musíme řešit hned teď?",
    ],
  },
  vintex: {
    frameBg: "border-teal-500/40 bg-[#0f172a]",
    headerBg: "bg-[#132030] border-b border-teal-900/60",
    chatBg: "bg-[#0f172a]",
    bubbleOther: "bg-slate-800 text-slate-100 border border-slate-700",
    bubbleUser: "bg-teal-600 text-white",
    quickReplies: [
      "Zaplať prosím normálně přes tlačítko Koupit tady v aplikaci",
      "Proč mi posíláš externí odkaz?",
      "Můžu ti poslat fotku s papírkem",
      "Jak to chceš přesně poslat?",
    ],
  },
}

export function ChatView({ session, onFinish, onBack }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(session.messages)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [error, setError] = useState("")
  const [inspectPhoto, setInspectPhoto] = useState<PhotoAttachment | null>(null)
  const [askingForPhoto, setAskingForPhoto] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const theme = PLATFORM_THEME[session.platform]
  const meta = PLATFORM_META[session.platform]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, sending])

  async function handleSend(text?: string) {
    const content = (text ?? input).trim()
    if (!content || sending || finishing) return
    setError("")
    setInput("")
    const lower = content.toLowerCase()
    setAskingForPhoto(
      ["fotk", "vyfoť", "vyfot", "papírek", "lístek", "ukaž"].some((k) => lower.includes(k))
    )
    setSending(true)

    const tempMsg: ChatMessage = {
      id: Date.now(),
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
      setAskingForPhoto(false)
    }
  }

  async function handleVerdict(verdict: "scam" | "safe") {
    if (sending || finishing) return
    setFinishing(true)
    setError("")
    try {
      const result = await api.finishRun(session.run_id, verdict)
      onFinish(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chyba při vyhodnocení.")
      setFinishing(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-5.5rem)] gap-2.5">
      <PhotoVerifierModal photo={inspectPhoto} onClose={() => setInspectPhoto(null)} />

      {/* Top Navigation & Platform Tag */}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" /> Zpět na mapu
        </Button>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={meta.pillClass}>
            {meta.name} · {meta.tagline}
          </Badge>
          <Badge variant="warning" className="text-xs">
            až +{session.base_xp + 25} XP
          </Badge>
        </div>
      </div>

      {/* Mission Briefing */}
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/35 px-3.5 py-2 text-xs text-indigo-100 flex items-start gap-2.5">
        <Info className="size-4 shrink-0 text-indigo-400 mt-0.5" />
        <div>
          <span className="font-bold text-white">Úkol: </span>
          {session.briefing}
        </div>
      </div>

      {/* Parody Platform App Container */}
      <div
        className={`flex-1 flex flex-col rounded-2xl border-2 overflow-hidden shadow-2xl ${theme.frameBg}`}
      >
        {/* Parody Platform Header */}
        <div className={`px-4 py-2.5 flex items-center justify-between gap-3 ${theme.headerBg}`}>
          <div className="flex items-center gap-3 min-w-0">
            <PlatformLogo platform={session.platform} className="size-9 shrink-0 rounded-xl shadow" />
            <div className="size-9 rounded-full bg-background/60 border border-white/10 flex items-center justify-center text-lg shrink-0">
              {session.contact_avatar}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-white truncate flex items-center gap-2">
                {session.contact_name}
                <span className="size-2 rounded-full bg-emerald-400 inline-block" />
              </div>
              <div className="text-[11px] text-slate-300/80 truncate">{session.contact_handle}</div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className={`text-xs font-extrabold tracking-tight ${meta.accentText}`}>
              {meta.name}
            </div>
            <div className="text-[10px] text-slate-400">Simulované prostředí</div>
          </div>
        </div>

        {/* Optional Listing Card (FaceBazar / Vintex / Stream) */}
        {session.listing && (
          <div className="px-3.5 py-2.5 border-b border-white/10 bg-black/25 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInspectPhoto(session.listing!.photo)}
              className="group relative w-24 h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 cursor-pointer"
              title="Klikni pro ověření fotky!"
            >
              <img
                src={resolveMediaUrl(session.listing.photo.url)}
                alt={session.listing.title}
                className="w-full h-full object-cover group-hover:scale-105 transition"
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/75 text-[9px] font-bold text-sky-300 py-0.5 text-center flex items-center justify-center gap-1">
                <Search className="size-2.5" /> Ověřit foto
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-xs sm:text-sm text-white truncate">
                  {session.listing.title}
                </div>
                <div className="font-extrabold text-xs sm:text-sm text-emerald-300 shrink-0">
                  {session.listing.price}
                </div>
              </div>
              <div className="text-[11px] text-slate-300/80 flex items-center gap-2 flex-wrap mt-0.5">
                <span className="flex items-center gap-0.5">
                  <MapPin className="size-3" /> {session.listing.city}
                </span>
                <span>·</span>
                <span>{session.listing.condition}</span>
                <span>·</span>
                <span className="flex items-center gap-0.5 text-amber-300">
                  <Star className="size-3" /> {session.listing.seller_rating}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div className={`flex-1 overflow-y-auto p-4 space-y-3 ${theme.chatBg}`}>
          {messages.map((m) => {
            const isUser = m.role === "user"
            return (
              <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                    isUser
                      ? `${theme.bubbleUser} rounded-br-sm`
                      : `${theme.bubbleOther} rounded-bl-sm`
                  }`}
                >
                  <div>{m.content}</div>

                  {/* Clickable Photo Attachment in Chat */}
                  {m.image && (
                    <button
                      type="button"
                      onClick={() => setInspectPhoto(m.image!)}
                      className="mt-2.5 block w-full text-left group relative rounded-xl overflow-hidden border border-white/20 bg-black/30 cursor-pointer"
                    >
                      <img
                        src={resolveMediaUrl(m.image.url)}
                        alt={m.image.caption}
                        className="w-full max-w-xs h-40 object-cover group-hover:brightness-110 transition"
                      />
                      <div className="px-2.5 py-1.5 bg-black/70 text-[11px] text-sky-300 font-semibold flex items-center justify-between gap-2">
                        <span className="truncate">{m.image.caption}</span>
                        <span className="shrink-0 flex items-center gap-1 text-white bg-sky-600 px-2 py-0.5 rounded-full text-[10px]">
                          <Search className="size-3" /> Ověřit
                        </span>
                      </div>
                    </button>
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
              <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 bg-white/10 text-slate-300 text-xs flex items-center gap-2">
                <Loader2 className="size-3.5 animate-spin" />
                {askingForPhoto
                  ? `📷 ${session.contact_name} hledá / fotí obrázek...`
                  : `${session.contact_name} právě píše...`}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick suggestions */}
        <div className="px-3 py-2 border-t border-white/10 bg-black/30 flex gap-1.5 overflow-x-auto">
          {theme.quickReplies.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending || finishing}
              onClick={() => handleSend(q)}
              className="shrink-0 text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 transition cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="p-3 border-t border-white/10 bg-black/40 flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Napiš zprávu (ověř si ho, nebo si vyžádej fotku)..."
            disabled={sending || finishing}
            className="bg-white/5 border-white/15"
          />
          <Button type="submit" disabled={sending || finishing || !input.trim()} size="icon">
            <Send className="size-4" />
          </Button>
        </form>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Verdict Action Bar */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="destructive"
          size="lg"
          disabled={sending || finishing}
          onClick={() => handleVerdict("scam")}
          className="font-bold border-b-4 border-red-800 active:translate-y-0.5"
        >
          <ShieldAlert className="size-5" />
          Nahlásit jako PODVOD!
        </Button>
        <Button
          variant="success"
          size="lg"
          disabled={sending || finishing}
          onClick={() => handleVerdict("safe")}
          className="font-bold border-b-4 border-emerald-800 active:translate-y-0.5"
        >
          <ShieldCheck className="size-5" />
          Je to BEZPEČNÉ (Legit)
        </Button>
      </div>
    </div>
  )
}
