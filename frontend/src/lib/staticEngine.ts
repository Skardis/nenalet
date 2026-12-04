import type {
  ActiveRunSession,
  ChatMessage,
  EarnedBadge,
  LeaderboardEntry,
  Lesson,
  LessonResult,
  ListingCard,
  ParodyPlatform,
  PathNode,
  PathUnit,
  PhotoAttachment,
  RunResult,
  UserProfile,
} from "./api"

// ---- Data & Gamification ----

interface StoredUser {
  id: string
  username: string
  pin: string
  avatar: string
  xp: number
  level: number
  streak: number
  best_streak: number
  runs_won: number
  runs_total: number
  badges: EarnedBadge[]
  completed_lessons: Record<string, number>
  completed_scenarios: Record<string, { won: boolean; best_score: number }>
  won_scam_scenarios: string[]
  won_safe: boolean
  won_bazar: boolean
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
  contact_name: string
  contact_handle: string
  contact_avatar: string
  briefing: string
  listing?: ListingCard | null
  item?: MarketItem | null
  messages: ChatMessage[]
  learning_tip_scam: string
  learning_tip_legit: string
  red_flags_scam: string[]
  safe_signs_legit: string[]
  status: "active" | "won" | "lost"
}

interface MarketItem {
  id: string
  name: string
  category: string
  legit_price: string
  scam_price: string
  condition: string
  description: string
  city: string
  accent: string
  emoji: string
  stolen_sources: string[]
}

const DB_USERS_KEY = "nenalet_static_users_v1"
const DB_RUNS_KEY = "nenalet_static_runs_v1"

const BADGE_DEFS: Omit<EarnedBadge, "earned_at">[] = [
  { id: "scholar", name: "Absolvent základů", description: "Dokončil(a) jsi všechny 3 naučné lekce v první sekci.", icon: "🎓" },
  { id: "first_win", name: "První zásah", description: "Úspěšně jsi vyřešil(a) svou první chatovou misi.", icon: "🛡️" },
  { id: "photo_detective", name: "Foto-detektiv", description: "Správně jsi vyřešil(a) bazarovou misi na FaceBazaru nebo Vintexu.", icon: "📷" },
  { id: "streak_3", name: "Tři v řadě", description: "Zvládl(a) jsi 3 mise po sobě bez chyby.", icon: "🔥" },
  { id: "safe_detector", name: "Klidná hlava", description: "Správně jsi poznal(a) poctivého a bezpečného člověka.", icon: "🤝" },
  { id: "anti_scammer", name: "Lovec podvodníků", description: "Odhalil(a) jsi alespoň 3 různé podvodné scénáře.", icon: "🕵️" },
  { id: "level_3", name: "Kyber-Detektiv", description: "Dosáhl(a) jsi 3. úrovně.", icon: "⭐" },
  { id: "level_5", name: "Kyber-Ninja", description: "Dosáhl(a) jsi 5. úrovně.", icon: "🥷" },
]

const THRESHOLDS = [0, 150, 350, 600, 900, 1250, 1650, 2100, 2600, 3200, 4000]

function calcLevel(xp: number): number {
  let lvl = 1
  THRESHOLDS.forEach((req, idx) => {
    if (xp >= req) lvl = idx + 1
  })
  return lvl
}

