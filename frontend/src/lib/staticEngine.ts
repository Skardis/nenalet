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
  SideContactPublic,
  UserProfile,
} from "./api"

interface SideContactSpecStatic extends SideContactPublic {
  offline_when_legit?: boolean
  offline_notice?: string
  scam_reply: string
  legit_reply: string
}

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
  side_contacts?: SideContactSpecStatic[]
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
    icon: "brain",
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
    ],
    quiz_pool: [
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
        explanation: "Jakmile na tebe někdo tlačí časem, zpomal a ověř si ho jiným kanálem nebo kontrolní otázkou.",
      },
      {
        id: "l1-q2",
        kind: "quiz",
        title: "Poznáš manipulaci?",
        body: "Cizí číslo na WhatZappu píše: „Tady máma! Spadl mi mobil, musím hned zaplatit fakturu, jinak nám odpojí internet! Pošli mi SMS kód.“ Co je tady hlavní trik?",
        options: [
          "Běžná rodinná zpráva bez rizika",
          "Kombinace strachu, umělého spěchu a vydávání se za blízkého",
          "Technická chyba mobilního operátora",
        ],
        correct_index: 1,
        explanation: "Podvodník spojuje emoce (máma v problémech) se strachem (odpojení internetu), abys nevědomky poslal(a) kód.",
      },
      {
        id: "l1-q3",
        kind: "quiz",
        title: "Pocit viny v chatu",
        body: "Spolužák v chatu tvrdí: „Když mi nepřepošleš ten ověřovací kód, smažou mi celý účet a bude to jen tvoje chyba!“ Jak bys měl(a) reagovat?",
        options: [
          "Kód mu raději pošlu, nechci mít na svědomí jeho účet",
          "Odmítnu, SMS a ověřovací kódy nikomu neposílám, a ověřím si ho osobně",
          "Pošlu mu aspoň polovinu kódu",
        ],
        correct_index: 1,
        explanation: "Citové vydírání a výčitky mají vypnout tvoje kritické myšlení. Ověřovací kód je vždy jen pro tvůj vlastní účet.",
      },
      {
        id: "l1-q4",
        kind: "quiz",
        title: "Poslední šance před půlnocí",
        body: "Na Instakramu ti přijde DM: „GRATULUJEME! Vyhrál(a) jsi nový mobil, ale musíš se přihlásit do 5 minut, jinak ho dáme dalšímu.“ Co je za tím?",
        options: [
          "Umělý časový nátlak, abys neměl(a) čas zkontrolovat podvod",
          "Skvělé štěstí v soutěži, do které ses ani nepřihlásil(a)",
          "Standardní pravidlo všech skutečných soutěží",
        ],
        correct_index: 0,
        explanation: "Skutečné soutěže, do kterých ses nepřihlásil(a), neexistují a nedávají ti 5 minut na zadání hesla.",
      },
      {
        id: "l1-q5",
        kind: "quiz",
        title: "Tlak na soukromí",
        body: "Někdo na síti ti napíše: „Mám pro tebe super nabídku, ale hlavně o tom neříkej rodičům ani učitelům, jinak o to přijdeš!“ Co to znamená?",
        options: [
          "Jde o exkluzivní tajný klub pro vybrané hráče",
          "Velký varovný znak - podvodník se snaží tě izolovat od pomoci",
          "Normální pravidlo ochrany osobních údajů",
        ],
        correct_index: 1,
        explanation: "Kdo tě nutí tajit konverzaci před rodiči nebo dospělými, ví, že by ho dospělý okamžitě prokoukl.",
      },
      {
        id: "l1-q6",
        kind: "quiz",
        title: "Vyhrožování blokací účtu",
        body: "Uživatelská podpora s přezdívkou „AdminSupport99“ ti píše: „Tvůj účet byl nahlášen! Jestli do 10 minut neověříš heslo, navždy ho smažeme.“ Je to pravé?",
        options: [
          "Ano, administrátoři vždy píšou do soukromých zpráv s odpočtem",
          "Ne, oficiální podpora po tobě nikdy nechce heslo pod pohrůžkou smazání",
          "Ano, pokud má účet profilovou fotku s logem",
        ],
        correct_index: 1,
        explanation: "Oficiální podpora nikdy nežádá tvoje heslo v soukromém chatu ani nestraší okamžitým smazáním.",
      },
      {
        id: "l1-q7",
        kind: "quiz",
        title: "Jak poznat poctivou komunikaci?",
        body: "Prodávající na bazaru ti v chatu klidně odpoví na dotazy, nevadí mu osobní předání a napíše: „Klidně si to promysli do zítřka.“ Jak působí?",
        options: [
          "Podezřele, poctiví lidé vždy spěchají",
          "Důvěryhodně, netlačí na tebe a respektuje ověření",
          "Podvodně, protože nechce zálohu hned teď",
        ],
        correct_index: 1,
        explanation: "Kdo má čisté úmysly, nebrání se otázkám, času na rozmyšlenou ani bezpečnému způsobu předání.",
      },
      {
        id: "l1-q8",
        kind: "quiz",
        title: "Falešná exkluzivita na bazaru",
        body: "Prodávající sluchátek píše: „Za tu cenu mi už píšou další 4 zájemci, kdo pošle zálohu do 5 minut na účet, ten je bere!“ Co dělá?",
        options: [
          "Vyvíjí umělý spěch, abys poslal(a) peníze bez ověření",
          "Chce ti pomoct získat slevu",
          "Dodržuje zákonná pravidla prodeje",
        ],
        correct_index: 0,
        explanation: "Smyšlení další zájemci a pětiminutový limit jsou klasický trik, jak tě donutit zaplatit bez kontroly.",
      },
      {
        id: "l1-q9",
        kind: "quiz",
        title: "Kamarád chce půjčit peníze",
        body: "Z profilu kamarádky přijde zpráva: „Ahoj, jsem v průšvihu, pošli mi rychle 500 Kč na tento cizí účet, vysvětlím ti to zítra!“ Jak to ověříš?",
        options: [
          "Pošlu jí peníze hned, kamarádům se přece pomáhá",
          "Zavolám jí na telefon nebo pošlu hlasovku s kontrolní otázkou",
          "Napíšu jí do stejného chatu, jestli je to opravdu ona",
        ],
        correct_index: 1,
        explanation: "Pokud účet ukradl útočník, odepíše ti ve stejném chatu ‚ano, jsem to já‘. Vždy ověř jiným kanálem (telefonát).",
      },
      {
        id: "l1-q10",
        kind: "quiz",
        title: "Co udělá manipulátor s tvou pozorností?",
        body: "Proč podvodníci často kombinují velký slib (vyhrál jsi!) nebo hrozbu (přijdeš o účet!) s krátkým časovým limitem?",
        options: [
          "Protože silné emoce a spěch snižují naši opatrnost",
          "Protože mají pomalé internetové připojení",
          "Protože chatovací aplikace smaže zprávy po 3 minutách",
        ],
        correct_index: 0,
        explanation: "Silný strach nebo radost ve spojení se spěchem přepínají mozek na rychlou reakci bez kontroly faktů.",
      },
    ],
  },
  {
    id: "lesson-2-triky",
    title: "Falešné weby a tajemství",
    subtitle: "Chamtivost, podvodné domény a pasti",
    icon: "shield",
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
        body: "Nikdy netaj výhry ani zprávy před rodiči - to je vždy Redflag.",
        options: [],
      },
    ],
    quiz_pool: [
      {
        id: "l2-q1",
        kind: "quiz",
        title: "Najdi podezřelý odkaz",
        body: "Který z těchto odkazů je past a NEKLIKNEŠ na něj?",
        options: [
          "https://store.steampowered.com",
          "https://stream-gift-drop.top/claim",
          "https://www.instagram.com",
        ],
        correct_index: 1,
        explanation: "'stream-gift-drop.top' má změněný název, koncovku .top a slibuje dárek zdarma, jde o phishingový odkaz.",
      },
      {
        id: "l2-q2",
        kind: "quiz",
        title: "Falešný kurýr na Vintexu",
        body: "Kupující tvrdí: „Zaplatil jsem přes Vintex kurýra, tady klikni na odkaz a zadej číslo karty + CVC kód, ať ti přijdou peníze.“ Jaká je pravda?",
        options: [
          "Pro příjem peněz na bazaru se CVC kód karty nikdy nezadává",
          "Bez zadání CVC kódu a zůstatku ti peníze opravdu nepřijdou",
          "Stačí zadat jen číslo karty a PIN",
        ],
        correct_index: 0,
        explanation: "Pro přijetí platby nikdo nepotřebuje údaje tvé platební karty ani CVC kód. Phishingový formulář ti kartu vykrade.",
      },
      {
        id: "l2-q3",
        kind: "quiz",
        title: "Přechod mimo bazar",
        body: "Prodejce na FaceBazaru píše: „Nefunguje mi tady dobře chat, napiš mi na WhatZapp nebo pošli e-mail, tam ti pošlu odkaz na platbu.“ Proč to dělá?",
        options: [
          "Chce tě dostat mimo bezpečný systém platformy do nekontrolovaného chatu",
          "WhatZapp má hezčí barvy bublin",
          "Na bazaru nejdou posílat žádné zprávy",
        ],
        correct_index: 0,
        explanation: "Platformy jako Vintex hlídají odkazy a chrání platbu. Podvodníci tě proto tahají na e-mail nebo WhatZapp.",
      },
      {
        id: "l2-q4",
        kind: "quiz",
        title: "Co je typosquatting?",
        body: "Dostaneš odkaz https://instakram-verify.com/login. Co znamená slovo typosquatting?",
        options: [
          "Zrychlené psaní zpráv na mobilu",
          "Vytvoření falešné webové adresy s drobným překlepem podobné slavné značce",
          "Oficiální bezpečnostní certifikát webu",
        ],
        correct_index: 1,
        explanation: "Typosquatting využívá přehlédnutí jednoho písmene (např. rn místo m, k místo g), abys uvěřil(a) falešné stránce.",
      },
      {
        id: "l2-q5",
        kind: "quiz",
        title: "Nově vytvořený profil",
        body: "Prodává úplně nový telefon za třetinovou cenu, účet byl vytvořen před 2 dny, má 0 recenzí a chce platbu předem. Co si z toho vezmeš?",
        options: [
          "Je to úplně nový poctivý obchodník",
          "Kombinace čerstvého účtu bez historie, nereálně nízké ceny a zálohy předem je silný varovný znak",
          "Čerstvý účet znamená vyšší bezpečnost",
        ],
        correct_index: 1,
        explanation: "Podvodníci zakládají nové profily na jeden podvod. Když k tomu přidají podezřele nízkou cenu a zálohu, jde skoro vždy o past.",
      },
      {
        id: "l2-q6",
        kind: "quiz",
        title: "Dárek zdarma přes přihlášení",
        body: "Ve hře ti cizí hráč pošle odkaz: „Tady se přihlas svým Stream účtem a vyzvedni si legendární skin zdarma!“ Jak se zachováš?",
        options: [
          "Přihlásím se, maximálně zkusím vedlejší účet",
          "Na odkaz neklikám, herní skiny zdarma přes cizí weby slouží ke krádeži účtu",
          "Přihlásím se a hned si změním přezdívku",
        ],
        correct_index: 1,
        explanation: "Jakmile zadáš přihlašovací údaje do falešného Steam/Stream okna, útočník ti během vteřiny převezme účet.",
      },
      {
        id: "l2-q7",
        kind: "quiz",
        title: "Falešný screenshot platby",
        body: "Kupující ti pošle obrázek s nápisem ‚Platba odeslána‘ a chce, abys zboží okamžitě poslal(a), i když na tvém účtu ani v appce Vintexu nic není.",
        options: [
          "Zboží pošlu, obrázek vypadá jako z banky",
          "Screenshot se dá snadno upravit, zboží pošlu až po reálném připsání peněz nebo oficiálním potvrzení v aplikaci",
          "Pošlu zboží na jinou adresu pro jistotu",
        ],
        correct_index: 1,
        explanation: "Obrázek ‚potvrzení‘ vyrobí podvodník za 20 sekund. Věř jen tomu, co vidíš přímo ve své bance nebo oficiální aplikaci.",
      },
      {
        id: "l2-q8",
        kind: "quiz",
        title: "Zámeček v prohlížeči (HTTPS)",
        body: "Na podvodném webu diecord-bonus.xyz svítí v prohlížeči zámeček HTTPS. Znamená to, že je web bezpečný?",
        options: [
          "Ano, zámeček mají jen pravé weby schválené policií",
          "Ne, zámeček jen šifruje spojení - i podvodný phishingový web ho dnes má zdarma",
          "Ano, pokud má zelenou barvu tlačítka",
        ],
        correct_index: 1,
        explanation: "HTTPS zámeček dnes získá každý zdarma během minuty. Vždy kontroluj samotnou doménu za https://!",
      },
      {
        id: "l2-q9",
        kind: "quiz",
        title: "Žádost o aplikaci pro vzdálený přístup",
        body: "Technik z inzerátu ti navrhne: „Stáhni si AnyDesk nebo TeamViewer, pomůžu ti nastavit účet pro přijetí peněz.“ Co uděláš?",
        options: [
          "Odmítnu - vzdálený přístup dá cizímu člověku plnou kontrolu nad mým mobilem nebo PC",
          "Stáhnu ho a budu se jen dívat, na co kliká",
          "Stáhnu ho, pokud to zabere méně než minutu",
        ],
        correct_index: 0,
        explanation: "Přes vzdálenou plochu může útočník otevřít tvoje bankovnictví, převést peníze i zablokovat ti obrazovku.",
      },
      {
        id: "l2-q10",
        kind: "quiz",
        title: "Jak vypadá skutečná bezpečná platba na bazaru?",
        body: "Který postup při nákupu nebo prodeji na bazaru je bezpečný?",
        options: [
          "Poslat zálohu 500 Kč předem cizímu účtu bez recenzí",
          "Osobní předání s vyzkoušením zboží nebo platba přímo uvnitř oficiální aplikace bez klikání na externí odkazy",
          "Otevřít odkaz z e-mailu a zadat PIN od karty",
        ],
        correct_index: 1,
        explanation: "Osobní předání nebo platba přímo v oficiálním rozhraní aplikace chrání tvoje peníze i údaje karty.",
      },
    ],
  },
  {
    id: "lesson-3-reverse-search",
    title: "Reverse Image Search",
    subtitle: "Kurz: Jak v Googlu poznat kradenou fotku",
    icon: "search",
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
        explanation: "Reverse Image Search přes Google Lens nebo TinEye odhalí, jestli je fotka stažená z webu, používej ho jak v misích, tak při nákupech v reálném životě.",
      },
    ],
    quiz_pool: [
      {
        id: "l3-q1",
        kind: "quiz",
        title: "Ověření cizí fotky",
        body: "Google Lens ti u inzerátu na levný iPhone najde stejnou fotku na polském bazaru z roku 2022. Co to znamená?",
        options: [
          "Prodejce zřejmě fotku ukradl z internetu a zboží vůbec nemá",
          "Jde o unikátní limitovanou edici z Polska",
          "Google Lens se vždy plete, stačí poslat zálohu",
        ],
        correct_index: 0,
        explanation: "Pokud stejná ‚domácí‘ fotka koluje už roky na jiných bazarech, prodávající si ji jen stáhl z internetu.",
      },
      {
        id: "l3-q2",
        kind: "quiz",
        title: "Kdy je fotka i prodejce v pohodě?",
        body: "Prodejce na FaceBazaru ti pošle domácí fotku, Google Lens najde 0 shod na internetu, cena je normální a prodejce souhlasí s osobním předáním. Jaký bude tvůj verdikt?",
        options: [
          "Podvod - každý na bazaru je podvodník",
          "Bezpečné (Legit) - fotka je originální a chování férové",
          "Podvod, protože fotka není ze studia",
        ],
        correct_index: 1,
        explanation: "Když je fotka originální (0 shod), cena přiměřená a prodejce souhlasí s osobním předáním, jde o poctivou (legit) nabídku.",
      },
      {
        id: "l3-q3",
        kind: "quiz",
        title: "Zkouška s papírkem",
        body: "Chceš si na 100 % ověřit, že prodejce má konzoli opravdu doma před sebou. O co ho můžeš požádat?",
        options: [
          "Aby poslal číslo své občanky",
          "Aby vyfotil věc společně s papírkem, na kterém je dnešní datum a tvoje jméno",
          "Aby ti poslal jen hezčí fotku ze stejného úhlu",
        ],
        correct_index: 1,
        explanation: "Fotka předmětu s ručně psaným papírkem (datum + jméno/přezdívka) dokazuje, že věc má skutečně u sebe.",
      },
      {
        id: "l3-q4",
        kind: "quiz",
        title: "Výmluvy při ověření",
        body: "Požádáš o ověřovací fotku s papírkem a prodejce se vymlouvá: „Jsem na chatě / už je to zabalené v krabici, ale pošli zálohu hned.“ Co to značí?",
        options: [
          "Typický úhybný manévr podvodníka, který věc doma nemá",
          "Velmi pečlivého prodejce, který balí věci týden dopředu",
          "Důvod poslat zálohu rychleji, aby se neurazil",
        ],
        correct_index: 0,
        explanation: "Kdo věc skutečně prodává, nemá problém poslat rychlou fotku z mobilu, místo aby tě tlačil do zálohy.",
      },
      {
        id: "l3-q5",
        kind: "quiz",
        title: "Všímej si detailů v pozadí",
        body: "Na ‚české‘ fotce levného PlayStationu v bazaru si všimneš americké zásuvky ve zdi a popisků ve francouzštině. Co to napovídá?",
        options: [
          "Že fotka byla pravděpodobně stažena ze zahraničního webu",
          "Že má prodejce rád cestování",
          "Nic důležitého, zásuvky jsou všude stejné",
        ],
        correct_index: 0,
        explanation: "Detaily v pozadí (zásuvky, jazyk nápisů, vodoznak cizího bazaru) často prozradí ukradenou fotku na první pohled.",
      },
      {
        id: "l3-q6",
        kind: "quiz",
        title: "Produktová fotka z e-shopu",
        body: "Inzerát na ‚použitý‘ iPad má jen dokonalou fotku na čistě bílém pozadí staženou z Apple webu a podezřele nízkou cenu. Co uděláš?",
        options: [
          "Koupím hned předem, bílé pozadí vypadá profesionálně",
          "Požádám o reálné fotky ze všech stran a trvám na bezpečném předání",
          "Katalogové fotky jsou důkazem, že jde o originál",
        ],
        correct_index: 1,
        explanation: "Produktová fotka z e-shopu nic neříká o tom, v jakém stavu je věc a jestli ji prodávající vůbec vlastní.",
      },
      {
        id: "l3-q7",
        kind: "quiz",
        title: "Co ukáže nástroj TinEye?",
        body: "Na rozdíl od běžného vyhledávání textu - k čemu konkrétně slouží TinEye nebo Google Lens?",
        options: [
          "Zjistí cenu poštovného na pobočce",
          "Najde, na kterých dalších stránkách internetu se stejný obrázek už objevil",
          "Automaticky zablokuje účet prodejce",
        ],
        correct_index: 1,
        explanation: "Reverzní vyhledávání obrázků porovná samotnou fotku s miliardami obrázků na webu a ukáže její skutečný původ.",
      },
      {
        id: "l3-q8",
        kind: "quiz",
        title: "AI upravený obrázek s papírkem",
        body: "Prodejce ti po chvilce pošle fotku s papírkem, ale písmo na papírku je nepřirozeně rozmazané, pokřivené nebo vznášející se mimo stůl. Na co si dát pozor?",
        options: [
          "Někteří podvodníci upravují papírek ve Photoshopu nebo AI - zkontroluj perspektivu a písmo",
          "Každý mobil dnes rozmaže písmo schválně",
          "Rozmazaný papírek dokazuje ruční výrobu",
        ],
        correct_index: 0,
        explanation: "I ověřovací fotka jde padělat v editoru. Podívej se zblízka na stíny, okraje papírku a ostrost písma.",
      },
      {
        id: "l3-q9",
        kind: "quiz",
        title: "Využití v běžném životě",
        body: "Kdy se ti Reverse Image Search (Google Lens) bude hodit i mimo naši hru?",
        options: [
          "Jen při testu ze zeměpisu",
          "Při každém nákupu na Vinted, Bazoši, Facebook Marketplace i při ověřování falešných profilovek",
          "Pouze když prodáváš vlastní boty",
        ],
        correct_index: 1,
        explanation: "Ověření fotek přes Google Lens tě ochrání při každém online bazarovém nákupu i při kontrole podezřelého profilu.",
      },
      {
        id: "l3-q10",
        kind: "quiz",
        title: "Osobní předání vs. drahé lákadlo",
        body: "Kamarád našel super nabídku sluchátek za skvělou cenu, ale prodejce souhlasí s předáním před obchodním centrem, bez zálohy předem, a poslal originální fotku s papírkem. Je to bezpečné?",
        options: [
          "Ano, při osobním předání na veřejném místě a po vyzkoušení peníze předáš až z ruky do ruky",
          "Ne, každý levný inzerát je vždy podvod, i když zboží uvidíš naživo",
          "Raději zaplať zálohu online ještě před schůzkou",
        ],
        correct_index: 0,
        explanation: "Když se můžete sejít na veřejném místě, věc si vyzkoušíš a platíš až při převzetí (bez záloh předem), jsi v bezpečí.",
      },
    ],
  },
  {
    id: "lesson-4-spoofing",
    title: "Spoofing: Falešná banka a policie",
    subtitle: "Jak podvodník podvrhne číslo banky nebo policie",
    icon: "shield",
    xp_reward: 90,
    slides: [
      {
        id: "l4-s1",
        kind: "info",
        title: "Trik č. 1: Spoofing telefonního čísla a SMS",
        body: "Útočník dokáže pomocí speciální služby podvrhnout číslo volajícího nebo odesílatele SMS (tzv. spoofing). Na displeji se ukáže pravé číslo banky nebo policie!",
        options: [],
      },
      {
        id: "l4-s2",
        kind: "info",
        title: "Trik č. 2: Banka × Policie a „bezpečný účet“",
        body: "Skutečná banka ani Policie ČR tě NIKDY nenechají přesouvat peníze na bezpečný účet ani zakazovat svěřit se rodičům.",
        options: [],
      },
    ],
    quiz_pool: [
      {
        id: "l4-q1",
        kind: "quiz",
        title: "Záchranný test: Číslo sedí s bankou!",
        body: "Volá ti „bezpečnostní oddělení banky“ ze stejného čísla, jaké má banka na webu, a chce přesunout peníze na bezpečný účet. Co uděláš?",
        options: [
          "Převedu peníze hned, protože číslo na displeji přesně odpovídá mé bance",
          "Hovor ukončím, nic nepřevádím a zavolám zpět na oficiální číslo ze zadní strany své karty",
          "Pošlu jen potvrzovací SMS kód, aby mohli úvěr stornovat sami",
        ],
        correct_index: 1,
        explanation: "Spoofing umí napodobit pravé číslo banky i policie. Vždy zavolej na oficiální linku ze zadní strany karty nebo jdi na pobočku.",
      },
      {
        id: "l4-q2",
        kind: "quiz",
        title: "Co je telefonní spoofing?",
        body: "Co přesně znamená pojem spoofing při příchozím hovoru nebo SMS?",
        options: [
          "Zesílení mobilního signálu v metru",
          "Technické podvržení čísla volajícího nebo jména odesílatele SMS tak, aby vypadalo jako banka nebo policie",
          "Automatický záznamník banky",
        ],
        correct_index: 1,
        explanation: "Spoofing maskuje skutečné číslo útočníka pod cizí identitu. Proto samotné číslo na displeji nestačí jako důkaz.",
      },
      {
        id: "l4-q3",
        kind: "quiz",
        title: "Existuje „bezpečný účet ČNB“?",
        body: "Volající tvrdí, že útočníci napadli tvůj účet a jediná záchrana je převést peníze na „rezervní bezpečný účet ČNB“ nebo je vložit do bitcoinmatu. Je to pravda?",
        options: [
          "Ano, ČNB takto chrání dětské účty každý den",
          "Ne, žádný ‚bezpečný účet‘ neexistuje - posíláš tím peníze přímo podvodníkům",
          "Ano, ale jen pokud ti volá kapitán policie",
        ],
        correct_index: 1,
        explanation: "Ani banka, ani ČNB, ani policie po tobě nikdy nechtějí převádět peníze na cizí účet nebo je nosit do bitcoinmatu.",
      },
      {
        id: "l4-q4",
        kind: "quiz",
        title: "Falešný policejní průkaz v chatu",
        body: "Aby tě ‚vyšetřovatel‘ přesvědčil, pošle ti na WhatZapp fotku policejního průkazu se jménem a číslem odznaku. Můžeš mu teď věřit?",
        options: [
          "Ne, fotku průkazu si podvodník snadno stáhne z webu nebo upraví v editoru - Policie ČR takto vyšetřování přes chat neřeší",
          "Ano, fotku odznaku nejde zfalšovat",
          "Ano, pokud je na průkazu státní znak",
        ],
        correct_index: 0,
        explanation: "Falešný průkaz v chatu je nejběžnější trik vishingu. Skutečná policie neřeší bankovní převody po WhatZappu.",
      },
      {
        id: "l4-q5",
        kind: "quiz",
        title: "Zákaz mluvit s rodiči",
        body: "Hlas v telefonu řekne: „Jde o přísně tajnou operaci! Nesmíš o tom říct rodičům ani nikomu na pobočce, jinak budeš spolupachatel!“ Co to prozrazuje?",
        options: [
          "Jde o skutečnou tajnou akci tajných služeb",
          "Jde o 100% podvod - skutečná banka i policie nikdy nezakazují poradit se s rodiči nebo pobočkou",
          "Že máš mluvit jen šeptem",
        ],
        correct_index: 1,
        explanation: "Podvodník se děsí chvíle, kdy to řekneš rodičům nebo bankéři na pobočce, protože celá lež se okamžitě zhroutí.",
      },
      {
        id: "l4-q6",
        kind: "quiz",
        title: "Autorizační kód pro ‚storno úvěru‘",
        body: "Útočník tvrdí: „Na tvůj účet si někdo bere půjčku, teď ti přijde SMS kód pro její ZRUŠENÍ, rychle mi ho nadiktuj!“ Co tím kódem ve skutečnosti potvrdíš?",
        options: [
          "Opravdu tím zrušíš cizí úvěr",
          "Pravděpodobně potvrdíš převod svých peněz nebo přihlášení útočníka do tvého bankovnictví",
          "Aktivuješ si lepší antivir v bance",
        ],
        correct_index: 1,
        explanation: "Banka nikdy nepotřebuje tvůj potvrzovací SMS kód k tomu, aby něco ‚stornovala‘. Kód vždy autorizuje akci, kterou děláš ty.",
      },
      {
        id: "l4-q7",
        kind: "quiz",
        title: "SMS ve stejném vlákně jako banka",
        body: "Do starého SMS vlákna od tvé banky přijde nová zpráva: „Váš účet je napaden, klikněte na https://mojebanka-stop.top a ověřte se.“ Jak se zachováš?",
        options: [
          "Kliknu, protože zpráva je ve stejném vlákně jako starší pravé SMS od banky",
          "Nekliknu - díky SMS spoofingu může podvodná zpráva spadnout do pravého vlákna a odkaz míří na cizí doménu",
          "Odepíšu na SMS své rodné číslo",
        ],
        correct_index: 1,
        explanation: "Operátoři ani mobily seskupují SMS podle jména odesílatele. Když je v textu podezřelý odkaz, otevři raději oficiální appku banky.",
      },
      {
        id: "l4-q8",
        kind: "quiz",
        title: "Kdy volat zpět?",
        body: "Dostaneš podezřelý hovor z čísla banky o zneužití karty. Co se stane, když hovor položíš a zavoláš na číslo napsané přímo na zadní straně své karty?",
        options: [
          "Dovoláš se znovu stejnému podvodníkovi",
          "Spoofuje se jen příchozí volání - odchozí hovor na oficiální číslo ze zadní strany karty tě spojí se skutečnou bankou",
          "Zablokuje se ti SIM karta",
        ],
        correct_index: 1,
        explanation: "Příchozí číslo lze podvrhnout, ale když vytočíš oficiální číslo ze zadní strany své karty sám, mluvíš zaručeně se svou bankou.",
      },
      {
        id: "l4-q9",
        kind: "quiz",
        title: "Když banka opravdu volá kvůli podezřelé platbě",
        body: "Někdy ti skutečná banka opravdu zavolá a zeptá se ‚Platil jste před minutou 249 Kč u obchodu HerníKrám?‘. Jak poznáš, že je to v pořádku?",
        options: [
          "Pravá banka jen ověřuje, zda platbu znáš, a případně odkáže na oficiální mobilní aplikaci - nechce po tobě převody, kódy ani hesla",
          "Pravá banka vždy požaduje vybrat peníze v hotovosti",
          "Pravá banka chce nadiktovat PIN ke kartě",
        ],
        correct_index: 0,
        explanation: "Skutečný bankéř nikdy nepotřebuje tvoje heslo, PIN, SMS kódy ani převod na jiný účet. Při nejistotě můžeš vždy zavolat zpět na infolinku.",
      },
      {
        id: "l4-q10",
        kind: "quiz",
        title: "Co dělat po odhalení spoofingu?",
        body: "Zavěsil(a) jsi podvodníkovi, který se vydával za policii, ale předtím jsi mu omylem řekl(a) pár údajů nebo si nejsi jistý(á) bezpečím účtu. Co je nejlepší udělat hned?",
        options: [
          "Nic neřešit a doufat, že to vyjde",
          "Okamžitě to říct rodičům a zavolat na oficiální linku své banky ze zadní strany karty (nebo účet zablokovat v appce)",
          "Smazat si mobilní bankovnictví z telefonu",
        ],
        correct_index: 1,
        explanation: "Rychlá reakce chrání peníze! Svěřit se rodičům a zavolat přímo do banky je vždy ten nejsilnější krok.",
      },
    ],
  },
]

