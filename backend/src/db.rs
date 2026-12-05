use sqlx::any::AnyPoolOptions;
use sqlx::AnyPool;
use std::path::Path;

pub async fn init_db(database_url: &str) -> Result<AnyPool, sqlx::Error> {
    sqlx::any::install_default_drivers();

    // Ensure local sqlite file exists if using sqlite:// or sqlite:
    if let Some(rest) = database_url.strip_prefix("sqlite:") {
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
        .connect(database_url)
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
    ];
    for sql in alters {
        let _ = sqlx::query(sql).execute(&pool).await;
    }

    Ok(pool)
}