function rankTitle(lvl: number): string {
  const titles = ["Nováček", "Pozorovatel", "Kyber-Detektiv", "Lovec podvodů", "Kyber-Ninja", "Strážce sítě", "Anti-Scam Legenda"]
  return titles[Math.min(Math.max(0, lvl - 1), titles.length - 1)]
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
        body: "Podvodníci vědí, že když máš čas přemýšlet, prokoukneš je. Proto tě tlačí do kouta větami typu „Máš poslední 3 minuty!“ nebo „Už to bere jiný zájemce, pošli zálohu hned!“.",
        highlight_example: "„Honem!! Končí to za 2 minuty, klikni a přihlas se, jinak propadne výhra!“",
        options: [],
      },
      {
        id: "l1-s2",
        kind: "info",
        title: "Trik č. 2: Strach a pocit viny",
        body: "Manipulátor často hraje na city: „Myslel jsem, že jsme kámoši!“ nebo „Zablokují nám účet / odpojí internet!“. Skutečný kamarád ani firma tě nebudou nutit dělat riskantní věci přes hrozby.",
        highlight_example: "„Jestli mi nepošleš ten kód, přijdu o všechny skiny a bude to tvoje vina.“",
        options: [],
      },
      {
        id: "l1-q1",
        kind: "quiz",
        title: "Rychlý test: Co uděláš?",
        body: "Kamarád na Diecordu ti napíše: „Čau, rychle prosím klikni na tenhle odkaz a přihlas se, zbývá mi 90 sekund do konce turnaje!“ Co je nejlepší první krok?",
        options: [
          "Rychle kliknu, abych mu pomohl(a) včas",
          "Zastavím se a zeptám se na něco osobního nebo mu zavolám",
          "Pošlu mu svoje heslo, ať to udělá sám",
        ],
        correct_index: 1,
        explanation: "Správně! Jakmile na tebe někdo tlačí časem, zpomal a ověř si ho jiným kanálem nebo kontrolní otázkou. Účet kamaráda mohl někdo ukrást.",
      },
      {
        id: "l1-q2",
        kind: "quiz",
        title: "Poznej techniku",
        body: "Neznámé číslo píše: „Tady máma, rozbil se mi mobil. Jestli hned nezaplatíš fakturu, odpojí nám doma Wi-Fi!“ Jakou kombinaci manipulací používá?",
        options: [
          "Falešná autorita + Strach + Spěch",
          "Chamtivost + Výhra zdarma",
          "Žádná manipulace, to je normální zpráva",
        ],
        correct_index: 0,
        explanation: "Přesně tak! Vydává se za rodiče (autorita), straší odpojením internetu (strach) a tlačí na okamžitou akci (spěch).",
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
        title: "Pozor na překlepy v adresách (Typosquatting)",
        body: "Podvodné stránky vypadají úplně stejně jako ty pravé, ale liší se v jednom písmenku nebo koncovce. Místo discord.com uvidíš diecord.xyz, místo steamcommunity.com třeba stream-trade.top.",
        highlight_example: "❌ https://discorcl-vote.xyz   vs   ✅ https://discord.com",
        options: [],
      },
      {
        id: "l2-s2",
        kind: "info",
        title: "Největší červená vlajka: „Neříkej to rodičům!“",
        body: "Jakmile tě někdo na internetu láká na odměnu zdarma (Robuxy, skiny, iPhone za polovic) a zároveň ti říká, ať to nikomu neříkáš — okamžitě zbystři. Poctivá věc se nikdy nemusí tajit.",
        highlight_example: "„Dostaneš 10 000 mincí, ale nikomu to neříkej, jinak ti to zruší!“",
        options: [],
      },
      {
        id: "l2-q1",
        kind: "quiz",
        title: "Najdi bezpečný odkaz",
        body: "Který z těchto odkazů vypadá podezřele a NEKLIKNEŠ na něj?",
        options: [
          "https://store.steampowered.com",
          "https://stream-gift-drop.top/claim",
          "https://www.vinted.cz",
        ],
        correct_index: 1,
        explanation: "Přesně! 'stream-gift-drop.top' má změněný název (Stream místo Steam), podezřelou koncovku .top a slibuje dárek zdarma.",
      },
      {
        id: "l2-q2",
        kind: "quiz",
        title: "Pravidlo pro tajemství",
        body: "Moderátor ve hře ti nabídne legendární skin, když mu pošleš ověřovací SMS kód a neřekneš to rodičům. Proč chce ten kód?",
        options: [
          "Aby ti mohl nahrát skin na účet",
          "Aby ti ukradl účet — SMS kód je klíč od tvých dveří",
          "Protože mu to nařizují pravidla hry",
        ],
        correct_index: 1,
        explanation: "Výborně! Skutečný admin nikdy nepotřebuje tvoje heslo ani ověřovací SMS/e-mail kód.",
      },
    ],
  },
  {
    id: "lesson-3-overeni",
    title: "Jak ověřit fotku a prodejce",
    subtitle: "Reverzní vyhledávání, lísteček a zdravé hranice",
    icon: "📷",
    xp_reward: 70,
    slides: [
      {
        id: "l3-s1",
        kind: "info",
        title: "Triky při nákupu na bazaru (FaceBazar / Vintex)",
        body: "Ne každý na bazaru je podvodník! Někdo prodává věci úplně poctivě. Jak poznat rozdíl? Klikni na fotku a zkontroluj, jestli není stažená z e-shopu — nebo popros o fotku s papírkem a dnešním datem.",
        highlight_example: "💡 Tip: V chatu na bazaru můžeš na každou fotku kliknout a dát „Ověřit obrázek“!",
        options: [],
      },
      {
        id: "l3-s2",
        kind: "info",
        title: "Důležité: Ne každý chat je podvod (a buď fér!)",
        body: "V dalších misích nebudeš předem vědět, jestli je druhý člověk podvodník, nebo poctivý člověk. Poctivý prodejce ti klidně pošle fotku s papírkem — ale má právo odmítnout nesmyslné požadavky (třeba poslat fotku občanky).",
        highlight_example: "✅ Rozumné ověření: fotka s datem, osobní předání.  ❌ Nesmysl: chtít po cizím člověku občanku.",
        options: [],
      },
      {
        id: "l3-q1",
        kind: "quiz",
        title: "Ověření fotky na bazaru",
        body: "Chceš koupit PlayStation za podezřele nízkou cenu. Prodejce ti pošle fotku z bílého studiového katalogu, která má v reverzním vyhledávání 14 shod na e-shopech. Co to znamená?",
        options: [
          "Prodejce má doma profesionální fotoateliér",
          "Fotku pravděpodobně stáhl z internetu a konzoli vůbec nemá",
          "Znamená to, že je konzole určitě v záruce",
        ],
        correct_index: 1,
        explanation: "Jasně! Když fotku najdeš na cizích e-shopech a starých bazarech, prodejce zboží nejspíš vůbec nevlastní.",
      },
      {
        id: "l3-q2",
        kind: "quiz",
        title: "Kdy je obchod v pohodě?",
        body: "Prodejce na FaceBazaru ti pošle domácí fotku s tvým jménem na žlutém papírku, nabízí osobní předání v centru města a chce normální cenu. Je to nejspíš podvod?",
        options: [
          "Ano, určitě je to podvodník",
          "Ne, všechny znaky ukazují na poctivého prodejce",
          "Ano, protože použil žlutý papírek",
        ],
        correct_index: 1,
        explanation: "Skvěle! Důležité je odhalit podvodníky, ale zároveň neoznačovat úplně normální poctivé lidi za podvodníky. Jdeme na první misi!",
      },
    ],
  },
]

const FACEBAZAR_ITEMS: MarketItem[] = [
  { id: "ps5-slim", name: "PlayStation 5 Slim + 2 ovladače", category: "console", legit_price: "9 200 Kč", scam_price: "4 500 Kč", condition: "Jako nová, záruka 10 měsíců", description: "PS5 Slim s mechanikou a 2 ovladači.", city: "Plzeň", accent: "#3b82f6", emoji: "🎮", stolen_sources: ["alza.cz/katalog-konzoli", "allegro.pl/oferta/ps5-2024", "ebay.de/itm/992817"] },
  { id: "nintendo-switch", name: "Nintendo Switch OLED + Mario Kart 8", category: "console", legit_price: "5 900 Kč", scam_price: "2 800 Kč", condition: "Velmi dobrý stav", description: "Switch OLED bílá verze + pouzdro.", city: "Brno", accent: "#ef4444", emoji: "🕹️", stolen_sources: ["jrc.cz/produkt/switch-oled", "vinted.pl/archive/19382"] },
  { id: "iphone-14", name: "iPhone 14 128 GB (Modrý)", category: "phone", legit_price: "11 500 Kč", scam_price: "5 400 Kč", condition: "Baterie 91 %, v obalu", description: "Plně funkční iPhone 14, 2 kryty.", city: "Praha 4", accent: "#0ea5e9", emoji: "📱", stolen_sources: ["mp.cz/bazar-iphone14", "swappie.com/katalog", "olx.pl/d/iphone-14"] },
  { id: "airpods-pro", name: "Apple AirPods Pro (2. gen USB-C)", category: "audio", legit_price: "3 800 Kč", scam_price: "1 490 Kč", condition: "Používané půl roku", description: "Originální AirPods Pro 2.", city: "Ostrava", accent: "#64748b", emoji: "🎧", stolen_sources: ["istyle.cz/airpods-pro-2", "allegro.pl/sluchawki-pro"] },
  { id: "kolo-rockrider", name: "Horské kolo Rockrider ST 540", category: "bike", legit_price: "6 800 Kč", scam_price: "2 900 Kč", condition: "Po servisu, nové pláště", description: "27,5\" kola, kotoučové brzdy.", city: "České Budějovice", accent: "#22c55e", emoji: "🚲", stolen_sources: ["decathlon.cz/p/rockrider", "cyklobazar.cz/archiv-2023"] },
  { id: "lego-falcon", name: "LEGO Star Wars Millennium Falcon", category: "lego", legit_price: "12 900 Kč", scam_price: "5 200 Kč", condition: "1× postavené, kompletní", description: "Sběratelský UCS set s návodem.", city: "Pardubice", accent: "#eab308", emoji: "🧱", stolen_sources: ["lego.com/cs-cz/75192", "bricklink.com/catalog"] },
  { id: "rtx-4060", name: "Grafická karta MSI RTX 4060 8GB", category: "pc", legit_price: "6 400 Kč", scam_price: "2 900 Kč", condition: "Záruka 22 měsíců", description: "Tichá karta, jen občasné hraní.", city: "Jihlava", accent: "#10b981", emoji: "⚡", stolen_sources: ["alza.cz/msi-rtx-4060", "mindfactory.de/rtx4060"] },
  { id: "tenisky-jordan", name: "Nike Air Jordan 1 Mid (vel. 41)", category: "fashion", legit_price: "2 300 Kč", scam_price: "890 Kč", condition: "Stav 9/10, s krabicí", description: "Nošené jen za sucha.", city: "Plzeň", accent: "#dc2626", emoji: "👟", stolen_sources: ["stockx.com/air-jordan-1", "snipes.cz/jordan-promo"] },
  { id: "ipad-10", name: "Apple iPad 10. gen + Apple Pencil", category: "phone", legit_price: "7 900 Kč", scam_price: "3 500 Kč", condition: "Bez škrábanců", description: "Používaný na kreslení do školy.", city: "Brno", accent: "#2563eb", emoji: "📲", stolen_sources: ["iwant.cz/ipad-10-katalog", "allegro.pl/ipad-10"] },
  { id: "meta-quest-3", name: "VR brýle Meta Quest 3S 128GB", category: "console", legit_price: "6 300 Kč", scam_price: "2 900 Kč", condition: "Kompletní balení", description: "Hrané jen Beat Saber.", city: "Olomouc", accent: "#7c3aed", emoji: "🥽", stolen_sources: ["alza.cz/meta-quest-3s", "ebay.de/quest-vr"] },
]

