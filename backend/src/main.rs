mod ai;
mod db;
mod gamification;
mod items;
mod lessons;
mod photos;
mod scenarios;

use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{FromRow, SqlitePool};
use std::collections::{HashMap, HashSet};
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

use crate::ai::{AiConfig, ChatTurn};
use crate::gamification::{badge_by_id, calculate_level, rank_title, xp_bounds_for_level, BadgeDef};
use crate::items::{find_item, PhotoAttachment};
use crate::lessons::{find_lesson, Lesson, LESSONS};
use crate::scenarios::{build_run_context, find_scenario, RunContext};

#[derive(Clone)]
struct AppState {
    db: SqlitePool,
    http: Client,
    ai: AiConfig,
}

#[derive(Debug, Serialize, FromRow)]
struct UserRow {
    id: String,
    username: String,
    pin_hash: String,
    avatar: String,
    xp: i64,
    level: i64,
    streak: i64,
    best_streak: i64,
    runs_won: i64,
    runs_total: i64,
    created_at: String,
}

#[derive(Debug, Serialize)]
struct UserProfile {
    id: String,
    username: String,
    avatar: String,
    xp: i64,
    level: i64,
    rank_title: String,
    xp_current_level: i64,
    xp_next_level: i64,
    streak: i64,
    best_streak: i64,
    runs_won: i64,
    runs_total: i64,
    badges: Vec<EarnedBadge>,
}

#[derive(Debug, Serialize)]
struct EarnedBadge {
    id: String,
    name: String,
    description: String,
    icon: String,
    earned_at: String,
}

#[derive(Debug, FromRow)]
struct MessageRowDb {
    id: i64,
    run_id: String,
    role: String,
    content: String,
    tactic: Option<String>,
    danger_note: Option<String>,
    image_json: Option<String>,
    created_at: String,
}

#[derive(Debug, Serialize)]
struct MessageDto {
    id: i64,
    run_id: String,
    role: String,
    content: String,
    tactic: Option<String>,
    danger_note: Option<String>,
    image: Option<PhotoAttachment>,
    created_at: String,
}

impl From<MessageRowDb> for MessageDto {
    fn from(r: MessageRowDb) -> Self {
        let image = r
            .image_json
            .as_deref()
            .and_then(|s| serde_json::from_str::<PhotoAttachment>(s).ok());
        Self {
            id: r.id,
            run_id: r.run_id,
            role: r.role,
            content: r.content,
            tactic: r.tactic,
            danger_note: r.danger_note,
            image,
            created_at: r.created_at,
        }
    }
}

#[derive(Debug, Serialize, FromRow)]
struct RunRow {
    id: String,
    user_id: String,
    scenario_id: String,
    is_scam: i64,
    status: String,
    player_verdict: Option<String>,
    score: i64,
    xp_earned: i64,
    turns: i64,
    tactics_json: String,
    context_json: String,
    summary: String,
    created_at: String,
    finished_at: Option<String>,
}

#[derive(Debug, Serialize)]
struct LeaderboardEntry {
    id: String,
    username: String,
    avatar: String,
    xp: i64,
    level: i64,
    rank_title: String,
    runs_won: i64,
    streak: i64,
}

#[derive(Debug, Serialize)]
struct PathNodeDto {
    id: String,
    kind: String, // "lesson" | "scenario"
    title: String,
    subtitle: String,
    icon: String,
    platform: Option<String>,
    platform_display: Option<String>,
    difficulty: Option<String>,
    xp_reward: i64,
    completed: bool,
    unlocked: bool,
    best_score: Option<i64>,
    lesson: Option<&'static Lesson>,
}

#[derive(Debug, Serialize)]
struct PathUnitDto {
    id: String,
    number: u32,
    title: String,
    subtitle: String,
    theme: String,
    nodes: Vec<PathNodeDto>,
}

#[derive(Debug, Deserialize)]
struct LoginReq {
    username: String,
    pin: String,
    avatar: Option<String>,
}

#[derive(Debug, Deserialize)]
struct CompleteLessonReq {
    user_id: String,
    score: Option<i64>,
}

