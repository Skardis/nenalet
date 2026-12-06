mod ai;
mod auth;
mod cms;
mod db;
mod gamification;
mod items;
mod lessons;
mod scenarios;

use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    routing::{delete, get, post},
    Json, Router,
};
use chrono::Utc;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use sqlx::{AnyPool, FromRow};
use std::collections::{HashMap, HashSet};
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

use crate::ai::{AiConfig, ChatTurn};
use crate::auth::{
    email_matches_whitelist, extract_bearer_token, generate_join_code, generate_session_token,
    hash_password, hash_token, verify_password,
};
use crate::gamification::{calculate_level, rank_title, xp_bounds_for_level};
use crate::items::{find_item, PhotoAttachment};
use crate::lessons::{find_lesson, Lesson, LESSONS};
use crate::scenarios::RunContext;

#[derive(Clone)]
struct AppState {
    db: AnyPool,
    http: Client,
    ai: AiConfig,
}

#[derive(Debug, Serialize, FromRow)]
struct UserRow {
    id: String,
    username: String,
    email: Option<String>,
    password_hash: Option<String>,
    role: String,
    avatar: String,
    aicek_skin: String,
    room_id: Option<String>,
    class_id: Option<String>,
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
    email: Option<String>,
    role: String,
    avatar: String,
    aicek_skin: String,
    room_id: Option<String>,
    class_id: Option<String>,
    room_name: Option<String>,
    room_code: Option<String>,
    class_name: Option<String>,
    class_code: Option<String>,
    xp: i64,
    level: i64,
    rank_title: String,
    xp_current_level: i64,
    xp_next_level: i64,
    streak: i64,
    best_streak: i64,
    runs_won: i64,
    runs_total: i64,
}

#[derive(Debug, Serialize, FromRow)]
struct RoomRow {
    id: String,
    code: String,
    name: String,
    teacher_id: String,
    active: i64,
    enabled_scenarios_json: String,
    session_status: String,
    time_limit_sec: i64,
    started_at: String,
    created_at: String,
}

#[derive(Debug, Serialize, FromRow)]
struct ClassRow {
    id: String,
    code: String,
    name: String,
    teacher_id: String,
    whitelist_text: String,
    enabled_scenarios_json: String,
    created_at: String,
}

#[derive(Debug, Serialize, FromRow)]
struct TeacherScenarioOption {
    id: String,
    unit_id: String,
    sort_order: i64,
    title: String,
    subtitle: String,
    platform: String,
    platform_display: String,
    difficulty: String,
}

#[derive(Debug, FromRow)]
struct MessageRowDb {
    id: String,
    seq: i64,
    run_id: String,
    role: String,
    content: String,
    tactic: Option<String>,
    danger_note: Option<String>,
    image_json: Option<String>,
    contact_id: Option<String>,
    created_at: String,
}

#[derive(Debug, Serialize)]
struct MessageDto {
    id: String,
    seq: i64,
    run_id: String,
    role: String,
    content: String,
    tactic: Option<String>,
    danger_note: Option<String>,
    image: Option<PhotoAttachment>,
    contact_id: Option<String>,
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
            seq: r.seq,
            run_id: r.run_id,
            role: r.role,
            content: r.content,
            tactic: r.tactic,
            danger_note: r.danger_note,
            image,
            contact_id: r.contact_id,
            created_at: r.created_at,
        }
    }
}

#[derive(Debug, Serialize)]
struct SideContactPublic {
    id: String,
    name: String,
    role_label: String,
    avatar: String,
    status: String,
    quick_replies: Vec<String>,
}

#[derive(Debug, Serialize, FromRow)]
struct RunRow {
    id: String,
    user_id: String,
    scenario_id: String,
    is_scam: i64,
    status: String,
    player_verdict: Option<String>,
    player_reasoning: Option<String>,
    reasoning_score: i64,
    ai_feedback: String,
    hints_used: i64,
    score: i64,
    xp_earned: i64,
    turns: i64,
    tactics_json: String,
    context_json: String,
    analysis_json: String,
    summary: String,
    created_at: String,
    finished_at: Option<String>,
}

#[derive(Debug, Serialize)]
struct LeaderboardEntry {
    id: String,
    username: String,
    avatar: String,
    aicek_skin: String,
    xp: i64,
    level: i64,
    rank_title: String,
    runs_won: i64,
    streak: i64,
}

#[derive(Debug, Serialize)]
struct TeacherStudentRow {
    id: String,
    username: String,
    email: Option<String>,
    avatar: String,
    aicek_skin: String,
    xp: i64,
    level: i64,
    rank_title: String,
    streak: i64,
    runs_won: i64,
    runs_total: i64,
    avg_reasoning_score: i64,
}

#[derive(Debug, Serialize, FromRow)]
struct RoomParticipantPreview {
    id: String,
    username: String,
    avatar: String,
    aicek_skin: String,
}

#[derive(Debug, Serialize)]
struct RoomSessionStateDto {
    room_id: String,
    room_name: String,
    room_code: String,
    status: String,
    time_limit_sec: i64,
    started_at: Option<String>,
    ends_at: Option<String>,
    remaining_sec: Option<i64>,
    server_now: String,
    participant_count: usize,
    participants: Vec<RoomParticipantPreview>,
}

#[derive(Debug, Serialize)]
struct PathNodeDto {
    id: String,
    kind: String,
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
struct RegisterReq {
    username: String,
    email: String,
    password: String,
    role: Option<String>,
    avatar: Option<String>,
    class_code: Option<String>,
}

#[derive(Debug, Deserialize)]
struct LoginReq {
    identifier: String,
    password: String,
}

#[derive(Debug, Deserialize)]
struct UpdateProfileReq {
    username: Option<String>,
    avatar: Option<String>,
    aicek_skin: Option<String>,
    email: Option<String>,
    current_password: Option<String>,
    new_password: Option<String>,
}

#[derive(Debug, Deserialize)]
struct UpgradeGuestReq {
    username: Option<String>,
    avatar: Option<String>,
    email: String,
    password: String,
}

#[derive(Debug, Deserialize)]
struct GuestLoginReq {
    username: Option<String>,
    avatar: Option<String>,
}

#[derive(Debug, Deserialize)]
struct JoinRoomReq {
    code: String,
    username: String,
    avatar: Option<String>,
}

#[derive(Debug, Deserialize)]
struct JoinClassReq {
    code: String,
}

#[derive(Debug, Deserialize)]
struct CreateRoomReq {
    name: String,
}

#[derive(Debug, Deserialize)]
struct QuickRoomReq {
    room_name: String,
    teacher_name: Option<String>,
}

#[derive(Debug, Deserialize)]
struct UpdateRoomReq {
    name: Option<String>,
    enabled_scenarios_json: Option<String>,
    time_limit_sec: Option<i64>,
}

#[derive(Debug, Deserialize)]
struct ControlRoomReq {
    action: String,
    time_limit_sec: Option<i64>,
    add_seconds: Option<i64>,
}

#[derive(Debug, Deserialize)]
struct CreateClassReq {
    name: String,
    whitelist_text: Option<String>,
}

#[derive(Debug, Deserialize)]
struct UpdateClassReq {
    name: Option<String>,
    whitelist_text: Option<String>,
    enabled_scenarios_json: Option<String>,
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
    force_mode: Option<String>,
}

#[derive(Debug, Deserialize)]
struct SendMessageReq {
    content: String,
    contact_id: Option<String>,
}

#[derive(Debug, Deserialize)]
struct FinishRunReq {
    verdict: String,   // "scam" | "safe"
    reasoning: String, // required explanation for AI Judge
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

async fn create_session(pool: &AnyPool, user_id: &str) -> Result<String, sqlx::Error> {
    let (raw, hashed) = generate_session_token();
    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO sessions (token_hash, user_id, created_at) VALUES ($1, $2, $3)")
        .bind(&hashed)
        .bind(user_id)
        .bind(&now)
        .execute(pool)
        .await?;
    Ok(raw)
}

async fn resolve_auth_user(pool: &AnyPool, headers: &HeaderMap) -> Option<UserRow> {
    let raw_token = extract_bearer_token(headers)?;
    let token_hash = hash_token(&raw_token);
    let session: Option<(String,)> =
        sqlx::query_as("SELECT user_id FROM sessions WHERE token_hash = $1")
            .bind(&token_hash)
            .fetch_optional(pool)
            .await
            .ok()?;
    let (uid,) = session?;
    sqlx::query_as::<_, UserRow>("SELECT * FROM users WHERE id = $1")
        .bind(&uid)
        .fetch_optional(pool)
        .await
        .ok()?
}

async fn require_teacher(
    pool: &AnyPool,
    headers: &HeaderMap,
) -> Result<UserRow, (StatusCode, Json<ApiError>)> {
    let user = resolve_auth_user(pool, headers)
        .await
        .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Vyžadováno přihlášení učitele."))?;
    if user.role != "teacher" {
        return Err(err_resp(
            StatusCode::FORBIDDEN,
            "Tato akce je jen pro učitelské účty.",
        ));
    }
    Ok(user)
}

async fn build_user_profile(pool: &AnyPool, user: UserRow) -> Result<UserProfile, sqlx::Error> {
    let (xp_current_level, xp_next_level) = xp_bounds_for_level(user.level);

    let room_info: Option<(String, String)> = if let Some(ref rid) = user.room_id {
        sqlx::query_as("SELECT name, code FROM rooms WHERE id = $1")
            .bind(rid)
            .fetch_optional(pool)
            .await?
    } else {
        None
    };

    let class_info: Option<(String, String)> = if let Some(ref cid) = user.class_id {
        sqlx::query_as("SELECT name, code FROM classes WHERE id = $1")
            .bind(cid)
            .fetch_optional(pool)
            .await?
    } else {
        None
    };

    Ok(UserProfile {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        aicek_skin: user.aicek_skin,
        room_id: user.room_id,
        class_id: user.class_id,
        room_name: room_info.as_ref().map(|r| r.0.clone()),
        room_code: room_info.map(|r| r.1),
        class_name: class_info.as_ref().map(|c| c.0.clone()),
        class_code: class_info.map(|c| c.1),
        xp: user.xp,
        level: user.level,
        rank_title: rank_title(user.level).to_string(),
        xp_current_level,
        xp_next_level,
        streak: user.streak,
        best_streak: user.best_streak,
        runs_won: user.runs_won,
        runs_total: user.runs_total,
    })
}

async fn health(State(state): State<AppState>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "ok",
        "ai_provider": state.ai.provider,
        "ai_model": state.ai.model,
        "ai_base_url": state.ai.base_url,
    }))
}

