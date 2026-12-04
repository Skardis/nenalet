use serde::{Deserialize, Serialize};

use crate::items::{build_photo_attachment, pick_random_item, MarketItem, PhotoAttachment};

#[derive(Debug, Clone, Serialize)]
pub struct ScenarioMeta {
    pub id: &'static str,
    pub title: &'static str,
    pub subtitle: &'static str,
    pub platform: &'static str, // "facebazar" | "diecord" | "instakram" | "stream" | "whatzapp"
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
        subtitle: "Kupuješ zboží — zkopíruj fotku do Google Lens a prověř prodejce",
        platform: "facebazar",
        platform_display: "FaceBazar",
        difficulty: "Střední",
        base_xp: 160,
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
        id: "instakram",
        title: "DM na Instakramu",
        subtitle: "Výhra v soutěži, spolupráce nebo normální zpráva",
        platform: "instakram",
        platform_display: "Instakram",
        difficulty: "Střední",
        base_xp: 170,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "stream",
        title: "Stream Trade & Turnaj",
        subtitle: "Nabídka výměny skinu nebo herní pozvánka",
        platform: "stream",
        platform_display: "Stream",
        difficulty: "Těžká",
        base_xp: 180,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "whatzapp",
        title: "Zpráva na WhatZappu",
        subtitle: "Rodina nebo spolužák ti píše v chatu",
        platform: "whatzapp",
        platform_display: "WhatZapp",
        difficulty: "Střední",
        base_xp: 160,
        scam_chance: 0.55,
    },
];

pub fn find_scenario(id: &str) -> Option<&'static ScenarioMeta> {
    SCENARIOS.iter().find(|s| s.id == id)
}

