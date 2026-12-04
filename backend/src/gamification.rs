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
