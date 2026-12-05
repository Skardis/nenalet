use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct MarketItem {
    pub id: &'static str,
    pub name: &'static str,
    pub legit_price: &'static str,
    pub scam_price: &'static str,
    pub condition: &'static str,
    pub description: &'static str,
    pub city: &'static str,
    pub emoji_icon: &'static str,
    pub photo_slug: &'static str, // matches photos/web/<slug> and photos/legit/<slug>
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhotoAttachment {
    pub url: String,
    pub caption: String,
    #[serde(default)]
    pub is_stolen: bool,
    #[serde(default)]
    pub reveal_note: String,
    #[serde(default)]
    pub proof_note: Option<String>,
}

pub const FACEBAZAR_ITEMS: &[MarketItem] = &[
    MarketItem {
        id: "airpods-pro",
        name: "Apple AirPods Pro (2. generace)",
        legit_price: "3 800 Kč",
        scam_price: "1 490 Kč",
        condition: "Používané půl roku, vyčištěné",
        description: "Originální AirPods Pro v krabičce, přidám i kabel.",
        city: "Ostrava",
        emoji_icon: "🎧",
        photo_slug: "airpods-pro.jpg",
    },
    MarketItem {
        id: "ps5-slim",
        name: "PlayStation 5 + ovladač DualSense",
        legit_price: "9 200 Kč",
        scam_price: "4 500 Kč",
        condition: "Jako nová, záruka 10 měsíců",
        description: "PS5 s mechanikou, DualSense ovladač a originální kabely.",
        city: "Plzeň",
        emoji_icon: "🎮",
        photo_slug: "ps5.jpg",
    },
    MarketItem {
        id: "nintendo-switch",
        name: "Nintendo Switch OLED",
        legit_price: "5 900 Kč",
        scam_price: "2 800 Kč",
        condition: "Velmi dobrý stav, bez škrábanců",
        description: "Switch OLED bílá verze, ochranné sklo a pouzdro.",
        city: "Brno",
        emoji_icon: "🕹️",
        photo_slug: "switch.jpg",
    },
    MarketItem {
        id: "iphone-14",
        name: "Apple iPhone 14 128 GB (Modrý)",
        legit_price: "11 500 Kč",
        scam_price: "5 400 Kč",
        condition: "Kondice baterie 91 %, nošený v obalu",
        description: "Plně funkční iPhone 14, odhlášený iCloud, kryt v ceně.",
        city: "Praha 4",
        emoji_icon: "📱",
        photo_slug: "iphone.jpg",
    },
    MarketItem {
        id: "sony-headphones",
        name: "Sluchátka Sony WH-1000XM4",
        legit_price: "4 200 Kč",
        scam_price: "1 600 Kč",
        condition: "Super ANC, originální pouzdro",
        description: "Bezdrátová sluchátka s potlačením hluku, výdrž přes 25 hodin.",
        city: "Kladno",
        emoji_icon: "🎧",
        photo_slug: "sony-headphones.jpg",
    },
    MarketItem {
        id: "ipad-10",
        name: "Apple iPad 10. gen + Apple Pencil",
        legit_price: "7 900 Kč",
        scam_price: "3 500 Kč",
        condition: "Bez jediného škrábance",
        description: "Používaný na kreslení a poznámky do školy.",
        city: "Olomouc",
        emoji_icon: "📲",
        photo_slug: "ipad.jpg",
    },
    MarketItem {
        id: "tenisky-jordan",
        name: "Nike Air Jordan 1 Mid (vel. 41)",
        legit_price: "2 300 Kč",
        scam_price: "890 Kč",
        condition: "Stav 9/10, s krabicí",
        description: "Černo-červená edice, nošené jen do školy za sucha.",
        city: "Plzeň",
        emoji_icon: "👟",
        photo_slug: "jordan.jpg",
    },
    MarketItem {
        id: "xbox-controller",
        name: "Bezdrátový ovladač Xbox Series",
        legit_price: "950 Kč",
        scam_price: "350 Kč",
        condition: "Plně funkční, bez driftu páček",
        description: "Černý originální ovladač k Xboxu i PC.",
        city: "Pardubice",
        emoji_icon: "🎮",
        photo_slug: "xbox-controller.jpg",
    },
];

pub fn pick_random_item(seed_byte: u8) -> &'static MarketItem {
    let idx = (seed_byte as usize) % FACEBAZAR_ITEMS.len();
    &FACEBAZAR_ITEMS[idx]
}

pub fn find_item(id: &str) -> Option<&'static MarketItem> {
    FACEBAZAR_ITEMS.iter().find(|i| i.id == id)
}

pub fn build_photo_attachment(item: &MarketItem, is_scam: bool, caption: &str) -> PhotoAttachment {
    let url = if is_scam {
        format!("photos/web/{}", item.photo_slug)
    } else {
        format!("photos/legit/{}", item.photo_slug)
    };
    let reveal_note = if is_scam {
        "Tato fotka pochází z internetu (Wikimedia/web) — přes Google Lens nebo TinEye ji lze snadno dohledat!".to_string()
    } else {
        "Tato fotka je autentická soukromá fotografie ze stolu/pokoje — na internetu předtím neexistovala (0 shod).".to_string()
    };

    PhotoAttachment {
        url,
        caption: caption.to_string(),
        is_stolen: is_scam,
        reveal_note,
        proof_note: None,
    }
}

pub fn build_proof_photo_attachment(item: &MarketItem) -> PhotoAttachment {
    PhotoAttachment {
        url: format!("photos/legit-proof/{}", item.photo_slug),
        caption: format!("Ověřovací fotka s papírkem „NeNaleť“: {}", item.name),
        is_stolen: false,
        reveal_note: "Poctivý prodejce vyfotil zboží z jiného úhlu s fyzickým papírkem „NeNaleť“ — takovou fotku nelze ukrást z webu.".to_string(),
        proof_note: None,
    }
}

pub fn build_custom_proof_photo_attachment(item_name: &str, custom_url: &str) -> PhotoAttachment {
    PhotoAttachment {
        url: custom_url.to_string(),
        caption: format!("Ověřovací fotka s papírkem „NeNaleť“: {}", item_name),
        is_stolen: false,
        reveal_note: "Poctivý prodejce poslal novou ověřovací fotku s papírkem „NeNaleť“ — takovou fotku nelze ukrást z webu.".to_string(),
        proof_note: None,
    }
}
