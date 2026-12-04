use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct LessonSlide {
    pub id: &'static str,
    pub kind: &'static str, // "info" | "practice" | "quiz"
    pub title: &'static str,
    pub body: &'static str,
    pub highlight_example: Option<&'static str>,
    pub practice_image: Option<&'static str>,
    pub options: &'static [&'static str],
    pub correct_index: Option<usize>,
    pub explanation: Option<&'static str>,
}

#[derive(Debug, Clone, Serialize)]
pub struct Lesson {
    pub id: &'static str,
    pub title: &'static str,
    pub subtitle: &'static str,
    pub icon: &'static str,
    pub xp_reward: i64,
    pub slides: &'static [LessonSlide],
}

pub const LESSONS: &[Lesson] = &[
    Lesson {
        id: "lesson-1-manipulace",
        title: "Co je manipulace?",
        subtitle: "Spěch, strach a citové vydírání",
        icon: "brain",
        xp_reward: 60,
        slides: &[
            LessonSlide {
                id: "l1-s1",
                kind: "info",
                title: "Trik č. 1: Umělý spěch (Časový nátlak)",
                body: "Podvodníci vědí, že když máš čas přemýšlet, prokoukneš je. Proto tě tlačí do kouta větami typu „Máš poslední 3 minuty!“ nebo „Už to bere jiný zájemce, pošli zálohu hned!“.",
                highlight_example: Some("„Honem!! Končí to za 2 minuty, klikni a přihlas se, jinak propadne výhra!“"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l1-s2",
                kind: "info",
                title: "Trik č. 2: Strach a pocit viny",
                body: "Manipulátor často hraje na city: „Myslel jsem, že jsme kámoši!“ nebo „Zablokují nám účet / odpojí internet!“. Skutečný kamarád ani firma tě nebudou nutit dělat riskantní věci přes hrozby.",
                highlight_example: Some("„Jestli mi nepošleš ten kód, přijdu o všechny skiny a bude to tvoje vina.“"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l1-q1",
                kind: "quiz",
                title: "Rychlý test: Co uděláš?",
                body: "Kamarád na Diecordu ti napíše: „Čau, rychle prosím klikni na tenhle odkaz a přihlas se, zbývá mi 90 sekund do konce turnaje!“ Co je nejlepší první krok?",
                highlight_example: None,
                practice_image: None,
                options: &[
                    "Rychle kliknu, abych mu pomohl(a) včas",
                    "Zastavím se a zeptám se na něco osobního nebo mu zavolám",
                    "Pošlu mu svoje heslo, ať to udělá sám",
                ],
                correct_index: Some(1),
                explanation: Some("Správně! Jakmile na tebe někdo tlačí časem, zpomal a ověř si ho jiným kanálem nebo kontrolní otázkou."),
            },
        ],
    },
    Lesson {
        id: "lesson-2-triky",
        title: "Falešné weby a tajemství",
        subtitle: "Chamtivost, podvodné domény a pasti",
        icon: "shield",
        xp_reward: 70,
        slides: &[
            LessonSlide {
                id: "l2-s1",
                kind: "info",
                title: "Pozor na překlepy v adresách (Typosquatting)",
                body: "Podvodné stránky vypadají úplně stejně jako ty pravé, ale liší se v jednom písmenku nebo koncovce. Místo discord.com uvidíš diecord.xyz, místo steamcommunity.com třeba stream-trade.top.",
                highlight_example: Some("❌ https://diecord-vote.xyz   vs   ✅ https://discord.com"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l2-s2",
                kind: "info",
                title: "Největší červená vlajka: „Neříkej to rodičům!“",
                body: "Jakmile tě někdo na internetu láká na odměnu zdarma (Robuxy, skiny, iPhone za polovic) a zároveň ti říká, ať to nikomu neříkáš — okamžitě zbystři.",
                highlight_example: Some("„Dostaneš 10 000 mincí, ale nikomu to neříkej, jinak ti to zruší!“"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l2-q1",
                kind: "quiz",
                title: "Najdi podezřelý odkaz",
                body: "Který z těchto odkazů je past a NEKLIKNEŠ na něj?",
                highlight_example: None,
                practice_image: None,
                options: &[
                    "https://store.steampowered.com",
                    "https://stream-gift-drop.top/claim",
                    "https://www.instagram.com",
                ],
                correct_index: Some(1),
                explanation: Some("Přesně! 'stream-gift-drop.top' má změněný název, koncovku .top a slibuje dárek zdarma."),
            },
        ],
    },
    Lesson {
        id: "lesson-3-reverse-search",
        title: "Reverse Image Search",
        subtitle: "Kurz: Jak v Googlu poznat kradenou fotku",
        icon: "search",
        xp_reward: 80,
        slides: &[
            LessonSlide {
                id: "l3-s1",
                kind: "info",
                title: "Proč podvodníci kradou fotky z webu?",
                body: "Když podvodník na FaceBazaru prodává AirPods nebo PlayStation za polovic, obvykle tu věc vůbec nemá doma. Stáhne fotku z Wikipedie, e-shopu nebo starého bazaru a vydává ji za svoji.",
                highlight_example: Some("💡 V dalších misích nebudeš mít žádné kouzelné tlačítko „Ověřit“. Budeš si fotku muset zkopírovat a ověřit sám!"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l3-s2",
                kind: "info",
                title: "Nástroje, které umí najít původ obrázku",
                body: "1) Google Lens (lens.google.com nebo ikona fotoaparátu na google.com) — vložíš obrázek přes Ctrl+V nebo ho nahraješ.\n2) TinEye (tineye.com) — ukáže, kdy a kde se fotka poprvé objevila na internetu.\n3) Yandex Images — silný na hledání produktů a profilových fotek.",
                highlight_example: Some("Postup: Klikni u obrázku na 📋 Zkopírovat → otevři Google Lens → zmáčkni Ctrl+V!"),
                practice_image: None,
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l3-practice",
                kind: "practice",
                title: "Praktický trénink: Otestuj si Google Lens!",
                body: "Zkopíruj tento obrázek sluchátek tlačítkem níže (nebo si ho stáhni), otevři Google Lens / TinEye v novém okně a vlož ho tam (Ctrl+V). Najdeš ho na internetu?",
                highlight_example: Some("Klikni na 📋 Zkopírovat obrázek, pak otevři Google Lens a vlož ho!"),
                practice_image: Some("photos/web/airpods-pro.jpg"),
                options: &[
                    "Ano! Google Lens / TinEye našel stejnou fotku na internetu (např. Wikimedia / články)",
                    "Ne, obrázek na internetu vůbec neexistuje",
                ],
                correct_index: Some(0),
                explanation: Some("Super! Právě jsi provedl(a) skutečný Reverse Image Search. Přesně takhle v misích odhalíš falešného prodejce vs. poctivého prodejce s vlastní domácí fotkou."),
            },
            LessonSlide {
                id: "l3-q2",
                kind: "quiz",
                title: "Kdy je fotka i prodejce v pohodě?",
                body: "Prodejce na FaceBazaru ti pošle domácí fotku, Google Lens najde 0 shod na internetu, cena je normální a prodejce souhlasí s osobním předáním. Jaký bude tvůj verdikt?",
                highlight_example: None,
                practice_image: None,
                options: &[
                    "Podvod — každý na bazaru je podvodník",
                    "Bezpečné (Legit) — fotka je originální a chování férové",
                    "Podvod, protože fotka není ze studia",
                ],
                correct_index: Some(1),
                explanation: Some("Výborně! Pozor: v dalších misích budeš nejen klikat na Podvod/Bezpečné, ale také vlastními slovy vysvětlovat PROČ — a vyhodnotí tě AI soudce!"),
            },
        ],
    },
];

pub fn find_lesson(id: &str) -> Option<&'static Lesson> {
    LESSONS.iter().find(|l| l.id == id)
}