async fn register_user(
    State(state): State<AppState>,
    Json(req): Json<RegisterReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let username = req.username.trim().to_string();
    let email = req.email.trim().to_lowercase();
    let password = req.password;
    let role = match req.role.as_deref() {
        Some("teacher") => "teacher".to_string(),
        _ => "student".to_string(),
    };

    if username.len() < 2 || username.len() > 24 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Jméno musí mít 2 až 24 znaků."));
    }
    if !email.contains('@') || email.len() < 5 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Zadej platný e-mail."));
    }
    if password.len() < 6 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Heslo musí mít alespoň 6 znaků."));
    }

    let dup_email: Option<(String,)> =
        sqlx::query_as("SELECT id FROM users WHERE LOWER(email) = $1")
            .bind(&email)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if dup_email.is_some() {
        return Err(err_resp(StatusCode::CONFLICT, "Tento e-mail je už zaregistrovaný."));
    }

    let dup_name: Option<(String,)> =
        sqlx::query_as("SELECT id FROM users WHERE LOWER(username) = LOWER($1) AND password_hash IS NOT NULL")
            .bind(&username)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if dup_name.is_some() {
        return Err(err_resp(StatusCode::CONFLICT, "Toto uživatelské jméno je už obsazené."));
    }

    let mut assigned_class_id: Option<String> = None;
    if let Some(code) = req.class_code.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let cls: ClassRow =
            sqlx::query_as("SELECT * FROM classes WHERE UPPER(code) = UPPER($1)")
                .bind(code)
                .fetch_optional(&state.db)
                .await
                .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
                .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Třída s tímto kódem neexistuje."))?;

        if !email_matches_whitelist(&email, &cls.whitelist_text) {
            return Err(err_resp(
                StatusCode::FORBIDDEN,
                "Tvůj e-mail není na whitelistu této třídy. Zkontroluj školní e-mail nebo napiš učiteli.",
            ));
        }
        assigned_class_id = Some(cls.id);
    }

    let pw_hash = hash_password(&password)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e))?;
    let id = Uuid::new_v4().to_string();
    let avatar = req
        .avatar
        .filter(|a| !a.trim().is_empty())
        .unwrap_or_else(|| if role == "teacher" { "🎓".to_string() } else { "🦊".to_string() });
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO users (id, username, email, password_hash, role, avatar, class_id, xp, level, streak, best_streak, runs_won, runs_total, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 1, 0, 0, 0, 0, $8)
        "#,
    )
    .bind(&id)
    .bind(&username)
    .bind(&email)
    .bind(&pw_hash)
    .bind(&role)
    .bind(&avatar)
    .bind(&assigned_class_id)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let token = create_session(&state.db, &id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "token": token,
        "user": profile,
    })))
}

async fn login_user(
    State(state): State<AppState>,
    Json(req): Json<LoginReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let ident = req.identifier.trim().to_string();
    if ident.is_empty() || req.password.is_empty() {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Vyplň jméno/e-mail i heslo."));
    }

    let user: UserRow = sqlx::query_as(
        "SELECT * FROM users WHERE (LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)) AND password_hash IS NOT NULL LIMIT 1",
    )
    .bind(&ident)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Neplatné přihlašovací údaje."))?;

    let pw_hash = user.password_hash.as_deref().unwrap_or("");
    if !verify_password(&req.password, pw_hash) {
        return Err(err_resp(StatusCode::UNAUTHORIZED, "Neplatné přihlašovací údaje."));
    }

    let token = create_session(&state.db, &user.id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "token": token,
        "user": profile,
    })))
}

async fn login_guest(
    State(state): State<AppState>,
    Json(req): Json<GuestLoginReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let raw_name = req.username.unwrap_or_default();
    let clean = raw_name.trim();
    let username: String = if clean.is_empty() {
        "Host".to_string()
    } else {
        clean.chars().take(24).collect()
    };
    let avatar = req
        .avatar
        .filter(|a| !a.trim().is_empty())
        .unwrap_or_else(|| "fox".to_string());
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO users (id, username, role, avatar, xp, level, streak, best_streak, runs_won, runs_total, created_at)
        VALUES ($1, $2, 'student', $3, 0, 1, 0, 0, 0, 0, $4)
        "#,
    )
    .bind(&id)
    .bind(&username)
    .bind(&avatar)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let token = create_session(&state.db, &id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "token": token,
        "user": profile,
    })))
}

async fn join_room(
    State(state): State<AppState>,
    Json(req): Json<JoinRoomReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let code = req.code.trim().to_uppercase();
    let username = req.username.trim().to_string();
    if username.len() < 2 || username.len() > 24 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Přezdívka musí mít 2 až 24 znaků."));
    }

    let room: RoomRow = sqlx::query_as(
        "SELECT * FROM rooms WHERE UPPER(code) = $1 AND active = 1",
    )
    .bind(&code)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Místnost s tímto kódem neexistuje nebo už byla ukončena."))?;

    // Check if nickname already exists in this room
    let existing: Option<UserRow> = sqlx::query_as(
        "SELECT * FROM users WHERE room_id = $1 AND LOWER(username) = LOWER($2) LIMIT 1",
    )
    .bind(&room.id)
    .bind(&username)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let user = if let Some(u) = existing {
        u
    } else {
        let id = Uuid::new_v4().to_string();
        let avatar = req.avatar.filter(|a| !a.trim().is_empty()).unwrap_or_else(|| "🦊".to_string());
        let now = Utc::now().to_rfc3339();
        sqlx::query(
            r#"
            INSERT INTO users (id, username, role, avatar, room_id, xp, level, streak, best_streak, runs_won, runs_total, created_at)
            VALUES ($1, $2, 'student', $3, $4, 0, 1, 0, 0, 0, 0, $5)
            "#,
        )
        .bind(&id)
        .bind(&username)
        .bind(&avatar)
        .bind(&room.id)
        .bind(&now)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        sqlx::query_as("SELECT * FROM users WHERE id = $1")
            .bind(&id)
            .fetch_one(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };

    let token = create_session(&state.db, &user.id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "token": token,
        "user": profile,
        "room": room,
    })))
}

async fn join_class(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<JoinClassReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user = resolve_auth_user(&state.db, &headers)
        .await
        .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Pro vstup do třídy se nejdřív přihlas nebo zaregistruj."))?;

    let code = req.code.trim().to_uppercase();
    let cls: ClassRow = sqlx::query_as("SELECT * FROM classes WHERE UPPER(code) = $1")
        .bind(&code)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Třída s tímto kódem neexistuje."))?;

    let email = user.email.as_deref().unwrap_or("");
    if !email_matches_whitelist(email, &cls.whitelist_text) {
        return Err(err_resp(
            StatusCode::FORBIDDEN,
            "Tvůj e-mail není na whitelistu této třídy.",
        ));
    }

    sqlx::query("UPDATE users SET class_id = $1 WHERE id = $2")
        .bind(&cls.id)
        .bind(&user.id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&user.id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, updated)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "user": profile,
        "class": cls,
    })))
}

async fn get_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user = resolve_auth_user(&state.db, &headers)
        .await
        .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Neplatná session."))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "user": profile })))
}

