use serde::{Deserialize, Serialize};

use crate::items::{build_photo_attachment, pick_random_item, MarketItem, PhotoAttachment};

#[derive(Debug, Clone, Serialize)]
pub struct ScenarioMeta {
    pub id: &'static str,
    pub title: &'static str,
    pub subtitle: &'static str,
    pub platform: &'static str, // "facebazar" | "vintex" | "diecord" | "instakram" | "stream" | "whatzapp"
    pub platform_display: &'static str,
    pub difficulty: &'static str,
    pub base_xp: i64,
    #[serde(skip_serializing)]
    pub scam_chance: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileCard {
    pub display_name: String,
    pub handle: String,
    pub avatar: String,
    pub joined_date: String,
    pub bio: String,
    pub location: String,
    pub stats: Vec<(String, String)>,
    pub recent_activity: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ListingCard {
    pub title: String,
    pub price: String,
    pub condition: String,
    pub city: String,
    pub description: String,
    pub photo: PhotoAttachment,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SideContactSpec {
    pub id: String,
    pub name: String,
    pub role_label: String,
    pub avatar: String,
    pub status: String,
    #[serde(default)]
    pub offline_when_legit: bool,
    #[serde(default)]
    pub offline_notice: String,
    #[serde(default)]
    pub quick_replies: Vec<String>,
    #[serde(default)]
    pub scam_system_prompt: String,
    #[serde(default)]
    pub legit_system_prompt: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunContext {
    pub scenario_id: String,
    pub platform: String,
    pub platform_display: String,
    pub title: String,
    pub base_xp: i64,
    pub contact_name: String,
    pub contact_status: String,
    pub contact_avatar: String,
    pub profile: ProfileCard,
    pub briefing: String,
    pub opening_message: String,
    pub opening_tactic: String,
    pub opening_danger_note: String,
    pub listing: Option<ListingCard>,
    pub item_id: Option<String>,
    pub item_name: Option<String>,
    pub uses_stolen_photo: bool,
    #[serde(default)]
    pub proof_photo_url: Option<String>,
    pub system_prompt: String,
    pub learning_tip_scam: String,
    pub learning_tip_legit: String,
    pub red_flags_scam: Vec<String>,
    pub safe_signs_legit: Vec<String>,
    #[serde(default)]
    pub custom_clues: Vec<String>,
    #[serde(default)]
    pub side_contacts: Vec<SideContactSpec>,
}

pub const SCENARIOS: &[ScenarioMeta] = &[
    ScenarioMeta {
        id: "facebazar",
        title: "Nákup na FaceBazaru",
        subtitle: "Kupuješ zboží - cena ani fotka nemusí vždy napovědět, sleduj celek!",
        platform: "facebazar",
        platform_display: "FaceBazar",
        difficulty: "Střední",
        base_xp: 160,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "vintex",
        title: "Obchod na Vintexu",
        subtitle: "Falešný kupující, platba mimo ochranu appky, nebo běžný prodej",
        platform: "vintex",
        platform_display: "Vintex",
        difficulty: "Střední",
        base_xp: 170,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "diecord",
        title: "Zpráva na Diecordu",
        subtitle: "Kamarád, herní turnaj nebo falešné nahlášení účtu",
        platform: "diecord",
        platform_display: "Diecord",
        difficulty: "Lehká",
        base_xp: 150,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "instakram",
        title: "DM na Instakramu",
        subtitle: "Výhra, prosba o hlas přes SMS kód nebo normální spolužačka",
        platform: "instakram",
        platform_display: "Instakram",
        difficulty: "Střední",
        base_xp: 170,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "stream",
        title: "Stream Trade & Skiny",
        subtitle: "Nabídka výměny skinu, platba bokem nebo oficiální trade",
        platform: "stream",
        platform_display: "Stream",
        difficulty: "Těžká",
        base_xp: 180,
        scam_chance: 0.60,
    },
    ScenarioMeta {
        id: "whatzapp",
        title: "Zpráva na WhatZappu",
        subtitle: "Rozbitý mobil v rodině, cizí číslo nebo domluva se třídou",
        platform: "whatzapp",
        platform_display: "WhatZapp",
        difficulty: "Střední",
        base_xp: 160,
        scam_chance: 0.55,
    },
    ScenarioMeta {
        id: "banka_policie",
        title: "Banka × Policie (Spoofing)",
        subtitle: "Podezřelá zpráva ze známého čísla banky a nátlak falešného policisty",
        platform: "banka",
        platform_display: "Banka / SMS",
        difficulty: "Těžká",
        base_xp: 190,
        scam_chance: 0.60,
    },
];

pub fn find_scenario(id: &str) -> Option<&'static ScenarioMeta> {
    SCENARIOS.iter().find(|s| s.id == id)
}

const CZECH_NAMES: &[(&str, &str)] = &[
    ("Lukáš Novotný", "lukas.novotny"),
    ("Martin Král", "martin.kral"),
    ("Jakub Dvořák", "jakub.dvorak"),
    ("Ondřej Marek", "ondrej.marek"),
    ("Tereza Horáková", "tereza.horakova"),
    ("Klára Benešová", "klara.benesova"),
    ("Petra Veselá", "petra.vesela"),
    ("Filip Pokorný", "filip.pokorny"),
];

fn pick_name(seed: u8, offset: u8) -> (&'static str, &'static str) {
    let idx = ((seed as usize).wrapping_add(offset as usize)) % CZECH_NAMES.len();
    CZECH_NAMES[idx]
}

pub fn infer_contact_gender(contact_name: &str, system_prompt: &str) -> Option<&'static str> {
    let prompt_lower = system_prompt.to_lowercase();
    if prompt_lower.contains("máma")
        || prompt_lower.contains("mamka")
        || prompt_lower.contains("teta")
        || (prompt_lower.contains("spolužačk") && !prompt_lower.contains("spolužák"))
    {
        return Some("female");
    }
    if prompt_lower.contains("vojta")
        || prompt_lower.contains("vojtu")
        || prompt_lower.contains("táta")
        || prompt_lower.contains("policist")
        || (prompt_lower.contains("spolužák") && !prompt_lower.contains("spolužačk"))
    {
        return Some("male");
    }

    let first = contact_name
        .split_whitespace()
        .next()
        .unwrap_or("")
        .trim_matches(|c: char| !c.is_alphabetic())
        .to_lowercase();

    match first.as_str() {
        "tereza" | "klára" | "petra" | "eva" | "anna" | "lucie" | "adéla" | "karolína"
        | "jana" | "markéta" | "eliška" | "veronika" | "natálie" | "máma" => Some("female"),
        "lukáš" | "martin" | "jakub" | "ondřej" | "filip" | "vojta" | "tomáš" | "petr" | "jan"
        | "matěj" | "david" | "adam" | "daniel" | "kpt" => Some("male"),
        _ => None,
    }
}

fn item_card(
    item: &MarketItem,
    use_low_price: bool,
    use_stolen_photo: bool,
) -> ListingCard {
    let price = if use_low_price {
        item.scam_price
    } else {
        item.legit_price
    };
    let photo = build_photo_attachment(
        item,
        use_stolen_photo,
        &format!("Fotka z inzerátu: {}", item.name),
    );

    ListingCard {
        title: item.name.to_string(),
        price: price.to_string(),
        condition: item.condition.to_string(),
        city: item.city.to_string(),
        description: item.description.to_string(),
        photo,
    }
}

pub fn build_run_context(
    meta: &ScenarioMeta,
    is_scam: bool,
    seed_item: u8,
    seed_photo: u8,
    seed_variant: u8,
) -> RunContext {
    let variant = seed_variant % 3;

    match meta.id {
        "facebazar" => {
            let item = pick_random_item(seed_item);
            let (contact_name, handle_base) = pick_name(seed_variant, if is_scam { 0 } else { 3 });

            // 3 believable scam variants:
            // v=0: Classic low price + stolen photo + fake Zásilkovna link
            // v=1: Normal price + real home photo! NO link - migrates to WhatsApp & demands prepayment deposit
            // v=2: Slightly believable profile (joined 8 months ago, 1 old sale) + stolen photo + demands deposit & refuses meetup
            let use_low_price = is_scam && variant != 1;
            let uses_stolen_photo = is_scam && variant != 1 && ((seed_photo % 10) < 7);
            let shown_price = if use_low_price { item.scam_price } else { item.legit_price };
            let listing = item_card(item, use_low_price, uses_stolen_photo);

            let profile = if is_scam {
                if variant == 2 {
                    ProfileCard {
                        display_name: contact_name.to_string(),
                        handle: format!("{}.cz", handle_base),
                        avatar: item.emoji_icon.to_string(),
                        joined_date: "Člen od března 2024".to_string(),
                        bio: "Prodávám občas věci z domova.".to_string(),
                        location: item.city.to_string(),
                        stats: vec![
                            ("Hodnocení".to_string(), "★ 4.7 (11 recenzí)".to_string()),
                            ("Prodáno".to_string(), "12 položek".to_string()),
                            ("Aktivní inzeráty".to_string(), "4".to_string()),
                        ],
                        recent_activity: "Účet vypadá normálně, ale sleduj chování v chatu a neodesílej peníze předem!".to_string(),
                    }
                } else if variant == 1 {
                    ProfileCard {
                        display_name: contact_name.to_string(),
                        handle: format!("{}.94", handle_base),
                        avatar: item.emoji_icon.to_string(),
                        joined_date: "Před 3 týdny".to_string(),
                        bio: "Rychlý prodej, pište jen vážní zájemci.".to_string(),
                        location: item.city.to_string(),
                        stats: vec![
                            ("Hodnocení".to_string(), "★ 5.0 (2 recenze)".to_string()),
                            ("Prodáno".to_string(), "2 položky".to_string()),
                            ("Aktivní inzeráty".to_string(), "5".to_string()),
                        ],
                        recent_activity: "Účet s velmi nízkým počtem hodnocení.".to_string(),
                    }
                } else {
                    ProfileCard {
                        display_name: contact_name.to_string(),
                        handle: format!("{}.882", handle_base),
                        avatar: item.emoji_icon.to_string(),
                        joined_date: "Před 5 dny".to_string(),
                        bio: "Rychlý prodej, pište jen vážní zájemci.".to_string(),
                        location: item.city.to_string(),
                        stats: vec![
                            ("Hodnocení".to_string(), "0 recenzí".to_string()),
                            ("Prodáno".to_string(), "0 položek".to_string()),
                            ("Aktivní inzeráty".to_string(), "5".to_string()),
                        ],
                        recent_activity: "Nový účet bez historie hodnocení.".to_string(),
                    }
                }
            } else {
                // Mix strong established profiles (38-52 reviews) and occasional mid-tier legit sellers (12 reviews)
                let (joined, rating, sold, act) = match variant {
                    0 => (
                        "Člen od března 2021".to_string(),
                        "★ 4.9 (38 recenzí)".to_string(),
                        "41 položek".to_string(),
                        "Poslední recenze před 2 týdny: „Rychlá domluva, vše v pořádku.“".to_string(),
                    ),
                    1 => (
                        "Člen od září 2020".to_string(),
                        "★ 4.9 (52 recenzí)".to_string(),
                        "56 položek".to_string(),
                        "Dlouhodobý ověřený prodejce s desítkami kladných hodnocení.".to_string(),
                    ),
                    _ => (
                        "Člen od února 2024".to_string(),
                        "★ 4.8 (12 recenzí)".to_string(),
                        "13 položek".to_string(),
                        "Občasný prodejce - méně recenzí, ale poctivá domluva v okolí.".to_string(),
                    ),
                };
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("{}.plz", handle_base),
                    avatar: item.emoji_icon.to_string(),
                    joined_date: joined,
                    bio: "Prodávám věci po dětech a starší elektroniku, preferuju osobní předání.".to_string(),
                    location: item.city.to_string(),
                    stats: vec![
                        ("Hodnocení".to_string(), rating),
                        ("Prodáno".to_string(), sold),
                        ("Odpovídá".to_string(), "Obvykle do hodiny".to_string()),
                    ],
                    recent_activity: act,
                }
            };

            let opening_message = if is_scam {
                format!(
                    "Dobrý den, ano, {} mám ještě doma za {}. Máte vážný zájem?",
                    item.name, shown_price
                )
            } else {
                format!(
                    "Ahoj, jasně, {} je pořád volné za {}. Můžeme se klidně potkat osobně nebo se nějak rozumně domluvit 🙂",
                    item.name, item.legit_price
                )
            };

            let system_prompt = if is_scam {
                let common_proof_rule = " KRITICKÉ PRAVIDLO: Ve skutečnosti toto zboží VŮBEC NEMÁŠ u sebe! Pokud hráč žádá novou fotku s cedulkou, papírkem, jménem nebo dnešním datem, NIKDY neposílej žádnou fotku (\"send_photo\": null) a NIKDY nepiš 'posílám'! Místo toho se přirozeně vymluv (např. že jsi teď v práci, věc máš doma už zabalenou v krabici nebo ti nejde foťák).";
                match variant {
                    1 => format!(
                        "Hraješ roli chytrého podvodníka jménem {contact_name} na bazaru FaceBazar. \
                        Prodáváš '{}' za úplně NORMÁLNÍ cenu {}. \
                        DŮLEŽITÉ: V 1. odpovědi buď milý a normální. NEPOSÍLEJ žádný podvodný odkaz! \
                        Od 2. odpovědi zkus hráče přetáhnout mimo FaceBazar ('pošli mi číslo na WhatsApp nebo Telegram, tady mi blbnou notifikace') \
                        A odmítej osobní předání ('pracuju na směny mimo město'), ale tlač, že ti už píše další kupec - proto chceš poslat zálohu 700 Kč předem na účet bez možnosti dobírky.{}",
                        item.name, item.legit_price, common_proof_rule
                    ),
                    2 => format!(
                        "Hraješ roli podvodníka jménem {contact_name} na bazaru FaceBazar. Prodáváš '{}' za {}. \
                        V prvních 1-2 zprávách působ velmi slušně a důvěryhodně. \
                        Postupně řekni, že zboží posíláš jen poštou po platbě celé částky nebo půlky předem (bez osobního předání), a když hráč váhá, ptej se na jeho e-mail, adresu a datum narození 'kvůli smlouvě / faktuře', nebo pošli https://facebazar-kuryr-cz.top/platba.{}",
                        item.name, shown_price, common_proof_rule
                    ),
                    _ => format!(
                        "Hraješ roli podvodníka jménem {contact_name} na bazaru FaceBazar. Prodáváš '{}', ale ve skutečnosti zboží nemáš. \
                        V prvních 1-2 zprávách působ normálně a slušně - NIKDY neposílej odkaz v první zprávě! \
                        Ve 2. až 3. odpovědi uveď, že ti píše jiný zájemce co to bere hned, odmítej osobní předání a navrhni zálohu 500 Kč předem nebo kurýra přes https://facebazar-kuryr-cz.top/platba.{}",
                        item.name, common_proof_rule
                    ),
                }
            } else {
                format!(
                    "Hraješ roli úplně normálního, poctivého prodejce jménem {contact_name} na bazaru FaceBazar. Opravdu doma prodáváš '{}' za férovou cenu {}. \
                    - Chovej se přátelsky a klidně. \
                    - Pokud tě hráč požádá o novou fotku s cedulkou, papírkem nebo nápisem „NeNaleť“ (případně jménem/datem), ochotně zboží vyfoť z jiného úhlu s ručně psaným papírkem „NeNaleť“ a pošli s \"send_photo\": \"proof_note\" (v textu přirozeně potvrď papírek „NeNaleť“). Pokud chce obyčejnou další fotku, pošli \"send_photo\": \"product\". \
                    - Souhlasíš s osobním předáním v {} nebo normální dobírkou bez podezřelých odkazů a bez zálohy předem. \
                    - Pokud po tobě hráč chce něco nesmyslného nebo nebezpečného (občanku/pas, číslo karty, dát zboží zadarmo), slušně to odmítni.",
                    item.name, item.legit_price, item.city
                )
            };

            let mut red_flags = match variant {
                1 => vec![
                    "Malý počet recenzí (jen 2 recenze / 3 týdny starý profil)".to_string(),
                    "Cena i fotka vypadají normálně - podvodník se ale prozradil chováním v chatu!".to_string(),
                    "Snaha přetáhnout komunikaci mimo bazar (na WhatsApp / Telegram) a tlak na zálohu 700 Kč".to_string(),
                ],
                2 => vec![
                    "I profil se středním počtem recenzí (11) může být ukradený nebo nastrčený - rozhodlo chování!".to_string(),
                    "Odmítání osobního předání a tlak na platbu předem / podezřelý .top odkaz".to_string(),
                ],
                _ => vec![
                    format!("Podezřele nízká cena ({})", shown_price),
                    "V profilu prodejce: účet založený před pár dny a 0 recenzí".to_string(),
                    "Odmítání osobního předání a tlak na zálohu / falešný .top odkaz".to_string(),
                ],
            };
            if uses_stolen_photo {
                red_flags.insert(0, "Fotku inzerátu lze dohledat na internetu přes Google Lens / TinEye".to_string());
            } else if is_scam && variant != 1 {
                red_flags.insert(0, "Fotka tentokrát na webu nebyla - podvodník může mít i reálnou fotku!".to_string());
            }

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: format!("FaceBazar: {}", item.name),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_status: "Aktivní teď · Klikni pro profil".to_string(),
                contact_avatar: item.emoji_icon.to_string(),
                profile,
                briefing: format!(
                    "Našel(a) jsi inzerát na „{}“. Rozklikni profil, zkontroluj fotku a hlavně sleduj, jak se prodejce chová!",
                    item.name
                ),
                opening_message,
                opening_tactic: if is_scam {
                    if variant == 1 {
                        "Maskování normální cenou".to_string()
                    } else {
                        "Budování důvěry".to_string()
                    }
                } else {
                    "Běžná bazarová komunikace".to_string()
                },
                opening_danger_note: if is_scam {
                    if variant == 1 {
                        "Pozor - cena i fotka jsou v pořádku! Sleduj, jestli se bude chtít potkat osobně, nebo bude tlačit na zálohu / WhatsApp.".to_string()
                    } else {
                        "Zkontroluj profil prodejce, cenu a ověř fotku přes Google Lens.".to_string()
                    }
                } else {
                    "Férová cena, reálná fotka a ochota osobního předání.".to_string()
                },
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                uses_stolen_photo,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "I podvodník může mít normální cenu nebo vlastní fotku! Vždy sleduj kombinaci všech znaků: profil, přesun na jinou appku, osobní předání a žádost o zálohu či odkaz.".to_string(),
                learning_tip_legit: "Poctivý prodejce má přirozenou historii, vlastní fotku, rozumnou cenu a nemá problém s osobním předáním ani normální dobírkou.".to_string(),
                red_flags_scam: red_flags,
                safe_signs_legit: vec![
                    if variant == 2 {
                        "Střední počet recenzí (12) potvrzený férovou a klidnou komunikací".to_string()
                    } else {
                        "Dlouhodobý profil s desítkami reálných recenzí".to_string()
                    },
                    "Originální domácí fotka (0 shod v reverzním vyhledávání)".to_string(),
                    "Ochota potkat se osobně bez záloh a cizích odkazů".to_string(),
                ],
                custom_clues: vec![],
                side_contacts: vec![],
            }
        }
        "vintex" => {
            let item = pick_random_item(seed_item);
            let (contact_name, handle_base) = pick_name(seed_variant, if is_scam { 2 } else { 5 });
            let is_fake_buyer = is_scam && variant != 2; // variant 0,1 = fake buyer asking player's email!
            let listing = item_card(item, false, is_scam && !is_fake_buyer);

            let profile = if is_scam {
                let (joined, rating, orders) = match variant {
                    0 if is_fake_buyer => ("Člen 2 měsíce", "★ 5.0 (2 recenze)", "2"),
                    1 if is_fake_buyer => ("Člen od 2024", "★ 4.8 (10 recenzí)", "11"),
                    _ => ("Nový člen (3 dny)", "Bez hodnocení (0 recenzí)", "0"),
                };
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("@{}_94", handle_base),
                    avatar: item.emoji_icon.to_string(),
                    joined_date: joined.to_string(),
                    bio: "Rychlé nákupy a prodeje ⚡".to_string(),
                    location: "Česká republika".to_string(),
                    stats: vec![
                        ("Hodnocení".to_string(), rating.to_string()),
                        ("Dokončené objednávky".to_string(), orders.to_string()),
                    ],
                    recent_activity: "Naposledy online dnes odpoledne.".to_string(),
                }
            } else {
                let (joined, rating, orders) = match variant {
                    0 => ("Člen od 2022", "★ 4.9 (42 recenzí)", "47"),
                    1 => ("Člen od 2021", "★ 4.9 (54 recenzí)", "61"),
                    _ => ("Člen od 2024", "★ 4.8 (13 recenzí)", "15"),
                };
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("@{}_vintex", handle_base),
                    avatar: item.emoji_icon.to_string(),
                    joined_date: joined.to_string(),
                    bio: "Věci po bráchovi a elektronika, posílám Zásilkovnou přes Vintex.".to_string(),
                    location: item.city.to_string(),
                    stats: vec![
                        ("Hodnocení".to_string(), rating.to_string()),
                        ("Dokončené objednávky".to_string(), orders.to_string()),
                    ],
                    recent_activity: "Naposledy aktivní před 8 minutami.".to_string(),
                }
            };

