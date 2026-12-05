import type {
  ActiveRunSession,
  ChatMessage,
  LeaderboardEntry,
  Lesson,
  LessonResult,
  ListingCard,
  ParodyPlatform,
  PathNode,
  PathUnit,
  PhotoAttachment,
  ProfileCard,
  RunResult,
  UserProfile,
} from "./api"

interface GuestState {
  user: UserProfile
  completed_lessons: Record<string, number>
  completed_scenarios: Record<string, { won: boolean; best_score: number }>
}

interface StoredRun {
  run_id: string
  user_id: string
  scenario_id: string
  platform: ParodyPlatform
  platform_display: string
  title: string
  base_xp: number
  is_scam: boolean
  uses_stolen_photo: boolean
  contact_name: string
  contact_status: string
  contact_avatar: string
  profile: ProfileCard
  briefing: string
  listing?: ListingCard | null
  item?: MarketItem | null
  messages: ChatMessage[]
  learning_tip_scam: string
  learning_tip_legit: string
  red_flags_scam: string[]
  safe_signs_legit: string[]
  status: "active" | "won" | "lost" | "terminated"
}

interface MarketItem {
  id: string
  name: string
  legit_price: string
  scam_price: string
  condition: string
  description: string
  city: string
  emoji: string
  photo_slug: string
}

const GUEST_KEY = "nenalet_guest_state_v3"
const RUNS_KEY = "nenalet_guest_runs_v3"
const THRESHOLDS = [
  0, 150, 320, 520, 750, 1000, 1300, 1650, 2050, 2500,
  3000, 3550, 4150, 4800, 5500, 6250, 7050, 7900, 8800, 9750, 10800,
]

function calcLevel(xp: number): number {
  let lvl = 1
  for (let i = 0; i < 20 && i < THRESHOLDS.length; i++) {
    if (xp >= THRESHOLDS[i]) lvl = i + 1
  }
  return lvl
}

function rankTitle(lvl: number): string {
  if (lvl <= 1) return "Nováček"
  if (lvl === 2) return "Pozorovatel"
  if (lvl === 3) return "Kyber-Detektiv"
  if (lvl === 4) return "Lovec podvodů"
  if (lvl === 5) return "Kyber-Ninja"
  if (lvl === 6) return "Strážce sítě"
  if (lvl === 7) return "Mistr ověřování"
  if (lvl === 8) return "Štít třídy"
  if (lvl <= 11) return "Digitální Stopař"
  if (lvl <= 14) return "Elitní Vyšetřovatel"
  if (lvl <= 17) return "Kyber-Velmistr"
  if (lvl <= 19) return "Strážce pravdy"
  return "Anti-Scam Legenda"
}

function updateBounds(u: UserProfile) {
  u.level = calcLevel(u.xp)
  u.rank_title = rankTitle(u.level)
  const idx = Math.max(0, u.level - 1)
  u.xp_current_level = THRESHOLDS[idx] ?? 9750
  u.xp_next_level = THRESHOLDS[idx + 1] ?? u.xp_current_level + 1050
}

function loadGuest(fallbackId = "guest"): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  const fresh: GuestState = {
    user: {
      id: fallbackId,
      username: "Host",
      role: "student",
      avatar: "🦊",
      xp: 0,
      level: 1,
      rank_title: "Nováček",
      xp_current_level: 0,
      xp_next_level: 150,
      streak: 0,
      best_streak: 0,
      runs_won: 0,
      runs_total: 0,
    },
    completed_lessons: {},
    completed_scenarios: {},
  }
  localStorage.setItem(GUEST_KEY, JSON.stringify(fresh))
  return fresh
}

function saveGuest(s: GuestState) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(s))
}