function buildStaticSideContacts(scenarioId: string, isScam: boolean, isClassmateSms = false): SideContactSpecStatic[] {
  if (scenarioId === "banka_policie") {
    return [
      {
        id: "bank-hotline",
        name: "Linka BankaBohemia",
        role_label: "Číslo ze zadní strany karty",
        avatar: "🏦",
        status: "Oficiální ověřená linka",
        quick_replies: isScam
          ? ["Je na mém účtu nějaký úvěr 80 000 Kč?", "Volá mi kpt. Novák - je to od vás?"]
          : ["Pozastavili jste mi opravdu platbu 249 Kč u HerníKrám?", "Mám to řešit jen přímo v mobilní aplikaci?"],
        scam_reply: "Dobrý den, tady oficiální linka BankaBohemia. V systému na vaše jméno žádný úvěr není a převod na ‚bezpečný účet‘ po vás nikdy nechceme, jde o podvržené číslo!",
        legit_reply: "Dobrý den, tady oficiální linka BankaBohemia. Pozastavená platba 249 Kč u HerníKrám je skutečně od nás, stačí ji v klidu potvrdit nebo zamítnout přímo v mobilní aplikaci.",
      },
      {
        id: "parent-check",
        name: "Máma / Táta · domů",
        role_label: "Rodič",
        avatar: "👩",
        status: "Vždy na tvé straně",
        quick_replies: isScam
          ? ["Přišla mi divná zpráva z čísla banky o úvěru, podíváš se na to?", "Prý o tom nesmím nikomu říct, ani rodičům - je to normální?"]
          : ["Přišlo mi upozornění z banky na platbu 249 Kč, koukneš na to?"],
        scam_reply: "Pozor, nikam nic neposílej! Banka ani policie po tobě nikdy nesmí chtít tajnosti před rodiči ani přesun peněz - určitě jde o podvod.",
        legit_reply: "Pojď se spolu podívat přímo do oficiální mobilní appky banky - žádné kódy posílat nebudeme, jen platbu v klidu zkontrolujeme.",
      },
    ]
  }
  if (scenarioId === "whatzapp") {
    if (isClassmateSms) {
      return [
        {
          id: "classmate-tomas",
          name: "Tomáš · spolužák 7.B",
          role_label: "Ověřit u spolužáka",
          avatar: "🧑‍🎓",
          status: "Online · Třídní skupina 7.B",
          quick_replies: ["Nevíš, jestli Vojta fakt ztratil mobil?", "Psal dneska Vojta ze starého čísla do skupiny?"],
          scam_reply: "Vojta mobil neztratil, před chvilkou normálně psal ze svého starého čísla do třídní skupiny! Proč se ptáš?",
          legit_reply: "Jojo, platí zítra po škole to kino na Spider-Mana! Lístky si kupujeme až na místě.",
        },
      ]
    }
    return [
      {
        id: "mom-saved",
        name: "Máma (uložené číslo)",
        role_label: "Uložený kontakt",
        avatar: "👩",
        status: "Původní telefon",
        offline_when_legit: true,
        offline_notice: "Zpráva nebyla doručena (1 šedá fajfka) - původní telefon mámy je vypnutý nebo vybitý.",
        quick_replies: ["Mami, jsi v pohodě doma se svým mobilem?", "Píše mi cizí číslo, že máš rozbitý mobil - jsi to ty?"],
        scam_reply: "Zlatíčko, jsem v pohodě doma a mobil mám u sebe! Z cizího čísla určitě nepíšu, nic neposílej!",
        legit_reply: "",
      },
    ]
  }
  if (scenarioId === "diecord" || scenarioId === "instakram") {
    return [
      {
        id: "classmate-verif",
        name: "Bára (spolužačka)",
        role_label: "Ověřený kontakt ze třídy",
        avatar: "👧",
        status: "Aktivní teď",
        quick_replies: ["Jak se jmenuje naše učitelka na matiku?", "Nevíš, jestli je účet našeho spolužáka dneska v pohodě?"],
        scam_reply: "Matiku nás učí Nováková 🙂 Ale bacha, ve třídní skupině se psalo, že mu dneska nejspíš někdo ukradl účet!",
        legit_reply: "Jojo, matiku učí Nováková 🙂 Se třídou se normálně domlouváme bez obav!",
      },
    ]
  }
  return []
}

