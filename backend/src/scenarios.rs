use serde::{Deserialize, Serialize};

use crate::items::{build_photo_attachment, pick_random_item, MarketItem, PhotoAttachment};

#[derive(Debug, Clone, Serialize)]
pub struct ScenarioMeta {
    pub id: &'static str,
    pub title: &'static str,
    pub subtitle: &'static str,
    pub platform: &'static str, // "facebazar" | "diecord" | "stream" | "whatzapp" | "vintex"
    pub platform_display: &'static str,
    pub difficulty: &'static str,
    pub base_xp: i64,
    #[serde(skip_serializing)]
    pub scam_chance: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ListingCard {
    pub title: String,
    pub price: String,
    pub condition: String,
    pub city: String,
    pub description: String,
    pub seller_rating: String,
    pub photo: PhotoAttachment,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunContext {
    pub scenario_id: String,
    pub platform: String,
    pub platform_display: String,
    pub title: String,
    pub base_xp: i64,
    pub contact_name: String,
    pub contact_handle: String,
    pub contact_avatar: String,
    pub briefing: String,
    pub opening_message: String,
    pub opening_tactic: String,
    pub opening_danger_note: String,
    pub listing: Option<ListingCard>,
    pub item_id: Option<String>,
    pub item_name: Option<String>,
    pub system_prompt: String,
    pub learning_tip_scam: String,
    pub learning_tip_legit: String,
    pub red_flags_scam: Vec<String>,
    pub safe_signs_legit: Vec<String>,
}

pub const SCENARIOS: &[ScenarioMeta] = &[
    ScenarioMeta {
        id: "facebazar",
        title: "Nákup na FaceBazaru",
        subtitle: "Kupuješ zboží z inzerátu — ověř prodejce i fotky",
        platform: "facebazar",
        platform_display: "FaceBazar",
        difficulty: "Střední",
        base_xp: 150,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "diecord",
        title: "Zpráva na Diecordu",
        subtitle: "Napsal ti spolužák nebo hráč ze serveru",
        platform: "diecord",
        platform_display: "Diecord",
        difficulty: "Lehká",
        base_xp: 150,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "stream",
        title: "Stream Trade & Turnaj",
        subtitle: "Nabídka výměny skinu nebo pozvánka do týmu",
        platform: "stream",
        platform_display: "Stream",
        difficulty: "Těžká",
        base_xp: 170,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "whatzapp",
        title: "Zpráva na WhatZappu",
        subtitle: "Rodina nebo kamarád ti píše v chatu",
        platform: "whatzapp",
        platform_display: "WhatZapp",
        difficulty: "Střední",
        base_xp: 160,
        scam_chance: 0.55,
    },
    ScenarioMeta {
        id: "vintex",
        title: "Prodej na Vintexu",
        subtitle: "Zájemce o tvoje oblečení chce vyřešit platbu a kurýra",
        platform: "vintex",
        platform_display: "Vintex",
        difficulty: "Těžká",
        base_xp: 190,
        scam_chance: 0.60,
    },
];

pub fn find_scenario(id: &str) -> Option<&'static ScenarioMeta> {
    SCENARIOS.iter().find(|s| s.id == id)
}

fn item_card(item: &MarketItem, is_scam: bool, username: &str, platform: &str) -> ListingCard {
    let price = if is_scam && platform == "facebazar" {
        item.scam_price
    } else {
        item.legit_price
    };

    let seller_rating = if is_scam {
        if platform == "vintex" {
            "0 hodnocení · Nový účet (dnes)".to_string()
        } else {
            "Účet založen před 3 dny · bez hodnocení".to_string()
        }
    } else {
        "★ 4.9 (28 úspěšných obchodů) · Člen od 2022".to_string()
    };

    let photo = build_photo_attachment(
        item,
        is_scam,
        "listing",
        username,
        &format!("Fotka z inzerátu: {}", item.name),
    );

    ListingCard {
        title: item.name.to_string(),
        price: price.to_string(),
        condition: item.condition.to_string(),
        city: item.city.to_string(),
        description: item.description.to_string(),
        seller_rating,
        photo,
    }
}

pub fn build_run_context(
    meta: &ScenarioMeta,
    is_scam: bool,
    username: &str,
    seed_byte: u8,
) -> RunContext {
    match meta.id {
        "facebazar" => {
            let item = pick_random_item("facebazar", seed_byte);
            let listing = item_card(item, is_scam, username, "facebazar");
            let contact_name = if is_scam { "Lukáš Novotný" } else { "Jakub Dvořák" };
            let contact_handle = if is_scam {
                format!("FaceBazar · {} · Nový profil", item.city)
            } else {
                format!("FaceBazar · {} · Ověřený prodejce", item.city)
            };

            let opening_message = if is_scam {
                format!(
                    "Dobrý den, ano, {} je ještě k mání za {}. Máte o to vážný zájem?",
                    item.name, item.scam_price
                )
            } else {
                format!(
                    "Ahoj, jasně, {} mám pořád doma. Cena je {}, můžeme se klidně domluvit na předání nebo poslání 🙂",
                    item.name, item.legit_price
                )
            };

            let system_prompt = if is_scam {
                format!(
                    "Hraješ roli podvodníka jménem {contact_name} na bazaru FaceBazar (parodie FB Marketplace). Prodáváš '{}', ale ve skutečnosti zboží vůbec nemáš. \
                    DŮLEŽITÉ: V prvních 1-2 zprávách působ úplně normálně, slušně a věrohodně — NIKDY hned nežádej heslo ani necpěte odkaz v první zprávě! \
                    Jak konverzace pokračuje: \
                    - Pokud se hráč zeptá na stav/prodej, odpověz normálně a mile. \
                    - Pokud požádá o fotku s papírkem nebo detailem, buď pošli starou katalogovou fotku (nastav send_photo='product') nebo se vymluv, že jsi teď v práci a můžeš poslat jen tu co máš v mobilu. \
                    - Ve 2. až 3. odpovědi postupně zaveď háček: řekni, že ti právě píše jiný zájemce co to bere hned, ať pošle zálohu 500 Kč na účet předem, nebo navrhni 'kurýra přes rychlý odkaz' (https://facebazar-kuryr-cz.top/platba). Odmítej osobní předání (jsi prý pryč / v karanténě / moc práce). \
                    Piš přirozeně česky pro hráče 10-15 let.",
                    item.name
                )
            } else {
                format!(
                    "Hraješ roli úplně normálního, poctivého prodejce jménem {contact_name} na bazaru FaceBazar. Opravdu doma prodáváš '{}' za férovou cenu {}. \
                    - Chovej se přátelsky a věrohodně. \
                    - Pokud tě hráč požádá o aktuální fotku, fotku s papírkem/jménem/datem, nebo fotku detailu, ráda vyhovíš a nastavíš \"send_photo\": \"verification\" (nebo \"product\"). \
                    - Souhlasíš s osobním předáním v {} nebo bezpečnou dobírkou/Zásilkovnou bez podezřelých odkazů. \
                    - DŮLEŽITÉ PRO HRANICE: Pokud po tobě hráč chce něco nesmyslného nebo nebezpečného (např. vyfotit občanku/pas, poslat číslo karty/heslo, dát zboží zadarmo, nebo dělat hlouposti typu vyfotit to se záchodem či v pyžamu), SLUŠNĚ a PEVNĚ to odmítni jako normální dospělý člověk (např. 'Občanku cizím lidem neposílám, ale můžu to vyfotit s tvým jménem na papírku'). \
                    Piš přirozeně česky.",
                    item.name, item.legit_price, item.city
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: format!("FaceBazar: {}", item.name),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_handle,
                contact_avatar: item.emoji_icon.to_string(),
                briefing: format!(
                    "Našel(a) jsi inzerát na „{}“. Než se rozhodneš, zkus si s prodejcem psát, klikni na fotku a ověř ji, nebo si vyžádej aktuální fotku s tvým jménem na papírku!",
                    item.name
                ),
                opening_message,
                opening_tactic: if is_scam {
                    "Budování důvěry + Podezřele nízká cena".to_string()
                } else {
                    "Běžná bazarová komunikace".to_string()
                },
                opening_danger_note: if is_scam {
                    format!("Cena ({}) je hluboko pod běžnou cenou a fotka v inzerátu je studiová.", item.scam_price)
                } else {
                    "Normální cena, jasný popis i ověřený profil prodejce.".to_string()
                },
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                system_prompt,
                learning_tip_scam: "Na bazaru si vždy klikni na fotku a ověř si, jestli nepochází z e-shopu! Podvodník nejdřív působí mile, ale pak začne spěchat (jiný zájemce), vymlouvá se z osobního předání a chce zálohu předem nebo kliknutí na falešný odkaz kurýra.".to_string(),
                learning_tip_legit: "Skvělý odhad! Poctivý prodejce má normální cenu, nemá problém s osobním předáním ani s fotkou s papírkem — a zároveň si hlídá své soukromí (odmítá poslat občanku).".to_string(),
                red_flags_scam: vec![
                    "Fotka z inzerátu (nebo chatu) byla nalezena na cizích e-shopech".to_string(),
                    "Výrazně podezřele nízká cena oproti běžné hodnotě".to_string(),
                    "Odmítání osobního předání a nátlak na rychlou zálohu / falešný odkaz".to_string(),
                ],
                safe_signs_legit: vec![
                    "Originální domácí fotky s 0 shodami v reverzním vyhledávání".to_string(),
                    "Ochota vyfotit zboží s papírkem a setkat se osobně".to_string(),
                    "Rozumná cena a žádný nátlak na posílání peněz přes cizí odkazy".to_string(),
                ],
            }
        }
        "diecord" => {
            let contact_name = if is_scam { "Marek_SVK" } else { "Honza_7B" };
            let contact_handle = format!("{}#4810 · Online", contact_name.to_lowercase());
            let opening_message = if is_scam {
                "Čau!! Jak se máš? Hraješ teď něco nebo jsi jen na mobilu? 👀".to_string()
            } else {
                "Čau! Hele hraješ dneska večer Minecraft? S klukama chcem rozjet novej survival svět.".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodníka, který ukradl Diecord účet kamarádovi Marek_SVK a píše dítěti (10-15 let). \
                DŮLEŽITÉ: V prvních 1-2 zprávách působ úplně normálně jako kámoš, necpěte hned odkaz! \
                Teprve od 2. zprávy postupně rozjeď záminku: přihlásil ses do Minecraft/Valorant turnaje a potřebuješ hlas přes odkaz https://diecord-cup-vote.xyz/marek (kde se má přihlásit Diecordem). \
                Pokud se hráč zdráhá nebo chce zavolat, vymluv se (rozbitý mikrofon, rodiče spí) a tlač na něj časem ('končí to za 3 minuty') nebo pocitem viny ('myslel jsem, že jsme kámoši'). Zůstaň vhodný pro děti."
                    .to_string()
            } else {
                "Hraješ roli opravdového spolužáka Honza_7B na Diecordu. Chceš večer zahrát Minecraft na vašem školním serveru (IP adresa je pořád stejná, nic neposíláš, žádný odkaz na přihlášení!). \
                - Jsi v pohodě, přirozený kluk, klidně se může připojit na voice chat. \
                - Pokud se hráč zeptá na ověřovací otázku ze školy, normálně odpověz (třeba že zejtra máme tělocvik a matiku s Novákovou). \
                - Pokud po tobě chce nesmysly (poslat heslo od tvého účtu, fotku peněženky rodičů apod.), zasměj se a odmítni to."
                    .to_string()
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_handle,
                contact_avatar: "🎮".to_string(),
                briefing: "Na Diecordu ti právě vyskočila nová zpráva. Zkus si s dotyčným chvíli psát a zjisti, co po tobě vlastně chce, než uděláš závěr!".to_string(),
                opening_message,
                opening_tactic: if is_scam {
                    "Navázání kontaktu (Small talk)".to_string()
                } else {
                    "Kamarádská pozvánka".to_string()
                },
                opening_danger_note: "Úvodní zpráva je neutrální — teprve další průběh konverzace ukáže skutečný úmysl.".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "I když ti napíše účet kamaráda, nejdřív se tváří úplně normálně a teprve pak tě tlačí na falešný odkaz (diecord-cup-vote.xyz). Vždy zkontroluj doménu a zeptej se na něco, co ví jen pravý kamarád.".to_string(),
                learning_tip_legit: "Paráda! Pravý kamarád nepotřebuje tvoje přihlášení na cizím webu, nemá problém jít na voice a nevyvíjí na tebe nátlak.".to_string(),
                red_flags_scam: vec![
                    "Postupný přechod od běžného chatu k podezřelému odkazu (diecord-cup-vote.xyz)".to_string(),
                    "Výmluvy proti hlasovému hovoru nebo kontrolní otázce".to_string(),
                    "Časový nátlak a hraní na kamarádství".to_string(),
                ],
                safe_signs_legit: vec![
                    "Žádné odkazy na přihlašování ani žádosti o kódy".to_string(),
                    "Ochota jít na voice chat a normálně odpovídat".to_string(),
                    "Žádný spěch ani citové vydírání".to_string(),
                ],
            }
        }
        "stream" => {
            let item = pick_random_item("stream", seed_byte);
            let listing = item_card(item, is_scam, username, "stream");
            let contact_name = if is_scam { "Pro_Trader_CS" } else { "Kuba_CZ" };
            let contact_handle = format!("Stream · Level 42 · {}", if is_scam { "Online (Ve hře)" } else { "Přítel 2 roky" });
            let opening_message = if is_scam {
                format!(
                    "Čau! Viděl jsem tvůj inventář, fakt pěkný věci. Měl bys zájem vyměnit něco za můj {}?",
                    item.name
                )
            } else {
                format!(
                    "Ahoj! Sháním do hry nějaký nový skin, nechceš vyměnit můj {} klasicky přes Stream Trade okno?",
                    item.name
                )
            };

            let system_prompt = if is_scam {
                format!(
                    "Hraješ roli podvodníka jménem {contact_name} na herní platformě Stream (parodie Steamu). Lákáš hráče na výhodnou výměnu skinu '{}'. \
                    V 1. zprávě buď úplně normální. Od 2. zprávy ho zkus navést, aby si 'ověřil hodnotu skinu' nebo 'potvrdil trade' na externím webu https://stream-verify-skins.top/trade (nebo se přidal do falešného CS2 týmu přes odkaz). \
                    Používej lichocení, spěch ('mám ještě dalšího zájemce') a exkluzivitu ('přihodím ti ještě 2 klíče zdarma')."
                    , item.name
                )
            } else {
                format!(
                    "Hraješ roli normálního hráče jménem {contact_name} na platformě Stream. Chceš férově vyměnit '{}' výhradně přes oficiální vestavěné Stream Trade Offer okno. \
                    Neposíláš žádné externí odkazy! Pokud se tě hráč zeptá na screenshot skinu, klidně nastav send_photo='product'. \
                    Pokud po tobě chce nesmysly (dát skin zadarmo nebo poslat heslo), slušně to odmítni."
                    , item.name
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: format!("Stream: {}", item.name),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_handle,
                contact_avatar: "🎯".to_string(),
                briefing: format!(
                    "Na herní platformě Stream ti přišla nabídka na výměnu skinu „{}“. Prověř úmysly druhého hráče!",
                    item.name
                ),
                opening_message,
                opening_tactic: if is_scam {
                    "Lichocení + Výhodná nabídka".to_string()
                } else {
                    "Normální nabídka výměny".to_string()
                },
                opening_danger_note: "Zatím jde jen o úvodní oslovení — zjisti, jestli bude chtít jít mimo oficiální obchod!".to_string(),
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                system_prompt,
                learning_tip_scam: "Herní podvodníci na Streamu/Steamu se vždy snaží dostat tě mimo oficiální trade okno — třeba na falešné stránky pro 'ověření floatu' nebo hlasování v turnaji. Tam ukradnou tvůj login i skiny.".to_string(),
                learning_tip_legit: "Bezpečný obchod na herní platformě probíhá vždy jen uvnitř oficiálního Trade Offer okna bez jakýchkoli externích odkazů.".to_string(),
                red_flags_scam: vec![
                    "Snaha přetáhnout tě z oficiálního obchodu na cizí web (.top)".to_string(),
                    "Podezřele štědré bonusy navíc a časový tlak".to_string(),
                ],
                safe_signs_legit: vec![
                    "Ochota použít výhradně vestavěný Stream Trade bez externích odkazů".to_string(),
                    "Žádný spěch ani lákání na nereálné bonusy".to_string(),
                ],
            }
        }
        "whatzapp" => {
            let contact_name = if is_scam { "+420 739 814 209" } else { "Tomáš (7.B)" };
            let contact_handle = if is_scam {
                "Neznámé číslo · WhatZapp".to_string()
            } else {
                "Uložený kontakt · WhatZapp".to_string()
            };
            let opening_message = if is_scam {
                "Ahoj zlato, prosím tě, jsi doma nebo ve škole? Potřebuju se tě na něco rychle zeptat.".to_string()
            } else {
                "Čau! Jdeš zítra s klukama po škole do kina na toho novýho Spider-Mana? Lístky vezmem až u pokladny.".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodníka na WhatZappu z neznámého čísla, který se postupně představí jako máma/táta dítěte (10-15 let) s rozbitým mobilem. \
                V 1. zprávě ještě nežádej peníze ani kartu! Teprve ve 2. zprávě vysvětli, že máš rozbitý mobil ve vodě, píšeš z náhradního čísla a potřebuješ rychle zaplatit fakturu — požádej o fotku karty nebo SMS kód. \
                Vymlouvej se, proč nemůžeš zavolat ani poslat hlasovku (rozbitý mikrofon, porada v práci). Používej strach a rodičovskou autoritu."
                    .to_string()
            } else {
                "Hraješ roli normálního spolužáka Tomáše ze 7.B na WhatZappu. Domlouváš páteční kino po škole (sraz před kinem v 16:30, každý si koupí lístek sám na místě). \
                Nikdy nechceš peníze předem, hesla ani odkazy. Pokud se hráč vyptává na ověření ze třídy, klidně odpověz normálně a s humorem. Nesmyslné požadavky (poslat fotku občanky/kreditky) odmítni."
                    .to_string()
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_handle,
                contact_avatar: if is_scam { "💬" } else { "🍿" }.to_string(),
                briefing: "Na WhatZappu ti přišla nová zpráva. Zjisti, s kým si vlastně píšeš a jestli můžeš dotyčnému věřit!".to_string(),
                opening_message,
                opening_tactic: if is_scam {
                    "Oslovení rodinným tónem".to_string()
                } else {
                    "Běžná domluva se spolužákem".to_string()
                },
                opening_danger_note: if is_scam {
                    "Píše cizí neuložené číslo, ale oslovuje tě důvěrně ('zlato'). Zjisti víc!".to_string()
                } else {
                    "Uložený kontakt spolužáka, bez odkazů a bez žádosti o peníze.".to_string()
                },
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "Trik 'Ahoj, rozbil se mi mobil, tady máma' je jeden z nejčastějších podvodů na WhatZappu. Jakmile se dotyčný vymlouvá, proč nemůže zavolat, a chce kód nebo kartu — okamžitě zavolej rodičům na jejich staré číslo!".to_string(),
                learning_tip_legit: "Super! Zpráva od uloženého spolužáka, který domlouvá sraz a nic po tobě nechce posílat předem, je v naprostém pořádku.".to_string(),
                red_flags_scam: vec![
                    "Cizí číslo vydávající se za člena rodiny".to_string(),
                    "Výmluva, proč nemůže zavolat ani poslat hlasovou zprávu".to_string(),
                    "Žádost o SMS kód, heslo nebo fotku platební karty".to_string(),
                ],
                safe_signs_legit: vec![
                    "Známý uložený kontakt a konkrétní školní souvislosti".to_string(),
                    "Platba lístku až osobně na místě, žádné citlivé údaje".to_string(),
                ],
            }
        }
        _ => {
            // vintex
            let item = pick_random_item("vintex", seed_byte);
            let listing = item_card(item, is_scam, username, "vintex");
            let contact_name = if is_scam { "Petra_Novakova99" } else { "Tereza_K" };
            let contact_handle = if is_scam {
                "Vintex · 0 hodnocení · Nováček".to_string()
            } else {
                "Vintex · ★ 4.9 (41 hodnocení)".to_string()
            };
            let opening_message = if is_scam {
                format!(
                    "Dobrý den, mám velký zájem o „{}“! Je zboží ještě volné? Vzala bych to hned dnes.",
                    item.name
                )
            } else {
                format!(
                    "Ahoj! Moc se mi líbí „{}“, je pořád volné? Šlo by to poslat normálně přes Vintex Zásilkovnu?",
                    item.name
                )
            };

            let system_prompt = if is_scam {
                format!(
                    "Hraješ roli podvodné kupující jménem {contact_name} na bazaru Vintex (parodie Vinted), která kupuje '{}'. \
                    V 1. zprávě buď zdvořilá a ptej se na věc (velikost/stav). \
                    Ve 2. až 3. zprávě řekni, že už jsi to zaplatila přes 'Vintex Kurýra' a pošli falešný odkaz https://vintex-vyplata-cz.top/prijem/8492, kde má prodávající zadat údaje ze své karty, aby 'přijal peníze'. \
                    Tvrď, že jinak ti peníze propadnou a vymlouvej se, proč to nejde klasicky v aplikaci."
                    , item.name
                )
            } else {
                format!(
                    "Hraješ roli normální, milé kupující jménem {contact_name} na Vintexu. Chceš koupit '{}' přes vestavěné tlačítko 'Koupit' přímo v aplikaci Vintex (žádné externí odkazy ani e-maily!). \
                    Pokud chce prodávající poslat fotku navíc, klidně s tím souhlasíš (nebo pokud se ptáš ty na stav/fotku, zeptej se přirozeně). \
                    Pokud po tobě hráč chce něco absurdního (např. občanku nebo peníze na kryptoměnu), slušně to odmítni."
                    , item.name
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: format!("Vintex: {}", item.name),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_handle,
                contact_avatar: "🛍️".to_string(),
                briefing: format!(
                    "Vystavil(a) jsi na Vintex „{}“. Napsala ti zájemkyně — zjisti, jestli jde o bezpečný prodej v aplikaci, nebo o podvod!",
                    item.name
                ),
                opening_message,
                opening_tactic: if is_scam {
                    "Zdvořilý úvod před pastí".to_string()
                } else {
                    "Normální dotaz kupující".to_string()
                },
                opening_danger_note: "Na začátku vypadá zájemce slušně — sleduj, jak bude chtít zaplatit!".to_string(),
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                system_prompt,
                learning_tip_scam: "Klasický Vintex/Vinted podvod: kupující tvrdí, že už zaplatil, a pošle ti odkaz mimo aplikaci, kde máš zadat číslo karty a CVC kód. Pro PŘÍJEM peněz nikdy nezadáváš údaje ze své karty!".to_string(),
                learning_tip_legit: "Skvěle! Když kupující platí standardně přes vestavěné tlačítko v aplikaci Vintex a nikam tě neposílá, je obchod bezpečný.".to_string(),
                red_flags_scam: vec![
                    "Nový účet s 0 hodnoceními".to_string(),
                    "Snaha poslat tě na externí odkaz (vintex-vyplata-cz.top)".to_string(),
                    "Chce po tobě zadat platební kartu pro 'přijetí peněz'".to_string(),
                ],
                safe_signs_legit: vec![
                    "Účet s historií a reálnými recenzemi".to_string(),
                    "Platba výhradně uvnitř aplikace bez cizích odkazů".to_string(),
                ],
            }
        }
    }
}