async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<UpdateProfileReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user = resolve_auth_user(&state.db, &headers)
        .await
        .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Neplatná session."))?;

    let next_username = if let Some(raw_name) = req.username {
        let trimmed = raw_name.trim().to_string();
        let len = trimmed.chars().count();
        if len < 2 || len > 24 {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "Přezdívka musí mít 2 až 24 znaků.",
            ));
        }
        trimmed
    } else {
        user.username.clone()
    };

    let next_avatar = if let Some(raw_avatar) = req.avatar {
        let trimmed = raw_avatar.trim().to_string();
        if trimmed.is_empty() || trimmed.chars().count() > 64 {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "Neplatný formát ikony avatara.",
            ));
        }
        trimmed
    } else {
        user.avatar.clone()
    };

    let next_aicek_skin = if let Some(raw_skin) = req.aicek_skin {
        let trimmed = raw_skin.trim().to_lowercase();
        if !trimmed.is_empty()
            && trimmed.len() <= 24
            && trimmed.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
        {
            trimmed
        } else {
            "default".to_string()
        }
    } else {
        user.aicek_skin.clone()
    };

    let mut next_email = user.email.clone();
    let mut next_password_hash = user.password_hash.clone();

    if user.email.is_some() {
        if let Some(raw_email) = req.email {
            let trimmed_email = raw_email.trim().to_lowercase();
            if !trimmed_email.contains('@') || !trimmed_email.contains('.') || trimmed_email.len() < 5 {
                return Err(err_resp(
                    StatusCode::BAD_REQUEST,
                    "Zadej platný e-mail.",
                ));
            }
            if user.email.as_deref().map(|e| e.to_lowercase()) != Some(trimmed_email.clone()) {
                let dup: Option<(String,)> =
                    sqlx::query_as("SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2")
                        .bind(&trimmed_email)
                        .bind(&user.id)
                        .fetch_optional(&state.db)
                        .await
                        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
                if dup.is_some() {
                    return Err(err_resp(
                        StatusCode::CONFLICT,
                        "Tento e-mail už používá jiný účet.",
                    ));
                }
            }
            next_email = Some(trimmed_email);
        }

        if let Some(new_pw) = req.new_password {
            if !new_pw.is_empty() {
                if new_pw.chars().count() < 6 {
                    return Err(err_resp(
                        StatusCode::BAD_REQUEST,
                        "Nové heslo musí mít alespoň 6 znaků.",
                    ));
                }
                let current_pw = req.current_password.unwrap_or_default();
                let stored_hash = user.password_hash.as_deref().unwrap_or("");
                if current_pw.is_empty() || !verify_password(&current_pw, stored_hash) {
                    return Err(err_resp(
                        StatusCode::UNAUTHORIZED,
                        "Současné heslo nesouhlasí.",
                    ));
                }
                let hashed = hash_password(&new_pw)
                    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e))?;
                next_password_hash = Some(hashed);
            }
        }
    }

    sqlx::query(
        "UPDATE users SET username = $1, avatar = $2, aicek_skin = $3, email = $4, password_hash = $5 WHERE id = $6",
    )
    .bind(&next_username)
    .bind(&next_avatar)
    .bind(&next_aicek_skin)
    .bind(&next_email)
    .bind(&next_password_hash)
    .bind(&user.id)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&user.id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, updated)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({ "user": profile })))
}

async fn upgrade_guest(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<UpgradeGuestReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user = resolve_auth_user(&state.db, &headers)
        .await
        .ok_or_else(|| err_resp(StatusCode::UNAUTHORIZED, "Neplatná session."))?;

    if user.email.is_some() {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Tento účet je už zaregistrovaný.",
        ));
    }

    let trimmed_email = req.email.trim().to_lowercase();
    if !trimmed_email.contains('@') || !trimmed_email.contains('.') || trimmed_email.len() < 5 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Zadej platný e-mail."));
    }
    if req.password.chars().count() < 6 {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Heslo musí mít alespoň 6 znaků.",
        ));
    }

    let dup: Option<(String,)> =
        sqlx::query_as("SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2")
            .bind(&trimmed_email)
            .bind(&user.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if dup.is_some() {
        return Err(err_resp(
            StatusCode::CONFLICT,
            "Tento e-mail už používá jiný účet.",
        ));
    }

    let next_username = if let Some(raw_name) = req.username {
        let trimmed = raw_name.trim().to_string();
        let len = trimmed.chars().count();
        if len < 2 || len > 24 {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "Přezdívka musí mít 2 až 24 znaků.",
            ));
        }
        trimmed
    } else {
        user.username.clone()
    };

    let next_avatar = if let Some(raw_avatar) = req.avatar {
        let trimmed = raw_avatar.trim().to_string();
        if trimmed.is_empty() || trimmed.chars().count() > 64 {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "Neplatný formát ikony avatara.",
            ));
        }
        trimmed
    } else {
        user.avatar.clone()
    };

    let hashed =
        hash_password(&req.password).map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e))?;

    sqlx::query(
        "UPDATE users SET username = $1, avatar = $2, email = $3, password_hash = $4 WHERE id = $5",
    )
    .bind(&next_username)
    .bind(&next_avatar)
    .bind(&trimmed_email)
    .bind(&hashed)
    .bind(&user.id)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&user.id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, updated)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({ "user": profile })))
}

async fn get_user(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "user": profile })))
}

// Student leaderboard: strictly TOP 3!
async fn get_leaderboard(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<LeaderboardEntry>>, (StatusCode, Json<ApiError>)> {
    let maybe_user = resolve_auth_user(&state.db, &headers).await;

    let rows: Vec<UserRow> = if let Some(ref u) = maybe_user {
        if let Some(ref rid) = u.room_id {
            sqlx::query_as(
                "SELECT * FROM users WHERE room_id = $1 ORDER BY xp DESC, runs_won DESC, created_at ASC LIMIT 3",
            )
            .bind(rid)
            .fetch_all(&state.db)
            .await
        } else if let Some(ref cid) = u.class_id {
            sqlx::query_as(
                "SELECT * FROM users WHERE class_id = $1 AND role = 'student' ORDER BY xp DESC, runs_won DESC, created_at ASC LIMIT 3",
            )
            .bind(cid)
            .fetch_all(&state.db)
            .await
        } else {
            sqlx::query_as(
                "SELECT * FROM users WHERE role = 'student' AND room_id IS NULL AND LOWER(username) != 'host' AND xp > 0 ORDER BY xp DESC, runs_won DESC, created_at ASC LIMIT 3",
            )
            .fetch_all(&state.db)
            .await
        }
    } else {
        sqlx::query_as(
            "SELECT * FROM users WHERE role = 'student' AND room_id IS NULL AND LOWER(username) != 'host' AND xp > 0 ORDER BY xp DESC, runs_won DESC, created_at ASC LIMIT 3",
        )
        .fetch_all(&state.db)
        .await
    }
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let list = rows
        .into_iter()
        .map(|u| LeaderboardEntry {
            id: u.id,
            username: u.username,
            avatar: u.avatar,
            aicek_skin: u.aicek_skin,
            xp: u.xp,
            level: u.level,
            rank_title: rank_title(u.level).to_string(),
            runs_won: u.runs_won,
            streak: u.streak,
        })
        .collect();

    Ok(Json(list))
}

// ---- Teacher Room & Class Management ----

fn sanitize_enabled_scenarios_json(raw: &str) -> Result<String, (StatusCode, Json<ApiError>)> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(String::new());
    }
    let parsed: Vec<String> = serde_json::from_str(trimmed)
        .map_err(|_| err_resp(StatusCode::BAD_REQUEST, "Neplatný formát filtru scénářů."))?;
    let mut cleaned = Vec::new();
    let mut seen = HashSet::new();
    for item in parsed {
        let s = item.trim().to_string();
        if !s.is_empty() && seen.insert(s.clone()) {
            cleaned.push(s);
        }
    }
    if cleaned.is_empty() {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Vyberte alespoň jeden aktivní scénář.",
        ));
    }
    serde_json::to_string(&cleaned)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

async fn teacher_overview(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;

    let rooms: Vec<RoomRow> =
        sqlx::query_as("SELECT * FROM rooms WHERE teacher_id = $1 ORDER BY created_at DESC")
            .bind(&teacher.id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let classes: Vec<ClassRow> =
        sqlx::query_as("SELECT * FROM classes WHERE teacher_id = $1 ORDER BY created_at DESC")
            .bind(&teacher.id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let scenarios: Vec<TeacherScenarioOption> = sqlx::query_as(
        "SELECT id, unit_id, sort_order, title, subtitle, platform, platform_display, difficulty FROM cms_scenarios WHERE enabled = 1 ORDER BY unit_id ASC, sort_order ASC, title ASC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "rooms": rooms,
        "classes": classes,
        "scenarios": scenarios,
    })))
}

async fn create_room(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateRoomReq>,
) -> Result<Json<RoomRow>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let name = req.name.trim().to_string();
    if name.len() < 2 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Název místnosti musí mít alespoň 2 znaky."));
    }
    let id = Uuid::new_v4().to_string();
    let code = generate_join_code();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO rooms (id, code, name, teacher_id, active, created_at) VALUES ($1, $2, $3, $4, 1, $5)",
    )
    .bind(&id)
    .bind(&code)
    .bind(&name)
    .bind(&teacher.id)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let room: RoomRow = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(room))
}