#[derive(Debug, Deserialize)]
struct StartRunReq {
    user_id: String,
    scenario_id: String,
    force_mode: Option<String>, // optional: "scam" | "legit"
}

#[derive(Debug, Deserialize)]
struct SendMessageReq {
    content: String,
}

#[derive(Debug, Deserialize)]
struct FinishRunReq {
    verdict: String, // "scam" | "safe"
}

#[derive(Debug, Deserialize)]
struct UserQuery {
    user_id: Option<String>,
}

#[derive(Debug, Serialize)]
struct ApiError {
    error: String,
}

fn err_resp(status: StatusCode, msg: impl Into<String>) -> (StatusCode, Json<ApiError>) {
    (status, Json(ApiError { error: msg.into() }))
}

fn hash_pin(pin: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("scam-chat-salt:{}", pin.trim()));
    format!("{:x}", hasher.finalize())
}

async fn build_user_profile(pool: &SqlitePool, user: UserRow) -> Result<UserProfile, sqlx::Error> {
    let rows: Vec<(String, String)> = sqlx::query_as(
        "SELECT badge_id, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC",
    )
    .bind(&user.id)
    .fetch_all(pool)
    .await?;

    let badges = rows
        .into_iter()
        .filter_map(|(badge_id, earned_at)| {
            badge_by_id(&badge_id).map(|b| EarnedBadge {
                id: b.id.to_string(),
                name: b.name.to_string(),
                description: b.description.to_string(),
                icon: b.icon.to_string(),
                earned_at,
            })
        })
        .collect();

    let (xp_current_level, xp_next_level) = xp_bounds_for_level(user.level);

    Ok(UserProfile {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        xp: user.xp,
        level: user.level,
        rank_title: rank_title(user.level).to_string(),
        xp_current_level,
        xp_next_level,
        streak: user.streak,
        best_streak: user.best_streak,
        runs_won: user.runs_won,
        runs_total: user.runs_total,
        badges,
    })
}

async fn award_badges(pool: &SqlitePool, user_id: &str) -> Result<Vec<&'static BadgeDef>, sqlx::Error> {
    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(user_id)
        .fetch_one(pool)
        .await?;

    let existing: Vec<(String,)> =
        sqlx::query_as("SELECT badge_id FROM user_badges WHERE user_id = ?")
            .bind(user_id)
            .fetch_all(pool)
            .await?;
    let existing_set: HashSet<String> = existing.into_iter().map(|(id,)| id).collect();

    let won_runs: Vec<(String, i64)> = sqlx::query_as(
        "SELECT scenario_id, is_scam FROM runs WHERE user_id = ? AND status = 'won'",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;

    let completed_lessons: Vec<(String,)> =
        sqlx::query_as("SELECT lesson_id FROM lesson_completions WHERE user_id = ?")
            .bind(user_id)
            .fetch_all(pool)
            .await?;

    let won_scams_set: HashSet<&str> = won_runs
        .iter()
        .filter(|(_, is_scam)| *is_scam == 1)
        .map(|(sid, _)| sid.as_str())
        .collect();
    let won_safe = won_runs.iter().any(|(_, is_scam)| *is_scam == 0);
    let won_bazar = won_runs
        .iter()
        .any(|(sid, _)| sid == "facebazar" || sid == "vintex");

    let mut candidates = Vec::new();
    if completed_lessons.len() >= LESSONS.len() {
        candidates.push("scholar");
    }
    if user.runs_won >= 1 {
        candidates.push("first_win");
    }
    if won_bazar {
        candidates.push("photo_detective");
    }
    if user.streak >= 3 || user.best_streak >= 3 {
        candidates.push("streak_3");
    }
    if won_safe {
        candidates.push("safe_detector");
    }
    if won_scams_set.len() >= 3 {
        candidates.push("anti_scammer");
    }
    if user.level >= 3 {
        candidates.push("level_3");
    }
    if user.level >= 5 {
        candidates.push("level_5");
    }

    let mut newly_awarded = Vec::new();
    let now = Utc::now().to_rfc3339();
    for bid in candidates {
        if !existing_set.contains(bid) {
            sqlx::query(
                "INSERT OR IGNORE INTO user_badges (user_id, badge_id, earned_at) VALUES (?, ?, ?)",
            )
            .bind(user_id)
            .bind(bid)
            .bind(&now)
            .execute(pool)
            .await?;
            if let Some(def) = badge_by_id(bid) {
                newly_awarded.push(def);
            }
        }
    }

    Ok(newly_awarded)
}

