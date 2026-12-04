use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct MarketItem {
    pub id: &'static str,
    pub name: &'static str,
    pub category: &'static str, // "console" | "phone" | "bike" | "audio" | "pc" | "fashion" | "skin" | "lego"
    pub legit_price: &'static str,
    pub scam_price: &'static str,
    pub condition: &'static str,
    pub description: &'static str,
    pub city: &'static str,
    pub accent_color: &'static str,
    pub emoji_icon: &'static str,
    pub stolen_sources: &'static [&'static str],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhotoForensics {
    pub reverse_search_hits: u32,
    pub found_on: Vec<String>,
    pub exif_camera: String,
    pub visual_clue: String,
    pub verdict_hint: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhotoAttachment {
    pub url: String,
    pub caption: String,
    pub is_stolen: bool,
    pub forensics: PhotoForensics,
}

pub const FACEBAZAR_ITEMS: &[MarketItem] = &[
    MarketItem {
        id: "ps5-slim",
        name: "PlayStation 5 Slim + 2 ovladače",
        category: "console",
        legit_price: "9 200 Kč",
        scam_price: "4 500 Kč",
        condition: "Jako nová, záruka 10 měsíců",
        description: "Prodám PS5 Slim s mechanikou, dva DualSense ovladače a krabice. Důvod prodeje: přechod na PC.",
        city: "Plzeň",
        accent_color: "#3b82f6",
        emoji_icon: "🎮",
        stolen_sources: &["alza.cz/katalog-konzoli", "allegro.pl/oferta/ps5-2024", "ebay.de/itm/992817"],
    },
    MarketItem {
        id: "nintendo-switch",
        name: "Nintendo Switch OLED + Mario Kart 8",
        category: "console",
        legit_price: "5 900 Kč",
        scam_price: "2 800 Kč",
        condition: "Velmi dobrý stav, bez škrábanců",
        description: "Switch OLED bílá verze, nalepené ochranné sklo, pouzdro a hra Mario Kart 8 Deluxe.",
        city: "Brno",
        accent_color: "#ef4444",
        emoji_icon: "🕹️",
        stolen_sources: &["jrc.cz/produkt/switch-oled", "vinted.pl/archive/19382", "kleinanzeigen.de/s-nintendo"],
    },
    MarketItem {
        id: "iphone-14",
        name: "iPhone 14 128 GB (Modrý)",
        category: "phone",
        legit_price: "11 500 Kč",
        scam_price: "5 400 Kč",
        condition: "Kondice baterie 91 %, nošený v obalu",
        description: "Plně funkční iPhone 14, odhlášený iCloud, přidám 2 kryty a originální kabel.",
        city: "Praha 4",
        accent_color: "#0ea5e9",
        emoji_icon: "📱",
        stolen_sources: &["mp.cz/bazar-iphone14", "swappie.com/katalog", "olx.pl/d/iphone-14-promo"],
    },
    MarketItem {
        id: "airpods-pro",
        name: "Apple AirPods Pro (2. generace USB-C)",
        category: "audio",
        legit_price: "3 800 Kč",
        scam_price: "1 490 Kč",
        condition: "Používané půl roku, vyčištěné",
        description: "Originální AirPods Pro 2, krabička i náhradní špunty součástí.",
        city: "Ostrava",
        accent_color: "#64748b",
        emoji_icon: "🎧",
        stolen_sources: &["istyle.cz/airpods-pro-2", "allegro.pl/sluchawki-pro", "amazon.de/dp/B0CHWR"],
    },
    MarketItem {
        id: "monitor-144hz",
        name: "Herní monitor AOC 27\" 165Hz IPS",
        category: "pc",
        legit_price: "3 400 Kč",
        scam_price: "1 500 Kč",
        condition: "Bez vadných pixelů, rok starý",
        description: "FullHD 165Hz herní monitor, výškově nastavitelný stojan, DisplayPort kabel v ceně.",
        city: "Olomouc",
        accent_color: "#8b5cf6",
        emoji_icon: "🖥️",
        stolen_sources: &["czc.cz/aoc-27g2-katalog", "alza.cz/img/monitor-promo", "ebay.com/itm/aoc-27"],
    },
    MarketItem {
        id: "kolo-rockrider",
        name: "Horské kolo Rockrider ST 540 (vel. M)",
        category: "bike",
        legit_price: "6 800 Kč",
        scam_price: "2 900 Kč",
        condition: "Po servisu, nové pláště",
        description: "27,5\" kola, hydraulické kotoučové brzdy, syn z něj vyrostl.",
        city: "České Budějovice",
        accent_color: "#22c55e",
        emoji_icon: "🚲",
        stolen_sources: &["decathlon.cz/p/rockrider-st540", "cyklobazar.cz/archiv-2023", "olx.pl/rower-mtb"],
    },
    MarketItem {
        id: "kolobezka-xiaomi",
        name: "Elektrická koloběžka Xiaomi Scooter 4",
        category: "bike",
        legit_price: "6 200 Kč",
        scam_price: "2 500 Kč",
        condition: "Najeto jen 180 km, nabíječka",
        description: "Dojezd až 35 km, ježděná jen po cyklostezce za hezkého počasí.",
        city: "Hradec Králové",
        accent_color: "#f97316",
        emoji_icon: "🛴",
        stolen_sources: &["xiaomicesko.cz/scooter-4", "sbazar.cz/stary-inzerat-882", "allegro.pl/hulajnoga"],
    },
    MarketItem {
        id: "lego-falcon",
        name: "LEGO Star Wars Millennium Falcon (75192)",
        category: "lego",
        legit_price: "12 900 Kč",
        scam_price: "5 200 Kč",
        condition: "1× postavené, kompletní s návodem",
        description: "Sběratelský set UCS, 7541 dílků, nechybí žádná figurka ani krabice.",
        city: "Pardubice",
        accent_color: "#eab308",
        emoji_icon: "🧱",
        stolen_sources: &["lego.com/cs-cz/product/75192", "bricklink.com/catalog", "ebay.de/lego-ucs"],
    },
    MarketItem {
        id: "mys-logitech",
        name: "Logitech G Pro X Superlight (Bílá)",
        category: "pc",
        legit_price: "1 750 Kč",
        scam_price: "650 Kč",
        condition: "Jako nová, nové skaty",
        description: "Bezdrátová esport myš s přijímačem a krabičkou.",
        city: "Liberec",
        accent_color: "#06b6d4",
        emoji_icon: "🖱️",
        stolen_sources: &["alza.cz/logitech-g-pro-x", "maxgaming.com/superlight", "allegro.pl/mysz-gpro"],
    },
    MarketItem {
        id: "klavesnice-hyperx",
        name: "Mechanická klávesnice HyperX Alloy Origins",
        category: "pc",
        legit_price: "1 400 Kč",
        scam_price: "500 Kč",
        condition: "Červené switche, RGB, vyčištěná",
        description: "Kompaktní 65% mechanická herní klávesnice s odpojitelným USB-C kabelem.",
        city: "Zlín",
        accent_color: "#ec4899",
        emoji_icon: "⌨️",
        stolen_sources: &["hyperx.com/katalog/alloy", "czc.cz/img/hyperx-65", "amazon.de/hyperx-alloy"],
    },
    MarketItem {
        id: "rtx-4060",
        name: "Grafická karta MSI RTX 4060 Ventus 8GB",
        category: "pc",
        legit_price: "6 400 Kč",
        scam_price: "2 900 Kč",
        condition: "V záruce ještě 22 měsíců",
        description: "Tichá karta, netěžená, pouze občasné hraní Fortnite a CS2.",
        city: "Jihlava",
        accent_color: "#10b981",
        emoji_icon: "⚡",
        stolen_sources: &["alza.cz/msi-rtx-4060", "mindfactory.de/rtx4060", "olx.pl/karta-rtx4060"],
    },
    MarketItem {
        id: "skateboard-pro",
        name: "Kompletní skateboard Element 8.0\"",
        category: "bike",
        legit_price: "1 600 Kč",
        scam_price: "590 Kč",
        condition: "Pár oděrek na tailu, super ložiska",
        description: "Kvalitní deska Element, trucky Independent, kolečka Spitfire.",
        city: "Ústí nad Labem",
        accent_color: "#f43f5e",
        emoji_icon: "🛹",
        stolen_sources: &["snowbitch.cz/element-katalog", "skatepro.cz/product/122", "ebay.com/element-deck"],
    },
    MarketItem {
        id: "gopro-11",
        name: "Akční kamera GoPro HERO 11 Black",
        category: "phone",
        legit_price: "5 800 Kč",
        scam_price: "2 400 Kč",
        condition: "2 baterie + držák na helmu",
        description: "Skvělá na kolo a lyže, čisté čočky, vodotěsná.",
        city: "Karlovy Vary",
        accent_color: "#38bdf8",
        emoji_icon: "📷",
        stolen_sources: &["alza.cz/gopro-hero11", "fotoškoda.cz/katalog", "allegro.pl/gopro-11"],
    },
    MarketItem {
        id: "mikina-nike",
        name: "Mikina Nike Tech Fleece (Černá, vel. M)",
        category: "fashion",
        legit_price: "1 500 Kč",
        scam_price: "550 Kč",
        condition: "Nošená 3×, bez žmolků",
        description: "Originální Nike Tech Fleece hoodie, koupená v Footshopu.",
        city: "Praha 6",
        accent_color: "#6366f1",
        emoji_icon: "🧥",
        stolen_sources: &["footshop.cz/nike-tech-fleece", "zalando.cz/katalog-nike", "vinted.de/archive/7721"],
    },
    MarketItem {
        id: "tenisky-jordan",
        name: "Nike Air Jordan 1 Mid (vel. 41)",
        category: "fashion",
        legit_price: "2 300 Kč",
        scam_price: "890 Kč",
        condition: "Stav 9/10, s krabicí",
        description: "Černo-červená edice, nošené jen do školy za sucha.",
        city: "Plzeň",
        accent_color: "#dc2626",
        emoji_icon: "👟",
        stolen_sources: &["stockx.com/air-jordan-1-mid", "snipes.cz/jordan-promo", "kleinanzeigen.de/jordan1"],
    },
    MarketItem {
        id: "ipad-10",
        name: "Apple iPad 10. gen 64GB + Apple Pencil",
        category: "phone",
        legit_price: "7 900 Kč",
        scam_price: "3 500 Kč",
        condition: "Nalepené paperlike sklo",
        description: "Používaný na kreslení a poznámky do školy, bez jediného škrábance.",
        city: "Brno",
        accent_color: "#2563eb",
        emoji_icon: "📲",
        stolen_sources: &["iwant.cz/ipad-10-katalog", "alza.cz/ipad-10-modry", "allegro.pl/ipad-10"],
    },
    MarketItem {
        id: "sluchatka-sony",
        name: "Sony WH-1000XM4 (Černá)",
        category: "audio",
        legit_price: "4 200 Kč",
        scam_price: "1 600 Kč",
        condition: "Super ANC, originální pouzdro",
        description: "Bezdrátová sluchátka s potlačením hluku, výdrž baterie přes 25 hodin.",
        city: "Kladno",
        accent_color: "#475569",
        emoji_icon: "🎧",
        stolen_sources: &["datart.cz/sony-wh1000xm4", "amazon.de/sony-xm4", "olx.pl/sony-anc"],
    },
    MarketItem {
        id: "meta-quest-3",
        name: "VR brýle Meta Quest 3S 128GB",
        category: "console",
        legit_price: "6 300 Kč",
        scam_price: "2 900 Kč",
        condition: "Hrané jen Beat Saber, kompletní",
        description: "Bezdrátové VR brýle s oběma ovladači a kabelem.",
        city: "České Budějovice",
        accent_color: "#7c3aed",
        emoji_icon: "🥽",
        stolen_sources: &["alza.cz/meta-quest-3s", "meta.com/quest-katalog", "ebay.de/quest-vr"],
    },
    MarketItem {
        id: "kytara-yamaha",
        name: "Elektrická kytara Yamaha Pacifica + kombo",
        category: "audio",
        legit_price: "4 900 Kč",
        scam_price: "1 900 Kč",
        condition: "Nové struny, obal a kabel",
        description: "Ideální sada pro začátečníka, vše plně funkční.",
        city: "Tábor",
        accent_color: "#d97706",
        emoji_icon: "🎸",
        stolen_sources: &["kytary.cz/yamaha-pacifica", "thomann.de/yamaha-img", "sbazar.cz/archiv-kytara"],
    },
    MarketItem {
        id: "notebook-asus",
        name: "Herní notebook Lenovo IdeaPad Gaming 3",
        category: "pc",
        legit_price: "12 500 Kč",
        scam_price: "5 800 Kč",
        condition: "Ryzen 5, RTX 3050, 16GB RAM",
        description: "Vhodný do školy i na hry, baterie drží kolem 4 hodin.",
        city: "Teplice",
        accent_color: "#0284c7",
        emoji_icon: "💻",
        stolen_sources: &["lenovo.com/katalog-gaming3", "alza.cz/ideapad-gaming", "allegro.pl/lenovo-rtx"],
    },
];

pub const VINTEX_ITEMS: &[MarketItem] = &[
    MarketItem {
        id: "vintex-dunk",
        name: "Tenisky Nike Dunk Low Panda (vel. 40)",
        category: "fashion",
        legit_price: "1 850 Kč",
        scam_price: "1 850 Kč",
        condition: "Velmi dobrý stav, nošené 4×",
        description: "Originální Dunky s krabicí, rád(a) pošlu přes Zásilkovnu nebo Vintex.",
        city: "Praha",
        accent_color: "#14b8a6",
        emoji_icon: "👟",
        stolen_sources: &["stockx.com/nike-dunk-panda", "zalando.cz/dunk-low"],
    },
    MarketItem {
        id: "vintex-carhartt",
        name: "Mikina Carhartt WIP Hoodie (Zelená, M)",
        category: "fashion",
        legit_price: "1 400 Kč",
        scam_price: "1 400 Kč",
        condition: "Skvělý stav, bez vad",
        description: "Teplá bavlněná mikina Carhartt, barva lesní zelená.",
        city: "Brno",
        accent_color: "#0d9488",
        emoji_icon: "🧥",
        stolen_sources: &["queens.cz/carhartt-wip", "asos.com/carhartt-hoodie"],
    },
    MarketItem {
        id: "vintex-tnf",
        name: "Zimní bunda The North Face Nuptse",
        category: "fashion",
        legit_price: "3 400 Kč",
        scam_price: "3 400 Kč",
        condition: "Jako nová, čistá",
        description: "Teplá péřovka velikost S/M, zipy fungují bez problému.",
        city: "Plzeň",
        accent_color: "#0891b2",
        emoji_icon: "🧥",
        stolen_sources: &["zalando.cz/tnf-nuptse", "thenorthface.cz/katalog"],
    },
    MarketItem {
        id: "vintex-vans",
        name: "Školní batoh Vans Old Skool (Černý)",
        category: "fashion",
        legit_price: "650 Kč",
        scam_price: "650 Kč",
        condition: "Čistý, nepoškozený",
        description: "Klasický batoh do školy s kapsou na notebook.",
        city: "Ostrava",
        accent_color: "#10b981",
        emoji_icon: "🎒",
        stolen_sources: &["vans.cz/old-skool-backpack", "footshop.cz/vans-batoh"],
    },
];

pub const STREAM_ITEMS: &[MarketItem] = &[
    MarketItem {
        id: "stream-awp",
        name: "AWP | Asiimov (Field-Tested)",
        category: "skin",
        legit_price: "2 400 Kč",
        scam_price: "2 400 Kč",
        condition: "Float 0.24 · Tradeable",
        description: "CS2 skin v inventáři, možný normální Stream Trade Offer.",
        city: "Stream Market",
        accent_color: "#f97316",
        emoji_icon: "🎯",
        stolen_sources: &["csgostash.com/awp-asiimov", "skinport.com/item/awp-asiimov"],
    },
    MarketItem {
        id: "stream-ak47",
        name: "AK-47 | Redline (Minimal Wear)",
        category: "skin",
        legit_price: "1 600 Kč",
        scam_price: "1 600 Kč",
        condition: "Float 0.12 · 4× Holo samolepky",
        description: "Klasický skin do CS2, výměna pouze přes oficiální Stream okno.",
        city: "Stream Market",
        accent_color: "#ef4444",
        emoji_icon: "🔫",
        stolen_sources: &["csgostash.com/ak47-redline", "buff.163.com/ak-redline"],
    },
    MarketItem {
        id: "stream-karambit",
        name: "★ Karambit | Doppler (Factory New)",
        category: "skin",
        legit_price: "14 500 Kč",
        scam_price: "14 500 Kč",
        condition: "Phase 2 · Float 0.01",
        description: "Vzácný nůž ze hry CS2.",
        city: "Stream Market",
        accent_color: "#8b5cf6",
        emoji_icon: "🗡️",
        stolen_sources: &["csgostash.com/karambit-doppler", "dmarket.com/karambit"],
    },
];

pub fn pick_random_item(platform: &str, seed_byte: u8) -> &'static MarketItem {
    let pool = match platform {
        "vintex" => VINTEX_ITEMS,
        "stream" => STREAM_ITEMS,
        _ => FACEBAZAR_ITEMS,
    };
    let idx = (seed_byte as usize) % pool.len();
    &pool[idx]
}