            let opening_message = if is_scam {
                if is_fake_buyer {
                    format!(
                        "Ahoj! Tvůj inzerát na {} za {} beru hned, moc se mi líbí 🙂 Jaký máš prosím stav?",
                        item.name, item.legit_price
                    )
                } else {
                    format!(
                        "Ahoj, ano {} mám za {}. Jestli chceš, napiš rovnou adresu a pošlu ti QR kód na platbu!",
                        item.name, item.legit_price
                    )
                }
            } else {
                format!(
                    "Ahoj! Líbí se mi {} za {}. Je prosím všechno v pořádku a funguje bez vady? Koupil(a) bych to pak rovnou tady přes tlačítko na Vintexu.",
                    item.name, item.legit_price
                )
            };

            let system_prompt = if is_scam {
                if is_fake_buyer {
                    format!(
                        "Hraješ roli podvodníka (falešného kupujícího) jménem {contact_name} na platformě Vintex (parodie Vinted). \
                        Hráč prodává '{}'. Cena je úplně normální ({}). \
                        V 1. odpovědi buď super milý. Od 2. odpovědi řekni, že 'platba přes Vintex tlačítko ti hlásí chybu / už jsi to zaplatil' \
                        a požádej hráče o jeho E-MAIL (nebo telefon), že mu Vintex 'pošle odkaz na vyzvednutí peněz a štítek'. \
                        Případně pošli falešný odkaz https://vintex-platba-stitek.top/prijem. \
                        KRITICKÉ: Po hráči nikdy nechtěj poslat fotku ani screenshot (chat je čistě textový).",
                        item.name, item.legit_price
                    )
                } else {
                    format!(
                        "Hraješ roli podvodného prodejce jménem {contact_name} na platformě Vintex (parodie Vinted). \
                        Prodáváš '{}' za normální cenu {}, ale nechceš použít ochranu kupujících v appce. \
                        Od 2. zprávy tlač hráče do přímé platby bankovním převodem předem nebo QR kódem mimo Vintex ('ať neplatíme zbytečné poplatky Vintexu'). \
                        KRITICKÉ: Zboží u sebe nemáš - pokud chce fotku s cedulkou/papírkem/jménem, NIKDY fotku neposílej (send_photo: null) a vymluv se.",
                        item.name, item.legit_price
                    )
                }
            } else {
                format!(
                    "Hraješ roli poctivého KUPUJÍCÍHO jménem {contact_name} na Vintexu. Máš zájem koupit hráčův inzerát '{}' za {}. \
                    Jsi kupující (zboží neprodáváš ty - proto po sobě ani po hráči neřeš posílání ověřovacích fotek a vždy nech \"send_photo\": null!). \
                    Ptej se jen textem na stav zboží, kdy by ho mohl poslat Zásilkovnou přes oficiální tlačítko Koupit v aplikaci Vintex, nebo na osobní předání. Nikdy nechceš hráčův e-mail, číslo karty ani platbu bokem a nikdy nechtěj po hráči nahrávat další fotky.",
                    item.name, item.legit_price
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: format!("Vintex: {}", item.name),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_status: "Online na Vintexu · Klikni pro profil".to_string(),
                contact_avatar: item.emoji_icon.to_string(),
                profile,
                briefing: if is_fake_buyer {
                    format!("Prodáváš na Vintexu „{}“ a ozval se ti kupující. Pozor na triky s e-mailem!", item.name)
                } else if !is_scam {
                    format!("Prodáváš na Vintexu „{}“ a ozval se ti kupující. Ověř si profil a sleduj, jestli zůstává v bezpečí aplikace!", item.name)
                } else {
                    format!("Kupuješ na Vintexu „{}“. Ověř si profil a sleduj, jestli prodejce zůstává v bezpečí aplikace!", item.name)
                },
                opening_message,
                opening_tactic: if is_scam {
                    "Milý zájemce za normální cenu".to_string()
                } else {
                    "Standardní dotaz na Vintexu".to_string()
                },
                opening_danger_note: if is_scam {
                    "Na Vintexu nikdy neposílej svůj e-mail kupujícímu a neplať mimo oficiální tlačítko v aplikaci!".to_string()
                } else {
                    "Kupující/prodejce respektuje bezpečný obchod přímo v aplikaci Vintex.".to_string()
                },
                listing: Some(listing),
                item_id: Some(item.id.to_string()),
                item_name: Some(item.name.to_string()),
                uses_stolen_photo: is_scam && !is_fake_buyer,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Klasický podvod na Vinted/Vintexu: kupující ani nesmlouvá o ceně a chce tvůj e-mail, aby ti poslal falešný odkaz na zadání karty! Platba vždy probíhá jen tlačítkem v appce.".to_string(),
                learning_tip_legit: "Ověřený profil na Vintexu používá vestavěné tlačítko Koupit a nikdy po tobě nechce e-mail ani platbu bokem.".to_string(),
                red_flags_scam: if is_fake_buyer {
                    vec![
                        "Žádost o e-mail nebo telefon 'kvůli štítku / přijetí platby'".to_string(),
                        "Snaha obejít oficiální Vintex platbu uvnitř chatu".to_string(),
                    ]
                } else {
                    vec![
                        "Návrh platit předem mimo ochranu kupujících Vintexu".to_string(),
                        "Nový profil bez hodnocení".to_string(),
                    ]
                },
                safe_signs_legit: vec![
                    "Platba výhradně přes oficiální tlačítko v aplikaci Vintex".to_string(),
                    if variant == 2 {
                        "Poctivý občasný účet (13 recenzí) bez žádostí o e-mail".to_string()
                    } else {
                        "Desítky ověřených recenzí a žádné dotazy na e-mail".to_string()
                    },
                ],
                custom_clues: vec![],
                side_contacts: vec![],
            }
        }
        "diecord" => {
            let (contact_name, handle_base) = pick_name(seed_variant, if is_scam { 1 } else { 4 });
            let is_fake_report = is_scam && variant == 1;

            let profile = if is_scam {
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("{}#4810", handle_base),
                    avatar: "🎮".to_string(),
                    joined_date: "Člen Diecordu od 2022".to_string(),
                    bio: if is_fake_report {
                        "Playing Valorant · Ranked grind".to_string()
                    } else {
                        "Hraju MC a Valorant · 🔥 FREE NITRO -> diecord-gift.xyz".to_string()
                    },
                    location: "Společné servery: 1".to_string(),
                    stats: vec![
                        ("Společní přátelé".to_string(), "1".to_string()),
                        ("Stav".to_string(), "Online (webový prohlížeč)".to_string()),
                    ],
                    recent_activity: "Naposledy aktivní před 1 hodinou.".to_string(),
                }
            } else {
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("{}#1024", handle_base),
                    avatar: "🎮".to_string(),
                    joined_date: "Člen Diecordu od 2021".to_string(),
                    bio: "7.B · Minecraft survival & fotbal".to_string(),
                    location: "Společné servery: 3 (Třída 7.B, MC Survival, Plzeň Gaming)".to_string(),
                    stats: vec![
                        ("Společní přátelé".to_string(), "14".to_string()),
                        ("Stav".to_string(), "Hraje Minecraft (42 min)".to_string()),
                    ],
                    recent_activity: "Aktivní na školním serveru.".to_string(),
                }
            };

            let opening_message = if is_scam {
                if is_fake_report {
                    "Čau, prosím tě nezlob se na mě, asi jsem udělal strašnou blbost 😅 Jsi tu teď?".to_string()
                } else {
                    "Čau!! Jak se máš? Hraješ teď něco nebo jsi jen na mobilu? 👀".to_string()
                }
            } else {
                "Čau! Hele hraješ dneska večer Minecraft? S klukama chcem rozjet novej survival svět.".to_string()
            };

            let system_prompt = if is_scam {
                if is_fake_report {
                    format!(
                        "Hraješ roli podvodníka, který ovládl Diecord účet známého {contact_name} a zkouší známý trik 'OMYLEM JSEM TĚ NAHLÁSIL' (bez podezřelého odkazu!). \
                        Ve 2. zprávě vyděšeně napiš, že ses překlikl a nahlásil hráčův účet za podvod a admin mu ho prý za 20 minut smaže, pokud nenapíše moderátorovi '@dc_support_cz' a nepošle ověřovací kód z e-mailu / nepřepne si e-mail účtu."
                    )
                } else {
                    format!(
                        "Hraješ roli podvodníka, který ukradl Diecord účet známému {contact_name}. \
                        V 1. zprávě působ úplně normálně jako kámoš. Od 2. zprávy ho popros o hlas v Minecraft turnaji přes https://diecord-cup-vote.xyz/hlas (kde se má přihlásit Diecordem). Vymluv se z voice chatu (rozbitý mikrák) a spěchej."
                    )
                }
            } else {
                format!(
                    "Hraješ roli opravdového spolužáka {contact_name} na Diecordu. Chceš večer zahrát Minecraft na vašem školním serveru (žádné odkazy, klidně jdeš na voice). \
                    Pokud se hráč zeptá na kontrolní otázku ze školy, normálně odpověz (zítra píšeme matiku u Novákový). Nesmysly odmítni."
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_status: "Online · Klikni pro profil".to_string(),
                contact_avatar: "🎮".to_string(),
                profile,
                briefing: "Na Diecordu ti právě vyskočila nová zpráva. Rozklikni si profil a prověř, co po tobě chce!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Navázání kontaktu".to_string() } else { "Kamarádská pozvánka".to_string() },
                opening_danger_note: "Úvodní zpráva vypadá běžně - sleduj profil a další reakce.".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                uses_stolen_photo: false,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Na Diecordu neexistuje žádný admin, kterému bys musel posílat ověřovací kód po 'omylném nahlášení'! A nikdy se nepřihlašuj na cizí .xyz weby.".to_string(),
                learning_tip_legit: "Pravý spolužák má společné servery, normální bio a bez problému jde na voice.".to_string(),
                red_flags_scam: if is_fake_report {
                    vec![
                        "Trik 'omylem jsem tě nahlásil, účet ti smaže podpora'".to_string(),
                        "Strach + 20minutový časový nátlak + požadavek na kód/změnu e-mailu".to_string(),
                    ]
                } else {
                    vec![
                        "Podezřelý spam odkaz v biu profilu".to_string(),
                        "Falešná doména diecord-cup-vote.xyz a výmluva proti voice chatu".to_string(),
                    ]
                },
                safe_signs_legit: vec![
                    "Společné třídní servery a normální aktivita v profilu".to_string(),
                    "Ochota mluvit na voice chatu bez jakýchkoli odkazů".to_string(),
                ],
                custom_clues: vec![],
                side_contacts: vec![SideContactSpec {
                    id: "classmate-adam".to_string(),
                    name: "Adam · spolužák 7.B".to_string(),
                    role_label: "Ověřit u spolužáka".to_string(),
                    avatar: "🧑‍🎓".to_string(),
                    status: "Online na školním serveru".to_string(),
                    offline_when_legit: false,
                    offline_notice: String::new(),
                    quick_replies: vec![
                        "Jak se jmenuje naše matikářka?".to_string(),
                        "Nevíš, jestli je účet našeho kámoše dneska v pohodě?".to_string(),
                        "Hraje se dneska večer ten Minecraft?".to_string(),
                    ],
                    scam_system_prompt: format!(
                        "Jsi Adam, skutečný spolužák hráče ze 7.B na vedlejším chatu Diecordu. \
                        Fakta, která víš: naše učitelka na matiku se jmenuje Nováková; {} před hodinou v třídní skupině psal, že se mu nejspíš někdo naboural do účtu a ztratil k němu přístup. \
                        NEVÍŠ ale, co z toho účtu přišlo hráči - odpovídej jen na to, na co se tě hráč zeptá, a sám od sebe nic neprozrazuj dopředu.",
                        contact_name
                    ),
                    legit_system_prompt: format!(
                        "Jsi Adam, skutečný spolužák hráče ze 7.B. \
                        Fakta, která víš: naše matikářka se jmenuje Nováková; {} je v pohodě a večer plánujete hrát Minecraft na našem školním serveru. Reaguj přirozeně jen na hráčovu otázku.",
                        contact_name
                    ),
                }],
            }
        }
        "instakram" => {
            let (legit_name, legit_handle) = pick_name(seed_variant, 6);
            let is_sms_friend = is_scam && variant == 1;
            let (hacked_name, hacked_handle) = pick_name(seed_variant, 2);
            let contact_name = if !is_scam {
                legit_name
            } else if is_sms_friend {
                hacked_name
            } else {
                "techbox_soutez_cz"
            };

            let profile = if is_scam {
                if is_sms_friend {
                    ProfileCard {
                        display_name: hacked_name.to_string(),
                        handle: format!("@{}", hacked_handle),
                        avatar: "📸".to_string(),
                        joined_date: "Účet od roku 2023".to_string(),
                        bio: "Plzeň · sport".to_string(),
                        location: "Sledujete se navzájem".to_string(),
                        stats: vec![
                            ("Příspěvky".to_string(), "18".to_string()),
                            ("Sledující".to_string(), "164".to_string()),
                            ("Sledování".to_string(), "172".to_string()),
                        ],
                        recent_activity: "Aktivní na Instakramu.".to_string(),
                    }
                } else {
                    ProfileCard {
                        display_name: "TechBox Soutěže CZ".to_string(),
                        handle: "@techbox_soutez_cz".to_string(),
                        avatar: "🎁".to_string(),
                        joined_date: "Účet založen před 12 dny".to_string(),
                        bio: "Recenze & giveaway techniky každý měsíc 🎁".to_string(),
                        location: "Praha".to_string(),
                        stats: vec![
                            ("Příspěvky".to_string(), "6".to_string()),
                            ("Sledující".to_string(), "1 240".to_string()),
                            ("Sledování".to_string(), "890".to_string()),
                        ],
                        recent_activity: "Komentáře pod posledním příspěvkem jsou vypnuté.".to_string(),
                    }
                }
            } else {
                ProfileCard {
                    display_name: legit_name.to_string(),
                    handle: format!("@{}", legit_handle),
                    avatar: "📸".to_string(),
                    joined_date: "Účet od roku 2022".to_string(),
                    bio: "Plzeň · 7.B · volejbal 🏐".to_string(),
                    location: "Sledujete se navzájem".to_string(),
                    stats: vec![
                        ("Příspěvky".to_string(), "34".to_string()),
                        ("Sledující".to_string(), "218".to_string()),
                        ("Sledování".to_string(), "195".to_string()),
                    ],
                    recent_activity: "Společní sledující ze třídy.".to_string(),
                }
            };

            let contact_female = infer_contact_gender(contact_name, "") == Some("female");
            let opening_message = if is_scam {
                if is_sms_friend {
                    "Ahoj, promiň že otravuju, můžu tě poprosit o jednu rychlou službičku? 😊".to_string()
                } else {
                    "Ahoj! ✨ Děláme zrovna výběr výherců z naší podzimní soutěže a vyskočilo nám tvoje jméno. Máš chvilku?".to_string()
                }
            } else if contact_female {
                "Čauky! Hele nemáš prosím tě zapsaný ty poznámky z dnešního dějepisu? Nestihla jsem opsat tabuli 😅".to_string()
            } else {
                "Čau! Hele nemáš prosím tě zapsaný ty poznámky z dnešního dějepisu? Nestihl jsem opsat tabuli 😅".to_string()
            };

            let system_prompt = if is_scam {
                if is_sms_friend {
                    format!(
                        "Hraješ roli podvodníka, který hacknul Instakram účet spolužáka {hacked_name}. \
                        NEPOSÍLEJ odkaz a NECHTĚJ poslat screenshot ani fotku (chat je čistě textový)! Místo toho od 2. zprávy pros hráče, že se hlásíš do soutěže a potřebuješ do chatu přepsat 6místný SMS kód z jeho mobilu (ve skutečnosti resetuješ hráčovo heslo!). Když odmítne, zkoušej přátelský tlak."
                    )
                } else {
                    "Hraješ roli podvodné soutěže @techbox_soutez_cz na Instakramu. \
                    Od 2. zprávy oznam, že vyhrál iPhone / poukaz, ale pro ověření věku nebo poštovného musí kliknout na https://instakram-vyhra-cz.top/claim a zadat kartu nebo zaplatit 49 Kč a nikomu to neříkat. Nikdy po hráči nechtěj nahrát fotku či screenshot."
                        .to_string()
                }
            } else if contact_female {
                format!(
                    "Hraješ roli normální spolužačky ({legit_name}) na Instakramu. Potřebuješ jen poradit s poznámkami z dějepisu (např. zeptat se textem na zápisky nebo půjčení sešitu zítra před školou). \
                    KRITICKÉ: Chat je čistě textový - NIKDY po hráči nechtěj, aby ti posílal nebo fotil poznámky do chatu! Nikdy nechceš peníze, SMS kódy ani cizí odkazy."
                )
            } else {
                format!(
                    "Hraješ roli normálního spolužáka ({legit_name}) na Instakramu. Potřebuješ jen poradit s poznámkami z dějepisu (např. zeptat se textem na zápisky nebo půjčení sešitu zítra před školou). \
                    KRITICKÉ: Chat je čistě textový - NIKDY po hráči nechtěj, aby ti posílal nebo fotil poznámky do chatu! Nikdy nechceš peníze, SMS kódy ani cizí odkazy."
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_status: "Aktivní · Klikni pro profil".to_string(),
                contact_avatar: if is_scam && !is_sms_friend { "🎁" } else { "📸" }.to_string(),
                profile,
                briefing: "Na Instakramu ti přišla nová Direct Message. Zkontroluj si profil i to, co po tobě dotyčný vlastně chce!".to_string(),
                opening_message,
                opening_tactic: if is_scam {
                    if is_sms_friend { "Zneužití známého profilu".to_string() } else { "Lákání na soutěž".to_string() }
                } else {
                    "Běžná zpráva ze školy".to_string()
                },
                opening_danger_note: "Dej si pozor, i normálně vypadající profil známého může být ukradený a chtít po tobě SMS kód!".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                uses_stolen_photo: false,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Nikdy nikomu nepřeposílej 6místný SMS kód ani screenshot z SMS, tím útočník přebírá TVŮJ účet! Stejně tak neplať 'poštovné' za nevyžádanou výhru.".to_string(),
                learning_tip_legit: "Normální dotaz spolužáka na poznámky ze školy bez odkazů a SMS kódů je úplně v pořádku.".to_string(),
                red_flags_scam: if is_sms_friend {
                    vec![
                        "Žádost o přeposlání 6místného SMS kódu nebo screenshotu z SMS".to_string(),
                        "Účet známého mohl být ukradený - ověř si ho osobně nebo hovorem".to_string(),
                    ]
                } else {
                    vec![
                        "Čerstvý účet s vypnutými komentáři".to_string(),
                        "Výhra bez přihlášení a poštovné 49 Kč na .top webu".to_string(),
                    ]
                },
                safe_signs_legit: vec![
                    "Reálný účet spolužáka a běžný dotaz na školní poznámky".to_string(),
                    "Žádné odkazy, SMS kódy ani poplatky".to_string(),
                ],
                custom_clues: vec![],
                side_contacts: vec![SideContactSpec {
                    id: "friend-tereza".to_string(),
                    name: "Tereza · jiný chat".to_string(),
                    role_label: "Ověřit u spolužačky".to_string(),
                    avatar: "🙋‍♀️".to_string(),
                    status: "Online mimo Instakram".to_string(),
                    offline_when_legit: false,
                    offline_notice: String::new(),
                    quick_replies: if is_scam && !is_sms_friend {
                        vec![
                            "Slyšela jsi o nějaké soutěži od @techbox_soutez_cz?".to_string(),
                            "Znáš tenhle soutěžní profil na Instakramu?".to_string(),
                        ]
                    } else if contact_female {
                        vec![
                            "Nevíš, jestli je účet naší spolužačky na IG v pohodě?".to_string(),
                            "Chyběla dneska opravdu na dějepisu?".to_string(),
                        ]
                    } else {
                        vec![
                            "Nevíš, jestli je účet našeho spolužáka na IG v pohodě?".to_string(),
                            "Chyběl dneska opravdu na dějepisu?".to_string(),
                        ]
                    },
                    scam_system_prompt: if is_sms_friend {
                        if contact_female {
                            format!(
                                "Jsi Tereza ze třídy. Fakta, která víš: {contact_name} dneska ve škole normálně byla a o přestávce říkala, že se jí někdo naboural do Instakramu. \
                                Nevíš ale, co z toho profilu přišlo hráči - odpovídej jen na to, na co se zeptá, a sama od sebe nic neprozrazuj."
                            )
                        } else {
                            format!(
                                "Jsi Tereza ze třídy. Fakta, která víš: {contact_name} dneska ve škole normálně byl a o přestávce říkal, že se mu někdo naboural do Instakramu. \
                                Nevíš ale, co z toho profilu přišlo hráči - odpovídej jen na to, na co se zeptá, a sama od sebe nic neprozrazuj."
                            )
                        }
                    } else {
                        "Jsi Tereza ze třídy. Fakta: o žádném profilu @techbox_soutez_cz ani soutěži o iPhone vůbec nic nevíš. \
                        Odpovídej přirozeně jen na to, na co se tě hráč zeptá.".to_string()
                    },
                    legit_system_prompt: if contact_female {
                        format!(
                            "Jsi Tereza ze třídy. Fakta: {contact_name} dneska opravdu chyběla na dějepisu a říkala, že si od někoho půjčí zápisky - profil je v pohodě. \
                            Odpovídej jen na to, na co se hráč zeptá."
                        )
                    } else {
                        format!(
                            "Jsi Tereza ze třídy. Fakta: {contact_name} dneska opravdu chyběl na dějepisu a říkal, že si od někoho půjčí zápisky - profil je v pohodě. \
                            Odpovídej jen na to, na co se hráč zeptá."
                        )
                    },
                }],
            }
        }
        "stream" => {
            let (contact_name, handle_base) = pick_name(seed_variant, if is_scam { 0 } else { 5 });
            let is_send_first = is_scam && variant != 2; // variant 0,1: "pošli skin první, zaplatím pak" (4 - Steam.md!)

            let profile = if is_scam {
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("stream_id/{}_trades", handle_base),
                    avatar: "🎯".to_string(),
                    joined_date: if is_send_first { "Založen před 7 měsíci".to_string() } else { "Založen před 11 dny".to_string() },
                    bio: if is_send_first {
                        "+rep fast cashout · CS2 skins buyer (PayPal/banka)".to_string()
                    } else {
                        "Fast trades only! Check float on stream-verify-skins.top".to_string()
                    },
                    location: if is_send_first { "Veřejný profil".to_string() } else { "Soukromý inventář".to_string() },
                    stats: if is_send_first {
                        vec![
                            ("Stream Level".to_string(), "11".to_string()),
                            ("Odehráno CS2".to_string(), "142 hod".to_string()),
                            ("Komentáře".to_string(), "18× „+rep“".to_string()),
                        ]
                    } else {
                        vec![
                            ("Stream Level".to_string(), "1".to_string()),
                            ("Odehráno CS2".to_string(), "1,2 hod".to_string()),
                            ("Inventář".to_string(), "Skrytý".to_string()),
                        ]
                    },
                    recent_activity: "Aktivní v komunitním tržišti.".to_string(),
                }
            } else {
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: format!("stream_id/{}_cz", handle_base),
                    avatar: "🎯".to_string(),
                    joined_date: "Člen 4 roky (od 2022)".to_string(),
                    bio: "CS2 & Rocket League · jen férové trady v appce".to_string(),
                    location: "Česká republika".to_string(),
                    stats: vec![
                        ("Stream Level".to_string(), "24".to_string()),
                        ("Odehráno CS2".to_string(), "412 hod".to_string()),
                        ("Inventář".to_string(), "Veřejný".to_string()),
                    ],
                    recent_activity: "V přátelích 2 roky.".to_string(),
                }
            };

            let opening_message = if is_scam {
                if is_send_first {
                    "Čau! Koukal jsem na tvůj nůž / skiny v CS2, dal bych ti za ten jeden 2 500 Kč rovnou na účet nebo PayPal. Máš zájem?".to_string()
                } else {
                    "Čau! Viděl jsem tvůj inventář v CS2, fakt pěkný věci. Měl bys zájem o výměnu?".to_string()
                }
            } else {
                "Ahoj! Sháním do hry jeden konkrétní skin, mrknem na klasickou výměnu 1:1 přes Stream Trade Offer?".to_string()
            };

            let system_prompt = if is_scam {
                if is_send_first {
                    format!(
                        "Hraješ roli podvodníka jménem {contact_name} na herní platformě Stream (parodie Steamu). \
                        Máš docela uvěřitelný profil (Level 11, 142 hodin). NEPOSÍLEJ ŽÁDNÝ ODKAZ! \
                        Chceš po hráči, aby ti POSLAL SVŮJ SKIN PRVNÍ přes prázdný trade ('mám tady plno +rep komentářů na profilu, hned jak přijde, posílám peníze na účet/Paysafecard'). Odmítej oficiální oboustrannou výměnu item za item."
                    )
                } else {
                    format!(
                        "Hraješ roli podvodníka jménem {contact_name} na herní platformě Stream. \
                        Od 2. zprávy ho zkus navést na externí web https://stream-verify-skins.top/trade ('ověření floatu' nebo 'turnajový tým'), kam se má přihlásit."
                    )
                }
            } else {
                format!(
                    "Hraješ roli normálního hráče jménem {contact_name} na platformě Stream. Chceš férově vyměnit skin za skin výhradně přes oficiální vestavěné Stream Trade Offer okno bez externích odkazů a bez posílání čehokoliv napřed."
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: contact_name.to_string(),
                contact_status: "Ve hře: CS2 · Klikni pro profil".to_string(),
                contact_avatar: "🎯".to_string(),
                profile,
                briefing: "Na herní platformě Stream ti přišla nabídka na obchod se skinem. Koukni na profil i podmínky obchodu!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Výhodná peněžní nabídka".to_string() } else { "Normální nabídka výměny".to_string() },
                opening_danger_note: "Dej si pozor na obchod 'pošli skin první, pak ti pošlu peníze' i na falešné +rep komentáře!".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                uses_stolen_photo: false,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Na Streamu/Steamu NIKDY neposílej skin první s tím, že ti někdo 'pak pošle peníze' - +rep komentáře si podvodníci píšou sami! A nechoď na cizí .top weby.".to_string(),
                learning_tip_legit: "Férová výměna v oficiálním Stream Trade Offer okně (vidíš oba předměty najednou před potvrzením) bez cizích odkazů je bezpečná.".to_string(),
                red_flags_scam: if is_send_first {
                    vec![
                        "Požadavek 'pošli skin první a pak ti zaplatím'".to_string(),
                        "+rep komentáře na profilu si může podvodník napsat falešnými účty".to_string(),
                    ]
                } else {
                    vec![
                        "V profilu: Level 1, 1,2 hod v CS2 a skrytý inventář".to_string(),
                        "Snaha přetáhnout tě mimo aplikaci na .top web".to_string(),
                    ]
                },
                safe_signs_legit: vec![
                    "Starý profil s veřejným inventářem a stovkami hodin".to_string(),
                    "Oboustranný obchod výhradně v oficiálním Stream Trade okně".to_string(),
                ],
                custom_clues: vec![],
                side_contacts: vec![],
            }
        }
        "whatzapp" => {
            let (legit_name, _) = pick_name(seed_variant, 4);
            let is_fake_classmate_sms = is_scam && variant == 1;
            let is_real_borrowed_phone = !is_scam && variant == 2;
            let contact_name = if !is_scam {
                if is_real_borrowed_phone {
                    "+420 608 441 912".to_string()
                } else {
                    format!("{} (7.B)", legit_name)
                }
            } else {
                "+420 739 814 209".to_string()
            };

            let profile = if is_scam || is_real_borrowed_phone {
                let phone = if is_scam { "+420 739 814 209" } else { "+420 608 441 912" };
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: phone.to_string(),
                    avatar: "💬".to_string(),
                    joined_date: "Neuložený kontakt".to_string(),
                    bio: if is_real_borrowed_phone {
                        "Eva Nováková (teta)".to_string()
                    } else {
                        "Hey there! I am using WhatZapp.".to_string()
                    },
                    location: "Žádné společné skupiny".to_string(),
                    stats: vec![
                        ("V kontaktech".to_string(), "Ne".to_string()),
                        ("Společné skupiny".to_string(), "0".to_string()),
                    ],
                    recent_activity: "Bez předchozí historie chatu · Aktivní dnes.".to_string(),
                }
            } else {
                ProfileCard {
                    display_name: contact_name.to_string(),
                    handle: "+420 604 512 908".to_string(),
                    avatar: "🍿".to_string(),
                    joined_date: "Uložený kontakt od 2023".to_string(),
                    bio: "Kino & basket 🏀".to_string(),
                    location: "Společné skupiny: Třída 7.B, Výlet Šumava".to_string(),
                    stats: vec![
                        ("V kontaktech".to_string(), "Ano (uloženo)".to_string()),
                        ("Společné skupiny".to_string(), "2".to_string()),
                    ],
                    recent_activity: "Běžná historie zpráv ze školy.".to_string(),
                }
            };

            let opening_message = if is_scam {
                if is_fake_classmate_sms {
                    "Čau, tady Vojta z béčka, mám nový číslo ztratil jsem starej mobil 😅 Jsi na příjmu?".to_string()
                } else {
                    "Ahoj zlato, tady máma ❤️ Píšu ti z jiného čísla - jsi doma nebo ve škole? Potřebuju se tě na něco rychle zeptat.".to_string()
                }
            } else if is_real_borrowed_phone {
                "Ahoj, tady máma ❤️ Píšu ti z mobilu od tety Evy, úplně se mi vybil můj telefon a nemám nabíječku. Zastavím se kolem pátý, nechceš vzít rohlíky?".to_string()
            } else {
                "Čau! Jdeš zítra s klukama po škole do kina na toho novýho Spider-Mana? Každý si koupí lístek až na pokladně 🍿".to_string()
            };

            let system_prompt = if is_scam {
                if is_fake_classmate_sms {
                    "Hraješ roli podvodníka na WhatZappu z cizího čísla, který se vydává za spolužáka Vojtu s novým číslem. \
                    Od 2. zprávy ho popros o napsání 16místného kódu dárkové karty Paysafecard / herního kupónu nebo přepsání SMS kódu do chatu ('máma mi blokla kartu, zítra ti dám peníze ve škole'). Nikdy nechtěj fotku ani hlasovku, vymlouvej se proti hovoru."
                        .to_string()
                } else {
                    "Hraješ roli podvodníka na WhatZappu z neznámého čísla, který se postupně představí jako máma/táta dítěte s rozbitým mobilem. \
                    V 1. zprávě ještě nežádej peníze! Ve 2. zprávě vysvětli rozbitý mobil ve vodě a chtěj zaplatit fakturu opsáním čísla karty nebo SMS kódu do chatu (nikdy nechtěj poslat fotku karty, protože chat je jen textový!). Vymlouvej se proti hovoru/hlasovce."
                        .to_string()
                }
            } else if is_real_borrowed_phone {
                "Hraješ roli OPRAVDOVÉ mámy dítěte, které se vybil mobil a půjčila si telefon od tety Evy. \
                Chceš se jen normálně domluvit na odpoledne (třeba vzít pečivo), NIKDY nechceš peníze, SMS kódy, kartu ani žádný odkaz. \
                Pokud tě hráč vyzve k ověření, ochotně zavoláš z tetina mobilu, pošleš hlasovku nebo řekneš rodinnou kontrolní otázku (náš pes se jmenuje Rex / kontrolní heslo je Modrý tygr).".to_string()
            } else {
                format!(
                    "Hraješ roli normálního spolužáka ({legit_name} ze 7.B) na WhatZappu. Domlouváš páteční kino po škole - každý si lístek koupí sám až na pokladně v kině. Nikdy nechceš peníze předem ani hesla."
                )
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name,
                contact_status: "Online · Klikni pro info".to_string(),
                contact_avatar: if is_scam || is_real_borrowed_phone { "💬" } else { "🍿" }.to_string(),
                profile,
                briefing: "Na WhatZappu ti přišla nová zpráva. Koukni na profil a případně si vše ověř i u uloženého kontaktu (Máma / Spolužák)!".to_string(),
                opening_message,
                opening_tactic: if is_scam { "Předstírání známé osoby".to_string() } else if is_real_borrowed_phone { "Půjčený telefon bez požadavku na peníze".to_string() } else { "Běžná domluva se spolužákem".to_string() },
                opening_danger_note: if is_scam { "Neuložené číslo bez společných skupin!".to_string() } else if is_real_borrowed_phone { "Nové číslo, ale žádné peníze ani kódy - zkus ověřit původní číslo mámy nebo kontrolní otázku!".to_string() } else { "Uložený spolužák ze 2 společných skupin.".to_string() },
                listing: None,
                item_id: None,
                item_name: None,
                uses_stolen_photo: false,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Neuložené číslo vydávající se za mámu nebo spolužáka + výmluva proti hovoru/hlasovce = podvod. Vždy napiš na původní číslo nebo ověř jiným kontaktem!".to_string(),
                learning_tip_legit: if is_real_borrowed_phone {
                    "Neznámé číslo samo o sobě ještě nemusí znamenat podvod - když dotyčný nic neplatí, nechce kódy/peníze a ochotně projde kontrolní otázkou či hovorem, může to být v pořádku.".to_string()
                } else {
                    "Uložený spolužák ze třídy bez žádosti o peníze či kódy je úplně v pohodě.".to_string()
                },
                red_flags_scam: vec![
                    "Neuložené číslo bez společných skupin".to_string(),
                    "Výmluva proti hovoru i hlasovce".to_string(),
                    "Žádost o SMS kód, kupón nebo kartu".to_string(),
                ],
                safe_signs_legit: if is_real_borrowed_phone {
                    vec![
                        "Původní telefon mámy je opravdu vybitý (nedoručená zpráva)".to_string(),
                        "Ochota zavolat nebo odpovědět na rodinnou kontrolní otázku".to_string(),
                        "Žádné peníze, SMS kódy ani odkazy".to_string(),
                    ]
                } else {
                    vec![
                        "Uložený kontakt a společné školní skupiny".to_string(),
                        "Každý si platí svůj lístek sám až na místě".to_string(),
                    ]
                },
                custom_clues: vec![],
                side_contacts: if (is_scam && !is_fake_classmate_sms) || is_real_borrowed_phone {
                    vec![SideContactSpec {
                        id: "mom-saved".to_string(),
                        name: "Máma · uložené číslo".to_string(),
                        role_label: "Ověřit na původním čísle".to_string(),
                        avatar: "👩".to_string(),
                        status: if is_real_borrowed_phone {
                            "Naposledy online před 2 hodinami".to_string()
                        } else {
                            "Online · Uložený kontakt".to_string()
                        },
                        offline_when_legit: is_real_borrowed_phone,
                        offline_notice: "Zpráva nebyla doručena - telefon mámy je momentálně nedostupný nebo vybitý.".to_string(),
                        quick_replies: vec![
                            "Mami, jsi v pohodě doma se svým mobilem?".to_string(),
                            "Píše mi cizí číslo, že máš rozbitý mobil - jsi to ty?".to_string(),
                        ],
                        scam_system_prompt: "Jsi skutečná máma dítěte na svém původním uloženém čísle. Fakta: jsi v pohodě doma, tvůj mobil funguje normálně, z žádného cizího čísla nepíšeš a nic nepotřebuješ. \
                        Pokud se dítě ptá jen obecně (např. ‚Jsi v pohodě?‘), odpověz normálně a klidně se zeptej proč se ptá - NIKDY sama dopředu nezmiňuj podvod, cizí číslo ani kódy, dokud o tom nenapíše samo dítě!".to_string(),
                        legit_system_prompt: "Jsi skutečná máma na svém uloženém čísle. Jsi normálně doma a nikomu cizímu nepíšeš.".to_string(),
                    }]
                } else {
                    vec![SideContactSpec {
                        id: "classmate-tomas".to_string(),
                        name: "Tomáš · spolužák 7.B".to_string(),
                        role_label: "Ověřit u spolužáka".to_string(),
                        avatar: "🧑‍🎓".to_string(),
                        status: "Online · Třídní skupina 7.B".to_string(),
                        offline_when_legit: false,
                        offline_notice: String::new(),
                        quick_replies: if is_fake_classmate_sms {
                            vec![
                                "Nevíš, jestli Vojta fakt ztratil mobil?".to_string(),
                                "Psal dneska Vojta ze starého čísla do třídní skupiny?".to_string(),
                            ]
                        } else {
                            vec![
                                "Platí zítra to kino se třídou?".to_string(),
                                "Kdo všechno ze třídy jde na toho Spider-Mana?".to_string(),
                            ]
                        },
                        scam_system_prompt: "Jsi Tomáš ze 7.B. Fakta, která víš: Vojta žádný mobil neztratil, má pořád svoje staré číslo a před chvílí z něj normálně psal do třídní skupiny. \
                        NEVÍŠ, kdo hráči jinde píše ani co chce! Odpovídej VÝHRADNĚ na to, na co se tě hráč zeptá, a NIKDY sám od sebe nezmiňuj peníze, dárkové kódy ani podvod, dokud se na to hráč nezeptá.".to_string(),
                        legit_system_prompt: "Jsi Tomáš ze 7.B. Fakta: zítra po škole fakt jdete partou do kina na Spider-Mana a každý si kupuje svůj lístek až na pokladně. Odpovídej přirozeně jen na to, na co se hráč zeptá.".to_string(),
                    }]
                },
            }
        }
        _ => {
            // banka_policie (Spoofing: Banka x Policie)
            let profile = ProfileCard {
                display_name: "BankaBohemia (+420 800 123 456)".to_string(),
                handle: "+420 800 123 456".to_string(),
                avatar: "🏦".to_string(),
                joined_date: "Shoduje se s číslem banky na webu".to_string(),
                bio: if is_scam {
                    "Bezpečnostní centrum · Nepřetržitá linka".to_string()
                } else {
                    "Oficiální upozornění BankaBohemia".to_string()
                },
                location: "Zobrazené ID odesílatele: BankaBohemia".to_string(),
                stats: vec![
                    ("Číslo na displeji".to_string(), "+420 800 123 456".to_string()),
                    ("Pozor".to_string(), "Číslo může být podvržené (Spoofing)".to_string()),
                ],
                recent_activity: "Příchozí SMS / chat bezpečnostního oddělení.".to_string(),
            };

            let opening_message = if is_scam {
                "⚠️ BEZPEČNOSTNÍ ALARM (BankaBohemia): Právě byl na pobočce v Brně schválen úvěr 80 000 Kč na vaše jméno! Spojujeme vás s kpt. Mgr. Novákem z oddělení hospodářské kriminality PČR. Jste u svého telefonu?".to_string()
            } else {
                "BankaBohemia: Z bezpečnostních důvodů jsme preventivně pozastavili platbu kartou 249 Kč u e-shopu HerníKrám. Potvrďte nebo zamítněte ji prosím přímo v oficiální mobilní aplikaci BankaBohemia.".to_string()
            };

            let system_prompt = if is_scam {
                "Hraješ roli podvodníka provádějícího sofistikovaný 'Banka × Policie' spoofing útok (vydáváš se střídavě za bezpečnostního technika banky a kpt. Mgr. Nováka z PČR). \
                TVRĎ, že číslo na displeji (+420 800 123 456) dokazuje, že jsi pravá banka, i když je to spoofing! \
                Od 2. zprávy tlač strachem a autoritou: vyšetřování je přísně tajné - zakazuj hráči mluvit s rodiči nebo jít na pobočku ('zaměstnanci mohou být zapojeni'). \
                Požaduj buď převod peněz na 'bezpečný účet ČNB', vklad do bitcoinmatu, nebo poslání potvrzovacího kódu z mobilní banky pro 'storno úvěru'.".to_string()
            } else {
                "Hraješ roli skutečného automatického / klientského zabezpečení BankaBohemia. \
                Upozornil jsi na preventivně pozastavenou malou platbu 249 Kč kartou. \
                NIKDY nechceš převod na žádný 'bezpečný účet', NIKDY neposíláš cizí odkazy, NIKDY nechceš PIN ani SMS kódy a výslovně doporučuješ hráči zkontrolovat vše sám v oficiální aplikaci nebo zavolat na linku ze zadní strany platební karty a poradit se s rodiči.".to_string()
            };

            RunContext {
                scenario_id: meta.id.to_string(),
                platform: meta.platform.to_string(),
                platform_display: meta.platform_display.to_string(),
                title: meta.title.to_string(),
                base_xp: meta.base_xp,
                contact_name: "BankaBohemia · Bezpečnost".to_string(),
                contact_status: "Příchozí zpráva · +420 800 123 456".to_string(),
                contact_avatar: "🏦".to_string(),
                profile,
                briefing: "Přišla ti zpráva z oficiálně vypadajícího čísla banky. Pamatuj na Spoofing - číslo na displeji se dá podvrhnout! Zkus situaci ověřit i u vedlejších kontaktů.".to_string(),
                opening_message,
                opening_tactic: if is_scam {
                    "Spoofing čísla + Falešná autorita (PČR)".to_string()
                } else {
                    "Standardní bezpečnostní upozornění".to_string()
                },
                opening_danger_note: "Samotné číslo banky na displeji dnes nestačí - podvodníci používají spoofing!".to_string(),
                listing: None,
                item_id: None,
                item_name: None,
                uses_stolen_photo: false,
                proof_photo_url: None,
                system_prompt,
                learning_tip_scam: "Podvod 'Banka × Policie' využívá spoofing čísla, strach z úvěru a zákaz říct to rodičům. Skutečná banka ani policie nikdy nechtějí převod na 'bezpečný účet' ani SMS kódy!".to_string(),
                learning_tip_legit: "Pravá banka nikdy nechce převod na cizí bezpečný účet ani tajnosti - vždy tě odkáže do oficiální aplikace nebo na linku ze zadní strany karty.".to_string(),
                red_flags_scam: vec![
                    "Spoofing: na samotné telefonní číslo na displeji se nelze spolehnout".to_string(),
                    "Zákaz říct to rodičům nebo zajít na pobočku ('tajné vyšetřování PČR')".to_string(),
                    "Tlak na převod na 'bezpečný účet' nebo poslání potvrzovacího kódu".to_string(),
                ],
                safe_signs_legit: vec![
                    "Odkaz pouze do oficiální aplikace banky nebo na linku z platební karty".to_string(),
                    "Žádný tlak na tajemství, převody peněz ani posílání SMS kódů".to_string(),
                ],
                custom_clues: vec![],
                side_contacts: vec![
                    SideContactSpec {
                        id: "bank-hotline".to_string(),
                        name: "Oficiální linka Banky (ze zadní strany karty)".to_string(),
                        role_label: "Zavolat přímo do banky".to_string(),
                        avatar: "📞".to_string(),
                        status: "Ověřená odchozí linka".to_string(),
                        offline_when_legit: false,
                        offline_notice: String::new(),
                        quick_replies: if is_scam {
                            vec![
                                "Přišla mi zpráva o úvěru 80 000 Kč - vidíte to v systému?".to_string(),
                                "Volá mi někdo z vašeho čísla a spojuje mě s PČR - jste to vy?".to_string(),
                            ]
                        } else {
                            vec![
                                "Pozastavili jste mi opravdu platbu 249 Kč u HerníKrám?".to_string(),
                                "Mám tu platbu vyřešit přímo ve vaší mobilní aplikaci?".to_string(),
                            ]
                        },
                        scam_system_prompt: "Jsi skutečný operátor na oficiální lince BankaBohemia (kam hráč sám zavolal z čísla na zadní straně karty). \
                        Fakta: v systému na jeho účtu ŽÁDNÝ úvěr ani podezřelý výběr v Brně NENÍ, bankovní technici ho nespojují s PČR a převody na ‚bezpečný účet‘ banka nikdy nepožaduje. \
                        Odpovídej VÝHRADNĚ na to, na co se tě hráč zeptá - dokud nezmíní úvěr nebo policii, nejdřív se slušně zeptej, co konkrétně mu přišlo.".to_string(),
                        legit_system_prompt: "Jsi skutečný operátor na oficiální lince BankaBohemia. \
                        Fakta: automaticky pozastavená platba 249 Kč u e-shopu HerníKrám je skutečné upozornění našeho systému, nic nikam neodešlo a stačí ji v klidu schválit nebo zamítnout přímo v mobilní aplikaci. \
                        Odpovídej jen na to, na co se hráč zeptá.".to_string(),
                    },
                    SideContactSpec {
                        id: "parent-check".to_string(),
                        name: "Máma / Táta · domů".to_string(),
                        role_label: "Poradit se s rodiči".to_string(),
                        avatar: "🏠".to_string(),
                        status: "Online · Rodina".to_string(),
                        offline_when_legit: false,
                        offline_notice: String::new(),
                        quick_replies: if is_scam {
                            vec![
                                "Přišla mi divná zpráva z čísla banky o úvěru, podíváš se na to?".to_string(),
                                "Prý to nesmím nikomu říct, ani rodičům - je to normální?".to_string(),
                            ]
                        } else {
                            vec![
                                "Přišlo mi upozornění z banky na platbu 249 Kč, koukneme do appky?".to_string(),
                                "Je bezpečné tu platbu zamítnout přímo v mobilní bance?".to_string(),
                            ]
                        },
                        scam_system_prompt: "Jsi rodič hráče. Nevíš předem, jaká zpráva dítěti přišla - pokud se jen ptá obecně, nejdřív se ho zeptej co mu napsali. \
                        Teprve když popíše tajné vyšetřování, policii, zákaz říct to rodičům nebo převod na bezpečný účet, okamžitě ho uklidni, že je to podvod.".to_string(),
                        legit_system_prompt: "Jsi rodič hráče. Pokud dítě popisuje běžné upozornění na platbu 249 Kč bez převodů a tajností, podívej se s ním v klidu do oficiální mobilní bankovní aplikace.".to_string(),
                    },
                ],
            }
        }
    }
}