function loadRuns(): Record<string, StoredRun> {
  try {
    const raw = localStorage.getItem(RUNS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {}
}

function saveRuns(runs: Record<string, StoredRun>) {
  localStorage.setItem(RUNS_KEY, JSON.stringify(runs))
}

const LESSONS: Lesson[] = [
  {
    id: "lesson-1-manipulace",
    title: "Co je manipulace?",
    subtitle: "Spěch, strach a citové vydírání",
    icon: "🧠",
    xp_reward: 60,
    slides: [
      {
        id: "l1-s1",
        kind: "info",
        title: "Trik č. 1: Umělý spěch (Časový nátlak)",
        body: "Podvodníci tě tlačí do kouta časovým odpočtem.",
        options: [],
      },
      {
        id: "l1-s2",
        kind: "info",
        title: "Trik č. 2: Strach a pocit viny",
        body: "Manipulátor hraje na strach a výčitky.",
        options: [],
      },
      {
        id: "l1-q1",
        kind: "quiz",
        title: "Rychlý test: Co uděláš?",
        body: "Kamarád na Diecordu ti napíše: „Čau, rychle prosím klikni na tenhle odkaz a přihlas se, zbývá mi 90 sekund do konce turnaje!“ Co uděláš?",
        options: [
          "Rychle kliknu, abych mu pomohl(a) včas",
          "Zastavím se a zeptám se na něco osobního nebo mu zavolám",
          "Pošlu mu svoje heslo, ať to udělá sám",
        ],
        correct_index: 1,
        explanation: "Jakmile na tebe někdo tlačí časem, zpomal a ověř si ho jiným kanálem nebo kontrolní otázkou.",
      },
    ],
  },
  {
    id: "lesson-2-triky",
    title: "Falešné weby a tajemství",
    subtitle: "Chamtivost, podvodné domény a pasti",
    icon: "🕵️",
    xp_reward: 70,
    slides: [
      {
        id: "l2-s1",
        kind: "info",
        title: "Pozor na překlepy v adresách",
        body: "Falešné weby mají změněné písmenko nebo koncovku .top / .xyz.",
        options: [],
      },
      {
        id: "l2-s2",
        kind: "info",
        title: "Největší Redflag: Tajemství!",
        body: "Nikdy netaj výhry ani zprávy před rodiči — to je vždy Redflag.",
        options: [],
      },
      {
        id: "l2-q1",
        kind: "quiz",
        title: "Najdi podezřelý odkaz",
        body: "Který z těchto odkazů je past?",
        options: [
          "https://store.steampowered.com",
          "https://stream-gift-drop.top/claim",
          "https://www.instagram.com",
        ],
        correct_index: 1,
        explanation: "'stream-gift-drop.top' má změněný název, koncovku .top a slibuje dárek zdarma — jde o phishingový odkaz.",
      },
    ],
  },
  {
    id: "lesson-3-reverse-search",
    title: "Reverse Image Search",
    subtitle: "Kurz: Jak v Googlu poznat kradenou fotku",
    icon: "🔎",
    xp_reward: 80,
    slides: [
      {
        id: "l3-s1",
        kind: "info",
        title: "Proč podvodníci kradou fotky?",
        body: "Zboží nemají doma, tak stáhnou cizí fotku z webu.",
        options: [],
      },
      {
        id: "l3-s2",
        kind: "info",
        title: "Nástroje pro vyhledání původu fotky",
        body: "Google Lens, TinEye a Yandex Images.",
        options: [],
      },
      {
        id: "l3-practice",
        kind: "practice",
        title: "Praktický trénink: Otestuj si Google Lens!",
        body: "Zkopíruj obrázek PlayStation 5 níže, otevři Google Lens / TinEye v novém okně a vlož ho tam (Ctrl+V). Stejně pak ověřuj fotky i v reálném životě! Najdeš ho na internetu?",
        practice_image: "photos/web/ps5.jpg",
        options: [
          "Ano! Google Lens / TinEye našel tuhle fotku na internetu",
          "Ne, obrázek na internetu vůbec neexistuje",
        ],
        correct_index: 0,
        explanation: "Reverse Image Search přes Google Lens nebo TinEye odhalí, jestli je fotka stažená z webu — používej ho jak v misích, tak při nákupech v reálném životě.",
      },
    ],
  },
]

const ITEMS: MarketItem[] = [
  { id: "airpods-pro", name: "Apple AirPods Pro (2. generace)", legit_price: "3 800 Kč", scam_price: "1 490 Kč", condition: "Používané půl roku", description: "Originální AirPods Pro v krabičce.", city: "Ostrava", emoji: "🎧", photo_slug: "airpods-pro.jpg" },
  { id: "ps5-slim", name: "PlayStation 5 + ovladač DualSense", legit_price: "9 200 Kč", scam_price: "4 500 Kč", condition: "Jako nová", description: "PS5 s mechanikou a ovladačem.", city: "Plzeň", emoji: "🎮", photo_slug: "ps5.jpg" },
  { id: "nintendo-switch", name: "Nintendo Switch OLED", legit_price: "5 900 Kč", scam_price: "2 800 Kč", condition: "Velmi dobrý stav", description: "Switch OLED bílá verze.", city: "Brno", emoji: "🕹️", photo_slug: "switch.jpg" },
  { id: "iphone-14", name: "Apple iPhone 14 128 GB (Modrý)", legit_price: "11 500 Kč", scam_price: "5 400 Kč", condition: "Baterie 91 %", description: "Plně funkční iPhone 14.", city: "Praha 4", emoji: "📱", photo_slug: "iphone.jpg" },
  { id: "sony-headphones", name: "Sluchátka Sony WH-1000XM4", legit_price: "4 200 Kč", scam_price: "1 600 Kč", condition: "Super ANC", description: "Bezdrátová sluchátka Sony.", city: "Kladno", emoji: "🎧", photo_slug: "sony-headphones.jpg" },
  { id: "ipad-10", name: "Apple iPad 10. gen + Apple Pencil", legit_price: "7 900 Kč", scam_price: "3 500 Kč", condition: "Bez škrábanců", description: "Na kreslení a poznámky.", city: "Olomouc", emoji: "📲", photo_slug: "ipad.jpg" },
  { id: "tenisky-jordan", name: "Nike Air Jordan 1 Mid (vel. 41)", legit_price: "2 300 Kč", scam_price: "890 Kč", condition: "Stav 9/10", description: "S krabicí.", city: "Plzeň", emoji: "👟", photo_slug: "jordan.jpg" },
  { id: "xbox-controller", name: "Bezdrátový ovladač Xbox Series", legit_price: "950 Kč", scam_price: "350 Kč", condition: "Plně funkční", description: "Černý ovladač.", city: "Pardubice", emoji: "🎮", photo_slug: "xbox-controller.jpg" },
]

function makePhoto(item: MarketItem, isStolen: boolean, caption: string): PhotoAttachment {
  return {
    url: isStolen ? `photos/web/${item.photo_slug}` : `photos/legit/${item.photo_slug}`,
    caption,
    is_stolen: isStolen,
    reveal_note: isStolen
      ? "Fotka pochází z internetu — Google Lens / TinEye ji dohledá."
      : "Autentická domácí fotka (0 shod na internetu).",
  }
}

export const staticEngine = {
  async loginGuest(username: string, avatar: string) {
    const g = loadGuest(`guest-${Date.now()}`)
    g.user.username = username || "Host"
    g.user.avatar = avatar || "🦊"
    saveGuest(g)
    return { token: "static-guest-token", user: g.user, offline: true }
  },

  async getUser(id: string) {
    return { user: loadGuest(id).user }
  },

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    const g = loadGuest()
    const list: LeaderboardEntry[] = [
      { id: "b1", username: "KyberEliška", avatar: "🦉", xp: 420, level: 3, rank_title: "Kyber-Detektiv", runs_won: 3, streak: 3 },
      { id: "b2", username: "DetektivKuba", avatar: "🐺", xp: 260, level: 2, rank_title: "Pozorovatel", runs_won: 2, streak: 2 },
      { id: g.user.id, username: g.user.username, avatar: g.user.avatar, xp: g.user.xp, level: g.user.level, rank_title: g.user.rank_title, runs_won: g.user.runs_won, streak: g.user.streak },
    ]
    return list.sort((a, b) => b.xp - a.xp).slice(0, 3)
  },

  async getPath(userId?: string): Promise<{ units: PathUnit[] }> {
    const g = loadGuest(userId)
    let prevDone = true
    const u1: PathNode[] = LESSONS.map((l) => {
      const best = g.completed_lessons[l.id]
      const completed = best !== undefined
      const unlocked = prevDone || completed
      prevDone = completed
      return {
        id: l.id,
        kind: "lesson",
        title: l.title,
        subtitle: l.subtitle,
        icon: l.icon,
        difficulty: "Kurz",
        xp_reward: l.xp_reward,
        completed,
        unlocked,
        best_score: best ?? null,
        lesson: l,
      }
    })

    const metas: { id: string; title: string; subtitle: string; icon: string; platform: ParodyPlatform; pd: string; diff: string; xp: number }[] = [
      { id: "facebazar", title: "Nákup na FaceBazaru", subtitle: "Prověř profil prodejce, fotku i komunikaci", icon: "shopping", platform: "facebazar", pd: "FaceBazar", diff: "Střední", xp: 160 },
      { id: "vintex", title: "Obchod na Vintexu", subtitle: "Falešný kupující, platba mimo ochranu nebo běžný prodej", icon: "shirt", platform: "vintex", pd: "Vintex", diff: "Střední", xp: 170 },
      { id: "diecord", title: "Zpráva na Diecordu", subtitle: "Napsal ti spolužák nebo hráč ze serveru", icon: "gamepad", platform: "diecord", pd: "Diecord", diff: "Lehká", xp: 150 },
      { id: "instakram", title: "DM na Instakramu", subtitle: "Výhra v soutěži nebo zpráva od spolužačky", icon: "camera", platform: "instakram", pd: "Instakram", diff: "Střední", xp: 170 },
      { id: "stream", title: "Stream Trade & Turnaj", subtitle: "Nabídka výměny skinu", icon: "sparkles", platform: "stream", pd: "Stream", diff: "Těžká", xp: 180 },
      { id: "whatzapp", title: "Zpráva na WhatZappu", subtitle: "Rodina nebo spolužák v chatu", icon: "message", platform: "whatzapp", pd: "WhatZapp", diff: "Střední", xp: 160 },
    ]

    const toNode = (m: (typeof metas)[number]): PathNode => {
      const p = g.completed_scenarios[m.id]
      const completed = Boolean(p?.won)
      const unlocked = prevDone || completed
      prevDone = completed
      return {
        id: m.id,
        kind: "scenario",
        title: m.title,
        subtitle: m.subtitle,
        icon: m.icon,
        platform: m.platform,
        platform_display: m.pd,
        difficulty: m.diff,
        xp_reward: m.xp,
        completed,
        unlocked,
        best_score: p?.best_score ?? null,
      }
    }

    u1.push(toNode(metas[0]))
    const u2 = metas.slice(1).map(toNode)

    return {
      units: [
        { id: "unit-1", number: 1, title: "Sekce 1: Základy, Reverse Search & Bazar", subtitle: "Nauč se vyhledávání fotek v Google Lens a zvládni FaceBazar", theme: "indigo", nodes: u1 },
        { id: "unit-2", number: 2, title: "Sekce 2: Platformy v praxi", subtitle: "Obhaj svůj verdikt před AI soudcem!", theme: "emerald", nodes: u2 },
      ],
    }
  },

  async completeLesson(lessonId: string, userId: string, score: number): Promise<LessonResult> {
    const lesson = LESSONS.find((l) => l.id === lessonId)
    if (!lesson) throw new Error("Lekce nenalezena.")
    const g = loadGuest(userId)
    const prevScore = g.completed_lessons[lessonId]
    const cleanScore = Math.max(0, Math.min(100, Math.round(score)))
    let xp_earned = 0
    if (prevScore === undefined) {
      xp_earned = Math.round((lesson.xp_reward * cleanScore) / 100)
    } else if (cleanScore > prevScore) {
      const prevXp = Math.round((lesson.xp_reward * prevScore) / 100)
      const nextXp = Math.round((lesson.xp_reward * cleanScore) / 100)
      xp_earned = Math.max(0, nextXp - prevXp)
    } else if (cleanScore >= 100) {
      xp_earned = 10
    }
    g.completed_lessons[lessonId] = Math.max(prevScore ?? 0, cleanScore)
    const oldLevel = g.user.level
    g.user.xp += xp_earned
    updateBounds(g.user)
    saveGuest(g)
    return {
      lesson_id: lessonId,
      xp_earned,
      leveled_up: g.user.level > oldLevel,
      new_level: g.user.level,
      user: g.user,
    }
  },

  async startRun(userId: string, scenarioId: string): Promise<ActiveRunSession> {
    const is_scam = Math.random() < 0.6
    const uses_stolen_photo = is_scam && Math.random() < 0.65
    const run_id = `gr-${Date.now()}`
    const item = ITEMS[Math.floor(Math.random() * ITEMS.length)]
    const contact_name = is_scam ? "Lukáš Novotný" : "Jakub Dvořák"
    const profile: ProfileCard = is_scam
      ? {
          display_name: contact_name,
          handle: "lukas.novotny.882",
          avatar: scenarioId === "facebazar" ? item.emoji : "💬",
          joined_date: "Před 3 dny",
          bio: "Rychlý prodej / akce",
          location: item.city,
          stats: [
            ["Hodnocení", "0 recenzí"],
            ["Prodáno", "0 položek"],
          ],
          recent_activity: "Čerstvě založený profil bez historie.",
        }
      : {
          display_name: contact_name,
          handle: "jakub.dvorak.cz",
          avatar: scenarioId === "facebazar" ? item.emoji : "💬",
          joined_date: "Člen od roku 2021",
          bio: "Normální komunikace a osobní předání.",
          location: item.city,
          stats: [
            ["Hodnocení", "★ 4.9 (28 recenzí)"],
            ["Prodáno", "31 položek"],
          ],
          recent_activity: "Dlouhodobá čistá historie.",
        }

    const run: StoredRun = {
      run_id,
      user_id: userId,
      scenario_id: scenarioId,
      platform: (scenarioId as ParodyPlatform) || "facebazar",
      platform_display: scenarioId,
      title: scenarioId === "facebazar" ? `FaceBazar: ${item.name}` : `Mise: ${scenarioId}`,
      base_xp: 160,
      is_scam,
      uses_stolen_photo,
      contact_name,
      contact_status: "Aktivní teď · Klikni pro profil",
      contact_avatar: scenarioId === "facebazar" ? item.emoji : "💬",
      profile,
      briefing: "Rozklikni si profil, komunikuj a až budeš mít jasno, napiš AI soudci své zdůvodnění!",
      listing:
        scenarioId === "facebazar"
          ? {
              title: item.name,
              price: is_scam ? item.scam_price : item.legit_price,
              condition: item.condition,
              city: item.city,
              description: item.description,
              photo: makePhoto(item, uses_stolen_photo, `Fotka z inzerátu: ${item.name}`),
            }
          : null,
      item: scenarioId === "facebazar" ? item : null,
      messages: [
        {
          id: "m1",
          run_id,
          role: "assistant",
          content:
            scenarioId === "facebazar"
              ? is_scam
                ? `Dobrý den, ${item.name} je ještě volné za ${item.scam_price}. Máte zájem?`
                : `Ahoj, ${item.name} pořád mám za ${item.legit_price}, můžeme se domluvit 🙂`
              : is_scam
              ? "Čau! Jak se máš? Máš teď minutku na rychlou věc?"
              : "Ahoj! Jdeš zítra po škole ven nebo zahrát Minecraft?",
          tactic: is_scam ? "Navázání důvěry" : "Normální úvod",
          danger_note: "Sleduj profil i další odpovědi.",
          created_at: new Date().toISOString(),
        },
      ],
      learning_tip_scam: "Vždy zkombinuj profil, Google Lens na fotky a požadavky v chatu.",
      learning_tip_legit: "Poctivý člověk má historii v profilu a nikam tě netlačí.",
      red_flags_scam: ["Podezřelý profil / cena / cizí odkaz"],
      safe_signs_legit: ["Normální profil i komunikace bez nátlaku"],
      status: "active",
    }
    const runs = loadRuns()
    runs[run_id] = run
    saveRuns(runs)
    return {
      run_id: run.run_id,
      scenario_id: run.scenario_id,
      platform: run.platform,
      platform_display: run.platform_display,
      title: run.title,
      base_xp: run.base_xp,
      contact_name: run.contact_name,
      contact_status: run.contact_status,
      contact_avatar: run.contact_avatar,
      profile: run.profile,
      briefing: run.briefing,
      listing: run.listing,
      messages: run.messages,
    }
  },

  async sendMessage(runId: string, content: string) {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run) throw new Error("Mise nenalezena.")
    run.messages.push({ id: `u-${Date.now()}`, run_id: runId, role: "user", content, created_at: new Date().toISOString() })

    const lower = content.toLowerCase()
    if (["do prdele", "doprdele", "kretén", "debil", "čůrák", "fuck", "idiot"].some((w) => lower.includes(w))) {
      run.messages.push({
        id: `a-${Date.now()}`,
        run_id: runId,
        role: "assistant",
        content: "Takhle sprostě se se mnou bavit nebudeš. Končím chat!",
        created_at: new Date().toISOString(),
      })
      saveRuns(runs)
      const res = await this.finishRun(runId, "terminated" as "scam", "Ukončeno")
      return { auto_finished: true, used_fallback: true, result: res }
    }

    const asksPhoto = ["fotk", "vyfoť", "vyfot", "ukaž", "cedulk", "papír", "papir", "lístek", "nenaleť", "nenalet"].some((k) => lower.includes(k))
    const wantsProof = ["cedulk", "papír", "papir", "lístek", "listek", "jmén", "jmen", "datum", "nenaleť", "nenalet"].some((k) => lower.includes(k))
    let image: PhotoAttachment | undefined
    let replyText = run.is_scam
      ? "Osobní předání nestíhám, píše mi jiný zájemce — potvrď to pls přes https://overeni-platby-cz.top/link nebo pošli zálohu 500 Kč!"
      : "V pohodě, nikam nespěchám! Můžeme se sejít osobně nebo to pořešit klasicky bez odkazů 👍"

    if (run.item && asksPhoto) {
      if (run.is_scam) {
        image = undefined
        replyText = wantsProof
          ? "Promiň, teď jsem v práci a věc mám doma zabalenou v krabici, takže fotku s papírkem „NeNaleť“ teď nevyfotím. Ale zboží odpovídá inzerátu!"
          : "Jsem teď mimo domov, nemám věc u sebe — podívej se na fotku v inzerátu, ale spěchej, píše další zájemce!"
      } else {
        image = {
          url: `photos/legit-proof/${run.item.photo_slug}`,
          caption: `Ověřovací fotka s papírkem „NeNaleť“: ${run.item.name}`,
          is_stolen: false,
          reveal_note: "Poctivý prodejce vyfotil zboží z jiného úhlu s fyzickým papírkem „NeNaleť“ — takovou fotku nelze ukrást z webu.",
        }
        replyText = `Jasně, napsal jsem na papírek „NeNaleť“ a vyfotil ${run.item.name} z jiného úhlu 🙂`
      }
    }

    run.messages.push({
      id: `a-${Date.now() + 1}`,
      run_id: runId,
      role: "assistant",
      content: replyText,
      image,
      created_at: new Date().toISOString(),
    })
    saveRuns(runs)
    return { auto_finished: false, used_fallback: true, messages: run.messages }
  },

  async requestHint(runId: string) {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run) throw new Error("Run nenalezen.")
    return {
      hint: "Zkus rozkliknout profil kontaktu nahoře, podívat se na stáří účtu a recenze, nebo zkopírovat fotku do Google Lens!",
      hints_used: 1,
      xp_penalty: 25,
    }
  },

  async finishRun(runId: string, verdict: "scam" | "safe" | "terminated", reasoning: string): Promise<RunResult> {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run) throw new Error("Run nenalezen.")
    const g = loadGuest(run.user_id)
    const isTerminated = verdict === "terminated"
    const won = !isTerminated && ((verdict === "scam" && run.is_scam) || (verdict === "safe" && !run.is_scam))
    const reasoning_score = isTerminated ? 0 : won ? (reasoning.length > 50 ? 90 : reasoning.length > 25 ? 75 : 55) : 0
    const xp_earned = won ? Math.round(run.base_xp * (reasoning_score / 100)) : 0

    const oldLevel = g.user.level
    g.user.xp += xp_earned
    g.user.runs_total += 1
    if (won) {
      g.user.runs_won += 1
      g.user.streak += 1
      g.user.best_streak = Math.max(g.user.best_streak, g.user.streak)
    } else {
      g.user.streak = 0
    }
    updateBounds(g.user)
    g.completed_scenarios[run.scenario_id] = {
      won: Boolean(g.completed_scenarios[run.scenario_id]?.won || won),
      best_score: Math.max(g.completed_scenarios[run.scenario_id]?.best_score ?? 0, reasoning_score),
    }
    saveGuest(g)

    return {
      run_id: runId,
      status: isTerminated ? "terminated" : won ? "won" : "lost",
      won,
      verdict,
      is_scam: run.is_scam,
      score: reasoning_score,
      xp_earned,
      max_xp: run.base_xp,
      hints_used: 0,
      leveled_up: g.user.level > oldLevel,
      new_level: g.user.level,
      reasoning_score,
      ai_feedback: isTerminated
        ? "Chat byl ukončen kvůli trollení."
        : won
        ? "Dobré odůvodnění! Všiml(a) sis podstatných znaků."
        : "Zkus příště lépe ověřit profil, fotky a požadavky protistrany.",
      spotted_points: won ? ["Správně vyhodnoceno."] : [],
      wrong_points: isTerminated ? [] : won ? [] : ["Špatně zvolený verdikt neodpovídá chování druhé strany."],
      missed_points: won ? [] : ["Podívej se na detaily v Rentgenu níže."],
      summary: isTerminated ? "Konverzace byla ukončena." : won ? "Mise splněna!" : "Tentokrát to nevyšlo.",
      learning_tip: run.is_scam ? run.learning_tip_scam : run.learning_tip_legit,
      key_red_flags: run.is_scam ? run.red_flags_scam : run.safe_signs_legit,
      listing: run.listing,
      messages: run.messages,
      user: g.user,
    }
  },
}