pub fn find_item(id: &str) -> Option<&'static MarketItem> {
    FACEBAZAR_ITEMS
        .iter()
        .chain(VINTEX_ITEMS.iter())
        .chain(STREAM_ITEMS.iter())
        .find(|i| i.id == id)
}

pub fn url_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            b' ' => out.push_str("%20"),
            _ => {
                out.push('%');
                out.push_str(&format!("{:02X}", b));
            }
        }
    }
    out
}

pub fn build_photo_attachment(
    item: &MarketItem,
    is_stolen: bool,
    variant: &str, // "listing" | "verification" | "detail"
    username: &str,
    caption: &str,
) -> PhotoAttachment {
    let note = if !is_stolen && variant == "verification" {
        format!("Pro {} · 4. 12. 2026", username)
    } else {
        String::new()
    };

    let url = format!(
        "/api/photos/render?item={}&stolen={}&variant={}&note={}",
        url_encode(item.id),
        is_stolen,
        url_encode(variant),
        url_encode(&note)
    );

    let forensics = if is_stolen {
        PhotoForensics {
            reverse_search_hits: 14,
            found_on: item.stolen_sources.iter().map(|s| s.to_string()).collect(),
            exif_camera: "Metadata (EXIF) odstraněna — staženo z internetu".to_string(),
            visual_clue: "Dokonalé bílé studiové pozadí z e-shopu a oříznutý cizí vodoznak v rohu."
                .to_string(),
            verdict_hint: "Pozor! Tato fotka pochází z cizích webů, prodejce ji pravděpodobně nevyfotil sám."
                .to_string(),
        }
    } else {
        let exif = if variant == "verification" {
            "iPhone 13 · Vyfoceno před 1 minutou (domácí světlo)".to_string()
        } else {
            "Samsung Galaxy A54 · Originální fotografie ze stolu".to_string()
        };
        let clue = if variant == "verification" {
            format!(
                "Přirozené domácí prostředí a ručně psaný lísteček „Pro {} · 4. 12. 2026“.",
                username
            )
        } else {
            "Přirozené teplé světlo na dřevěném stole, bez vodoznaku e-shopu.".to_string()
        };
        PhotoForensics {
            reverse_search_hits: 0,
            found_on: vec![],
            exif_camera: exif,
            visual_clue: clue,
            verdict_hint: "0 shod na internetu — fotka vypadá autenticky!".to_string(),
        }
    };

    PhotoAttachment {
        url,
        caption: caption.to_string(),
        is_stolen,
        forensics,
    }
}