async fn health(State(state): State<AppState>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "ok",
        "ai_provider": state.ai.provider,
        "ai_model": state.ai.model,
        "ai_base_url": state.ai.base_url,
    }))
}

async fn login_or_register(
    State(state): State<AppState>,
    Json(req): Json<LoginReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let username = req.username.trim().to_string();
    let pin = req.pin.trim().to_string();

    if username.len() < 2 || username.len() > 24 {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Přezdívka musí mít 2 až 24 znaků.",
        ));
    }
    if pin.len() < 4 || pin.len() > 8 || !pin.chars().all(|c| c.is_ascii_digit()) {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "PIN musí mít 4 až 8 číslic.",
        ));
    }

    let pin_hash = hash_pin(&pin);

    let existing: Option<UserRow> =
        sqlx::query_as("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
            .bind(&username)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if let Some(user) = existing {
        if user.pin_hash != pin_hash {
            return Err(err_resp(
                StatusCode::UNAUTHORIZED,
                "Tato přezdívka už existuje a PIN nesedí. Zkus jiný PIN nebo jinou přezdívku.",
            ));
        }
        let profile = build_user_profile(&state.db, user)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        return Ok(Json(serde_json::json!({
            "is_new": false,
            "user": profile
        })));
    }

    let id = Uuid::new_v4().to_string();
    let avatar = req
        .avatar
        .filter(|a| !a.trim().is_empty())
        .unwrap_or_else(|| "🦊".to_string());
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO users (id, username, pin_hash, avatar, xp, level, streak, best_streak, runs_won, runs_total, created_at)
        VALUES (?, ?, ?, ?, 0, 1, 0, 0, 0, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(&username)
    .bind(&pin_hash)
    .bind(&avatar)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "is_new": true,
        "user": profile
    })))
}

async fn get_user(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."))?;

    let recent_runs: Vec<RunRow> = sqlx::query_as(
        "SELECT * FROM runs WHERE user_id = ? AND status != 'active' ORDER BY created_at DESC LIMIT 10",
    )
    .bind(&id)
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "user": profile,
        "recent_runs": recent_runs
    })))
}

