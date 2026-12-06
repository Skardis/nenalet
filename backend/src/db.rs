use sqlx::any::AnyPoolOptions;
use sqlx::AnyPool;
use std::path::Path;
use std::time::Duration;

fn normalize_database_url(database_url: &str) -> String {
    let trimmed = database_url.trim();
    if !(trimmed.starts_with("postgres://") || trimmed.starts_with("postgresql://")) {
        return trimmed.to_string();
    }
    let Some((base, query)) = trimmed.split_once('?') else {
        return trimmed.to_string();
    };
    let kept: Vec<&str> = query
        .split('&')
        .filter(|param| !param.is_empty() && !param.starts_with("channel_binding="))
        .collect();
    if kept.is_empty() {
        base.to_string()
    } else {
        format!("{}?{}", base, kept.join("&"))
    }
}

pub async fn init_db(database_url: &str) -> Result<AnyPool, sqlx::Error> {
    sqlx::any::install_default_drivers();

    let normalized = normalize_database_url(database_url);
    let is_postgres =
        normalized.starts_with("postgres://") || normalized.starts_with("postgresql://");

    // Ensure local sqlite file exists if using sqlite:// or sqlite:
    if let Some(rest) = normalized.strip_prefix("sqlite:") {
        let path_part = rest.split('?').next().unwrap_or("");
        let path_clean = path_part.strip_prefix("//").unwrap_or(path_part);
        if !path_clean.is_empty() && path_clean != ":memory:" {
            let p = Path::new(path_clean);
            if let Some(parent) = p.parent() {
                if !parent.as_os_str().is_empty() {
                    let _ = std::fs::create_dir_all(parent);
                }
            }
            if !p.exists() {
                let _ = std::fs::OpenOptions::new().create(true).write(true).open(p);
            }
        }
    }

    let pool = AnyPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(20))
        .idle_timeout(Duration::from_secs(180))
        .test_before_acquire(true)
        .connect(&normalized)
        .await?;

    let statements = [
        r#"
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            email TEXT,
            password_hash TEXT,
            role TEXT NOT NULL DEFAULT 'student',
            avatar TEXT NOT NULL DEFAULT '🦊',
            aicek_skin TEXT NOT NULL DEFAULT 'default',
            room_id TEXT,
            class_id TEXT,
            xp BIGINT NOT NULL DEFAULT 0,
            level BIGINT NOT NULL DEFAULT 1,
            streak BIGINT NOT NULL DEFAULT 0,
            best_streak BIGINT NOT NULL DEFAULT 0,
            runs_won BIGINT NOT NULL DEFAULT 0,
            runs_total BIGINT NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS rooms (
            id TEXT PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            teacher_id TEXT NOT NULL,
            active BIGINT NOT NULL DEFAULT 1,
            enabled_scenarios_json TEXT NOT NULL DEFAULT '',
            session_status TEXT NOT NULL DEFAULT 'waiting',
            time_limit_sec BIGINT NOT NULL DEFAULT 900,
            started_at TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS classes (
            id TEXT PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            teacher_id TEXT NOT NULL,
            whitelist_text TEXT NOT NULL DEFAULT '',
            enabled_scenarios_json TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS runs (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            scenario_id TEXT NOT NULL,
            is_scam BIGINT NOT NULL DEFAULT 1,
            status TEXT NOT NULL DEFAULT 'active',
            player_verdict TEXT,
            player_reasoning TEXT,
            reasoning_score BIGINT NOT NULL DEFAULT 0,
            ai_feedback TEXT NOT NULL DEFAULT '',
            hints_used BIGINT NOT NULL DEFAULT 0,
            score BIGINT NOT NULL DEFAULT 0,
            xp_earned BIGINT NOT NULL DEFAULT 0,
            turns BIGINT NOT NULL DEFAULT 0,
            tactics_json TEXT NOT NULL DEFAULT '[]',
            context_json TEXT NOT NULL DEFAULT '{}',
            analysis_json TEXT NOT NULL DEFAULT '{}',
            summary TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            finished_at TEXT
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            seq BIGINT NOT NULL,
            run_id TEXT NOT NULL,
            contact_id TEXT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            tactic TEXT,
            danger_note TEXT,
            image_json TEXT,
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS lesson_completions (
            user_id TEXT NOT NULL,
            lesson_id TEXT NOT NULL,
            score BIGINT NOT NULL DEFAULT 100,
            completed_at TEXT NOT NULL,
            PRIMARY KEY (user_id, lesson_id)
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_units (
            id TEXT PRIMARY KEY,
            number BIGINT NOT NULL,
            title TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            theme TEXT NOT NULL DEFAULT 'indigo'
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_themes (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            tagline TEXT NOT NULL,
            layout_style TEXT NOT NULL DEFAULT 'messenger',
            frame_border TEXT NOT NULL,
            header_bg TEXT NOT NULL,
            chat_bg TEXT NOT NULL,
            bubble_other TEXT NOT NULL,
            bubble_user TEXT NOT NULL,
            accent_color TEXT NOT NULL,
            badge_text TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_items (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            legit_price TEXT NOT NULL,
            scam_price TEXT NOT NULL,
            condition TEXT NOT NULL,
            description TEXT NOT NULL,
            city TEXT NOT NULL,
            emoji_icon TEXT NOT NULL,
            legit_photo_url TEXT NOT NULL,
            scam_photo_url TEXT NOT NULL,
            proof_photo_url TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_scenarios (
            id TEXT PRIMARY KEY,
            unit_id TEXT NOT NULL,
            sort_order BIGINT NOT NULL DEFAULT 0,
            title TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            platform TEXT NOT NULL,
            platform_display TEXT NOT NULL,
            difficulty TEXT NOT NULL DEFAULT 'Střední',
            base_xp BIGINT NOT NULL DEFAULT 160,
            scam_chance_pct BIGINT NOT NULL DEFAULT 60,
            uses_items BIGINT NOT NULL DEFAULT 0,
            contact_name_scam TEXT NOT NULL,
            contact_name_legit TEXT NOT NULL,
            opening_scam TEXT NOT NULL,
            opening_legit TEXT NOT NULL,
            scam_prompt TEXT NOT NULL,
            legit_prompt TEXT NOT NULL,
            learning_tip_scam TEXT NOT NULL,
            learning_tip_legit TEXT NOT NULL,
            red_flags_json TEXT NOT NULL DEFAULT '[]',
            safe_signs_json TEXT NOT NULL DEFAULT '[]',
            clues_json TEXT NOT NULL DEFAULT '[]',
            side_contacts_json TEXT NOT NULL DEFAULT '[]',
            is_custom BIGINT NOT NULL DEFAULT 0,
            enabled BIGINT NOT NULL DEFAULT 1
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_media (
            id TEXT PRIMARY KEY,
            content_type TEXT NOT NULL,
            data_base64 TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        "#,
        r#"
        CREATE TABLE IF NOT EXISTS cms_decorations (
            id TEXT PRIMARY KEY,
            unit_id TEXT NOT NULL,
            title TEXT NOT NULL,
            side TEXT NOT NULL DEFAULT 'right',
            top_pct BIGINT NOT NULL DEFAULT 30,
            size_px BIGINT NOT NULL DEFAULT 155,
            scene_kind TEXT NOT NULL DEFAULT 'builtin',
            preset_id TEXT NOT NULL DEFAULT 'ball',
            custom_url TEXT NOT NULL DEFAULT '',
            caption TEXT NOT NULL DEFAULT '',
            enabled BIGINT NOT NULL DEFAULT 1
        )
        "#,
    ];

    for sql in statements {
        sqlx::query(sql).execute(&pool).await?;
    }

    // Safe forward migrations
    let alters = [
        "ALTER TABLE users ADD COLUMN email TEXT",
        "ALTER TABLE users ADD COLUMN password_hash TEXT",
        "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'student'",
        "ALTER TABLE users ADD COLUMN room_id TEXT",
        "ALTER TABLE users ADD COLUMN class_id TEXT",
        "ALTER TABLE runs ADD COLUMN player_reasoning TEXT",
        "ALTER TABLE runs ADD COLUMN reasoning_score BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE runs ADD COLUMN ai_feedback TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE runs ADD COLUMN hints_used BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE runs ADD COLUMN analysis_json TEXT NOT NULL DEFAULT '{}'",
        "ALTER TABLE messages ADD COLUMN seq BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE messages ADD COLUMN contact_id TEXT",
        "ALTER TABLE rooms ADD COLUMN enabled_scenarios_json TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE rooms ADD COLUMN session_status TEXT NOT NULL DEFAULT 'waiting'",
        "ALTER TABLE rooms ADD COLUMN time_limit_sec BIGINT NOT NULL DEFAULT 900",
        "ALTER TABLE rooms ADD COLUMN started_at TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE classes ADD COLUMN enabled_scenarios_json TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE users ADD COLUMN aicek_skin TEXT NOT NULL DEFAULT 'default'",
    ];
    for sql in alters {
        let stmt = if is_postgres {
            sql.replace("ADD COLUMN ", "ADD COLUMN IF NOT EXISTS ")
        } else {
            sql.to_string()
        };
        let _ = sqlx::query(&stmt).execute(&pool).await;
    }

    Ok(pool)
}