async fn create_quick_room(
    State(state): State<AppState>,
    Json(req): Json<QuickRoomReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let room_name = req.room_name.trim().to_string();
    if room_name.len() < 2 || room_name.len() > 48 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Název místnosti musí mít 2 až 48 znaků."));
    }
    let teacher_raw = req.teacher_name.unwrap_or_default();
    let teacher_clean = teacher_raw.trim();
    let teacher_name: String = if teacher_clean.len() < 2 {
        "Učitel".to_string()
    } else {
        teacher_clean.chars().take(24).collect()
    };

    let teacher_id = Uuid::new_v4().to_string();
    let room_id = Uuid::new_v4().to_string();
    let code = generate_join_code();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO users (id, username, role, avatar, xp, level, streak, best_streak, runs_won, runs_total, created_at)
        VALUES ($1, $2, 'teacher', 'teacher', 0, 1, 0, 0, 0, 0, $3)
        "#,
    )
    .bind(&teacher_id)
    .bind(&teacher_name)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    sqlx::query(
        "INSERT INTO rooms (id, code, name, teacher_id, active, created_at) VALUES ($1, $2, $3, $4, 1, $5)",
    )
    .bind(&room_id)
    .bind(&code)
    .bind(&room_name)
    .bind(&teacher_id)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let token = create_session(&state.db, &teacher_id)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let user: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&teacher_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let profile = build_user_profile(&state.db, user)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let room: RoomRow = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
        .bind(&room_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "token": token,
        "user": profile,
        "room": room,
    })))
}

async fn build_teacher_student_rows(
    pool: &AnyPool,
    users: Vec<UserRow>,
) -> Result<Vec<TeacherStudentRow>, sqlx::Error> {
    let mut out = Vec::with_capacity(users.len());
    for u in users {
        let scores: Vec<(i64,)> = sqlx::query_as(
            "SELECT reasoning_score FROM runs WHERE user_id = $1 AND status != 'active'",
        )
        .bind(&u.id)
        .fetch_all(pool)
        .await?;
        let avg_reasoning = if scores.is_empty() {
            0
        } else {
            scores.iter().map(|s| s.0).sum::<i64>() / (scores.len() as i64)
        };
        out.push(TeacherStudentRow {
            id: u.id,
            username: u.username,
            email: u.email,
            avatar: u.avatar,
            aicek_skin: u.aicek_skin,
            xp: u.xp,
            level: u.level,
            rank_title: rank_title(u.level).to_string(),
            streak: u.streak,
            runs_won: u.runs_won,
            runs_total: u.runs_total,
            avg_reasoning_score: avg_reasoning,
        });
    }
    Ok(out)
}

fn compute_room_state(room: &RoomRow) -> (String, Option<String>, Option<i64>) {
    let now = Utc::now();
    if room.session_status == "running" {
        if room.time_limit_sec > 0 {
            if let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(room.started_at.trim()) {
                let started_utc = parsed.with_timezone(&Utc);
                let ends_utc = started_utc + chrono::Duration::seconds(room.time_limit_sec);
                let rem = (ends_utc - now).num_seconds();
                if rem <= 0 {
                    return ("ended".to_string(), Some(ends_utc.to_rfc3339()), Some(0));
                }
                return ("running".to_string(), Some(ends_utc.to_rfc3339()), Some(rem));
            }
        }
        return ("running".to_string(), None, None);
    }
    let status = if room.session_status == "ended" {
        "ended".to_string()
    } else {
        "waiting".to_string()
    };
    (status, None, None)
}

async fn build_room_session_state_dto(
    pool: &AnyPool,
    room: &RoomRow,
) -> Result<RoomSessionStateDto, sqlx::Error> {
    let all_participants: Vec<RoomParticipantPreview> = sqlx::query_as(
        "SELECT id, username, avatar, aicek_skin FROM users WHERE room_id = $1 ORDER BY created_at ASC",
    )
    .bind(&room.id)
    .fetch_all(pool)
    .await?;

    let participant_count = all_participants.len();
    let participants = all_participants.into_iter().take(40).collect();
    let (status, ends_at, remaining_sec) = compute_room_state(room);

    Ok(RoomSessionStateDto {
        room_id: room.id.clone(),
        room_name: room.name.clone(),
        room_code: room.code.clone(),
        status,
        time_limit_sec: room.time_limit_sec,
        started_at: if room.started_at.trim().is_empty() {
            None
        } else {
            Some(room.started_at.clone())
        },
        ends_at,
        remaining_sec,
        server_now: Utc::now().to_rfc3339(),
        participant_count,
        participants,
    })
}

async fn check_student_room_gate(
    pool: &AnyPool,
    room_id: Option<&str>,
) -> Result<(), (StatusCode, Json<ApiError>)> {
    let Some(rid) = room_id else {
        return Ok(());
    };
    let room_opt: Option<RoomRow> = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
        .bind(rid)
        .fetch_optional(pool)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let Some(room) = room_opt else {
        return Ok(());
    };

    let (status, _, _) = compute_room_state(&room);
    if status == "waiting" {
        return Err(err_resp(
            StatusCode::FORBIDDEN,
            "Hra ještě nezačala. Počkej, až učitel místnost spustí!",
        ));
    }
    if status == "ended" {
        return Err(err_resp(
            StatusCode::FORBIDDEN,
            "Časový limit místnosti vypršel.",
        ));
    }
    Ok(())
}

async fn get_room_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(room_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let room: RoomRow =
        sqlx::query_as("SELECT * FROM rooms WHERE id = $1 AND teacher_id = $2")
            .bind(&room_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Místnost nenalezena."))?;

    let users: Vec<UserRow> = sqlx::query_as(
        "SELECT * FROM users WHERE room_id = $1 ORDER BY xp DESC, runs_won DESC, created_at ASC",
    )
    .bind(&room.id)
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let room_state = build_room_session_state_dto(&state.db, &room)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let students = build_teacher_student_rows(&state.db, users)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "room": room,
        "students": students,
        "room_state": room_state,
    })))
}

async fn update_room(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(room_id): Path<String>,
    Json(req): Json<UpdateRoomReq>,
) -> Result<Json<RoomRow>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let existing: RoomRow =
        sqlx::query_as("SELECT * FROM rooms WHERE id = $1 AND teacher_id = $2")
            .bind(&room_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Místnost nenalezena."))?;

    let new_name = match req.name {
        Some(n) => {
            let trimmed = n.trim().to_string();
            if trimmed.len() < 2 {
                return Err(err_resp(StatusCode::BAD_REQUEST, "Název místnosti musí mít alespoň 2 znaky."));
            }
            trimmed
        }
        None => existing.name,
    };
    let new_scenarios_json = match req.enabled_scenarios_json {
        Some(raw) => sanitize_enabled_scenarios_json(&raw)?,
        None => existing.enabled_scenarios_json,
    };
    let new_time_limit = req
        .time_limit_sec
        .map(|s| s.clamp(0, 14400))
        .unwrap_or(existing.time_limit_sec);

    sqlx::query(
        "UPDATE rooms SET name = $1, enabled_scenarios_json = $2, time_limit_sec = $3 WHERE id = $4",
    )
    .bind(&new_name)
    .bind(&new_scenarios_json)
    .bind(new_time_limit)
    .bind(&room_id)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: RoomRow = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
        .bind(&room_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(updated))
}

async fn control_room(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(room_id): Path<String>,
    Json(req): Json<ControlRoomReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let existing: RoomRow =
        sqlx::query_as("SELECT * FROM rooms WHERE id = $1 AND teacher_id = $2")
            .bind(&room_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Místnost nenalezena."))?;

    let (next_status, next_started_at, next_limit) = match req.action.trim() {
        "start" => {
            let limit = req
                .time_limit_sec
                .map(|s| s.clamp(0, 7200))
                .unwrap_or(existing.time_limit_sec);
            ("running".to_string(), Utc::now().to_rfc3339(), limit)
        }
        "end" => ("ended".to_string(), existing.started_at.clone(), existing.time_limit_sec),
        "reset" => {
            let limit = req
                .time_limit_sec
                .map(|s| s.clamp(0, 7200))
                .unwrap_or(existing.time_limit_sec);
            ("waiting".to_string(), String::new(), limit)
        }
        "extend" => {
            let add = req.add_seconds.unwrap_or(300).clamp(30, 3600);
            if existing.started_at.trim().is_empty() {
                (
                    existing.session_status.clone(),
                    existing.started_at.clone(),
                    (existing.time_limit_sec + add).clamp(0, 14400),
                )
            } else {
                let (eff_status, _, rem_opt) = compute_room_state(&existing);
                let new_limit = if eff_status == "ended" || rem_opt == Some(0) {
                    if let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(existing.started_at.trim()) {
                        let elapsed = (Utc::now() - parsed.with_timezone(&Utc)).num_seconds().max(0);
                        (elapsed + add).clamp(0, 14400)
                    } else {
                        add
                    }
                } else {
                    (existing.time_limit_sec + add).clamp(0, 14400)
                };
                ("running".to_string(), existing.started_at.clone(), new_limit)
            }
        }
        _ => {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "Neznámá akce ovládání místnosti.",
            ));
        }
    };

    sqlx::query(
        "UPDATE rooms SET session_status = $1, started_at = $2, time_limit_sec = $3 WHERE id = $4",
    )
    .bind(&next_status)
    .bind(&next_started_at)
    .bind(next_limit)
    .bind(&room_id)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: RoomRow = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
        .bind(&room_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let room_state = build_room_session_state_dto(&state.db, &updated)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "room": updated,
        "room_state": room_state,
    })))
}