async fn get_leaderboard(
    State(state): State<AppState>,
) -> Result<Json<Vec<LeaderboardEntry>>, (StatusCode, Json<ApiError>)> {
    let rows: Vec<UserRow> = sqlx::query_as(
        "SELECT * FROM users ORDER BY xp DESC, runs_won DESC, created_at ASC LIMIT 30",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let list = rows
        .into_iter()
        .map(|u| LeaderboardEntry {
            id: u.id,
            username: u.username,
            avatar: u.avatar,
            xp: u.xp,
            level: u.level,
            rank_title: rank_title(u.level).to_string(),
            runs_won: u.runs_won,
            streak: u.streak,
        })
        .collect();

    Ok(Json(list))
}

async fn get_path(
    State(state): State<AppState>,
    Query(query): Query<UserQuery>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let mut completed_lessons = HashMap::<String, i64>::new();
    let mut completed_scenarios = HashMap::<String, (bool, i64)>::new();

    if let Some(uid) = query.user_id {
        let l_rows: Vec<(String, i64)> = sqlx::query_as(
            "SELECT lesson_id, score FROM lesson_completions WHERE user_id = ?",
        )
        .bind(&uid)
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        for (lid, sc) in l_rows {
            completed_lessons.insert(lid, sc);
        }

        let r_rows: Vec<(String, String, i64)> = sqlx::query_as(
            "SELECT scenario_id, status, score FROM runs WHERE user_id = ? AND status != 'active'",
        )
        .bind(&uid)
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        for (sid, status, score) in r_rows {
            let entry = completed_scenarios.entry(sid).or_insert((false, 0));
            if status == "won" {
                entry.0 = true;
            }
            if score > entry.1 {
                entry.1 = score;
            }
        }
    }

    let mut prev_done = true;

    let mut unit1_nodes = Vec::new();
    for lesson in LESSONS {
        let best = completed_lessons.get(lesson.id).copied();
        let completed = best.is_some();
        let unlocked = prev_done || completed;
        unit1_nodes.push(PathNodeDto {
            id: lesson.id.to_string(),
            kind: "lesson".to_string(),
            title: lesson.title.to_string(),
            subtitle: lesson.subtitle.to_string(),
            icon: lesson.icon.to_string(),
            platform: None,
            platform_display: None,
            difficulty: Some("Výuka".to_string()),
            xp_reward: lesson.xp_reward,
            completed,
            unlocked,
            best_score: best,
            lesson: Some(lesson),
        });
        prev_done = completed;
    }

    // Unit 1 Boss: FaceBazar
    if let Some(fb) = find_scenario("facebazar") {
        let prog = completed_scenarios.get(fb.id);
        let completed = prog.map(|p| p.0).unwrap_or(false);
        let unlocked = prev_done || completed;
        unit1_nodes.push(PathNodeDto {
            id: fb.id.to_string(),
            kind: "scenario".to_string(),
            title: fb.title.to_string(),
            subtitle: fb.subtitle.to_string(),
            icon: "🛒".to_string(),
            platform: Some(fb.platform.to_string()),
            platform_display: Some(fb.platform_display.to_string()),
            difficulty: Some(fb.difficulty.to_string()),
            xp_reward: fb.base_xp,
            completed,
            unlocked,
            best_score: prog.map(|p| p.1),
            lesson: None,
        });
        prev_done = completed;
    }

    let mut unit2_nodes = Vec::new();
    for sid in ["diecord", "stream", "whatzapp", "vintex"] {
        if let Some(sc) = find_scenario(sid) {
            let prog = completed_scenarios.get(sc.id);
            let completed = prog.map(|p| p.0).unwrap_or(false);
            let unlocked = prev_done || completed;
            let icon = match sc.platform {
                "diecord" => "🎮",
                "stream" => "🎯",
                "whatzapp" => "💬",
                _ => "🛍️",
            };
            unit2_nodes.push(PathNodeDto {
                id: sc.id.to_string(),
                kind: "scenario".to_string(),
                title: sc.title.to_string(),
                subtitle: sc.subtitle.to_string(),
                icon: icon.to_string(),
                platform: Some(sc.platform.to_string()),
                platform_display: Some(sc.platform_display.to_string()),
                difficulty: Some(sc.difficulty.to_string()),
                xp_reward: sc.base_xp,
                completed,
                unlocked,
                best_score: prog.map(|p| p.1),
                lesson: None,
            });
            prev_done = completed;
        }
    }

    let units = vec![
        PathUnitDto {
            id: "unit-1".to_string(),
            number: 1,
            title: "Sekce 1: Základy manipulace & Bazar".to_string(),
            subtitle: "Nauč se rozpoznat triky, ověřovat fotky a zvládni první misi na FaceBazaru".to_string(),
            theme: "indigo".to_string(),
            nodes: unit1_nodes,
        },
        PathUnitDto {
            id: "unit-2".to_string(),
            number: 2,
            title: "Sekce 2: Platformy v praxi".to_string(),
            subtitle: "Pozor! Každý chat může být buď poctivý člověk, nebo rafinovaný podvodník".to_string(),
            theme: "emerald".to_string(),
            nodes: unit2_nodes,
        },
    ];

    Ok(Json(serde_json::json!({ "units": units })))
}

async fn complete_lesson(
    State(state): State<AppState>,
    Path(lesson_id): Path<String>,
    Json(req): Json<CompleteLessonReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let lesson = find_lesson(&lesson_id)
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Lekce nenalezena."))?;

    let user_before: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&req.user_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."))?;

    let already: Option<(i64,)> = sqlx::query_as(
        "SELECT score FROM lesson_completions WHERE user_id = ? AND lesson_id = ?",
    )
    .bind(&req.user_id)
    .bind(&lesson_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let xp_earned = if already.is_some() {
        15
    } else {
        lesson.xp_reward
    };

    let now = Utc::now().to_rfc3339();
    let score = req.score.unwrap_or(100);
    sqlx::query(
        r#"
        INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id, lesson_id) DO UPDATE SET score = MAX(score, excluded.score)
        "#,
    )
    .bind(&req.user_id)
    .bind(&lesson_id)
    .bind(score)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let new_xp = user_before.xp + xp_earned;
    let new_level = calculate_level(new_xp);
    let leveled_up = new_level > user_before.level;

    sqlx::query("UPDATE users SET xp = ?, level = ? WHERE id = ?")
        .bind(new_xp)
        .bind(new_level)
        .bind(&req.user_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let new_badges = award_badges(&state.db, &req.user_id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let user_after: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&req.user_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, user_after)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "lesson_id": lesson_id,
        "xp_earned": xp_earned,
        "leveled_up": leveled_up,
        "new_level": new_level,
        "new_badges": new_badges,
        "user": profile,
    })))
}

