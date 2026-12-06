import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  Send,
  Loader2,
  MapPin,
  Maximize2,
  CheckCheck,
  Scale,
  Hash,
  X,
  User,
  PhoneCall,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PlatformLogo, getPlatformMeta } from "@/components/PlatformLogos"
import { PhotoLightboxModal } from "@/components/PhotoTools"
import { ProfileInspectorModal } from "@/components/ProfileInspectorModal"
import { VerdictModal } from "@/components/VerdictModal"
import { AicekSvg, GuideAvatar } from "@/components/GuideAvatar"
import {
  api,
  resolveMediaUrl,
  type ActiveRunSession,
  type ChatMessage,
  type CmsTheme,
  type RunResult,
} from "@/lib/api"

interface Props {
  session: ActiveRunSession
  onFinish: (result: RunResult) => void
  onBack: () => void
}

interface BuiltinThemeStyle {
  frameBg: string
  headerBg: string
  chatBg: string
  bubbleOther: string
  bubbleUser: string
  quickReplies: string[]
}

const DEFAULT_THEME_STYLE: BuiltinThemeStyle = {
  frameBg: "border-[#7F7FF0]/45 bg-[#100956]",
  headerBg: "bg-[#19126a] border-b border-[#7F7FF0]/30",
  chatBg: "bg-[#0b063d]",
  bubbleOther: "bg-[#1e1573] text-slate-100 border border-[#7F7FF0]/25",
  bubbleUser: "bg-[#5454cc] text-white",
  quickReplies: [
    "Jak si to můžu ověřit?",
    "Proč na mě spěcháš?",
    "Zavoláme si nebo se potkáme osobně?",
  ],
}

const PLATFORM_THEME: Record<string, BuiltinThemeStyle> = {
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
  banka: {
    frameBg: "border-sky-500/45 bg-[#091526]",
    headerBg: "bg-[#0e2340] border-b border-sky-500/30",
    chatBg: "bg-gradient-to-b from-[#091526] to-[#060f1c]",
    bubbleOther: "bg-[#143056] text-slate-100 border border-sky-400/25",
    bubbleUser: "bg-[#0284c7] text-white",
    quickReplies: [
      "Zavolám sám na číslo ze zadní strany karty",
      "Proč bych to neměl(a) říkat rodičům?",
      "Pošlete mi oficiální zprávu do bankovní appky",
    ],
  },
}