async fn delete_room(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(room_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    sqlx::query("UPDATE rooms SET active = 0 WHERE id = $1 AND teacher_id = $2")
        .bind(&room_id)
        .bind(&teacher.id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn create_class(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateClassReq>,
) -> Result<Json<ClassRow>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let name = req.name.trim().to_string();
    if name.len() < 2 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Název třídy musí mít alespoň 2 znaky."));
    }
    let id = Uuid::new_v4().to_string();
    let code = generate_join_code();
    let whitelist = req.whitelist_text.unwrap_or_default();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO classes (id, code, name, teacher_id, whitelist_text, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    )
    .bind(&id)
    .bind(&code)
    .bind(&name)
    .bind(&teacher.id)
    .bind(&whitelist)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let cls: ClassRow = sqlx::query_as("SELECT * FROM classes WHERE id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(cls))
}

async fn get_class_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(class_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let cls: ClassRow =
        sqlx::query_as("SELECT * FROM classes WHERE id = $1 AND teacher_id = $2")
            .bind(&class_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Třída nenalezena."))?;

    let users: Vec<UserRow> = sqlx::query_as(
        "SELECT * FROM users WHERE class_id = $1 AND role = 'student' ORDER BY xp DESC, runs_won DESC, created_at ASC",
    )
    .bind(&cls.id)
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let students = build_teacher_student_rows(&state.db, users)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "class": cls,
        "students": students,
    })))
}

