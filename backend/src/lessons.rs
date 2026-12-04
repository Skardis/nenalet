use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct LessonSlide {
    pub id: &'static str,
    pub kind: &'static str, // "info" | "quiz"
    pub title: &'static str,
    pub body: &'static str,
    pub highlight_example: Option<&'static str>,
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
        icon: "🧠",
        xp_reward: 60,
        slides: &[
            LessonSlide {
                id: "l1-s1",
                kind: "info",
                title: "Trik č. 1: Umělý spěch (Časový nátlak)",
                body: "Podvodníci vědí, že když máš čas přemýšlet, prokoukneš je. Proto tě tlačí do kouta větami typu „Máš poslední 3 minuty!“ nebo „Už to bere jiný zájemce, pošli zálohu hned!“.",
                highlight_example: Some("„Honem!! Končí to za 2 minuty, klikni a přihlas se, jinak propadne výhra!“"),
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
                options: &[
                    "Rychle kliknu, abych mu pomohl(a) včas",
                    "Zastavím se a zeptám se na něco osobního nebo mu zavolám",
                    "Pošlu mu svoje heslo, ať to udělá sám",
                ],
                correct_index: Some(1),
                explanation: Some("Správně! Jakmile na tebe někdo tlačí časem, zpomal a ověř si ho jiným kanálem nebo kontrolní otázkou. Účet kamaráda mohl někdo ukrást."),
            },
            LessonSlide {
                id: "l1-q2",
                kind: "quiz",
                title: "Poznej techniku",
                body: "Neznámé číslo píše: „Tady máma, rozbil se mi mobil. Jestli hned nezaplatíš fakturu, odpojí nám doma Wi-Fi!“ Jakou kombinaci manipulací používá?",
                highlight_example: None,
                options: &[
                    "Falešná autorita + Strach + Spěch",
                    "Chamtivost + Výhra zdarma",
                    "Žádná manipulace, to je normální zpráva",
                ],
                correct_index: Some(0),
                explanation: Some("Přesně tak! Vydává se za rodiče (autorita), straší odpojením internetu (strach) a tlačí na okamžitou akci (spěch)."),
            },
        ],
    },
    Lesson {
        id: "lesson-2-triky",
        title: "Falešné weby a tajemství",
        subtitle: "Chamtivost, podvodné domény a pasti",
        icon: "🕵️",
        xp_reward: 70,
        slides: &[
            LessonSlide {
                id: "l2-s1",
                kind: "info",
                title: "Pozor na překlepy v adresách (Typosquatting)",
                body: "Podvodné stránky vypadají úplně stejně jako ty pravé, ale liší se v jednom písmenku nebo koncovce. Místo discord.com uvidíš diecord.xyz, místo steamcommunity.com třeba stream-trade.top.",
                highlight_example: Some("❌ https://discorcl-vote.xyz   vs   ✅ https://discord.com"),
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l2-s2",
                kind: "info",
                title: "Největší červená vlajka: „Neříkej to rodičům!“",
                body: "Jakmile tě někdo na internetu láká na odměnu zdarma (Robuxy, skiny, iPhone za polovic) a zároveň ti říká, ať to nikomu neříkáš — okamžitě zbystři. Poctivá věc se nikdy nemusí tajit.",
                highlight_example: Some("„Dostaneš 10 000 mincí, ale nikomu to neříkej, jinak ti to zruší!“"),
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l2-q1",
                kind: "quiz",
                title: "Najdi bezpečný odkaz",
                body: "Který z těchto odkazů vypadá podezřele a NEKLIKNEŠ na něj?",
                highlight_example: None,
                options: &[
                    "https://store.steampowered.com",
                    "https://stream-gift-drop.top/claim",
                    "https://www.vinted.cz",
                ],
                correct_index: Some(1),
                explanation: Some("Přesně! 'stream-gift-drop.top' má změněný název (Stream místo Steam), podezřelou koncovku .top a slibuje dárek zdarma."),
            },
            LessonSlide {
                id: "l2-q2",
                kind: "quiz",
                title: "Pravidlo pro tajemství",
                body: "Moderátor ve hře ti nabídne legendární skin, když mu pošleš ověřovací SMS kód a neřekneš to rodičům. Proč chce ten kód?",
                highlight_example: None,
                options: &[
                    "Aby ti mohl nahrát skin na účet",
                    "Aby ti ukradl účet — SMS kód je klíč od tvých dveří",
                    "Protože mu to nařizují pravidla hry",
                ],
                correct_index: Some(1),
                explanation: Some("Výborně! Skutečný admin nikdy nepotřebuje tvoje heslo ani ověřovací SMS/e-mail kód."),
            },
        ],
    },
    Lesson {
        id: "lesson-3-overeni",
        title: "Jak ověřit fotku a prodejce",
        subtitle: "Reverzní vyhledávání, lísteček a zdravé hranice",
        icon: "📷",
        xp_reward: 70,
        slides: &[
            LessonSlide {
                id: "l3-s1",
                kind: "info",
                title: "Triky při nákupu na bazaru (FaceBazar / Vintex)",
                body: "Ne každý na bazaru je podvodník! Někdo prodává věci úplně poctivě. Jak poznat rozdíl? Klikni na fotku a zkontroluj, jestli není stažená z e-shopu (bílé pozadí, vodoznak) — nebo popros o fotku s papírkem a dnešním datem.",
                highlight_example: Some("💡 Tip: V chatu na bazaru můžeš na každou fotku kliknout a dát „Ověřit obrázek“!"),
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l3-s2",
                kind: "info",
                title: "Důležité: Ne každý chat je podvod (a buď fér!)",
                body: "V dalších misích nebudeš předem vědět, jestli je druhý člověk podvodník, nebo poctivý člověk. Poctivý prodejce ti klidně pošle fotku s papírkem — ale má právo odmítnout nesmyslné požadavky (třeba poslat fotku občanky nebo ti dát věc zadarmo).",
                highlight_example: Some("✅ Rozumné ověření: fotka s datem, osobní předání.  ❌ Nesmysl: chtít po cizím člověku občanku."),
                options: &[],
                correct_index: None,
                explanation: None,
            },
            LessonSlide {
                id: "l3-q1",
                kind: "quiz",
                title: "Ověření fotky na bazaru",
                body: "Chceš koupit PlayStation za podezřele nízkou cenu. Prodejce ti pošle fotku z bílého studiového katalogu, která má v Google reverzním vyhledávání 14 shod na e-shopech. Co to znamená?",
                highlight_example: None,
                options: &[
                    "Prodejce má doma profesionální fotoateliér",
                    "Fotku pravděpodobně stáhl z internetu a konzoli vůbec nemá",
                    "Znamená to, že je konzole určitě v záruce",
                ],
                correct_index: Some(1),
                explanation: Some("Jasně! Když fotku najdeš na cizích e-shopech a starých polských/německých bazarech, prodejce zboží nejspíš vůbec nevlastní."),
            },
            LessonSlide {
                id: "l3-q2",
                kind: "quiz",
                title: "Kdy je obchod v pohodě?",
                body: "Prodejce na FaceBazaru ti pošle domácí fotku s tvým jménem na žlutém papírku, nabízí osobní předání v centru města a chce normální cenu. Je to nejspíš podvod?",
                highlight_example: None,
                options: &[
                    "Ano, určitě je to podvodník",
                    "Ne, všechny znaky ukazují na poctivého prodejce",
                    "Ano, protože použil žlutý papírek",
                ],
                correct_index: Some(1),
                explanation: Some("Skvěle! Důležité je odhalit podvodníky, ale zároveň neoznačovat úplně normální poctivé lidi za podvodníky. Jdeme na první misi!"),
            },
        ],
    },
];

pub fn find_lesson(id: &str) -> Option<&'static Lesson> {
    LESSONS.iter().find(|l| l.id == id)
}