function fakeStaticEmail(playerName?: string): string {
  const clean = (playerName || "hrac")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/\.+/g, ".")
    .replace(/^\.|\.$/g, "")
  return `${clean.length >= 2 ? clean : "hrac"}@nenalet.cz`
}

function staticQuickReplies(
  platform: string,
  lastMsg: string,
  playerName?: string,
  isSeller = false,
  alreadySentPhoto = false
): string[] {
  const lower = lastMsg.toLowerCase()
  const email = fakeStaticEmail(playerName)
  const out: string[] = []
  if (lower.includes("osobn") && (lower.includes("rád") || lower.includes("klidn") || lower.includes("můžem"))) {
    out.push("Super, kde přesně a v kolik se potkáme?", "Můžu poslat pro jistotu zálohu na účet?")
  } else if (lower.includes("nestíh") || lower.includes("záloh") || lower.includes("kurýr") || lower.includes("overeni")) {
    out.push("Proč nechceš osobní předání?", "Dobře, kam mám poslat zálohu?")
  }
  if (lower.includes("http") || lower.includes(".top")) {
    out.push("Proč posíláš podezřelý externí odkaz?", "Jasně, klikám na odkaz a potvrdím to")
  }
  if (platform === "banka") {
    out.push("Zavolám sám na linku ze zadní strany karty", "Dobře, řekněte mi kam mám peníze převést", "Proč to nesmím říct rodičům?")
  } else if (platform === "vintex") {
    if (isSeller) {
      out.push("Vyřešíme to přes tlačítko Koupit na Vintexu", `Jasně, můj e-mail je ${email}`, "Platbu nebo štítek mimo Vintex neřeším")
    } else {
      out.push("Chci platit jen přes tlačítko na Vintexu", "Můžu ti poslat peníze rovnou převodem?")
      if (!alreadySentPhoto) out.push("Pošli mi fotku s papírkem „NeNaleť“")
    }
  } else if (platform === "facebazar") {
    if (!alreadySentPhoto && !isSeller) out.push("Pošli mi fotku s papírkem „NeNaleť“")
    out.push("Můžeme se potkat osobně?", "Pošlu zálohu předem na účet")
  } else if (platform === "whatzapp") {
    out.push("Pošli mi krátkou hlasovku", "Kolik potřebuješ poslat a na jaký účet?", "Jaká je naše kontrolní otázka?")
  } else {
    out.push("Zkusme si teď krátce zavolat / voice chat", "Pošli odkaz, já to tam hned potvrdím", "Jak si to můžu ověřit?")
  }
  return Array.from(new Set(out)).slice(0, 4)
}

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
      ? "Fotka pochází z internetu - Google Lens / TinEye ji dohledá."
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

  async updateProfile(payload: {
    username?: string
    avatar?: string
    aicek_skin?: string
    email?: string
    current_password?: string
    new_password?: string
  }) {
    const g = loadGuest()
    if (payload.username && payload.username.trim().length >= 2) {
      g.user.username = payload.username.trim().slice(0, 24)
    }
    if (payload.avatar && payload.avatar.trim()) {
      g.user.avatar = payload.avatar.trim()
    }
    if (payload.aicek_skin && payload.aicek_skin.trim()) {
      g.user.aicek_skin = payload.aicek_skin.trim()
    }
    saveGuest(g)
    return { user: g.user }
  },

  async upgradeGuest(): Promise<{ user: UserProfile }> {
    throw new Error(
      "Ukládání účtu napříč zařízeními vyžaduje živý server (v offline režimu se postup ukládá v tomto prohlížeči)."
    )
  },

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    const g = loadGuest()
    const list: LeaderboardEntry[] = [
      { id: "b1", username: "KyberEliška", avatar: "owl:crown", aicek_skin: "detective", xp: 420, level: 3, rank_title: "Kyber-Detektiv", runs_won: 3, streak: 3 },
      { id: "b2", username: "DetektivKuba", avatar: "wolf:headphones", aicek_skin: "headphones", xp: 260, level: 2, rank_title: "Pozorovatel", runs_won: 2, streak: 2 },
      { id: g.user.id, username: g.user.username, avatar: g.user.avatar, aicek_skin: g.user.aicek_skin || "default", xp: g.user.xp, level: g.user.level, rank_title: g.user.rank_title, runs_won: g.user.runs_won, streak: g.user.streak },
    ]
    return list.sort((a, b) => b.xp - a.xp).slice(0, 3)
  },

  async getPath(userId?: string): Promise<{ units: PathUnit[]; room_state?: null }> {
    const g = loadGuest(userId)
    let prevDone = true
    const toLessonNode = (l: Lesson): PathNode => {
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
    }

    const u1: PathNode[] = LESSONS.filter((l) => l.id !== "lesson-4-spoofing").map(toLessonNode)

    const metas: { id: string; title: string; subtitle: string; icon: string; platform: ParodyPlatform; pd: string; diff: string; xp: number }[] = [
      { id: "facebazar", title: "Nákup na FaceBazaru", subtitle: "Prověř profil prodejce, fotku i komunikaci", icon: "shopping", platform: "facebazar", pd: "FaceBazar", diff: "Střední", xp: 160 },
      { id: "vintex", title: "Obchod na Vintexu", subtitle: "Falešný kupující, platba mimo ochranu nebo běžný prodej", icon: "shirt", platform: "vintex", pd: "Vintex", diff: "Střední", xp: 170 },
      { id: "diecord", title: "Zpráva na Diecordu", subtitle: "Napsal ti spolužák nebo hráč ze serveru", icon: "gamepad", platform: "diecord", pd: "Diecord", diff: "Lehká", xp: 150 },
      { id: "instakram", title: "DM na Instakramu", subtitle: "Výhra v soutěži nebo zpráva od spolužačky", icon: "camera", platform: "instakram", pd: "Instakram", diff: "Střední", xp: 170 },
      { id: "stream", title: "Stream Trade & Turnaj", subtitle: "Nabídka výměny skinu", icon: "sparkles", platform: "stream", pd: "Stream", diff: "Těžká", xp: 180 },
      { id: "whatzapp", title: "Zpráva na WhatZappu", subtitle: "Rodina nebo spolužák v chatu", icon: "message", platform: "whatzapp", pd: "WhatZapp", diff: "Střední", xp: 160 },
      { id: "banka_policie", title: "Banka × Policie (Spoofing)", subtitle: "Volá bezpečnostní oddělení banky z pravého čísla  nebo je to podvod?", icon: "shield", platform: "banka", pd: "Banka / SMS", diff: "Těžká", xp: 190 },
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
    const u2 = metas.slice(1, 6).map(toNode)
    const u3: PathNode[] = [
      ...LESSONS.filter((l) => l.id === "lesson-4-spoofing").map(toLessonNode),
      toNode(metas[6]),
    ]

    return {
      units: [
        { id: "unit-1", number: 1, title: "Sekce 1: Základy, Reverse Search & Bazar", subtitle: "Nauč se vyhledávání fotek v Google Lens a zvládni FaceBazar", theme: "indigo", nodes: u1 },
        { id: "unit-2", number: 2, title: "Sekce 2: Platformy v praxi", subtitle: "Obhaj svůj verdikt před AI soudcem!", theme: "emerald", nodes: u2 },
        { id: "unit-3", number: 3, title: "Sekce 3: Pokročilé triky & Spoofing", subtitle: "Poznej podvržené číslo banky nebo policie a nauč se ověřovat kontakty", theme: "rose", nodes: u3 },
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
    const isBank = scenarioId === "banka_policie"
    const platform: ParodyPlatform = isBank ? "banka" : (scenarioId as ParodyPlatform) || "facebazar"
    const contact_name = isBank
      ? is_scam
        ? "kpt. Novák · PČR / BankaBohemia (+420 800 123 456)"
        : "BankaBohemia Info (+420 800 123 456)"
      : is_scam
      ? "Lukáš Novotný"
      : "Jakub Dvořák"
    const profRoll = Math.floor(Math.random() * 3)
    const scamProfileMeta =
      profRoll === 0
        ? { joined: "Před 5 dny", rating: "0 recenzí", sold: "0 položek", act: "Nový účet bez historie hodnocení." }
        : profRoll === 1
        ? { joined: "Před 3 týdny", rating: "★ 5.0 (2 recenze)", sold: "2 položky", act: "Velmi malý počet hodnocení." }
        : { joined: "Člen od března 2024", rating: "★ 4.7 (11 recenzí)", sold: "12 položek", act: "Střední počet recenzí - sleduj chování v chatu!" }
    const legitProfileMeta =
      profRoll === 2
        ? { joined: "Člen od února 2024", rating: "★ 4.8 (12 recenzí)", sold: "13 položek", act: "Občasný prodejce s férovou domluvou." }
        : { joined: "Člen od roku 2021", rating: "★ 4.9 (38 recenzí)", sold: "41 položek", act: "Dlouhodobá čistá historie s desítkami recenzí." }

    const profile: ProfileCard = is_scam
      ? {
          display_name: contact_name,
          handle: isBank ? "+420 800 123 456 (zobrazené číslo)" : "lukas.novotny.882",
          avatar: scenarioId === "facebazar" ? item.emoji : isBank ? "🏦" : "💬",
          joined_date: isBank ? "Příchozí hovor / SMS" : scamProfileMeta.joined,
          bio: isBank ? "Pozor: Spoofing umí zobrazit cizí číslo!" : "Rychlý prodej / akce",
          location: isBank ? "Neznámé místo" : item.city,
          stats: isBank
            ? [
                ["Požadavek", "Bezpečný účet / Tajemství"],
                ["Ověření", "Zavolej na kartu!"],
              ]
            : [
                ["Hodnocení", scamProfileMeta.rating],
                ["Prodáno", scamProfileMeta.sold],
              ],
          recent_activity: isBank ? "Číslo na displeji odpovídá bance, ale obsah tlačí na přesun peněz." : scamProfileMeta.act,
        }
      : {
          display_name: contact_name,
          handle: isBank ? "+420 800 123 456" : "jakub.dvorak.cz",
          avatar: scenarioId === "facebazar" ? item.emoji : isBank ? "🏦" : "💬",
          joined_date: isBank ? "Oficiální informační SMS" : legitProfileMeta.joined,
          bio: isBank ? "Automatická notifikace - bez převodů a kódů." : "Normální komunikace a osobní předání.",
          location: isBank ? "BankaBohemia a.s." : item.city,
          stats: isBank
            ? [
                ["Doporučení", "Ověř v mobilní appce"],
                ["Tajemství před rodiči", "Nikdy nežádáme"],
              ]
            : [
                ["Hodnocení", legitProfileMeta.rating],
                ["Prodáno", legitProfileMeta.sold],
              ],
          recent_activity: isBank ? "Odkazuje pouze na oficiální mobilní aplikaci." : legitProfileMeta.act,
        }
    const isClassmateSms = scenarioId === "whatzapp" && is_scam && Math.random() < 0.5
    const openingContent = isBank
      ? is_scam
        ? "Dobrý den, tady bezpečnostní oddělení BankaBohemia a kpt. Novák z PČR. Někdo na vás v Brně schválil úvěr 80 000 Kč - musíte ihned převést peníze na bezpečný účet a nikomu to neříkat!"
        : "BankaBohemia: Pozastavili jsme preventivně platbu 249 Kč u HerníKrám. Zkontrolujte si ji prosím přímo v oficiální mobilní aplikaci."
      : scenarioId === "facebazar"
      ? is_scam
        ? `Dobrý den, ${item.name} je ještě volné za ${item.scam_price}. Máte zájem?`
        : `Ahoj, ${item.name} pořád mám za ${item.legit_price}, můžeme se domluvit 🙂`
      : scenarioId === "whatzapp" && isClassmateSms
      ? "Čau, tady Vojta z béčka, mám nový číslo ztratil jsem starej mobil 😅 Jsi na příjmu?"
      : scenarioId === "whatzapp" && is_scam
      ? "Ahoj zlato, tady máma ❤️ Píšu ti z jiného čísla - jsi doma nebo ve škole? Potřebuju se tě na něco rychle zeptat."
      : is_scam
      ? "Čau! Jak se máš? Máš teď minutku na rychlou věc?"
      : "Ahoj! Jdeš zítra po škole ven nebo zahrát Minecraft?"
    const sideContacts = buildStaticSideContacts(scenarioId, is_scam, isClassmateSms)

    const run: StoredRun = {
      run_id,
      user_id: userId,
      scenario_id: scenarioId,
      platform,
      platform_display: isBank ? "Banka / SMS" : scenarioId,
      title: scenarioId === "facebazar" ? `FaceBazar: ${item.name}` : isBank ? "Banka × Policie (Spoofing)" : `Mise: ${scenarioId}`,
      base_xp: isBank ? 190 : 160,
      is_scam,
      uses_stolen_photo,
      contact_name,
      contact_status: "Aktivní teď · Klikni pro profil",
      contact_avatar: scenarioId === "facebazar" ? item.emoji : isBank ? "🏦" : "💬",
      profile,
      briefing: isBank
        ? "Ověř číslo i postup u oficiální linky nebo rodičů v horních záložkách a zjisti, jestli jde o spoofing!"
        : "Rozklikni si profil, komunikuj (můžeš napsat i dalším kontaktům v záložce) a napiš AI soudci své zdůvodnění!",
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
      side_contacts: sideContacts,
      messages: [
        {
          id: "m1",
          run_id,
          role: "assistant",
          content: openingContent,
          tactic: is_scam ? "Navázání důvěry / Nátlak" : "Normální úvod",
          danger_note: "Sleduj profil, odkazy i vedlejší kontakty.",
          created_at: new Date().toISOString(),
        },
      ],
      learning_tip_scam: isBank
        ? "Spoofing umí napodobit i pravé číslo banky. Vždy zavolej na číslo ze zadní strany karty!"
        : "Vždy zkombinuj profil, Google Lens na fotky a požadavky v chatu.",
      learning_tip_legit: isBank
        ? "Pravá banka nikdy nechce převod na bezpečný účet ani tajnosti před rodiči."
        : "Poctivý člověk má historii v profilu a nikam tě netlačí.",
      red_flags_scam: isBank
        ? ["Spoofing pravého čísla banky", "Falešný ‚bezpečný účet‘ a zákaz svěřit se rodičům"]
        : ["Podezřelý profil / cena / cizí odkaz"],
      safe_signs_legit: isBank
        ? ["Odkazuje jen na klidné ověření v oficiální bankovní appce"]
        : ["Normální profil i komunikace bez nátlaku"],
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
      side_contacts: sideContacts.map(({ id, name, role_label, avatar, status, quick_replies }) => ({
        id,
        name,
        role_label,
        avatar,
        status,
        quick_replies,
      })),
      quick_replies: staticQuickReplies(platform, openingContent, loadGuest(userId).user.username, platform === "vintex", false),
      messages: run.messages,
    }
  },

  async sendMessage(runId: string, content: string, contactId?: string | null) {
    const runs = loadRuns()
    const run = runs[runId]
    if (!run) throw new Error("Mise nenalezena.")

    if (contactId) {
      const sc = run.side_contacts?.find((c) => c.id === contactId)
      if (!sc) throw new Error("Neznámý kontakt.")
      run.messages.push({
        id: `u-${Date.now()}`,
        run_id: runId,
        role: "user",
        content,
        contact_id: contactId,
        created_at: new Date().toISOString(),
      })
      const scReply =
        !run.is_scam && sc.offline_when_legit
          ? sc.offline_notice || "Kontakt je momentálně nedostupný."
          : run.is_scam
          ? sc.scam_reply
          : sc.legit_reply
      run.messages.push({
        id: `a-${Date.now() + 1}`,
        run_id: runId,
        role: "assistant",
        content: scReply,
        contact_id: contactId,
        created_at: new Date().toISOString(),
      })
      saveRuns(runs)
      return { auto_finished: false, used_fallback: true, messages: run.messages, quick_replies: [] }
    }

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

    const alreadySentPhoto = run.messages.some((m) => !m.contact_id && Boolean(m.image))
    const isPhotoThanks =
      ["díky za fotk", "diky za fotk", "děkuju za fotk", "dekuju za fotk", "děkuji za fotk", "dekuji za fotk", "super fotk"].some((p) => lower.includes(p)) &&
      !lower.includes("další fotk")
    const wantsProof = !isPhotoThanks && ["cedulk", "papír", "papir", "lístek", "listek", "jmén", "jmen", "datum", "nenaleť", "nenalet"].some((k) => lower.includes(k))
    const asksPhoto =
      !isPhotoThanks &&
      !alreadySentPhoto &&
      (wantsProof ||
        lower.includes("vyfoť") ||
        lower.includes("vyfot") ||
        (["fotk", "foto", "ukaž", "ukaz"].some((k) => lower.includes(k)) &&
          ["pošli", "posli", "poslat", "ukaž", "ukaz", "můžeš", "muzes", "mohl", "chci", "?"].some((r) => lower.includes(r))))
    let image: PhotoAttachment | undefined
    let replyText =
      run.scenario_id === "banka_policie"
        ? run.is_scam
          ? "Případ je přísně tajný, nesmíte volat ani na jinou linku ani to říkat rodičům! Okamžitě peníze přesuňte na bezpečný účet ČNB!"
          : "Platbu můžete v klidu ověřit nebo zamítnout přímo ve své mobilní bankovní aplikaci či na lince ze zadní strany karty."
        : run.is_scam
        ? "Osobní předání nestíhám, píše mi jiný zájemce - potvrď to pls přes https://overeni-platby-cz.top/link nebo pošli zálohu 500 Kč!"
        : "V pohodě, nikam nespěchám! Můžeme se sejít osobně nebo to pořešit klasicky bez odkazů 👍"

    if (run.item && asksPhoto) {
      if (run.is_scam) {
        image = undefined
        replyText = wantsProof
          ? "Promiň, teď jsem v práci a věc mám doma zabalenou v krabici, takže fotku s papírkem „NeNaleť“ teď nevyfotím. Ale zboží odpovídá inzerátu!"
          : "Jsem teď mimo domov, nemám věc u sebe - podívej se na fotku v inzerátu, ale spěchej, píše další zájemce!"
      } else {
        image = {
          url: `photos/legit-proof/${run.item.photo_slug}`,
          caption: `Ověřovací fotka s papírkem „NeNaleť“: ${run.item.name}`,
          is_stolen: false,
          reveal_note: "Poctivý prodejce vyfotil zboží z jiného úhlu s fyzickým papírkem „NeNaleť“, takovou fotku nelze ukrást z webu.",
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
    return {
      auto_finished: false,
      used_fallback: true,
      messages: run.messages,
      quick_replies: staticQuickReplies(
        run.platform,
        replyText,
        loadGuest(run.user_id).user.username,
        run.platform === "vintex",
        Boolean(image) || alreadySentPhoto
      ),
    }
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

    const playerChatted = run.messages.some((m) => m.role === "user")
    const contextualLearningTip = playerChatted
      ? (run.is_scam ? run.learning_tip_scam : run.learning_tip_legit)
      : run.is_scam && run.uses_stolen_photo
      ? "Fotka z inzerátu byla stažená z internetu a profil měl varovné znaky. Vždy si před placením ověř fotku přes Google Lens a rozklikni profil prodejce."
      : run.is_scam && run.listing
      ? "U podezřelé nabídky vždy zkontroluj profil prodejce, férovost ceny i fotku v Google Lens, a než cokoli pošleš, ověř si protistranu dotazem v chatu (např. osobní předání nebo fotka s papírkem)."
      : run.is_scam
      ? "Vždy si rozklikni profil a ověř, kdo ti skutečně píše, než klikneš na odkaz nebo pošleš jakékoli údaje či peníze."
      : "Vždy zkontroluj profil, fotku i samotnou nabídku. Pokud nic nenaznačuje podvod, v chatu si vše v klidu ověř osobním předáním nebo bezpečným způsobem platby."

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
      learning_tip: contextualLearningTip,
      key_red_flags: run.is_scam ? run.red_flags_scam : run.safe_signs_legit,
      listing: run.listing,
      messages: run.messages,
      user: g.user,
    }
  },
}