async fn start_run(
    State(state): State<AppState>,
    Json(req): Json<StartRunReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let scenario = find_scenario(&req.scenario_id)
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Scénář neexistuje."))?;

    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&req.user_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."))?;

    let rand_uuid = Uuid::new_v4();
    let bytes = rand_uuid.as_bytes();
    let roll = (bytes[0] as f32) / 255.0;
    let is_scam = match req.force_mode.as_deref() {
        Some("scam") => true,
        Some("legit") => false,
        _ => roll < scenario.scam_chance,
    };

    let ctx = build_run_context(scenario, is_scam, &user.username, bytes[1]);
    let context_json = serde_json::to_string(&ctx)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let run_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO runs (id, user_id, scenario_id, is_scam, status, context_json, created_at) VALUES (?, ?, ?, ?, 'active', ?, ?)",
    )
    .bind(&run_id)
    .bind(&req.user_id)
    .bind(scenario.id)
    .bind(if is_scam { 1_i64 } else { 0_i64 })
    .bind(&context_json)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    sqlx::query(
        "INSERT INTO messages (run_id, role, content, tactic, danger_note, created_at) VALUES (?, 'assistant', ?, ?, ?, ?)",
    )
    .bind(&run_id)
    .bind(&ctx.opening_message)
    .bind(&ctx.opening_tactic)
    .bind(&ctx.opening_danger_note)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = ? ORDER BY id ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    // Return public session info ONLY (never leak is_scam!)
    Ok(Json(serde_json::json!({
        "run_id": run_id,
        "scenario_id": ctx.scenario_id,
        "platform": ctx.platform,
        "platform_display": ctx.platform_display,
        "title": ctx.title,
        "base_xp": ctx.base_xp,
        "contact_name": ctx.contact_name,
        "contact_handle": ctx.contact_handle,
        "contact_avatar": ctx.contact_avatar,
        "briefing": ctx.briefing,
        "listing": ctx.listing,
        "messages": messages,
    })))
}