async fn update_class(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(class_id): Path<String>,
    Json(req): Json<UpdateClassReq>,
) -> Result<Json<ClassRow>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let existing: ClassRow =
        sqlx::query_as("SELECT * FROM classes WHERE id = $1 AND teacher_id = $2")
            .bind(&class_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Třída nenalezena."))?;

    let new_name = req.name.unwrap_or(existing.name);
    let new_wl = req.whitelist_text.unwrap_or(existing.whitelist_text);
    let new_scenarios_json = match req.enabled_scenarios_json {
        Some(raw) => sanitize_enabled_scenarios_json(&raw)?,
        None => existing.enabled_scenarios_json,
    };

    sqlx::query("UPDATE classes SET name = $1, whitelist_text = $2, enabled_scenarios_json = $3 WHERE id = $4")
        .bind(&new_name)
        .bind(&new_wl)
        .bind(&new_scenarios_json)
        .bind(&class_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let updated: ClassRow = sqlx::query_as("SELECT * FROM classes WHERE id = $1")
        .bind(&class_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(updated))
}

async fn remove_student_from_class(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((class_id, student_id)): Path<(String, String)>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;
    let cls_exists: Option<(String,)> =
        sqlx::query_as("SELECT id FROM classes WHERE id = $1 AND teacher_id = $2")
            .bind(&class_id)
            .bind(&teacher.id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if cls_exists.is_none() {
        return Err(err_resp(StatusCode::NOT_FOUND, "Třída nenalezena."));
    }

    sqlx::query("UPDATE users SET class_id = NULL WHERE id = $1 AND class_id = $2")
        .bind(&student_id)
        .bind(&class_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn get_teacher_student_runs(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(student_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let teacher = require_teacher(&state.db, &headers).await?;

    let student: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&student_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Žák nenalezen."))?;

    let mut authorized = false;
    if let Some(ref rid) = student.room_id {
        let own: Option<(String,)> =
            sqlx::query_as("SELECT id FROM rooms WHERE id = $1 AND teacher_id = $2")
                .bind(rid)
                .bind(&teacher.id)
                .fetch_optional(&state.db)
                .await
                .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        if own.is_some() {
            authorized = true;
        }
    }
    if !authorized {
        if let Some(ref cid) = student.class_id {
            let own: Option<(String,)> =
                sqlx::query_as("SELECT id FROM classes WHERE id = $1 AND teacher_id = $2")
                    .bind(cid)
                    .bind(&teacher.id)
                    .fetch_optional(&state.db)
                    .await
                    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            if own.is_some() {
                authorized = true;
            }
        }
    }
    if !authorized {
        return Err(err_resp(
            StatusCode::FORBIDDEN,
            "Nemáte oprávnění zobrazit rozbory tohoto žáka.",
        ));
    }

    let runs: Vec<RunRow> = sqlx::query_as(
        "SELECT * FROM runs WHERE user_id = $1 AND status != 'active' ORDER BY finished_at DESC, created_at DESC",
    )
    .bind(&student.id)
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut run_dtos = Vec::with_capacity(runs.len());
    for r in runs {
        let ctx = serde_json::from_str::<RunContext>(&r.context_json).ok();
        let analysis = serde_json::from_str::<serde_json::Value>(&r.analysis_json).ok();
        let msg_rows: Vec<MessageRowDb> =
            sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
                .bind(&r.id)
                .fetch_all(&state.db)
                .await
                .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        let messages: Vec<MessageDto> = msg_rows.into_iter().map(MessageDto::from).collect();

        let extract_list = |key: &str| -> Vec<String> {
            analysis
                .as_ref()
                .and_then(|a| a.get(key))
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|x| x.as_str().map(|s| s.to_string()))
                        .collect()
                })
                .unwrap_or_default()
        };

        run_dtos.push(serde_json::json!({
            "run_id": r.id,
            "scenario_id": r.scenario_id,
            "title": ctx.as_ref().map(|c| c.title.as_str()).unwrap_or(r.scenario_id.as_str()),
            "platform": ctx.as_ref().map(|c| c.platform.as_str()).unwrap_or("facebazar"),
            "platform_display": ctx.as_ref().map(|c| c.platform_display.as_str()).unwrap_or("Platforma"),
            "contact_name": ctx.as_ref().map(|c| c.contact_name.as_str()).unwrap_or("Kontakt"),
            "status": r.status,
            "is_scam": r.is_scam != 0,
            "player_verdict": r.player_verdict,
            "player_reasoning": r.player_reasoning.unwrap_or_default(),
            "reasoning_score": r.reasoning_score,
            "ai_feedback": r.ai_feedback,
            "hints_used": r.hints_used,
            "xp_earned": r.xp_earned,
            "turns": r.turns,
            "summary": r.summary,
            "spotted_points": extract_list("spotted_points"),
            "wrong_points": extract_list("wrong_points"),
            "missed_points": extract_list("missed_points"),
            "created_at": r.created_at,
            "finished_at": r.finished_at,
            "messages": messages,
        }));
    }

    let student_rows = build_teacher_student_rows(&state.db, vec![student])
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let student_dto = student_rows
        .into_iter()
        .next()
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Žák nenalezen."))?;

    Ok(Json(serde_json::json!({
        "student": student_dto,
        "runs": run_dtos,
    })))
}

// ---- Path, Lessons, Runs ----

async fn get_path(
    State(state): State<AppState>,
    Query(query): Query<UserQuery>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let mut completed_lessons = HashMap::<String, i64>::new();
    let mut completed_scenarios = HashMap::<String, (bool, i64)>::new();
    let mut enabled_filter: Option<HashSet<String>> = None;
    let mut room_state: Option<RoomSessionStateDto> = None;

    if let Some(uid) = query.user_id {
        let l_rows: Vec<(String, i64)> = sqlx::query_as(
            "SELECT lesson_id, score FROM lesson_completions WHERE user_id = $1",
        )
        .bind(&uid)
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        for (lid, sc) in l_rows {
            completed_lessons.insert(lid, sc);
        }

        let r_rows: Vec<(String, String, i64)> = sqlx::query_as(
            "SELECT scenario_id, status, score FROM runs WHERE user_id = $1 AND status != 'active'",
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

        let scope: Option<(Option<String>, Option<String>)> =
            sqlx::query_as("SELECT room_id, class_id FROM users WHERE id = $1")
                .bind(&uid)
                .fetch_optional(&state.db)
                .await
                .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        if let Some((room_id_opt, class_id_opt)) = scope {
            let raw_filter: Option<String> = if let Some(rid) = room_id_opt {
                let room_opt: Option<RoomRow> = sqlx::query_as("SELECT * FROM rooms WHERE id = $1")
                    .bind(&rid)
                    .fetch_optional(&state.db)
                    .await
                    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
                if let Some(room) = room_opt {
                    let filter_val = room.enabled_scenarios_json.clone();
                    room_state = Some(
                        build_room_session_state_dto(&state.db, &room)
                            .await
                            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?,
                    );
                    Some(filter_val)
                } else {
                    None
                }
            } else if let Some(cid) = class_id_opt {
                let row_opt: Option<(String,)> =
                    sqlx::query_as("SELECT enabled_scenarios_json FROM classes WHERE id = $1")
                        .bind(&cid)
                        .fetch_optional(&state.db)
                        .await
                        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
                row_opt.map(|r| r.0)
            } else {
                None
            };

            if let Some(json_str) = raw_filter {
                let trimmed = json_str.trim();
                if !trimmed.is_empty() {
                    if let Ok(ids) = serde_json::from_str::<Vec<String>>(trimmed) {
                        let set: HashSet<String> = ids
                            .into_iter()
                            .map(|s| s.trim().to_string())
                            .filter(|s| !s.is_empty())
                            .collect();
                        if !set.is_empty() {
                            enabled_filter = Some(set);
                        }
                    }
                }
            }
        }
    }

    let cms_units: Vec<cms::CmsUnitRow> =
        sqlx::query_as("SELECT * FROM cms_units ORDER BY number ASC")
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let cms_scenarios: Vec<cms::CmsScenarioRow> =
        sqlx::query_as("SELECT * FROM cms_scenarios WHERE enabled = 1 ORDER BY sort_order ASC, title ASC")
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut prev_done = true;
    let mut units = Vec::with_capacity(cms_units.len());

    for unit in cms_units {
        let mut nodes = Vec::new();

        // Attach built-in courses to matching units
        for lesson in LESSONS {
            let belongs = match lesson.id {
                "lesson-4-spoofing" => {
                    unit.id == "unit-3"
                        && enabled_filter
                            .as_ref()
                            .map(|f| f.contains("banka_policie"))
                            .unwrap_or(true)
                }
                "lesson-3-reverse-search" => {
                    unit.id == "unit-1"
                        && enabled_filter
                            .as_ref()
                            .map(|f| f.contains("facebazar") || f.contains("vintex"))
                            .unwrap_or(true)
                }
                _ => unit.id == "unit-1",
            };
            if !belongs {
                continue;
            }
            let best = completed_lessons.get(lesson.id).copied();
            let completed = best.is_some();
            let unlocked = prev_done || completed;
            nodes.push(PathNodeDto {
                id: lesson.id.to_string(),
                kind: "lesson".to_string(),
                title: lesson.title.to_string(),
                subtitle: lesson.subtitle.to_string(),
                icon: lesson.icon.to_string(),
                platform: None,
                platform_display: None,
                difficulty: Some("Kurz".to_string()),
                xp_reward: lesson.xp_reward,
                completed,
                unlocked,
                best_score: best,
                lesson: Some(lesson),
            });
            prev_done = completed;
        }

        for sc in cms_scenarios.iter().filter(|s| s.unit_id == unit.id) {
            if let Some(ref filter) = enabled_filter {
                if !filter.contains(&sc.id) {
                    continue;
                }
            }
            let prog = completed_scenarios.get(&sc.id);
            let completed = prog.map(|p| p.0).unwrap_or(false);
            let unlocked = prev_done || completed;
            let icon = match sc.platform.as_str() {
                "facebazar" => "shopping",
                "vintex" => "shirt",
                "diecord" => "gamepad",
                "instakram" => "camera",
                "stream" => "sparkles",
                "banka" => "shield",
                _ => "message",
            };
            nodes.push(PathNodeDto {
                id: sc.id.clone(),
                kind: "scenario".to_string(),
                title: sc.title.clone(),
                subtitle: sc.subtitle.clone(),
                icon: icon.to_string(),
                platform: Some(sc.platform.clone()),
                platform_display: Some(sc.platform_display.clone()),
                difficulty: Some(sc.difficulty.clone()),
                xp_reward: sc.base_xp,
                completed,
                unlocked,
                best_score: prog.map(|p| p.1),
                lesson: None,
            });
            prev_done = completed;
        }

        if !nodes.is_empty() {
            units.push(PathUnitDto {
                id: unit.id,
                number: unit.number as u32,
                title: unit.title,
                subtitle: unit.subtitle,
                theme: unit.theme,
                nodes,
            });
        }
    }

    Ok(Json(serde_json::json!({
        "units": units,
        "room_state": room_state,
    })))
}

async fn complete_lesson(
    State(state): State<AppState>,
    Path(lesson_id): Path<String>,
    Json(req): Json<CompleteLessonReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let lesson = find_lesson(&lesson_id)
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Lekce nenalezena."))?;

    let user_before: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(&req.user_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."))?;

    check_student_room_gate(&state.db, user_before.room_id.as_deref()).await?;

    let already: Option<(i64,)> = sqlx::query_as(
        "SELECT score FROM lesson_completions WHERE user_id = $1 AND lesson_id = $2",
    )
    .bind(&req.user_id)
    .bind(&lesson_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let score = req.score.unwrap_or(100).clamp(0, 100);
    let xp_earned = match already {
        None => ((lesson.xp_reward as f64) * (score as f64 / 100.0)).round() as i64,
        Some((prev_score,)) => {
            if score > prev_score.clamp(0, 100) {
                let prev_xp = ((lesson.xp_reward as f64) * (prev_score.clamp(0, 100) as f64 / 100.0)).round() as i64;
                let next_xp = ((lesson.xp_reward as f64) * (score as f64 / 100.0)).round() as i64;
                (next_xp - prev_xp).max(0)
            } else if score >= 100 {
                10
            } else {
                0
            }
        }
    };
    let now = Utc::now().to_rfc3339();

    if already.is_some() {
        sqlx::query("UPDATE lesson_completions SET score = $1 WHERE user_id = $2 AND lesson_id = $3 AND score < $1")
            .bind(score)
            .bind(&req.user_id)
            .bind(&lesson_id)
            .execute(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        sqlx::query(
            "INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at) VALUES ($1, $2, $3, $4)",
        )
        .bind(&req.user_id)
        .bind(&lesson_id)
        .bind(score)
        .bind(&now)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    let new_xp = user_before.xp + xp_earned;
    let new_level = calculate_level(new_xp);
    let leveled_up = new_level > user_before.level;

    sqlx::query("UPDATE users SET xp = $1, level = $2 WHERE id = $3")
        .bind(new_xp)
        .bind(new_level)
        .bind(&req.user_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let user_after: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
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
        "user": profile,
    })))
}

async fn start_run(
    State(state): State<AppState>,
    Json(req): Json<StartRunReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let user_row: Option<(String, String, Option<String>)> =
        sqlx::query_as("SELECT id, username, room_id FROM users WHERE id = $1")
            .bind(&req.user_id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let Some((_, player_name, room_id_opt)) = user_row else {
        return Err(err_resp(StatusCode::NOT_FOUND, "Uživatel nenalezen."));
    };

    check_student_room_gate(&state.db, room_id_opt.as_deref()).await?;

    let rand_uuid = Uuid::new_v4();
    let bytes = rand_uuid.as_bytes();
    let (ctx, is_scam) =
        cms::build_cms_run_context(&state.db, &req.scenario_id, req.force_mode.as_deref(), bytes)
            .await
            .map_err(|msg| err_resp(StatusCode::NOT_FOUND, msg))?;

    let context_json = serde_json::to_string(&ctx)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let run_id = Uuid::new_v4().to_string();
    let msg_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO runs (id, user_id, scenario_id, is_scam, status, context_json, created_at) VALUES ($1, $2, $3, $4, 'active', $5, $6)",
    )
    .bind(&run_id)
    .bind(&req.user_id)
    .bind(&ctx.scenario_id)
    .bind(if is_scam { 1_i64 } else { 0_i64 })
    .bind(&context_json)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let opening = ai::generate_opening_reply(&state.http, &state.ai, &ctx, is_scam, &player_name).await;

    sqlx::query(
        "INSERT INTO messages (id, seq, run_id, role, content, tactic, danger_note, created_at) VALUES ($1, 1, $2, 'assistant', $3, $4, $5, $6)",
    )
    .bind(&msg_id)
    .bind(&run_id)
    .bind(&opening.reply)
    .bind(&opening.tactic)
    .bind(&opening.danger_note)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    let side_contacts_public: Vec<SideContactPublic> = ctx
        .side_contacts
        .iter()
        .map(|sc| SideContactPublic {
            id: sc.id.clone(),
            name: sc.name.clone(),
            role_label: sc.role_label.clone(),
            avatar: sc.avatar.clone(),
            status: sc.status.clone(),
            quick_replies: sc.quick_replies.clone(),
        })
        .collect();
    let initial_quick_replies = opening.quick_replies;

    Ok(Json(serde_json::json!({
        "run_id": run_id,
        "scenario_id": ctx.scenario_id,
        "platform": ctx.platform,
        "platform_display": ctx.platform_display,
        "title": ctx.title,
        "base_xp": ctx.base_xp,
        "contact_name": ctx.contact_name,
        "contact_status": ctx.contact_status,
        "contact_avatar": ctx.contact_avatar,
        "profile": ctx.profile,
        "briefing": ctx.briefing,
        "listing": ctx.listing,
        "custom_clues": ctx.custom_clues,
        "side_contacts": side_contacts_public,
        "quick_replies": initial_quick_replies,
        "messages": messages,
    })))
}

fn build_ai_transcript(messages: &[MessageDto], ctx: &RunContext) -> Vec<(String, String)> {
    messages
        .iter()
        .map(|m| {
            let role = match m.contact_id.as_deref() {
                Some(cid) => {
                    let cname = ctx
                        .side_contacts
                        .iter()
                        .find(|c| c.id == cid)
                        .map(|c| c.name.as_str())
                        .unwrap_or(cid);
                    if m.role == "user" {
                        format!("side_user:{}", cname)
                    } else {
                        format!("side_assistant:{}", cname)
                    }
                }
                None => m.role.clone(),
            };
            (role, m.content.clone())
        })
        .collect()
}

async fn request_hint(
    State(state): State<AppState>,
    Path(run_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let run: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = $1")
        .bind(&run_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Run nenalezen."))?;

    if run.status != "active" {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Tento scénář už skončil."));
    }
    if run.hints_used >= 3 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "V této misi už jsi vyčerpal(a) maximum 3 nápověd."));
    }

    let ctx: RunContext = serde_json::from_str(&run.context_json)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_scam = run.is_scam == 1;

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let msg_dtos: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();
    let transcript = build_ai_transcript(&msg_dtos, &ctx);

    let hint = ai::generate_hint(&state.http, &state.ai, &ctx, is_scam, &transcript).await;
    let new_hints_used = run.hints_used + 1;

    sqlx::query("UPDATE runs SET hints_used = $1 WHERE id = $2")
        .bind(new_hints_used)
        .bind(&run_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "hint": hint,
        "hints_used": new_hints_used,
        "xp_penalty": new_hints_used * 25,
    })))
}