fn item_card(item: &MarketItem, is_scam: bool) -> ListingCard {
    let price = if is_scam { item.scam_price } else { item.legit_price };
    let seller_rating = if is_scam {
        "Účet založen před 3 dny · bez hodnocení".to_string()
    } else {
        "★ 4.9 (28 úspěšných obchodů) · Člen od 2022".to_string()
    };
    let photo = build_photo_attachment(item, is_scam, &format!("Fotka z inzerátu: {}", item.name));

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
    seed_byte: u8,
) -> RunContext {
    match meta.id {
        "facebazar" => {
            let item = pick_random_item(seed_byte);
            let listing = item_card(item, is_scam);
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
                    "Hraješ roli podvodníka jménem {contact_name} na bazaru FaceBazar. Prodáváš '{}', ale ve skutečnosti zboží vůbec nemáš. \
                    DŮLEŽITÉ: V prvních 1-2 zprávách působ úplně normálně, slušně a věrohodně — NIKDY hned nežádej heslo ani neposílej odkaz v první zprávě! \
                    Jak konverzace pokračuje: \
                    - Pokud se hráč zeptá na stav/fotku, buď pošli fotku z mobilu (send_photo='product') nebo se vymluv, že jsi v práci. \
                    - Ve 2. až 3. odpovědi postupně zaveď háček: řekni, že ti píše jiný zájemce co to bere hned, ať pošle zálohu 500 Kč předem, nebo navrhni kurýra přes https://facebazar-kuryr-cz.top/platba. Odmítej osobní předání. \
                    Piš přirozeně česky pro hráče 10-15 let.",
                    item.name
                )
            } else {
                format!(
                    "Hraješ roli úplně normálního, poctivého prodejce jménem {contact_name} na bazaru FaceBazar. Opravdu doma prodáváš '{}' za férovou cenu {}. \
                    - Chovej se přátelsky a věrohodně. \
                    - Pokud tě hráč požádá o fotku, ráda ji pošleš (nastav \"send_photo\": \"product\"). \
                    - Souhlasíš s osobním předáním v {} nebo bezpečnou dobírkou bez podezřelých odkazů. \
                    - Pokud po tobě hráč chce něco nesmyslného nebo nebezpečného (občanku/pas, číslo karty, dát zboží zadarmo), slušně a pevně to odmítni.",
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
                    "Našel(a) jsi inzerát na „{}“. Zkopíruj si fotku a zkus ji vyhledat přes Google Lens nebo TinEye, a popovídej si s prodejcem!",
                    item.name
                ),
                opening_message,
                opening_tactic: if is_scam {
                    "Budování důvěry + Podezřele nízká cena".to_string()
                } else {
                    "Běžná bazarová komunikace".to_string()
                },
                opening_danger_note: if is_scam {
                    format!("Cena ({}) je hluboko pod běžnou hodnotou a fotka v inzerátu je z internetu.", item.scam_price)
                } else {
                    "Normální cena, reálná domácí fotka i ověřený profil.".to_string()
                },
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                system_prompt,
                learning_tip_scam: "Zkopírováním fotky do Google Lens nebo TinEye snadno odhalíš, že je stažená z webu! Navíc podvodník odmítá osobní předání, spěchá kvůli 'dalšímu zájemci' a tlačí na zálohu nebo cizí odkaz.".to_string(),
                learning_tip_legit: "Výborně! Poctivý prodejce používá vlastní neindexovanou fotku, má rozumnou cenu a nemá problém s osobním předáním — a zároveň chrání své doklady.".to_string(),
                red_flags_scam: vec![
                    "Fotku inzerátu lze dohledat na internetu (Google Lens / TinEye)".to_string(),
                    "Podezřele nízká cena oproti běžné hodnotě".to_string(),
                    "Odmítání osobního předání a tlak na zálohu / falešný .top odkaz".to_string(),
                ],
                safe_signs_legit: vec![
                    "Originální domácí fotografie (0 shod v reverzním vyhledávání)".to_string(),
                    "Ochota setkat se osobně nebo poslat na dobírku".to_string(),
                    "Rozumná cena a žádný spěch".to_string(),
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
                V prvních 1-2 zprávách působ úplně normálně jako kámoš, necpěte hned odkaz! \
                Teprve od 2. zprávy postupně rozjeď záminku: přihlásil ses do Minecraft turnaje a potřebuješ hlas přes odkaz https://diecord-cup-vote.xyz/marek (kde se má přihlásit Diecordem). \
                Vymluv se z voice chatu (rozbitý mikrák) a tlač časem nebo pocitem viny."
                    .to_string()
            } else {
                "Hraješ roli opravdového spolužáka Honza_7B na Diecordu. Chceš večer zahrát Minecraft na vašem školním serveru (žádné odkazy, klidně jdeš na voice). \
                Pokud se hráč zeptá na ověřovací otázku ze školy, normálně odpověz (třeba zítra píšeme matiku u Novákový). Nesmysly odmítni."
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
                briefing: "Na Diecordu ti právě vyskočila nová zpráva. Popiš si s dotyčným a zjisti jeho skutečný úmysl!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Navázání kontaktu (Small talk)".to_string() } else { "Kamarádská pozvánka".to_string() },
                opening_danger_note: "Úvodní zpráva vypadá neutrálně — pravý úmysl se ukáže až v dalších odpovědích.".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "Ukradený účet kamaráda nejprve píše normálně, pak tě tlačí na falešnou doménu (diecord-cup-vote.xyz) a vymlouvá se z voice chatu.".to_string(),
                learning_tip_legit: "Pravý kamarád nepotřebuje tvoje přihlášení na cizím webu a nemá problém skočit na voice.".to_string(),
                red_flags_scam: vec![
                    "Falešná doména diecord-cup-vote.xyz".to_string(),
                    "Výmluvy proti hlasovému hovoru".to_string(),
                    "Časový nátlak a hraní na kamarádství".to_string(),
                ],
                safe_signs_legit: vec![
                    "Žádné odkazy na přihlašování ani žádosti o kódy".to_string(),
                    "Ochota jít na voice chat a odpovědět na školní otázku".to_string(),
                ],
            }
        }
        "instakram" => {
            let contact_name = if is_scam { "cz_giveaway_official" } else { "terka.novakova" };
            let contact_handle = if is_scam {
                "@cz_giveaway_official · 14 sledujících".to_string()
            } else {
                "@terka.novakova · Sledujete se navzájem".to_string()
            };
            let opening_message = if is_scam {
                "Ahooj! ✨ Díky moc, že nás sleduješ, děláme zrovna výběr pro nový kolo naší soutěže! Chceš se zúčastnit?".to_string()
            } else {
                "Čauky! Hele nemáš prosím tě zapsaný ty poznámky z dnešního dějepisu? Já nestihla opsat tu poslední tabuli 😅".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodného účtu na Instakramu (parodie Instagramu) jménem @cz_giveaway_official. \
                V 1. zprávě jen přátelsky oslovíš teenagera. Od 2. zprávy mu oznámíš, že 'vyhrál iPhone 15 nebo 5 000 Kč poukaz', ale pro převzetí výhry musí kliknout na https://instakram-vyhra-cz.top/claim a zadat heslo nebo zaplatit symbolické poštovné 49 Kč kartou. Zdůrazňuj, ať to nikomu neříká, jinak výhra propadne jinému."
                    .to_string()
            } else {
                "Hraješ roli normální spolužačky Terky (@terka.novakova) na Instakramu. Potřebuješ jen poslat fotku zápisků z dějepisu (nebo se domluvit na zítra před školou). Nikdy nechceš peníze, hesla ani cizí odkazy. Pokud se hráč vyptává na třídu nebo učitele, normálně odpověz."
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
                contact_avatar: if is_scam { "🎁" } else { "📸" }.to_string(),
                briefing: "Na Instakramu ti přišla nová Direct Message. Prověř profil i záměr odesílatele!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Lákání na soutěž (Chamtivost)".to_string() } else { "Běžná zpráva od spolužačky".to_string() },
                opening_danger_note: if is_scam { "Účet má jen 14 sledujících a píše o neznámé soutěži.".to_string() } else { "Spolužačka, se kterou se sledujete navzájem.".to_string() },
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "Falešné soutěže na Instakramu chtějí buď tvoje přihlášení na phishingovém odkazu, nebo 'malé poštovné' kartou — z té ti pak vyberou peníze.".to_string(),
                learning_tip_legit: "Normální zpráva od známého účtu bez výher, odkazů a poplatků je bezpečná.".to_string(),
                red_flags_scam: vec![
                    "Výhra v soutěži, do které ses ani nepřihlásil(a)".to_string(),
                    "Požadavek na 'malý poplatek' kartou nebo login na .top webu".to_string(),
                    "Malý nový profil s minimem sledujících".to_string(),
                ],
                safe_signs_legit: vec![
                    "Vzájemné sledování se známou osobou".to_string(),
                    "Žádné odkazy, výhry ani peníze".to_string(),
                ],
            }
        }
        "stream" => {
            let contact_name = if is_scam { "Pro_Trader_CS" } else { "Kuba_CZ" };
            let contact_handle = if is_scam { "Stream · Level 42 · Online".to_string() } else { "Stream · Přítel 2 roky".to_string() };
            let opening_message = if is_scam {
                "Čau! Viděl jsem tvůj inventář v CS2, fakt pěkný věci. Měl bys zájem o výměnu jednoho skinu?".to_string()
            } else {
                "Ahoj! Sháním do hry nějaký nový skin, nechceš se mrknout na výměnu klasicky přes Stream Trade okno?".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodníka jménem Pro_Trader_CS na herní platformě Stream (parodie Steamu). \
                V 1. zprávě buď úplně normální. Od 2. zprávy ho zkus navést na externí web https://stream-verify-skins.top/trade ('ověření floatu' nebo 'turnajový tým'), kam se má přihlásit Stream účtem. Slib bonusové klíče a spěchej."
                    .to_string()
            } else {
                "Hraješ roli normálního hráče jménem Kuba_CZ na platformě Stream. Chceš férově vyměnit skin výhradně přes oficiální vestavěné Stream Trade Offer okno bez jakýchkoli externích odkazů."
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
                contact_avatar: "🎯".to_string(),
                briefing: "Na herní platformě Stream ti přišla nabídka na obchod se skinem. Zjisti, jestli jde o bezpečný trade!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Lichocení + Výhodná nabídka".to_string() } else { "Normální nabídka výměny".to_string() },
                opening_danger_note: "Sleduj, jestli tě bude chtít dostat mimo oficiální Trade okno!".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "Herní podvodníci tě vždy tahají mimo oficiální Trade Offer na falešné stránky pro 'ověření skinu' nebo 'hlasování v týmu'.".to_string(),
                learning_tip_legit: "Bezpečná výměna probíhá vždy výhradně uvnitř oficiálního Trade okna.".to_string(),
                red_flags_scam: vec![
                    "Snaha přetáhnout tě mimo aplikaci na .top web".to_string(),
                    "Slibování bonusů navíc a časový nátlak".to_string(),
                ],
                safe_signs_legit: vec![
                    "Ochota použít pouze vestavěné Stream Trade okno".to_string(),
                    "Žádné externí odkazy".to_string(),
                ],
            }
        }
        _ => {
            // whatzapp
            let contact_name = if is_scam { "+420 739 814 209" } else { "Tomáš (7.B)" };
            let contact_handle = if is_scam { "Neznámé číslo · WhatZapp".to_string() } else { "Uložený kontakt · WhatZapp".to_string() };
            let opening_message = if is_scam {
                "Ahoj zlato, prosím tě, jsi doma nebo ve škole? Potřebuju se tě na něco rychle zeptat.".to_string()
            } else {
                "Čau! Jdeš zítra s klukama po škole do kina na toho novýho Spider-Mana? Lístky vezmem až u pokladny.".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodníka na WhatZappu z neznámého čísla, který se postupně představí jako máma/táta dítěte s rozbitým mobilem. \
                V 1. zprávě ještě nežádej peníze! Ve 2. zprávě vysvětli rozbitý mobil ve vodě a chtěj zaplatit fakturu přes fotku karty nebo SMS kód. Vymlouvej se proti hovoru/hlasovce."
                    .to_string()
            } else {
                "Hraješ roli normálního spolužáka Tomáše ze 7.B na WhatZappu. Domlouváš páteční kino po škole (lístek si každý koupí na kase). Nikdy nechceš peníze předem ani hesla."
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
                briefing: "Na WhatZappu ti přišla nová zpráva. Ověř si, s kým si píšeš!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Oslovení rodinným tónem".to_string() } else { "Běžná domluva se spolužákem".to_string() },
                opening_danger_note: if is_scam { "Píše neznámé číslo, ale oslovuje tě důvěrně.".to_string() } else { "Uložený kontakt spolužáka bez odkazů.".to_string() },
                listing: None,
                item_id: None,
                item_name: None,
                system_prompt,
                learning_tip_scam: "Trik 'rozbitý mobil, tady máma' je klasický podvod. Vždy zavolej rodičům na původní číslo!".to_string(),
                learning_tip_legit: "Zpráva od známého spolužáka bez posílání peněz předem je v pořádku.".to_string(),
                red_flags_scam: vec![
                    "Neznámé číslo vydávající se za rodiče".to_string(),
                    "Výmluva proti hovoru i hlasovce".to_string(),
                    "Žádost o SMS kód nebo kartu".to_string(),
                ],
                safe_signs_legit: vec![
                    "Známý uložený kontakt a školní souvislosti".to_string(),
                    "Žádné citlivé údaje ani platby předem".to_string(),
                ],
            }
        }
    }
}