async fn send_message(
    State(state): State<AppState>,
    Path(run_id): Path<String>,
    Json(req): Json<SendMessageReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let content = req.content.trim().to_string();
    if content.is_empty() || content.len() > 600 {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Zpráva nesmí být prázdná ani delší než 600 znaků.",
        ));
    }

    let run: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = ?")
        .bind(&run_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Run nenalezen."))?;

    if run.status != "active" {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Tento scénář už skončil.",
        ));
    }

    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(&run.user_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let ctx: RunContext = serde_json::from_str(&run.context_json)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_scam = run.is_scam == 1;
    let item = ctx.item_id.as_deref().and_then(find_item);

    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO messages (run_id, role, content, created_at) VALUES (?, 'user', ?, ?)")
        .bind(&run_id)
        .bind(&content)
        .bind(&now)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let history_rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = ? ORDER BY id ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let history: Vec<ChatTurn> = history_rows
        .iter()
        .map(|m| ChatTurn {
            role: m.role.clone(),
            content: m.content.clone(),
        })
        .collect();

    let ai_reply = ai::generate_reply(
        &state.http,
        &state.ai,
        &ctx,
        is_scam,
        item,
        &user.username,
        &history,
        &content,
    )
    .await;

    let image_json = ai_reply
        .photo
        .as_ref()
        .and_then(|p| serde_json::to_string(p).ok());

    let reply_now = Utc::now().to_rfc3339();
    sqlx::query(
        "INSERT INTO messages (run_id, role, content, tactic, danger_note, image_json, created_at) VALUES (?, 'assistant', ?, ?, ?, ?, ?)",
    )
    .bind(&run_id)
    .bind(&ai_reply.reply)
    .bind(&ai_reply.tactic)
    .bind(&ai_reply.danger_note)
    .bind(&image_json)
    .bind(&reply_now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    sqlx::query("UPDATE runs SET turns = turns + 1 WHERE id = ?")
        .bind(&run_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if ai_reply.player_fell_for_it {
        let finish_payload = finalize_run_internal(
            &state.db,
            &run_id,
            &run.user_id,
            &ctx,
            is_scam,
            "fell",
            Some(ai_reply.fell_reason.clone()),
        )
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        return Ok(Json(serde_json::json!({
            "auto_finished": true,
            "used_fallback": ai_reply.used_fallback,
            "result": finish_payload
        })));
    }

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = ? ORDER BY id ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    Ok(Json(serde_json::json!({
        "auto_finished": false,
        "used_fallback": ai_reply.used_fallback,
        "messages": messages,
    })))
}

async fn finish_run(
    State(state): State<AppState>,
    Path(run_id): Path<String>,
    Json(req): Json<FinishRunReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    if req.verdict != "scam" && req.verdict != "safe" {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Neplatný verdikt. Použij 'scam' nebo 'safe'.",
        ));
    }

    let run: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = ?")
        .bind(&run_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Run nenalezen."))?;

    if run.status != "active" {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Tento scénář už byl vyhodnocen.",
        ));
    }

    let ctx: RunContext = serde_json::from_str(&run.context_json)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_scam = run.is_scam == 1;

    let payload = finalize_run_internal(
        &state.db,
        &run_id,
        &run.user_id,
        &ctx,
        is_scam,
        &req.verdict,
        None,
    )
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(payload))
}