function buildFallbackQuickReplies(
  platform: string,
  lastMsg: string,
  askedLower: string[],
  isSeller = false,
  alreadySentPhoto = false
): string[] {
  const lower = lastMsg.toLowerCase()
  const list: string[] = []
  if (lower.includes("osobn") && (lower.includes("rád") || lower.includes("klidn") || lower.includes("můžem") || lower.includes("jasn"))) {
    list.push("Super, kde přesně a v kolik se potkáme?")
  } else if (lower.includes("nemůžu osobn") || lower.includes("nestíh") || lower.includes("pošt") || lower.includes("kurýr") || lower.includes("záloh")) {
    list.push("Proč nechceš osobní předání?")
  }
  if (lower.includes("http") || lower.includes("odkaz") || lower.includes(".top") || lower.includes(".xyz")) {
    list.push("Proč posíláš podezřelý externí odkaz?")
  }
  if (lower.includes("e-mail") || lower.includes("email") || lower.includes("kód") || lower.includes("heslo") || lower.includes("kart")) {
    list.push("Proč po mně chceš soukromé údaje mimo appku?")
  }
  if (lower.includes("učitel") || lower.includes("matemat") || lower.includes("tříd") || lower.includes("pozměn") || lower.includes("zápisk")) {
    list.push("Jak se jmenuje naše učitelka na matiku?")
  }
  if (lower.includes("bezpečný účet") || lower.includes("čnb") || lower.includes("úvěr") || lower.includes("rodič")) {
    list.push("Zavolám sám na linku ze zadní strany karty")
  }
  if (isSeller) {
    list.push("Stav je výborný, vyřešíme to přes tlačítko na Vintexu")
  }
  for (const fallback of (PLATFORM_THEME[platform] || DEFAULT_THEME_STYLE).quickReplies) {
    if ((isSeller || alreadySentPhoto) && fallback.toLowerCase().includes("fotku s papírkem")) {
      continue
    }
    if (!list.includes(fallback)) list.push(fallback)
  }
  return list.filter((q) => !askedLower.includes(q.toLowerCase())).slice(0, 4)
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
    <div
      onClick={onOpen}
      className="mt-2 rounded-xl overflow-hidden border border-white/20 bg-black/50 max-w-sm cursor-pointer group hover:border-[#7F7FF0]/60 transition"
      title="Klikni pro zvětšení a zkopírování fotky"
    >
      <div className="relative">
        <img
          src={renderedUrl}
          alt={caption}
          onLoad={onImageLoad}
          className="w-full max-h-64 object-contain group-hover:brightness-110 transition"
        />
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/75 border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white/90 group-hover:bg-[#7F7FF0] group-hover:text-[#070042] transition">
          <Maximize2 className="size-3" /> Zvětšit
        </span>
      </div>
      <div className="px-2.5 py-1.5 bg-black/75 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-200 truncate">{caption}</span>
        <span className="text-[10px] text-[#7F7FF0] shrink-0 font-semibold">
          Rozklikni pro nástroje
        </span>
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
  const [activeContactId, setActiveContactId] = useState<string | null>(null)
  const [cmsThemes, setCmsThemes] = useState<CmsTheme[]>([])
  const [quickReplies, setQuickReplies] = useState<string[]>(() => {
    if (session.quick_replies && session.quick_replies.length > 0) return session.quick_replies
    const last = session.messages.filter((m) => !m.contact_id && m.role === "assistant").pop()
    const isSeller =
      session.briefing.includes("Prodáváš") ||
      (last?.content.includes("Koupil(a) bych to") ?? false) ||
      (last?.content.includes("Tvůj inzerát") ?? false)
    const sentPhoto = session.messages.some((m) => !m.contact_id && Boolean(m.image))
    return buildFallbackQuickReplies(session.platform, last?.content || "", [], isSeller, sentPhoto)
  })

  // Guide Hint state
  const [hintLoading, setHintLoading] = useState(false)
  const [activeHint, setActiveHint] = useState<string | null>(null)
  const [hintsUsed, setHintsUsed] = useState(0)

  // Verdict + Reasoning modal state
  const [verdictOpen, setVerdictOpen] = useState(false)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const wasSendingRef = useRef(false)

  useEffect(() => {
    api.getThemes().then(setCmsThemes).catch(() => {})
  }, [])

  useEffect(() => {
    setMessages(session.messages)
    setActiveContactId(null)
    const last = session.messages.filter((m) => !m.contact_id && m.role === "assistant").pop()
    const isSeller =
      session.briefing.includes("Prodáváš") ||
      (last?.content.includes("Koupil(a) bych to") ?? false) ||
      (last?.content.includes("Tvůj inzerát") ?? false)
    const sentPhoto = session.messages.some((m) => !m.contact_id && Boolean(m.image))
    setQuickReplies(
      session.quick_replies && session.quick_replies.length > 0
        ? session.quick_replies
        : buildFallbackQuickReplies(session.platform, last?.content || "", [], isSeller, sentPhoto)
    )
  }, [session.run_id])

  const builtinTheme = PLATFORM_THEME[session.platform]
  const customTheme =
    !builtinTheme ? cmsThemes.find((t) => t.id === session.platform) : undefined
  const theme = builtinTheme || DEFAULT_THEME_STYLE
  const meta = getPlatformMeta(session.platform, session.platform_display)
  const isDiscord = session.platform === "diecord" || customTheme?.layout_style === "discord"
  const sideContacts = session.side_contacts || []
  const activeContact = sideContacts.find((c) => c.id === activeContactId) ?? null
  const visibleMessages = messages.filter((m) => (m.contact_id ?? null) === activeContactId)

  const askedByUserLower = visibleMessages
    .filter((m) => m.role === "user")
    .map((m) => m.content.trim().toLowerCase())

  const displayedQuickReplies = activeContact
    ? activeContact.quick_replies.filter((q) => !askedByUserLower.includes(q.toLowerCase()))
    : quickReplies.filter((q) => !askedByUserLower.includes(q.toLowerCase()))

  const headerAvatar = activeContact ? activeContact.avatar : session.contact_avatar
  const headerName = activeContact ? activeContact.name : session.contact_name
  const headerStatus = activeContact
    ? `${activeContact.role_label} · ${activeContact.status}`
    : session.contact_status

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
  }, [messages, sending, activeContactId])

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
    const targetContactId = activeContactId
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
      contact_id: targetContactId,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempMsg])

    try {
      const res = await api.sendMessage(session.run_id, content, targetContactId)
      if (res.auto_finished && res.result) {
        onFinish(res.result)
        return
      }
      if (res.messages) {
        setMessages(res.messages)
        if (!targetContactId) {
          const asked = res.messages
            .filter((m) => !m.contact_id && m.role === "user")
            .map((m) => m.content.trim().toLowerCase())
          if (res.quick_replies && res.quick_replies.length > 0) {
            setQuickReplies(res.quick_replies.filter((q) => !asked.includes(q.toLowerCase())))
          } else {
            const last = res.messages.filter((m) => !m.contact_id && m.role === "assistant").pop()
            const isSeller =
              session.briefing.includes("Prodáváš") ||
              res.messages.some(
                (m) =>
                  !m.contact_id &&
                  m.role === "assistant" &&
                  (m.content.includes("Koupil(a) bych to") || m.content.includes("Tvůj inzerát"))
              )
            const sentPhoto = res.messages.some((m) => !m.contact_id && Boolean(m.image))
            setQuickReplies(buildFallbackQuickReplies(session.platform, last?.content || "", asked, isSeller, sentPhoto))
          }
        }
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
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100dvh-5rem)] min-h-[440px] gap-2 min-w-0 max-w-full overflow-x-hidden px-0.5">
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
        customClues={session.custom_clues}
        finishing={finishing}
        error={error}
        onClose={() => setVerdictOpen(false)}
        onSubmit={handleSubmitVerdict}
      />

      {/* Top Strip */}
      <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap min-w-0">
        <Button variant="ghost" size="sm" onClick={onBack} className="px-2 sm:px-3">
          <ArrowLeft className="size-4" /> Zpět na mapu
        </Button>
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRequestHint}
            disabled={hintLoading || hintsUsed >= 3 || finishing}
            className="h-9 sm:h-10 border-[#7F7FF0]/60 bg-[#100956] text-[#EDEDFE] hover:bg-[#1a1170] text-xs px-2.5 sm:px-3.5 gap-2"
          >
            {hintLoading ? (
              <Loader2 className="size-4 animate-spin text-[#FFD621]" />
            ) : (
              <span className="inline-flex items-center justify-center size-7 sm:size-8 rounded-full bg-[#1b1272] border border-[#7F7FF0]/45 p-0.5 shrink-0">
                <AicekSvg mood="hint" animateFloat={false} className="size-full" />
              </span>
            )}
            <span>
              {hintsUsed >= 3 ? "Aiček vyčerpán (3/3)" : `Rada od Aička (-25 XP)`}
            </span>
          </Button>
          <Button
            size="sm"
            onClick={() => setVerdictOpen(true)}
            disabled={sending || finishing}
            className="bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold text-xs px-2.5 sm:px-3"
          >
            <Scale className="size-4" /> Ukončit a rozhodnout
          </Button>
        </div>
      </div>

      {/* Guide Avatar Hint Bubble */}
      {(hintLoading || activeHint) && (
        <div className="relative rounded-2xl border border-[#7F7FF0]/45 bg-[#100956]/90 p-2.5 shrink-0 min-w-0">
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
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/35 px-3 py-1.5 text-[11px] sm:text-xs text-indigo-100 shrink-0 break-words">
        <span className="font-bold text-white">Úkol: </span>
        {session.briefing}
      </div>

      {/* Responsive Platform Frame */}
      <div
        className={`flex-1 min-h-0 min-w-0 max-w-full flex rounded-2xl border-2 overflow-hidden shadow-2xl ${theme.frameBg}`}
        style={
          customTheme
            ? {
                borderColor: customTheme.frame_border,
                backgroundColor: customTheme.chat_bg,
              }
            : undefined
        }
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

        <div className="flex-1 min-w-0 max-w-full flex flex-col min-h-0">
          {/* Platform Header (Clickable Profile!) */}
          <div
            className={`px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 min-w-0 ${theme.headerBg}`}
            style={customTheme ? { backgroundColor: customTheme.header_bg } : undefined}
          >
            <button
              type="button"
              onClick={() => !activeContact && setProfileOpen(true)}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left rounded-xl px-1.5 py-1 -ml-1.5 hover:bg-white/10 transition cursor-pointer"
              title={activeContact ? "Vedlejší ověřovací kontakt" : "Rozkliknout profil"}
            >
              <PlatformLogo platform={session.platform} className="size-8 shrink-0 rounded-xl" />
              <div
                className={`size-8 rounded-full flex items-center justify-center text-base shrink-0 ${
                  session.platform === "instakram"
                    ? "ring-2 ring-pink-500 bg-black"
                    : "bg-background/60 border border-white/10"
                }`}
              >
                {headerAvatar}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm text-white truncate flex items-center gap-1.5">
                  {isDiscord && <Hash className="size-3.5 text-slate-400 shrink-0" />}
                  <span className="truncate">{headerName}</span>
                  <span className="size-2 rounded-full bg-emerald-400 inline-block shrink-0" />
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300/80 truncate">
                  {headerStatus}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {!activeContact ? (
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-2 sm:px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                >
                  <User className="size-3.5" /> Profil
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200">
                  <PhoneCall className="size-3" /> Ověřování
                </span>
              )}
              <div
                className={`text-xs font-extrabold hidden sm:block ${meta.accentText}`}
                style={customTheme ? { color: customTheme.accent_color } : undefined}
              >
                {customTheme ? customTheme.name : meta.name}
              </div>
            </div>
          </div>

          {/* Multi-Person Verification Contacts Strip */}
          {sideContacts.length > 0 && (
            <div className="px-2.5 sm:px-3 py-1.5 border-b border-white/10 bg-black/35 flex items-center gap-1.5 overflow-x-auto min-w-0 max-w-full shrink-0">
              <button
                type="button"
                onClick={() => setActiveContactId(null)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer border ${
                  activeContactId === null
                    ? "bg-[#7F7FF0] text-[#070042] border-[#9d9df8]"
                    : "bg-white/5 text-slate-200 border-white/15 hover:bg-white/10"
                }`}
              >
                <span>{session.contact_avatar}</span>
                <span>{session.contact_name}</span>
              </button>
              {sideContacts.map((sc) => {
                const isSelected = activeContactId === sc.id
                const count = messages.filter((m) => m.contact_id === sc.id).length
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveContactId(sc.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer border ${
                      isSelected
                        ? "bg-[#FFD621] text-[#070042] border-[#fff2a8]"
                        : "bg-emerald-500/10 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/20"
                    }`}
                  >
                    <span>{sc.avatar}</span>
                    <span>{sc.name}</span>
                    {count > 0 && (
                      <span className="rounded-full bg-black/30 px-1.5 text-[10px]">
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Compact Listing Card for FaceBazar / Vintex (clickable photo -> Lightbox with Copy/Google Lens/TinEye) */}
          {session.listing && !activeContact && (
            <div className="px-2.5 sm:px-3 py-2 border-b border-white/10 bg-black/30 flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
              <div
                onClick={() =>
                  setLightbox({
                    url: session.listing!.photo.url,
                    caption: session.listing!.title,
                  })
                }
                className="relative w-16 h-12 sm:w-24 sm:h-16 rounded-lg overflow-hidden border border-white/20 hover:border-[#7F7FF0] shrink-0 cursor-pointer group transition"
                title="Rozklikni fotku pro zvětšení a zkopírování"
              >
                <img
                  src={resolveMediaUrl(session.listing.photo.url)}
                  alt={session.listing.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
                <span className="absolute bottom-1 right-1 inline-flex items-center justify-center rounded-md bg-black/75 backdrop-blur-sm border border-white/15 p-1 text-white/95 group-hover:bg-[#7F7FF0] group-hover:text-[#070042] transition">
                  <Maximize2 className="size-3.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-white truncate min-w-0">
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
            </div>
          )}

          {/* Scrollable Messages Area */}
          <div
            ref={messagesContainerRef}
            className={`flex-1 min-h-0 min-w-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 ${theme.chatBg}`}
            style={customTheme ? { backgroundColor: customTheme.chat_bg } : undefined}
          >
            {activeContact && visibleMessages.length === 0 && (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-100 leading-relaxed">
                <div className="font-bold mb-0.5">
                  Ověřovací chat: {activeContact.name} ({activeContact.role_label})
                </div>
                Napiš zprávu nebo použij rychlou otázku dole, ať si ověříš, jestli ti protistrana v hlavním chatu říká pravdu!
              </div>
            )}

            {visibleMessages.map((m) => {
              const isUser = m.role === "user"

              if (isDiscord && !activeContact) {
                return (
                  <div
                    key={m.id}
                    className="flex items-start gap-3 hover:bg-white/[0.03] px-2 py-1 rounded-lg min-w-0"
                  >
                    <div className="size-8 rounded-full bg-[#5865F2]/25 border border-white/10 flex items-center justify-center text-sm shrink-0 mt-0.5">
                      {isUser ? <User className="size-4 text-emerald-300" /> : headerAvatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isUser ? "text-emerald-300" : "text-indigo-300"
                          }`}
                        >
                          {isUser ? "Ty" : headerName}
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
                <div key={m.id} className={`flex min-w-0 ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                      isUser
                        ? `${theme.bubbleUser} rounded-br-sm`
                        : `${theme.bubbleOther} rounded-bl-sm`
                    }`}
                    style={
                      customTheme
                        ? {
                            backgroundColor: isUser
                              ? customTheme.bubble_user
                              : customTheme.bubble_other,
                          }
                        : undefined
                    }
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
                  {headerName} právě píše...
                </div>
              </div>
            )}
          </div>

          {/* Context-aware Quick Replies */}
          {displayedQuickReplies.length > 0 && (
            <div className="px-2.5 sm:px-3 py-1.5 border-t border-white/10 bg-black/30 flex gap-1.5 overflow-x-auto min-w-0 max-w-full shrink-0">
              {displayedQuickReplies.map((q) => (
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
          )}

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