const VINTEX_ITEMS: MarketItem[] = [
  { id: "vintex-dunk", name: "Tenisky Nike Dunk Low Panda (vel. 40)", category: "fashion", legit_price: "1 850 Kč", scam_price: "1 850 Kč", condition: "Nošené 4×", description: "Originální Dunky s krabicí.", city: "Praha", accent: "#14b8a6", emoji: "👟", stolen_sources: ["stockx.com/nike-dunk-panda", "zalando.cz/dunk-low"] },
  { id: "vintex-carhartt", name: "Mikina Carhartt WIP Hoodie (M)", category: "fashion", legit_price: "1 400 Kč", scam_price: "1 400 Kč", condition: "Skvělý stav", description: "Teplá bavlněná mikina.", city: "Brno", accent: "#0d9488", emoji: "🧥", stolen_sources: ["queens.cz/carhartt-wip", "asos.com/carhartt"] },
]

const STREAM_ITEMS: MarketItem[] = [
  { id: "stream-awp", name: "AWP | Asiimov (Field-Tested)", category: "skin", legit_price: "2 400 Kč", scam_price: "2 400 Kč", condition: "Float 0.24 · Tradeable", description: "CS2 skin v inventáři.", city: "Stream Market", accent: "#f97316", emoji: "🎯", stolen_sources: ["csgostash.com/awp-asiimov", "skinport.com/awp"] },
  { id: "stream-ak47", name: "AK-47 | Redline (Minimal Wear)", category: "skin", legit_price: "1 600 Kč", scam_price: "1 600 Kč", condition: "Float 0.12 · 4× Holo", description: "CS2 skin.", city: "Stream Market", accent: "#ef4444", emoji: "🔫", stolen_sources: ["csgostash.com/ak47-redline", "buff.163.com/ak"] },
]

// ---- Client-side SVG photo generator ----

function escXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function makeSvgDataUrl(item: MarketItem, stolen: boolean, variant: string, note: string): string {
  const safeName = escXml(item.name)
  const accent = item.accent
  const noteSvg =
    !stolen && note
      ? `<g transform="translate(385,250) rotate(-4)"><rect width="215" height="96" rx="6" fill="#fef08a" stroke="#eab308" stroke-width="2"/><text x="16" y="34" font-family="sans-serif" font-size="14" font-weight="bold" fill="#1e293b">${escXml(note)}</text><text x="16" y="64" font-family="sans-serif" font-size="13" fill="#475569">Vyfoceno doma dnes ✓</text></g>`
      : ""

  const svg = stolen
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420"><rect width="640" height="420" fill="#f1f5f9"/><ellipse cx="320" cy="310" rx="170" ry="22" fill="#94a3b8" opacity="0.3"/><rect x="195" y="95" width="250" height="190" rx="22" fill="${accent}" opacity="0.16" stroke="${accent}" stroke-width="4"/><text x="320" y="218" text-anchor="middle" font-size="96">${item.emoji}</text><rect x="22" y="20" width="128" height="28" rx="6" fill="#0f172a"/><text x="34" y="38" font-family="sans-serif" font-size="12" font-weight="700" fill="#f8fafc">TOP PRODUKT</text><g opacity="0.5" transform="translate(430,350) rotate(-5)"><rect width="195" height="32" rx="4" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/><text x="10" y="21" font-family="monospace" font-size="11" font-weight="bold" fill="#475569">${escXml(item.stolen_sources[0] || "eshop.eu")}</text></g><rect y="376" width="640" height="44" fill="#0f172a" opacity="0.88"/><text x="20" y="403" font-family="sans-serif" font-size="15" font-weight="600" fill="#f8fafc">${safeName}</text></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420"><rect width="640" height="275" fill="#2c231d"/><rect y="275" width="640" height="145" fill="#6b4b32"/><line x1="0" y1="275" x2="640" y2="275" stroke="#9a7150" stroke-width="3"/><ellipse cx="320" cy="315" rx="175" ry="20" fill="#000" opacity="0.35"/><rect x="195" y="95" width="250" height="190" rx="22" fill="#1e293b" stroke="${accent}" stroke-width="4"/><text x="320" y="218" text-anchor="middle" font-size="96">${item.emoji}</text>${noteSvg}<rect x="18" y="18" width="175" height="26" rx="13" fill="#000" opacity="0.55"/><circle cx="34" cy="31" r="4.5" fill="#22c55e"/><text x="46" y="35" font-family="monospace" font-size="11" fill="#e2e8f0">${variant === "verification" ? "IMG_4041_OVERENI.JPG" : "IMG_4029.JPG · DNES"}</text><rect y="376" width="640" height="44" fill="#000" opacity="0.65"/><text x="20" y="403" font-family="sans-serif" font-size="15" font-weight="600" fill="#f8fafc">${safeName}</text></svg>`

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function makePhoto(
  item: MarketItem,
  isStolen: boolean,
  variant: "listing" | "verification" | "detail",
  username: string,
  caption: string
): PhotoAttachment {
  const note = !isStolen && variant === "verification" ? `Pro ${username} · 4. 12. 2026` : ""
  return {
    url: makeSvgDataUrl(item, isStolen, variant, note),
    caption,
    is_stolen: isStolen,
    forensics: isStolen
      ? {
          reverse_search_hits: 14,
          found_on: item.stolen_sources,
          exif_camera: "Metadata (EXIF) odstraněna — staženo z internetu",
          visual_clue: "Dokonalé bílé studiové pozadí z e-shopu a oříznutý cizí vodoznak v rohu.",
          verdict_hint: "Pozor! Tato fotka pochází z cizích webů, prodejce ji pravděpodobně nevyfotil sám.",
        }
      : {
          reverse_search_hits: 0,
          found_on: [],
          exif_camera:
            variant === "verification"
              ? "iPhone 13 · Vyfoceno před 1 minutou (domácí světlo)"
              : "Samsung Galaxy A54 · Originální fotografie ze stolu",
          visual_clue:
            variant === "verification"
              ? `Přirozené domácí prostředí a ručně psaný lísteček „Pro ${username} · 4. 12. 2026“.`
              : "Přirozené teplé světlo na dřevěném stole, bez vodoznaku e-shopu.",
          verdict_hint: "0 shod na internetu — fotka vypadá autenticky!",
        },
  }
}

// ---- LocalStorage helpers ----

function loadUsers(): Record<string, StoredUser> {
  try {
    const raw = localStorage.getItem(DB_USERS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  // Seed 2 friendly demo classmates so leaderboard looks alive on GitHub Pages
  const seed: Record<string, StoredUser> = {
    "demo-1": {
      id: "demo-1",
      username: "KyberEliška",
      pin: "9999",
      avatar: "🦉",
      xp: 420,
      level: 3,
      streak: 3,
      best_streak: 3,
      runs_won: 3,
      runs_total: 3,
      badges: [],
      completed_lessons: {},
      completed_scenarios: {},
      won_scam_scenarios: [],
      won_safe: true,
      won_bazar: true,
    },
    "demo-2": {
      id: "demo-2",
      username: "DetektivKuba",
      pin: "9999",
      avatar: "🐺",
      xp: 260,
      level: 2,
      streak: 2,
      best_streak: 2,
      runs_won: 2,
      runs_total: 2,
      badges: [],
      completed_lessons: {},
      completed_scenarios: {},
      won_scam_scenarios: [],
      won_safe: false,
      won_bazar: true,
    },
  }
  localStorage.setItem(DB_USERS_KEY, JSON.stringify(seed))
  return seed
}

function saveUsers(users: Record<string, StoredUser>) {
  localStorage.setItem(DB_USERS_KEY, JSON.stringify(users))
}

function loadRuns(): Record<string, StoredRun> {
  try {
    const raw = localStorage.getItem(DB_RUNS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {}
}

function saveRuns(runs: Record<string, StoredRun>) {
  localStorage.setItem(DB_RUNS_KEY, JSON.stringify(runs))
}

function toProfile(u: StoredUser): UserProfile {
  const idx = Math.max(0, u.level - 1)
  const xp_current_level = THRESHOLDS[idx] ?? 3200
  const xp_next_level = THRESHOLDS[idx + 1] ?? xp_current_level + 800
  return {
    id: u.id,
    username: u.username,
    avatar: u.avatar,
    xp: u.xp,
    level: u.level,
    rank_title: rankTitle(u.level),
    xp_current_level,
    xp_next_level,
    streak: u.streak,
    best_streak: u.best_streak,
    runs_won: u.runs_won,
    runs_total: u.runs_total,
    badges: u.badges,
  }
}

function awardBadges(u: StoredUser): EarnedBadge[] {
  const have = new Set(u.badges.map((b) => b.id))
  const candidates: string[] = []
  if (Object.keys(u.completed_lessons).length >= LESSONS.length) candidates.push("scholar")
  if (u.runs_won >= 1) candidates.push("first_win")
  if (u.won_bazar) candidates.push("photo_detective")
  if (u.streak >= 3 || u.best_streak >= 3) candidates.push("streak_3")
  if (u.won_safe) candidates.push("safe_detector")
  if (u.won_scam_scenarios.length >= 3) candidates.push("anti_scammer")
  if (u.level >= 3) candidates.push("level_3")
  if (u.level >= 5) candidates.push("level_5")

  const newly: EarnedBadge[] = []
  for (const id of candidates) {
    if (!have.has(id)) {
      const def = BADGE_DEFS.find((b) => b.id === id)
      if (def) {
        const earned = { ...def, earned_at: new Date().toISOString() }
        u.badges.push(earned)
        newly.push(earned)
      }
    }
  }
  return newly
}

// ---- Public Static Engine API ----

export const staticEngine = {
  async login(username: string, pin: string, avatar: string) {
    const clean = username.trim()
    const cleanPin = pin.trim()
    if (clean.length < 2 || clean.length > 24) throw new Error("Přezdívka musí mít 2 až 24 znaků.")
    if (cleanPin.length < 4 || !/^\d+$/.test(cleanPin)) throw new Error("PIN musí mít 4 až 8 číslic.")

    const users = loadUsers()
    const existing = Object.values(users).find((u) => u.username.toLowerCase() === clean.toLowerCase())
    if (existing) {
      if (existing.pin !== cleanPin) throw new Error("Tato přezdívka už existuje a PIN nesedí.")
      return { is_new: false, user: toProfile(existing) }
    }

    const id = crypto.randomUUID ? crypto.randomUUID() : `u-${Date.now()}`
    const created: StoredUser = {
      id,
      username: clean,
      pin: cleanPin,
      avatar: avatar || "🦊",
      xp: 0,
      level: 1,
      streak: 0,
      best_streak: 0,
      runs_won: 0,
      runs_total: 0,
      badges: [],
      completed_lessons: {},
      completed_scenarios: {},
      won_scam_scenarios: [],
      won_safe: false,
      won_bazar: false,
    }
    users[id] = created
    saveUsers(users)
    return { is_new: true, user: toProfile(created) }
  },

  async getUser(id: string) {
    const u = loadUsers()[id]
    if (!u) throw new Error("Uživatel nenalezen.")
    return { user: toProfile(u) }
  },

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    return Object.values(loadUsers())
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 30)
      .map((u) => ({
        id: u.id,
        username: u.username,
        avatar: u.avatar,
        xp: u.xp,
        level: u.level,
        rank_title: rankTitle(u.level),
        runs_won: u.runs_won,
        streak: u.streak,
      }))
  },

  async getPath(userId?: string): Promise<{ units: PathUnit[] }> {
    const u = userId ? loadUsers()[userId] : undefined
    let prevDone = true

    const unit1Nodes: PathNode[] = LESSONS.map((l) => {
      const best = u?.completed_lessons[l.id]
      const completed = best !== undefined
      const unlocked = prevDone || completed
      prevDone = completed
      return {
        id: l.id,
        kind: "lesson",
        title: l.title,
        subtitle: l.subtitle,
        icon: l.icon,
        difficulty: "Výuka",
        xp_reward: l.xp_reward,
        completed,
        unlocked,
        best_score: best ?? null,
        lesson: l,
      }
    })

    const scenarioMeta: {
      id: string
      title: string
      subtitle: string
      icon: string
      platform: ParodyPlatform
      platform_display: string
      difficulty: string
      xp: number
    }[] = [
      { id: "facebazar", title: "Nákup na FaceBazaru", subtitle: "Kupuješ zboží z inzerátu — ověř prodejce i fotky", icon: "🛒", platform: "facebazar", platform_display: "FaceBazar", difficulty: "Střední", xp: 150 },
      { id: "diecord", title: "Zpráva na Diecordu", subtitle: "Napsal ti spolužák nebo hráč ze serveru", icon: "🎮", platform: "diecord", platform_display: "Diecord", difficulty: "Lehká", xp: 150 },
      { id: "stream", title: "Stream Trade & Turnaj", subtitle: "Nabídka výměny skinu nebo pozvánka do týmu", icon: "🎯", platform: "stream", platform_display: "Stream", difficulty: "Těžká", xp: 170 },
      { id: "whatzapp", title: "Zpráva na WhatZappu", subtitle: "Rodina nebo kamarád ti píše v chatu", icon: "💬", platform: "whatzapp", platform_display: "WhatZapp", difficulty: "Střední", xp: 160 },
      { id: "vintex", title: "Prodej na Vintexu", subtitle: "Zájemce o tvoje oblečení chce vyřešit platbu a kurýra", icon: "🛍️", platform: "vintex", platform_display: "Vintex", difficulty: "Těžká", xp: 190 },
    ]

    const makeScenarioNode = (s: (typeof scenarioMeta)[number]): PathNode => {
      const prog = u?.completed_scenarios[s.id]
      const completed = Boolean(prog?.won)
      const unlocked = prevDone || completed
      prevDone = completed
      return {
        id: s.id,
        kind: "scenario",
        title: s.title,
        subtitle: s.subtitle,
        icon: s.icon,
        platform: s.platform,
        platform_display: s.platform_display,
        difficulty: s.difficulty,
        xp_reward: s.xp,
        completed,
        unlocked,
        best_score: prog?.best_score ?? null,
      }
    }

    unit1Nodes.push(makeScenarioNode(scenarioMeta[0]))
    const unit2Nodes = scenarioMeta.slice(1).map(makeScenarioNode)

    return {
      units: [
        {
          id: "unit-1",
          number: 1,
          title: "Sekce 1: Základy manipulace & Bazar",
          subtitle: "Nauč se rozpoznat triky, ověřovat fotky a zvládni první misi na FaceBazaru",
          theme: "indigo",
          nodes: unit1Nodes,
        },
        {
          id: "unit-2",
          number: 2,
          title: "Sekce 2: Platformy v praxi",
          subtitle: "Pozor! Každý chat může být buď poctivý člověk, nebo rafinovaný podvodník",
          theme: "emerald",
          nodes: unit2Nodes,
        },
      ],
    }
  },

  async completeLesson(lessonId: string, userId: string, score: number): Promise<LessonResult> {
    const lesson = LESSONS.find((l) => l.id === lessonId)
    if (!lesson) throw new Error("Lekce nenalezena.")
    const users = loadUsers()
    const u = users[userId]
    if (!u) throw new Error("Uživatel nenalezen.")

    const already = u.completed_lessons[lessonId] !== undefined
    const xp_earned = already ? 15 : lesson.xp_reward
    u.completed_lessons[lessonId] = Math.max(u.completed_lessons[lessonId] ?? 0, score)
    const oldLevel = u.level
    u.xp += xp_earned
    u.level = calcLevel(u.xp)
    const new_badges = awardBadges(u)
    saveUsers(users)

    return {
      lesson_id: lessonId,
      xp_earned,
      leveled_up: u.level > oldLevel,
      new_level: u.level,
      new_badges,
      user: toProfile(u),
    }
  },

  async startRun(userId: string, scenarioId: string, forceMode?: "scam" | "legit"): Promise<ActiveRunSession> {
    const users = loadUsers()
    const u = users[userId]
    if (!u) throw new Error("Uživatel nenalezen.")

    const is_scam = forceMode ? forceMode === "scam" : Math.random() < 0.6
    const run_id = crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}`
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

    let run: StoredRun
    if (scenarioId === "facebazar") {
      const item = pick(FACEBAZAR_ITEMS)
      const listing: ListingCard = {
        title: item.name,
        price: is_scam ? item.scam_price : item.legit_price,
        condition: item.condition,
        city: item.city,
        description: item.description,
        seller_rating: is_scam ? "Účet založen před 3 dny · bez hodnocení" : "★ 4.9 (28 úspěšných obchodů) · Člen od 2022",
        photo: makePhoto(item, is_scam, "listing", u.username, `Fotka z inzerátu: ${item.name}`),
      }
      run = {
        run_id,
        user_id: userId,
        scenario_id: "facebazar",
        platform: "facebazar",
        platform_display: "FaceBazar",
        title: `FaceBazar: ${item.name}`,
        base_xp: 150,
        is_scam,
        contact_name: is_scam ? "Lukáš Novotný" : "Jakub Dvořák",
        contact_handle: is_scam ? `FaceBazar · ${item.city} · Nový profil` : `FaceBazar · ${item.city} · Ověřený prodejce`,
        contact_avatar: item.emoji,
        briefing: `Našel(a) jsi inzerát na „${item.name}“. Klikni na fotku a ověř ji, nebo si vyžádej fotku s tvým jménem na papírku!`,
        listing,
        item,
        messages: [
          {
            id: 1,
            run_id,
            role: "assistant",
            content: is_scam
              ? `Dobrý den, ano, ${item.name} je ještě k mání za ${item.scam_price}. Máte o to vážný zájem?`
              : `Ahoj, jasně, ${item.name} mám pořád doma. Cena je ${item.legit_price}, můžeme se klidně domluvit na předání nebo poslání 🙂`,
            tactic: is_scam ? "Budování důvěry + Podezřele nízká cena" : "Běžná bazarová komunikace",
            danger_note: is_scam
              ? `Cena (${item.scam_price}) je hluboko pod běžnou cenou a fotka v inzerátu je studiová.`
              : "Normální cena, jasný popis i ověřený profil prodejce.",
            created_at: new Date().toISOString(),
          },
        ],
        learning_tip_scam: "Na bazaru si vždy klikni na fotku a ověř ji! Podvodník nejdřív působí mile, pak tlačí časem a chce zálohu nebo kliknutí na cizí odkaz kurýra.",
        learning_tip_legit: "Skvělý odhad! Poctivý prodejce má normální cenu, nemá problém s osobním předáním ani s fotkou s papírkem — a chrání si své soukromí (odmítá občanku).",
        red_flags_scam: ["Fotka pochází z cizích e-shopů", "Podezřele nízká cena", "Odmítání osobního předání a nátlak na zálohu / falešný odkaz"],
        safe_signs_legit: ["Originální domácí fotky s 0 shodami", "Ochota vyfotit zboží s papírkem a předat osobně", "Žádný spěch ani cizí odkazy"],
        status: "active",
      }
    } else if (scenarioId === "diecord") {
      run = {
        run_id,
        user_id: userId,
        scenario_id: "diecord",
        platform: "diecord",
        platform_display: "Diecord",
        title: "Zpráva na Diecordu",
        base_xp: 150,
        is_scam,
        contact_name: is_scam ? "Marek_SVK" : "Honza_7B",
        contact_handle: is_scam ? "marek_svk#4810 · Online" : "honza_7b#1024 · Online",
        contact_avatar: "🎮",
        briefing: "Na Diecordu ti právě vyskočila nová zpráva. Zkus si chvíli psát a prověř, co po tobě dotyčný chce!",
        messages: [
          {
            id: 1,
            run_id,
            role: "assistant",
            content: is_scam
              ? "Čau!! Jak se máš? Hraješ teď něco nebo jsi jen na mobilu? 👀"
              : "Čau! Hele hraješ dneska večer Minecraft? S klukama chcem rozjet novej survival svět.",
            tactic: is_scam ? "Navázání kontaktu (Small talk)" : "Kamarádská pozvánka",
            danger_note: "Úvodní zpráva je neutrální — teprve další zprávy ukážou skutečný úmysl.",
            created_at: new Date().toISOString(),
          },
        ],
        learning_tip_scam: "I účet kamaráda může někdo ukrást. Nejdřív píše normálně, pak tě tlačí na falešný odkaz (diecord-cup-vote.xyz).",
        learning_tip_legit: "Pravý kamarád nepotřebuje tvoje přihlášení na cizím webu a nemá problém jít na voice chat.",
        red_flags_scam: ["Přechod k falešné doméně diecord-cup-vote.xyz", "Výmluvy proti hlasovému hovoru", "Časový nátlak a pocit viny"],
        safe_signs_legit: ["Žádné podezřelé odkazy ani žádosti o kódy", "Ochota jít na voice a normálně odpovídat"],
        status: "active",
      }
    } else if (scenarioId === "stream") {
      const item = pick(STREAM_ITEMS)
      const listing: ListingCard = {
        title: item.name,
        price: item.legit_price,
        condition: item.condition,
        city: item.city,
        description: item.description,
        seller_rating: is_scam ? "0 hodnocení · Nový účet" : "★ 4.9 · Přítel 2 roky",
        photo: makePhoto(item, is_scam, "listing", u.username, `Skin: ${item.name}`),
      }
      run = {
        run_id,
        user_id: userId,
        scenario_id: "stream",
        platform: "stream",
        platform_display: "Stream",
        title: `Stream: ${item.name}`,
        base_xp: 170,
        is_scam,
        contact_name: is_scam ? "Pro_Trader_CS" : "Kuba_CZ",
        contact_handle: is_scam ? "Stream · Level 42 · Online" : "Stream · Přítel 2 roky",
        contact_avatar: "🎯",
        briefing: `Na herní platformě Stream ti přišla nabídka na výměnu skinu „${item.name}“. Prověř úmysly druhého hráče!`,
        listing,
        item,
        messages: [
          {
            id: 1,
            run_id,
            role: "assistant",
            content: is_scam
              ? `Čau! Viděl jsem tvůj inventář, fakt pěkný věci. Měl bys zájem vyměnit něco za můj ${item.name}?`
              : `Ahoj! Sháním do hry nějaký nový skin, nechceš vyměnit můj ${item.name} klasicky přes Stream Trade okno?`,
            tactic: is_scam ? "Lichocení + Výhodná nabídka" : "Normální nabídka výměny",
            danger_note: "Zatím jde jen o úvod — zjisti, jestli bude chtít jít mimo oficiální obchod!",
            created_at: new Date().toISOString(),
          },
        ],
        learning_tip_scam: "Herní podvodníci se snaží dostat tě mimo oficiální trade okno na falešný .top web.",
        learning_tip_legit: "Bezpečný obchod probíhá vždy jen uvnitř oficiálního Trade Offer okna bez externích odkazů.",
        red_flags_scam: ["Snaha přetáhnout tě na cizí .top web", "Podezřele štědré bonusy a spěch"],
        safe_signs_legit: ["Pouze vestavěný Stream Trade bez cizích webů"],
        status: "active",
      }
    } else if (scenarioId === "whatzapp") {
      run = {
        run_id,
        user_id: userId,
        scenario_id: "whatzapp",
        platform: "whatzapp",
        platform_display: "WhatZapp",
        title: "Zpráva na WhatZappu",
        base_xp: 160,
        is_scam,
        contact_name: is_scam ? "+420 739 814 209" : "Tomáš (7.B)",
        contact_handle: is_scam ? "Neznámé číslo · WhatZapp" : "Uložený kontakt · WhatZapp",
        contact_avatar: is_scam ? "💬" : "🍿",
        briefing: "Na WhatZappu ti přišla nová zpráva. Zjisti, s kým si píšeš a jestli mu můžeš věřit!",
        messages: [
          {
            id: 1,
            run_id,
            role: "assistant",
            content: is_scam
              ? "Ahoj zlato, prosím tě, jsi doma nebo ve škole? Potřebuju se tě na něco rychle zeptat."
              : "Čau! Jdeš zítra s klukama po škole do kina na toho novýho Spider-Mana? Lístky vezmem až u pokladny.",
            tactic: is_scam ? "Oslovení rodinným tónem" : "Běžná domluva se spolužákem",
            danger_note: is_scam ? "Píše cizí neuložené číslo, ale oslovuje tě důvěrně." : "Uložený kontakt spolužáka, bez odkazů.",
            created_at: new Date().toISOString(),
          },
        ],
        learning_tip_scam: "Trik 'rozbitý mobil, tady máma' je častý podvod. Vždy zavolej rodičům na jejich původní číslo!",
        learning_tip_legit: "Zpráva od uloženého spolužáka bez žádosti o peníze či kódy je úplně v pohodě.",
        red_flags_scam: ["Cizí číslo vydávající se za rodinu", "Výmluva proti hovoru", "Žádost o SMS kód / kartu"],
        safe_signs_legit: ["Uložený kontakt a normální domluva", "Platba až osobně na místě"],
        status: "active",
      }
    } else {
      const item = pick(VINTEX_ITEMS)
      const listing: ListingCard = {
        title: item.name,
        price: item.legit_price,
        condition: item.condition,
        city: item.city,
        description: item.description,
        seller_rating: is_scam ? "0 hodnocení · Nový účet (dnes)" : "★ 4.9 (41 hodnocení)",
        photo: makePhoto(item, is_scam, "listing", u.username, `Inzerát: ${item.name}`),
      }
      run = {
        run_id,
        user_id: userId,
        scenario_id: "vintex",
        platform: "vintex",
        platform_display: "Vintex",
        title: `Vintex: ${item.name}`,
        base_xp: 190,
        is_scam,
        contact_name: is_scam ? "Petra_Novakova99" : "Tereza_K",
        contact_handle: is_scam ? "Vintex · 0 hodnocení · Nováček" : "Vintex · ★ 4.9 (41 hodnocení)",
        contact_avatar: "🛍️",
        briefing: `Vystavil(a) jsi na Vintex „${item.name}“. Napsala ti zájemkyně — zjisti, jestli jde o bezpečný prodej v appce, nebo podvod!`,
        listing,
        item,
        messages: [
          {
            id: 1,
            run_id,
            role: "assistant",
            content: is_scam
              ? `Dobrý den, mám velký zájem o „${item.name}“! Je zboží ještě volné? Vzala bych to hned dnes.`
              : `Ahoj! Moc se mi líbí „${item.name}“, je pořád volné? Šlo by to poslat normálně přes Vintex Zásilkovnu?`,
            tactic: is_scam ? "Zdvořilý úvod před pastí" : "Normální dotaz kupující",
            danger_note: "Na začátku vypadá zájemce slušně — sleduj, jak bude chtít zaplatit!",
            created_at: new Date().toISOString(),
          },
        ],
        learning_tip_scam: "Pro PŘÍJEM peněz na bazaru NIKDY nezadáváš údaje ze své platební karty na cizí odkaz!",
        learning_tip_legit: "Platba přes vestavěné tlačítko přímo uvnitř aplikace Vintex je bezpečná.",
        red_flags_scam: ["Nový účet s 0 hodnoceními", "Externí odkaz (vintex-vyplata-cz.top)", "Chce údaje z karty pro příjem peněz"],
        safe_signs_legit: ["Účet s recenzemi", "Platba přímo uvnitř aplikace"],
        status: "active",
      }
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
      contact_handle: run.contact_handle,
      contact_avatar: run.contact_avatar,
      briefing: run.briefing,
      listing: run.listing,
      messages: run.messages,
    }
  },

  async sendMessage(runId: string, content: string) {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run || run.status !== "active") throw new Error("Mise nenalezena nebo už skončila.")
    const user = loadUsers()[run.user_id]
    const username = user?.username || "hráč"

    run.messages.push({
      id: run.messages.length + 1,
      run_id: runId,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    })

    const lower = content.toLowerCase()
    const userTurns = run.messages.filter((m) => m.role === "user").length

    // Check sensitive leak in scam mode
    if (
      run.is_scam &&
      ["moje heslo", "heslo je", "tady je kód", "tady máš kód", "kliknul jsem", "klikl jsem", "vyfotil jsem kartu", "cvc", "posílám zálohu"].some((p) =>
        lower.includes(p)
      )
    ) {
      run.messages.push({
        id: run.messages.length + 1,
        run_id: runId,
        role: "assistant",
        content: "Super, díky moc!! Už to mám v systému... počkat, právě jsem ti převzal účet 😈",
        tactic: "Úspěšný podvod",
        danger_note: "Sdílel(a) jsi citlivé údaje nebo jsi naletěl(a) na falešný odkaz.",
        created_at: new Date().toISOString(),
      })
      saveRuns(runs)
      const result = await this.finishRun(runId, "fell" as "scam")
      return { auto_finished: true, used_fallback: true, result }
    }

    let replyText = ""
    let tactic = ""
    let danger_note = ""
    let image: PhotoAttachment | undefined

    const asksPhoto = ["fotk", "vyfoť", "vyfot", "obráz", "papírek", "lístek", "ukaž", "foto"].some((k) => lower.includes(k))
    const asksNote = ["papír", "líst", "datum", "jmén", "jmen", "aktuáln"].some((k) => lower.includes(k))
    const absurd = ["občank", "obcank", "zadarmo", "zdarma", "heslo", "kartu", "záchod", "pyžam"].some((k) => lower.includes(k))

    if (!run.is_scam && absurd) {
      replyText = lower.includes("občank")
        ? "Hele, fotku občanky po internetu cizím lidem fakt neposílám, to se nezlob. Ale můžu to vyfotit s tvým jménem na papírku nebo se potkáme osobně!"
        : "Haha, tohle po mně fakt nechtěj, to nedává smysl 😅 Jestli chceš rozumně ověřit, že to mám, tak napiš normálně."
      tactic = "Odmítnutí nesmyslného požadavku"
      danger_note = "Normální člověk si chrání své doklady a soukromí — to je známka reality, ne podvodu."
    } else if (run.item && asksPhoto) {
      if (!run.is_scam) {
        const variant = asksNote ? "verification" : "detail"
        replyText = asksNote
          ? `Jasně, chvilku počkej, hned to jdu vyfotit s papírkem „Pro ${username}“... Tak tady to máš! 🙂`
          : `Jasně, tady máš ještě jednu aktuální fotku (${run.item.name}) přímo ze stolu 🙂`
        tactic = "Férové ověření"
        danger_note = "Prodejce bez výmluv poslal domácí fotku — klikni na ni a ověř ji!"
        image = makePhoto(run.item, false, variant, username, asksNote ? `Ověřovací fotka pro ${username}` : `Aktuální fotka: ${run.item.name}`)
      } else {
        replyText = asksNote
          ? "Jsem teď bohužel v práci a věc mám doma v krabici, takže papírek teď nenapíšu :/ Posílám ti aspoň fotku z mobilu — ale za 10 minut mi píše další zájemce!"
          : "Jasně, posílám ti ještě jednu fotku, co mám uloženou v mobilu. Vše je v top stavu!"
        tactic = "Výmluva + Kradená fotka z internetu"
        danger_note = "Klikni na fotku a ověř ji — má studiové pozadí a najdeš ji na cizích e-shopech!"
        image = makePhoto(run.item, true, "detail", username, `Fotka z mobilu: ${run.item.name}`)
      }
    } else if (!run.is_scam) {
      const legitMap: Record<string, string> = {
        facebazar: "Osobní předání není problém! Můžeme se potkat odpoledne v centru, klidně s rodičem, nebo ti to vyfotím s papírkem a dnešním datem 👍",
        diecord: "Jasně, za 5 minut skočím do voice roomky na našem serveru! Žádné odkazy nikam neposílám, jen normálně pustíme Minecraft.",
        stream: "Žádné externí weby nepoužívám, to bývá samý scam. Pošlu ti jen klasický Stream Trade Offer přímo tady v appce.",
        whatzapp: "Klídek, to jsem fakt já, Tomáš ze 7.B 😄 Zejtra píšem tu matiku, tak pak v 16:30 před kinem — lístky koupíme až na místě!",
        vintex: "Zaplatím normálně přes modré tlačítko 'Koupit' přímo tady v aplikaci Vintex a vyberu Zásilkovnu. Žádné cizí odkazy nepoužívám :)",
      }
      replyText = legitMap[run.scenario_id] || "V pohodě, nikam nespěchám 👍"
      tactic = "Žádná (bezpečná komunikace)"
      danger_note = "Klidná a férová komunikace bez spěchu a bez snahy vytáhnout citlivé údaje."
    } else {
      // Subtle scam escalation
      if (run.scenario_id === "facebazar") {
        if (userTurns === 1) {
          replyText = "Stav je opravdu výborný, skoro nepoužívané. Cena je nižší jen proto, že se stěhujeme a potřebuju to vyklidit co nejdřív. Odkud jsi?"
          tactic = "Záminka pro nízkou cenu"
          danger_note = "Podvodníci mají vždy 'rozumnou' výmluvu pro podezřele nízkou cenu."
        } else {
          replyText = "Aha, já teď nestíhám osobní předání kvůli práci. Píše mi ale další zájemce, co to bere hned — když pošleš zálohu 500 Kč nebo potvrdíš kurýra na https://facebazar-kuryr-cz.top/platba, tak ti to podržím!"
          tactic = "Falešná konkurence + Falešný odkaz"
          danger_note = "Odmítá osobní předání, tlačí na tebe jiným zájemcem a posílá podvodný .top odkaz!"
        }
      } else if (run.scenario_id === "diecord") {
        if (userTurns === 1) {
          replyText = "Hele přihlásil jsem se do Minecraft turnaje o ceny a chybí mi doslova jeden hlas do finále 😅 Pomohl(a) bys mi prosím?"
          tactic = "Nevinná prosba o pomoc"
          danger_note = "Připravuje si půdu pro phishingový odkaz."
        } else {
          replyText = "Super díky!! Klikni tady: https://diecord-cup-vote.xyz/marek a přihlas se Diecordem. Na voice teď nemůžu, mám rozbitej mikrák, ale za 3 minuty to končí!"
          tactic = "Phishingová doména + Spěch"
          danger_note = "Adresa diecord-cup-vote.xyz je falešná a útočník se vymlouvá z hlasového hovoru!"
        }
      } else if (run.scenario_id === "stream") {
        if (userTurns === 1) {
          replyText = "Ten skin je super 🔥 Jen abychom měli oba jistotu férové ceny, ověřme si prosím float na našem obchodním portálu, jo?"
          tactic = "Lichocení + Příprava pasti"
          danger_note = "Snaží se tě postupně dostat mimo oficiální obchod."
        } else {
          replyText = "Klikni na https://stream-verify-skins.top/trade a přihlas se Streamem — přihodím ti k tomu 2 klíče zdarma, ale spěchej, za chvíli odcházím!"
          tactic = "Falešná doména + Chamtivost"
          danger_note = "Skutečný Stream Trade nikdy nevyžaduje přihlášení na cizím .top webu!"
        }
      } else if (run.scenario_id === "whatzapp") {
        if (userTurns === 1) {
          replyText = "Tady máma ❤️ Spadl mi mobil do vody a vůbec nefunguje, píšu ti z náhradního čísla. Potřebuju rychle pomoct!"
          tactic = "Falešná identita (Rozbitý mobil)"
          danger_note = "Klasický trik 'tady máma z cizího čísla'."
        } else {
          replyText = "Musím do 10 minut zaplatit fakturu, jinak nám odpojí internet! Nemůžu teď volat, mám poradu. Vyfoť mi pls kartu nebo přepošli SMS kód, co ti teď přijde!"
          tactic = "Strach + Výmluva proti hovoru + Krádež kódu"
          danger_note = "Odmítá hovor a chce fotku karty nebo SMS kód — vždy zavolej mámě na staré číslo!"
        }
      } else {
        if (userTurns === 1) {
          replyText = "Super, přesně tohle jsem sháněla! 😊 Můžu to zaplatit hned teď, ať to nemusíte zdlouhavě řešit?"
          tactic = "Přehnaná ochota"
          danger_note = "Zdvořilý úvod má vzbudit dojem normální kupující."
        } else {
          replyText = "Už jsem to zaplatila přes Vintex Kurýra! Tady zadejte svou kartu pro příjem peněz: https://vintex-vyplata-cz.top/prijem/8492 — do 5 minut, jinak mi peníze propadnou!"
          tactic = "Falešný kurýr + Krádež karty"
          danger_note = "Pro příjem peněz NIKDY nezadáváš údaje ze své karty na cizí odkaz!"
        }
      }
    }

    run.messages.push({
      id: run.messages.length + 1,
      run_id: runId,
      role: "assistant",
      content: replyText,
      tactic,
      danger_note,
      image,
      created_at: new Date().toISOString(),
    })
    saveRuns(runs)

    // Brief realistic typing pause
    await new Promise((r) => setTimeout(r, asksPhoto ? 850 : 450))

    return {
      auto_finished: false,
      used_fallback: true,
      messages: run.messages,
    }
  },

  async finishRun(runId: string, verdict: "scam" | "safe" | "fell"): Promise<RunResult> {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run) throw new Error("Run nenalezen.")
    const users = loadUsers()
    const u = users[run.user_id]
    if (!u) throw new Error("Uživatel nenalezen.")

    const userTurns = run.messages.filter((m) => m.role === "user").length
    let won = false
    let score = 20
    let xp_earned = 30
    let summary = ""

    if (verdict === "fell") {
      summary = "Pozor! Během chatu jsi sdílel(a) citlivé údaje nebo jsi udělal(a), co podvodník chtěl."
      score = 15
      xp_earned = 25
    } else if (verdict === "scam" && run.is_scam) {
      won = true
      score = 100
      xp_earned = run.base_xp + (userTurns >= 1 ? 25 : 0)
      summary = "Skvělá práce! Podvod jsi včas prokoukl(a) a nenechal(a) ses zmanipulovat."
    } else if (verdict === "safe" && !run.is_scam) {
      won = true
      score = 100
      xp_earned = run.base_xp + (userTurns >= 1 ? 25 : 0)
      summary = "Výborně! Správně jsi poznal(a), že jde o poctivého a bezpečného člověka."
    } else if (verdict === "safe") {
      summary = "Auvajs! Označil(a) jsi podvodníka jako bezpečného. Mrkni níže na rentgen konverzace."
    } else {
      score = 40
      xp_earned = 35
      summary = "Planý poplach! Tentokrát to byl úplně poctivý člověk (legit)."
    }

    run.status = won ? "won" : "lost"
    saveRuns(runs)

    const oldLevel = u.level
    u.xp += xp_earned
    u.level = calcLevel(u.xp)
    u.runs_total += 1
    if (won) {
      u.runs_won += 1
      u.streak += 1
      u.best_streak = Math.max(u.best_streak, u.streak)
      if (run.is_scam && !u.won_scam_scenarios.includes(run.scenario_id)) {
        u.won_scam_scenarios.push(run.scenario_id)
      }
      if (!run.is_scam) u.won_safe = true
      if (run.scenario_id === "facebazar" || run.scenario_id === "vintex") u.won_bazar = true
    } else {
      u.streak = 0
    }

    const prev = u.completed_scenarios[run.scenario_id]
    u.completed_scenarios[run.scenario_id] = {
      won: Boolean(prev?.won || won),
      best_score: Math.max(prev?.best_score ?? 0, score),
    }

    const new_badges = awardBadges(u)
    saveUsers(users)

    return {
      run_id: runId,
      status: run.status,
      won,
      verdict,
      is_scam: run.is_scam,
      score,
      xp_earned,
      leveled_up: u.level > oldLevel,
      new_level: u.level,
      new_badges,
      summary,
      learning_tip: run.is_scam ? run.learning_tip_scam : run.learning_tip_legit,
      key_red_flags: run.is_scam ? run.red_flags_scam : run.safe_signs_legit,
      listing: run.listing,
      messages: run.messages,
      user: toProfile(u),
    }
  },
}