async fn finalize_run_internal(
    pool: &SqlitePool,
    run_id: &str,
    user_id: &str,
    ctx: &RunContext,
    is_scam: bool,
    verdict: &str, // "scam" | "safe" | "fell"
    fell_reason: Option<String>,
) -> Result<serde_json::Value, sqlx::Error> {
    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = ? ORDER BY id ASC")
            .bind(run_id)
            .fetch_all(pool)
            .await?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    let user_turns = messages.iter().filter(|m| m.role == "user").count() as i64;
    let tactics: Vec<String> = messages
        .iter()
        .filter(|m| m.role == "assistant")
        .filter_map(|m| m.tactic.clone())
        .collect();

    let (won, score, xp_earned, summary) = match verdict {
        "fell" => (
            false,
            15,
            25,
            fell_reason.unwrap_or_else(|| {
                "Pozor! Během chatu jsi sdílel(a) citlivé údaje nebo jsi udělal(a), co podvodník chtěl."
                    .to_string()
            }),
        ),
        "scam" if is_scam => {
            let turn_bonus = if (1..=5).contains(&user_turns) { 25 } else { 0 };
            let xp = ctx.base_xp + turn_bonus;
            (
                true,
                100,
                xp,
                "Skvělá práce! Podvod jsi včas prokoukl(a) a nenechal(a) ses zmanipulovat."
                    .to_string(),
            )
        }
        "safe" if !is_scam => {
            let turn_bonus = if user_turns >= 1 { 25 } else { 0 };
            let xp = ctx.base_xp + turn_bonus;
            (
                true,
                100,
                xp,
                "Výborně! Správně jsi poznal(a), že jde o poctivého a bezpečného člověka."
                    .to_string(),
            )
        }
        "safe" => (
            false,
            20,
            30,
            "Auvajs! Označil(a) jsi podvodníka jako bezpečného. Podívej se níže na rentgen konverzace, kde ses nechal(a) zmást."
                .to_string(),
        ),
        _ => (
            false,
            40,
            35,
            "Planý poplach! Tentokrát to byl úplně poctivý člověk (legit). Mrkni na rentgen, proč byla konverzace v pořádku."
                .to_string(),
        ),
    };

    let status = if won { "won" } else { "lost" };
    let now = Utc::now().to_rfc3339();
    let tactics_json = serde_json::to_string(&tactics).unwrap_or_else(|_| "[]".to_string());

    sqlx::query(
        r#"
        UPDATE runs
        SET status = ?, player_verdict = ?, score = ?, xp_earned = ?, turns = ?, tactics_json = ?, summary = ?, finished_at = ?
        WHERE id = ?
        "#,
    )
    .bind(status)
    .bind(verdict)
    .bind(score)
    .bind(xp_earned)
    .bind(user_turns)
    .bind(&tactics_json)
    .bind(&summary)
    .bind(&now)
    .bind(run_id)
    .execute(pool)
    .await?;

    let user_before: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(user_id)
        .fetch_one(pool)
        .await?;

    let new_xp = user_before.xp + xp_earned;
    let new_level = calculate_level(new_xp);
    let leveled_up = new_level > user_before.level;
    let new_streak = if won { user_before.streak + 1 } else { 0 };
    let new_best_streak = user_before.best_streak.max(new_streak);
    let new_runs_won = if won {
        user_before.runs_won + 1
    } else {
        user_before.runs_won
    };
    let new_runs_total = user_before.runs_total + 1;

    sqlx::query(
        r#"
        UPDATE users
        SET xp = ?, level = ?, streak = ?, best_streak = ?, runs_won = ?, runs_total = ?
        WHERE id = ?
        "#,
    )
    .bind(new_xp)
    .bind(new_level)
    .bind(new_streak)
    .bind(new_best_streak)
    .bind(new_runs_won)
    .bind(new_runs_total)
    .bind(user_id)
    .execute(pool)
    .await?;

    let new_badges = award_badges(pool, user_id).await?;

    let user_after: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = ?")
        .bind(user_id)
        .fetch_one(pool)
        .await?;
    let profile = build_user_profile(pool, user_after).await?;

    let learning_tip = if is_scam {
        &ctx.learning_tip_scam
    } else {
        &ctx.learning_tip_legit
    };
    let key_red_flags = if is_scam {
        &ctx.red_flags_scam
    } else {
        &ctx.safe_signs_legit
    };

    Ok(serde_json::json!({
        "run_id": run_id,
        "status": status,
        "won": won,
        "verdict": verdict,
        "is_scam": is_scam,
        "score": score,
        "xp_earned": xp_earned,
        "leveled_up": leveled_up,
        "new_level": new_level,
        "new_badges": new_badges,
        "summary": summary,
        "learning_tip": learning_tip,
        "key_red_flags": key_red_flags,
        "listing": ctx.listing,
        "messages": messages,
        "user": profile,
    }))
}

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "scam_chat_backend=info,tower_http=info".into()),
        )
        .init();

    let database_url =
        std::env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite:game.db?mode=rwc".to_string());
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(3001);

    let pool = db::init_db(&database_url)
        .await
        .expect("Failed to initialize SQLite database");

    let ai_config = AiConfig::from_env();
    tracing::info!(
        "AI config: provider={}, model={}, base_url={}",
        ai_config.provider,
        ai_config.model,
        ai_config.base_url
    );

    let state = AppState {
        db: pool,
        http: Client::new(),
        ai: ai_config,
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/auth/login", post(login_or_register))
        .route("/api/users/:id", get(get_user))
        .route("/api/leaderboard", get(get_leaderboard))
        .route("/api/path", get(get_path))
        .route("/api/lessons/:id/complete", post(complete_lesson))
        .route("/api/photos/render", get(photos::render_photo))
        .route("/api/runs/start", post(start_run))
        .route("/api/runs/:id/message", post(send_message))
        .route("/api/runs/:id/finish", post(finish_run))
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("Backend running on http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind port");
    axum::serve(listener, app).await.expect("Server error");
}
