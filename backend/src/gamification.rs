pub fn calculate_level(xp: i64) -> i64 {
    let thresholds = [
        0, 150, 320, 520, 750, 1000, 1300, 1650, 2050, 2500, 3000, 3550, 4150, 4800, 5500, 6250,
        7050, 7900, 8800, 9750,
    ];
    let mut lvl = 1;
    for (idx, &req) in thresholds.iter().enumerate() {
        if xp >= req {
            lvl = (idx + 1) as i64;
        }
    }
    lvl
}

pub fn xp_bounds_for_level(level: i64) -> (i64, i64) {
    let thresholds = [
        0, 150, 320, 520, 750, 1000, 1300, 1650, 2050, 2500, 3000, 3550, 4150, 4800, 5500, 6250,
        7050, 7900, 8800, 9750, 10800,
    ];
    let idx = (level.max(1) - 1) as usize;
    let current = *thresholds.get(idx).unwrap_or(&9750);
    let next = *thresholds.get(idx + 1).unwrap_or(&(current + 1050));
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
        7 => "Mistr ověřování",
        8 => "Štít třídy",
        9..=11 => "Digitální Stopař",
        12..=14 => "Elitní Vyšetřovatel",
        15..=17 => "Kyber-Velmistr",
        18..=19 => "Strážce pravdy",
        _ => "Anti-Scam Legenda",
    }
}
