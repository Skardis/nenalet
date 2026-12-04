use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct BadgeDef {
    pub id: &'static str,
    pub name: &'static str,
    pub description: &'static str,
    pub icon: &'static str,
}

pub const BADGES: &[BadgeDef] = &[
    BadgeDef {
        id: "scholar",
        name: "Absolvent základů",
        description: "Dokončil(a) jsi všechny 3 naučné lekce v první sekci.",
        icon: "🎓",
    },
    BadgeDef {
        id: "first_win",
        name: "První zásah",
        description: "Úspěšně jsi vyřešil(a) svou první chatovou misi.",
        icon: "🛡️",
    },
    BadgeDef {
        id: "photo_detective",
        name: "Foto-detektiv",
        description: "Správně jsi vyřešil(a) bazarovou misi na FaceBazaru nebo Vintexu.",
        icon: "📷",
    },
    BadgeDef {
        id: "streak_3",
        name: "Tři v řadě",
        description: "Zvládl(a) jsi 3 mise po sobě bez chyby.",
        icon: "🔥",
    },
    BadgeDef {
        id: "safe_detector",
        name: "Klidná hlava",
        description: "Správně jsi poznal(a) poctivého a bezpečného člověka.",
        icon: "🤝",
    },
    BadgeDef {
        id: "anti_scammer",
        name: "Lovec podvodníků",
        description: "Odhalil(a) jsi alespoň 3 různé podvodné scénáře.",
        icon: "🕵️",
    },
    BadgeDef {
        id: "level_3",
        name: "Kyber-Detektiv",
        description: "Dosáhl(a) jsi 3. úrovně.",
        icon: "⭐",
    },
    BadgeDef {
        id: "level_5",
        name: "Kyber-Ninja",
        description: "Dosáhl(a) jsi 5. úrovně.",
        icon: "🥷",
    },
];

pub fn calculate_level(xp: i64) -> i64 {
    let thresholds = [0, 150, 350, 600, 900, 1250, 1650, 2100, 2600, 3200];
    let mut lvl = 1;
    for (idx, &req) in thresholds.iter().enumerate() {
        if xp >= req {
            lvl = (idx + 1) as i64;
        }
    }
    lvl
}

pub fn xp_bounds_for_level(level: i64) -> (i64, i64) {
    let thresholds = [0, 150, 350, 600, 900, 1250, 1650, 2100, 2600, 3200, 4000];
    let idx = (level.max(1) - 1) as usize;
    let current = *thresholds.get(idx).unwrap_or(&3200);
    let next = *thresholds.get(idx + 1).unwrap_or(&(current + 800));
    (current, next)
}

pub fn rank_title(level: i64) -> &'static str {
    match level {
        1 => "Nováček",
        2 => "Pozorovatel",
        3 => "Kyber-Detektiv",
        4 => "Lovec podvodů",
        5 => "Kyber-Ninja",
        6 => "Strážce sítě",
        _ => "Anti-Scam Legenda",
    }
}

pub fn badge_by_id(id: &str) -> Option<&'static BadgeDef> {
    BADGES.iter().find(|b| b.id == id)
}