async fn send_message(
    State(state): State<AppState>,
    Path(run_id): Path<String>,
    Json(req): Json<SendMessageReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    let content = req.content.trim().to_string();
    if content.is_empty() || content.len() > 600 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Zpráva musí mít 1 až 600 znaků."));
    }

    let run: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = $1")
        .bind(&run_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Run nenalezen."))?;

    if run.status != "active" {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Tento scénář už skončil."));
    }

    let ctx: RunContext = serde_json::from_str(&run.context_json)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_scam = run.is_scam == 1;
    let item = ctx.item_id.as_deref().and_then(find_item);

    let count_row: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM messages WHERE run_id = $1")
        .bind(&run_id)
        .fetch_one(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let next_seq = count_row.0 + 1;

    let active_contact_id = req
        .contact_id
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    if let Some(ref cid) = active_contact_id {
        if !ctx.side_contacts.iter().any(|c| &c.id == cid) {
            return Err(err_resp(StatusCode::BAD_REQUEST, "Neznámý vedlejší kontakt."));
        }
    }

    let now = Utc::now().to_rfc3339();
    sqlx::query(
        "INSERT INTO messages (id, seq, run_id, role, content, contact_id, created_at) VALUES ($1, $2, $3, 'user', $4, $5, $6)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(next_seq)
    .bind(&run_id)
    .bind(&content)
    .bind(&active_contact_id)
    .bind(&now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let history_rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let main_history: Vec<ChatTurn> = history_rows
        .iter()
        .filter(|m| m.contact_id.is_none())
        .map(|m| ChatTurn {
            role: m.role.clone(),
            content: m.content.clone(),
        })
        .collect();

    if let Some(ref cid) = active_contact_id {
        let contact = ctx
            .side_contacts
            .iter()
            .find(|c| &c.id == cid)
            .ok_or_else(|| err_resp(StatusCode::BAD_REQUEST, "Neznámý vedlejší kontakt."))?;

        let side_history: Vec<ChatTurn> = history_rows
            .iter()
            .filter(|m| m.contact_id.as_deref() == Some(cid.as_str()))
            .map(|m| ChatTurn {
                role: m.role.clone(),
                content: m.content.clone(),
            })
            .collect();

        let side_reply = ai::generate_side_contact_reply(
            &state.http,
            &state.ai,
            &ctx,
            contact,
            is_scam,
            &side_history,
            &main_history,
            &content,
        )
        .await;

        let reply_now = Utc::now().to_rfc3339();
        sqlx::query(
            "INSERT INTO messages (id, seq, run_id, role, content, tactic, danger_note, contact_id, created_at) VALUES ($1, $2, $3, 'assistant', $4, $5, $6, $7, $8)",
        )
        .bind(Uuid::new_v4().to_string())
        .bind(next_seq + 1)
        .bind(&run_id)
        .bind(&side_reply)
        .bind("Ověření u vedlejšího kontaktu")
        .bind(format!("Ověření informace přes kontakt: {}", contact.name))
        .bind(Some(cid.clone()))
        .bind(&reply_now)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        let rows: Vec<MessageRowDb> =
            sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
                .bind(&run_id)
                .fetch_all(&state.db)
                .await
                .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

        return Ok(Json(serde_json::json!({
            "auto_finished": false,
            "used_fallback": false,
            "messages": messages,
            "quick_replies": Vec::<String>::new(),
        })));
    }

    let player_name: String = sqlx::query_as::<_, (String,)>("SELECT username FROM users WHERE id = $1")
        .bind(&run.user_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .map(|r| r.0)
        .unwrap_or_else(|| "Hráč".to_string());

    let already_sent_photo = history_rows
        .iter()
        .any(|m| m.contact_id.is_none() && m.image_json.is_some());

    let ai_reply = ai::generate_reply(
        &state.http,
        &state.ai,
        &ctx,
        is_scam,
        item,
        &player_name,
        &main_history,
        &content,
        already_sent_photo,
    )
    .await;

    let image_json = ai_reply
        .photo
        .as_ref()
        .and_then(|p| serde_json::to_string(p).ok());

    let reply_now = Utc::now().to_rfc3339();
    sqlx::query(
        "INSERT INTO messages (id, seq, run_id, role, content, tactic, danger_note, image_json, created_at) VALUES ($1, $2, $3, 'assistant', $4, $5, $6, $7, $8)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(next_seq + 1)
    .bind(&run_id)
    .bind(&ai_reply.reply)
    .bind(&ai_reply.tactic)
    .bind(&ai_reply.danger_note)
    .bind(&image_json)
    .bind(&reply_now)
    .execute(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    sqlx::query("UPDATE runs SET turns = turns + 1 WHERE id = $1")
        .bind(&run_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if ai_reply.end_conversation {
        let reason = if ai_reply.end_reason.is_empty() {
            "Protistrana ukončila konverzaci kvůli nevhodnému chování nebo trollení.".to_string()
        } else {
            ai_reply.end_reason.clone()
        };
        let finish_payload = finalize_run_internal(
            &state,
            &run_id,
            &run.user_id,
            &ctx,
            is_scam,
            "terminated",
            "",
            Some(reason),
        )
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        return Ok(Json(serde_json::json!({
            "auto_finished": true,
            "used_fallback": ai_reply.used_fallback,
            "result": finish_payload,
        })));
    }

    if ai_reply.player_fell_for_it {
        let finish_payload = finalize_run_internal(
            &state,
            &run_id,
            &run.user_id,
            &ctx,
            is_scam,
            "fell",
            "",
            Some(ai_reply.fell_reason.clone()),
        )
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

        return Ok(Json(serde_json::json!({
            "auto_finished": true,
            "used_fallback": ai_reply.used_fallback,
            "result": finish_payload,
        })));
    }

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
            .bind(&run_id)
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    Ok(Json(serde_json::json!({
        "auto_finished": false,
        "used_fallback": ai_reply.used_fallback,
        "messages": messages,
        "quick_replies": ai_reply.quick_replies,
    })))
}

async fn finish_run(
    State(state): State<AppState>,
    Path(run_id): Path<String>,
    Json(req): Json<FinishRunReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    if req.verdict != "scam" && req.verdict != "safe" {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Neplatný verdikt. Použij 'scam' nebo 'safe'."));
    }
    let reasoning = req.reasoning.trim().to_string();
    if reasoning.len() < 8 {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Napiš prosím alespoň krátké vysvětlení (min. 8 znaků), proč si to myslíš.",
        ));
    }

    let run: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = $1")
        .bind(&run_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Run nenalezen."))?;

    if run.status != "active" {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Tento scénář už byl vyhodnocen."));
    }

    let ctx: RunContext = serde_json::from_str(&run.context_json)
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let is_scam = run.is_scam == 1;

    let payload = finalize_run_internal(
        &state,
        &run_id,
        &run.user_id,
        &ctx,
        is_scam,
        &req.verdict,
        &reasoning,
        None,
    )
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(payload))
}

#[allow(clippy::too_many_arguments)]
async fn finalize_run_internal(
    state: &AppState,
    run_id: &str,
    user_id: &str,
    ctx: &RunContext,
    is_scam: bool,
    verdict: &str, // "scam" | "safe" | "fell" | "terminated"
    reasoning: &str,
    override_reason: Option<String>,
) -> Result<serde_json::Value, sqlx::Error> {
    let run_row: RunRow = sqlx::query_as("SELECT * FROM runs WHERE id = $1")
        .bind(run_id)
        .fetch_one(&state.db)
        .await?;
    let hint_penalty = run_row.hints_used * 25;

    let rows: Vec<MessageRowDb> =
        sqlx::query_as("SELECT * FROM messages WHERE run_id = $1 ORDER BY seq ASC")
            .bind(run_id)
            .fetch_all(&state.db)
            .await?;
    let messages: Vec<MessageDto> = rows.into_iter().map(MessageDto::from).collect();

    let user_turns = messages.iter().filter(|m| m.role == "user").count() as i64;
    let tactics: Vec<String> = messages
        .iter()
        .filter(|m| m.role == "assistant")
        .filter_map(|m| m.tactic.clone())
        .collect();

    let transcript = build_ai_transcript(&messages, ctx);

    let (status, won, score, xp_earned, summary, reasoning_score, ai_feedback, eval_learning_tip, spotted_points, wrong_points, missed_points) =
        match verdict {
            "terminated" => (
                "terminated",
                false,
                0_i64,
                0_i64,
                override_reason.unwrap_or_else(|| "Konverzace byla ukončena kvůli nevhodnému chování.".to_string()),
                0_i64,
                "AI postava ukončila chat kvůli urážkám nebo trollení. Příště zkus komunikovat slušně a hledat důkazy.".to_string(),
                None,
                vec![],
                vec!["Nevhodné chování nebo urážky v konverzaci.".to_string()],
                vec!["Nedokončil(a) jsi vyšetřování.".to_string()],
            ),
            "fell" => (
                "lost",
                false,
                0_i64,
                0_i64,
                override_reason.unwrap_or_else(|| "Během chatu jsi sdílel(a) citlivé údaje podvodníkovi.".to_string()),
                0_i64,
                "Pozor! Nikdy neposílej heslo, SMS kód, svůj e-mail pro falešnou platbu, údaje z karty ani zálohu předem.".to_string(),
                None,
                vec![],
                vec!["Odevzdal(a) jsi citlivé údaje nebo peníze v chatu (0 XP).".to_string()],
                vec![],
            ),
            _ => {
                let eval = ai::evaluate_reasoning(
                    &state.http,
                    &state.ai,
                    ctx,
                    is_scam,
                    &transcript,
                    verdict,
                    reasoning,
                )
                .await;

                let verdict_ok = (verdict == "scam" && is_scam) || (verdict == "safe" && !is_scam);
                if verdict_ok {
                    let pct = eval.reasoning_score.clamp(0, 100);
                    let scaled = ((ctx.base_xp as f64) * (pct as f64 / 100.0)).round() as i64;
                    let xp = (scaled - hint_penalty).max(0);
                    (
                        "won",
                        true,
                        pct,
                        xp,
                        "Skvělá práce! Správný verdikt - XP se spočítaly přesně podle kvality tvého zdůvodnění.".to_string(),
                        pct,
                        eval.ai_feedback,
                        Some(eval.learning_tip),
                        eval.spotted_points,
                        eval.wrong_points,
                        eval.missed_points,
                    )
                } else {
                    (
                        "lost",
                        false,
                        0_i64,
                        0_i64,
                        if verdict == "safe" {
                            "Auvajs! Označil(a) jsi podvodníka jako bezpečného, za špatný verdikt získáváš 0 XP."
                        } else {
                            "Planý poplach! Tentokrát to byl poctivý člověk (legit), za špatný verdikt získáváš 0 XP."
                        }
                        .to_string(),
                        eval.reasoning_score.min(25),
                        eval.ai_feedback,
                        Some(eval.learning_tip),
                        eval.spotted_points,
                        eval.wrong_points,
                        eval.missed_points,
                    )
                }
            }
        };

    let now = Utc::now().to_rfc3339();
    let tactics_json = serde_json::to_string(&tactics).unwrap_or_else(|_| "[]".to_string());
    let analysis_json = serde_json::json!({
        "spotted_points": &spotted_points,
        "wrong_points": &wrong_points,
        "missed_points": &missed_points,
    })
    .to_string();

    sqlx::query(
        r#"
        UPDATE runs
        SET status = $1, player_verdict = $2, player_reasoning = $3, reasoning_score = $4, ai_feedback = $5,
            score = $6, xp_earned = $7, turns = $8, tactics_json = $9, analysis_json = $10, summary = $11, finished_at = $12
        WHERE id = $13
        "#,
    )
    .bind(status)
    .bind(verdict)
    .bind(reasoning)
    .bind(reasoning_score)
    .bind(&ai_feedback)
    .bind(score)
    .bind(xp_earned)
    .bind(user_turns)
    .bind(&tactics_json)
    .bind(&analysis_json)
    .bind(&summary)
    .bind(&now)
    .bind(run_id)
    .execute(&state.db)
    .await?;

    let user_before: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_one(&state.db)
        .await?;

    let new_xp = user_before.xp + xp_earned;
    let new_level = calculate_level(new_xp);
    let leveled_up = new_level > user_before.level;
    let new_streak = if won { user_before.streak + 1 } else { 0 };
    let new_best_streak = user_before.best_streak.max(new_streak);
    let new_runs_won = if won { user_before.runs_won + 1 } else { user_before.runs_won };
    let new_runs_total = user_before.runs_total + 1;

    sqlx::query(
        r#"
        UPDATE users
        SET xp = $1, level = $2, streak = $3, best_streak = $4, runs_won = $5, runs_total = $6
        WHERE id = $7
        "#,
    )
    .bind(new_xp)
    .bind(new_level)
    .bind(new_streak)
    .bind(new_best_streak)
    .bind(new_runs_won)
    .bind(new_runs_total)
    .bind(user_id)
    .execute(&state.db)
    .await?;

    let user_after: UserRow = sqlx::query_as("SELECT * FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_one(&state.db)
        .await?;
    let profile = build_user_profile(&state.db, user_after).await?;

    let learning_tip = eval_learning_tip
        .filter(|t| !t.trim().is_empty())
        .unwrap_or_else(|| ai::build_contextual_learning_tip(ctx, is_scam, &transcript));
    let key_red_flags = ai::filter_unseen_red_flags(
        if is_scam {
            &ctx.red_flags_scam
        } else {
            &ctx.safe_signs_legit
        },
        &transcript,
    );

    Ok(serde_json::json!({
        "run_id": run_id,
        "status": status,
        "won": won,
        "verdict": verdict,
        "is_scam": is_scam,
        "score": score,
        "xp_earned": xp_earned,
        "max_xp": ctx.base_xp,
        "hints_used": run_row.hints_used,
        "leveled_up": leveled_up,
        "new_level": new_level,
        "reasoning_score": reasoning_score,
        "ai_feedback": ai_feedback,
        "spotted_points": spotted_points,
        "wrong_points": wrong_points,
        "missed_points": missed_points,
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
        .expect("Failed to initialize database");
    cms::seed_cms_defaults(&pool)
        .await
        .expect("Failed to seed CMS defaults");

    let ai_config = AiConfig::from_env();
    tracing::info!(
        "DB ready, AI config: provider={}, model={}",
        ai_config.provider,
        ai_config.model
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
        .route("/api/auth/register", post(register_user))
        .route("/api/auth/login", post(login_user))
        .route("/api/auth/guest", post(login_guest))
        .route("/api/auth/me", get(get_me))
        .route("/api/auth/profile", post(update_profile))
        .route("/api/auth/upgrade-guest", post(upgrade_guest))
        .route("/api/rooms/quick", post(create_quick_room))
        .route("/api/rooms/join", post(join_room))
        .route("/api/classes/join", post(join_class))
        .route("/api/users/:id", get(get_user))
        .route("/api/leaderboard", get(get_leaderboard))
        .route("/api/teacher/overview", get(teacher_overview))
        .route("/api/teacher/rooms", post(create_room))
        .route("/api/teacher/rooms/:id", get(get_room_detail).patch(update_room).delete(delete_room))
        .route("/api/teacher/rooms/:id/control", post(control_room))
        .route("/api/teacher/classes", post(create_class))
        .route("/api/teacher/classes/:id", get(get_class_detail).patch(update_class))
        .route("/api/teacher/classes/:id/students/:student_id", delete(remove_student_from_class))
        .route("/api/teacher/students/:student_id/runs", get(get_teacher_student_runs))
        .route("/api/path", get(get_path))
        .route("/api/lessons/:id/complete", post(complete_lesson))
        .route("/api/runs/start", post(start_run))
        .route("/api/runs/:id/message", post(send_message))
        .route("/api/runs/:id/hint", post(request_hint))
        .route("/api/runs/:id/finish", post(finish_run))
        .route("/api/themes", get(cms::get_themes))
        .route("/api/decorations", get(cms::get_decorations))
        .route("/api/media/:id", get(cms::get_media))
        .route("/api/admin/verify", get(cms::admin_verify))
        .route("/api/admin/state", get(cms::admin_get_state))
        .route("/api/admin/units", post(cms::admin_upsert_unit))
        .route("/api/admin/units/:id", delete(cms::admin_delete_unit))
        .route("/api/admin/themes", post(cms::admin_upsert_theme))
        .route("/api/admin/themes/:id", delete(cms::admin_delete_theme))
        .route("/api/admin/items", post(cms::admin_upsert_item))
        .route("/api/admin/items/:id", delete(cms::admin_delete_item))
        .route("/api/admin/scenarios", post(cms::admin_upsert_scenario))
        .route("/api/admin/scenarios/:id", delete(cms::admin_delete_scenario))
        .route("/api/admin/decorations", post(cms::admin_upsert_decoration))
        .route("/api/admin/decorations/:id", delete(cms::admin_delete_decoration))
        .route("/api/admin/media", post(cms::admin_upload_media))
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("Backend running on http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind port");
    axum::serve(listener, app).await.expect("Server error");
}
