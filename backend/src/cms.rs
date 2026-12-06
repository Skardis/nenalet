use axum::{
    body::Body,
    extract::{Path, State},
    http::{header, HeaderMap, StatusCode},
    response::Response,
    Json,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::{AnyPool, FromRow};
use uuid::Uuid;

use crate::items::{PhotoAttachment, FACEBAZAR_ITEMS};
use crate::scenarios::{build_run_context, find_scenario, ListingCard, ProfileCard, RunContext, SideContactSpec, SCENARIOS};
use crate::{err_resp, ApiError, AppState};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CmsUnitRow {
    pub id: String,
    pub number: i64,
    pub title: String,
    pub subtitle: String,
    pub theme: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CmsThemeRow {
    pub id: String,
    pub name: String,
    pub tagline: String,
    pub layout_style: String,
    pub frame_border: String,
    pub header_bg: String,
    pub chat_bg: String,
    pub bubble_other: String,
    pub bubble_user: String,
    pub accent_color: String,
    pub badge_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CmsItemRow {
    pub id: String,
    pub name: String,
    pub legit_price: String,
    pub scam_price: String,
    pub condition: String,
    pub description: String,
    pub city: String,
    pub emoji_icon: String,
    pub legit_photo_url: String,
    pub scam_photo_url: String,
    pub proof_photo_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CmsScenarioRow {
    pub id: String,
    pub unit_id: String,
    pub sort_order: i64,
    pub title: String,
    pub subtitle: String,
    pub platform: String,
    pub platform_display: String,
    pub difficulty: String,
    pub base_xp: i64,
    pub scam_chance_pct: i64,
    pub uses_items: i64,
    pub contact_name_scam: String,
    pub contact_name_legit: String,
    pub opening_scam: String,
    pub opening_legit: String,
    pub scam_prompt: String,
    pub legit_prompt: String,
    pub learning_tip_scam: String,
    pub learning_tip_legit: String,
    pub red_flags_json: String,
    pub safe_signs_json: String,
    pub clues_json: String,
    pub side_contacts_json: String,
    pub is_custom: i64,
    pub enabled: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CmsDecorationRow {
    pub id: String,
    pub unit_id: String,
    pub title: String,
    pub side: String,
    pub top_pct: i64,
    pub size_px: i64,
    pub scene_kind: String,
    pub preset_id: String,
    pub custom_url: String,
    pub caption: String,
    pub enabled: i64,
}

#[derive(Debug, Deserialize)]
pub struct UploadMediaReq {
    pub content_type: String,
    pub data_base64: String,
}

fn require_admin(headers: &HeaderMap) -> Result<(), (StatusCode, Json<ApiError>)> {
    let expected =
        std::env::var("ADMIN_SECRET").unwrap_or_else(|_| "nenalet-admin-2026".to_string());
    let provided = headers
        .get("x-admin-secret")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    if provided.trim() == expected.trim() {
        Ok(())
    } else {
        Err(err_resp(StatusCode::UNAUTHORIZED, "Neplatné admin heslo."))
    }
}

fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    let cleaned: String = input.chars().filter(|c| !c.is_whitespace()).collect();
    let table = |c: u8| -> Option<u8> {
        match c {
            b'A'..=b'Z' => Some(c - b'A'),
            b'a'..=b'z' => Some(c - b'a' + 26),
            b'0'..=b'9' => Some(c - b'0' + 52),
            b'+' => Some(62),
            b'/' => Some(63),
            _ => None,
        }
    };
    let bytes = cleaned.as_bytes();
    if bytes.len() % 4 != 0 {
        return Err("Invalid base64 length".to_string());
    }
    let mut out = Vec::with_capacity((bytes.len() / 4) * 3);
    for chunk in bytes.chunks_exact(4) {
        let pad1 = chunk[2] == b'=';
        let pad2 = chunk[3] == b'=';
        let a = table(chunk[0]).ok_or("Invalid base64 char")?;
        let b = table(chunk[1]).ok_or("Invalid base64 char")?;
        let c = if pad1 { 0 } else { table(chunk[2]).ok_or("Invalid base64 char")? };
        let d = if pad2 { 0 } else { table(chunk[3]).ok_or("Invalid base64 char")? };
        out.push((a << 2) | (b >> 4));
        if !pad1 {
            out.push((b << 4) | (c >> 2));
        }
        if !pad2 {
            out.push((c << 6) | d);
        }
    }
    Ok(out)
}

pub async fn seed_cms_defaults(pool: &AnyPool) -> Result<(), sqlx::Error> {
    // 1. Units
    let default_units = [
        (
            "unit-1",
            1_i64,
            "Sekce 1: Základy, Reverse Search & Bazar",
            "Nauč se techniky manipulace, vyhledávání fotek v Google Lens a zvládni FaceBazar",
            "indigo",
        ),
        (
            "unit-2",
            2_i64,
            "Sekce 2: Platformy v praxi",
            "Každý chat může být legit i podvod - svůj verdikt musíš obhájit před AI soudcem!",
            "emerald",
        ),
        (
            "unit-3",
            3_i64,
            "Sekce 3: Spoofing, Banka & Policie",
            "Nauč se odhalit podvržená čísla banky či policie a ověřit si zprávy u druhého kontaktu",
            "indigo",
        ),
    ];
    for (id, num, title, sub, theme) in default_units {
        let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_units WHERE id = $1")
            .bind(id)
            .fetch_optional(pool)
            .await?;
        if exists.is_none() {
            sqlx::query(
                "INSERT INTO cms_units (id, number, title, subtitle, theme) VALUES ($1, $2, $3, $4, $5)",
            )
            .bind(id)
            .bind(num)
            .bind(title)
            .bind(sub)
            .bind(theme)
            .execute(pool)
            .await?;
        }
    }

    // 2. Built-in themes
    let default_themes = [
        ("facebazar", "FaceBazar", "Místní inzerce", "marketplace", "#1877F2", "#242526", "#18191a", "#303030", "#0084ff", "#38bdf8", "FB"),
        ("vintex", "Vintex", "Bazárek & oblečení", "marketplace", "#007782", "#132226", "#0c1416", "#1b2c30", "#007782", "#2dd4bf", "VX"),
        ("diecord", "Diecord", "Hráčský chat", "discord", "#5865F2", "#2b2d31", "#313338", "#383a40", "#5865F2", "#818cf8", "DC"),
        ("instakram", "Instakram", "Direct Messages", "messenger", "#ec4899", "#121212", "#09090b", "#262626", "#7c3aed", "#f472b6", "IG"),
        ("stream", "Stream", "Herní obchod", "discord", "#0284c7", "#171a21", "#1b2838", "#2a475e", "#1a9fff", "#38bdf8", "ST"),
        ("whatzapp", "WhatZapp", "Rychlé zprávy", "sms", "#10b981", "#202c33", "#0b141a", "#202c33", "#005c4b", "#34d399", "WZ"),
        ("banka", "Banka / SMS", "Bezpečnostní zprávy", "bank", "#3b82f6", "#0f172a", "#090d1a", "#1e293b", "#2563eb", "#60a5fa", "BK"),
    ];
    for (id, name, tag, layout, border, hdr, bg, b_oth, b_usr, acc, badge) in default_themes {
        let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_themes WHERE id = $1")
            .bind(id)
            .fetch_optional(pool)
            .await?;
        if exists.is_none() {
            sqlx::query(
                "INSERT INTO cms_themes (id, name, tagline, layout_style, frame_border, header_bg, chat_bg, bubble_other, bubble_user, accent_color, badge_text) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
            )
            .bind(id)
            .bind(name)
            .bind(tag)
            .bind(layout)
            .bind(border)
            .bind(hdr)
            .bind(bg)
            .bind(b_oth)
            .bind(b_usr)
            .bind(acc)
            .bind(badge)
            .execute(pool)
            .await?;
        }
    }

    // 3. Built-in market items
    for item in FACEBAZAR_ITEMS {
        let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_items WHERE id = $1")
            .bind(item.id)
            .fetch_optional(pool)
            .await?;
        if exists.is_none() {
            sqlx::query(
                "INSERT INTO cms_items (id, name, legit_price, scam_price, condition, description, city, emoji_icon, legit_photo_url, scam_photo_url, proof_photo_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
            )
            .bind(item.id)
            .bind(item.name)
            .bind(item.legit_price)
            .bind(item.scam_price)
            .bind(item.condition)
            .bind(item.description)
            .bind(item.city)
            .bind(item.emoji_icon)
            .bind(format!("photos/legit/{}", item.photo_slug))
            .bind(format!("photos/web/{}", item.photo_slug))
            .bind(format!("photos/legit-proof/{}", item.photo_slug))
            .execute(pool)
            .await?;
        }
    }

    // 4. Built-in scenarios (seed defaults from existing logic)
    for (idx, meta) in SCENARIOS.iter().enumerate() {
        let exists: Option<(String,)> =
            sqlx::query_as("SELECT id FROM cms_scenarios WHERE id = $1")
                .bind(meta.id)
                .fetch_optional(pool)
                .await?;
        if exists.is_some() {
            // Refresh stale seeded defaults (never touches admin-edited rows that don't match legacy seed patterns)
            let cur: Option<(String, String, String, String)> = sqlx::query_as(
                "SELECT scam_prompt, legit_prompt, side_contacts_json, opening_scam FROM cms_scenarios WHERE id = $1 AND is_custom = 0",
            )
            .bind(meta.id)
            .fetch_optional(pool)
            .await?;
            if let Some((cur_scam, cur_legit, cur_sc, cur_open_scam)) = cur {
                let stale_opening = cur_open_scam.contains("Ahoj zlato, prosím tě, jsi doma nebo ve škole?");
                let stale = cur_scam.contains("udělat screenshot")
                    || cur_scam.contains("přes fotku karty")
                    || (cur_legit.contains("Pokud chce hráč ověřovací fotku s cedulkou") && meta.id == "vintex")
                    || cur_sc.contains("ten Vojta je podvod")
                    || cur_sc.contains("dárkový kódy ani nové číslo nemá")
                    || cur_sc.contains("Pokud se zeptá na")
                    || cur_sc.contains("Chtějí po mně převod na bezpečný účet")
                    || stale_opening;
                if stale {
                    let scam_ctx = build_run_context(meta, true, 0, 0, 0);
                    let legit_ctx = build_run_context(meta, false, 0, 0, 0);
                    let sc_json = serde_json::to_string(&scam_ctx.side_contacts).unwrap_or_else(|_| "[]".to_string());
                    let next_open_scam = if stale_opening {
                        &scam_ctx.opening_message
                    } else {
                        &cur_open_scam
                    };
                    sqlx::query(
                        "UPDATE cms_scenarios SET scam_prompt = $1, legit_prompt = $2, side_contacts_json = $3, opening_scam = $4 WHERE id = $5",
                    )
                    .bind(&scam_ctx.system_prompt)
                    .bind(&legit_ctx.system_prompt)
                    .bind(&sc_json)
                    .bind(next_open_scam)
                    .bind(meta.id)
                    .execute(pool)
                    .await?;
                }
            }
        } else {
            let unit_id = match meta.id {
                "facebazar" => "unit-1",
                "banka_policie" => "unit-3",
                _ => "unit-2",
            };
            let uses_items = if meta.id == "facebazar" || meta.id == "vintex" { 1_i64 } else { 0_i64 };
            let scam_ctx = build_run_context(meta, true, 0, 0, 0);
            let legit_ctx = build_run_context(meta, false, 0, 0, 0);
            let rf_json = serde_json::to_string(&scam_ctx.red_flags_scam).unwrap_or_else(|_| "[]".to_string());
            let sf_json = serde_json::to_string(&legit_ctx.safe_signs_legit).unwrap_or_else(|_| "[]".to_string());
            let sc_json = serde_json::to_string(&scam_ctx.side_contacts).unwrap_or_else(|_| "[]".to_string());

            sqlx::query(
                r#"
                INSERT INTO cms_scenarios (
                    id, unit_id, sort_order, title, subtitle, platform, platform_display,
                    difficulty, base_xp, scam_chance_pct, uses_items,
                    contact_name_scam, contact_name_legit, opening_scam, opening_legit,
                    scam_prompt, legit_prompt, learning_tip_scam, learning_tip_legit,
                    red_flags_json, safe_signs_json, clues_json, side_contacts_json,
                    is_custom, enabled
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,'[]',$22,0,1)
                "#,
            )
            .bind(meta.id)
            .bind(unit_id)
            .bind((idx + 1) as i64)
            .bind(meta.title)
            .bind(meta.subtitle)
            .bind(meta.platform)
            .bind(meta.platform_display)
            .bind(meta.difficulty)
            .bind(meta.base_xp)
            .bind((meta.scam_chance * 100.0).round() as i64)
            .bind(uses_items)
            .bind(&scam_ctx.contact_name)
            .bind(&legit_ctx.contact_name)
            .bind(&scam_ctx.opening_message)
            .bind(&legit_ctx.opening_message)
            .bind(&scam_ctx.system_prompt)
            .bind(&legit_ctx.system_prompt)
            .bind(&scam_ctx.learning_tip_scam)
            .bind(&legit_ctx.learning_tip_legit)
            .bind(&rf_json)
            .bind(&sf_json)
            .bind(&sc_json)
            .execute(pool)
            .await?;
        }
    }

    // 5. Built-in Aiček map animations (seeded once when table is empty so admins can delete/replace them)
    let dec_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM cms_decorations")
        .fetch_one(pool)
        .await?;
    if dec_count.0 == 0 {
        let default_decorations = [
            (
                "dec-u1-ball",
                "unit-1",
                "Aiček si hraje s míčkem",
                "right",
                18_i64,
                185_i64,
                "builtin",
                "ball",
                "Chyť mě, jestli mě doženeš!",
            ),
            (
                "dec-u1-book",
                "unit-1",
                "Aiček čte příručku",
                "left",
                66_i64,
                185_i64,
                "builtin",
                "book",
                "Studuju triky podvodníků",
            ),
            (
                "dec-u2-sleep",
                "unit-2",
                "Aiček spinká",
                "left",
                20_i64,
                185_i64,
                "builtin",
                "sleep",
                "Zzz... hlídám i ve spánku",
            ),
            (
                "dec-u2-detective",
                "unit-2",
                "Detektiv Aiček s lupou",
                "right",
                64_i64,
                185_i64,
                "builtin",
                "detective",
                "Prověřuju každou stopu!",
            ),
            (
                "dec-u3-shield",
                "unit-3",
                "Aiček blokuje spoofing",
                "right",
                34_i64,
                185_i64,
                "builtin",
                "shield",
                "Podvržené číslo neprojde!",
            ),
        ];
        for (id, unit_id, title, side, top_pct, size_px, scene_kind, preset_id, caption) in default_decorations {
            sqlx::query(
                "INSERT INTO cms_decorations (id, unit_id, title, side, top_pct, size_px, scene_kind, preset_id, custom_url, caption, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'',$9,1)",
            )
            .bind(id)
            .bind(unit_id)
            .bind(title)
            .bind(side)
            .bind(top_pct)
            .bind(size_px)
            .bind(scene_kind)
            .bind(preset_id)
            .bind(caption)
            .execute(pool)
            .await?;
        }
    }

    Ok(())
}

pub async fn build_cms_run_context(
    pool: &AnyPool,
    scenario_id: &str,
    force_mode: Option<&str>,
    bytes: &[u8; 16],
) -> Result<(RunContext, bool), String> {
    let row_opt: Option<CmsScenarioRow> =
        sqlx::query_as("SELECT * FROM cms_scenarios WHERE id = $1")
            .bind(scenario_id)
            .fetch_optional(pool)
            .await
            .map_err(|e| e.to_string())?;

    let row = match row_opt {
        Some(r) => r,
        None => {
            let meta = find_scenario(scenario_id)
                .ok_or_else(|| "Scénář neexistuje.".to_string())?;
            let roll = (bytes[0] as f32) / 255.0;
            let is_scam = match force_mode {
                Some("scam") => true,
                Some("legit") => false,
                _ => roll < meta.scam_chance,
            };
            return Ok((build_run_context(meta, is_scam, bytes[1], bytes[2], bytes[3]), is_scam));
        }
    };

    let roll = (bytes[0] as f32) / 255.0;
    let is_scam = match force_mode {
        Some("scam") => true,
        Some("legit") => false,
        _ => roll < (row.scam_chance_pct.clamp(0, 100) as f32 / 100.0),
    };

    let cms_items: Vec<CmsItemRow> = if row.uses_items != 0 {
        sqlx::query_as("SELECT * FROM cms_items ORDER BY id ASC")
            .fetch_all(pool)
            .await
            .unwrap_or_default()
    } else {
        vec![]
    };
    let picked_cms_item = if !cms_items.is_empty() {
        Some(&cms_items[(bytes[1] as usize) % cms_items.len()])
    } else {
        None
    };

    if row.is_custom == 0 {
        if let Some(meta) = find_scenario(scenario_id) {
            let mut ctx = build_run_context(meta, is_scam, bytes[1], bytes[2], bytes[3]);
            ctx.platform = row.platform.clone();
            ctx.platform_display = row.platform_display.clone();
            ctx.base_xp = row.base_xp.max(10);

            let mut scam_prompt_customized = false;
            let mut legit_prompt_customized = false;
            if is_scam && !row.scam_prompt.trim().is_empty() {
                // Keep randomized variant when CMS still has exact default seed, OR use admin's edited prompt!
                let default_scam = build_run_context(meta, true, 0, 0, 0).system_prompt;
                if row.scam_prompt.trim() != default_scam.trim() {
                    ctx.system_prompt = row.scam_prompt.clone();
                    scam_prompt_customized = true;
                }
            } else if !is_scam && !row.legit_prompt.trim().is_empty() {
                let default_legit = build_run_context(meta, false, 0, 0, 0).system_prompt;
                if row.legit_prompt.trim() != default_legit.trim() {
                    ctx.system_prompt = row.legit_prompt.clone();
                    legit_prompt_customized = true;
                }
            }
            if is_scam && scam_prompt_customized && !row.opening_scam.trim().is_empty() {
                let def_open = build_run_context(meta, true, 0, 0, 0).opening_message;
                if row.opening_scam.trim() != def_open.trim() {
                    ctx.opening_message = row.opening_scam.clone();
                }
            } else if !is_scam && legit_prompt_customized && !row.opening_legit.trim().is_empty() {
                let def_open = build_run_context(meta, false, 0, 0, 0).opening_message;
                if row.opening_legit.trim() != def_open.trim() {
                    ctx.opening_message = row.opening_legit.clone();
                }
            }
            if !row.learning_tip_scam.trim().is_empty() {
                ctx.learning_tip_scam = row.learning_tip_scam.clone();
            }
            if !row.learning_tip_legit.trim().is_empty() {
                ctx.learning_tip_legit = row.learning_tip_legit.clone();
            }
            if let Ok(clues) = serde_json::from_str::<Vec<String>>(&row.clues_json) {
                if !clues.is_empty() {
                    ctx.custom_clues = clues;
                }
            }
            if let Ok(sc) = serde_json::from_str::<Vec<SideContactSpec>>(&row.side_contacts_json) {
                // Keep variant-aware side_contacts from scenarios.rs unless admin customized them
                if !sc.is_empty() && !matches!(row.id.as_str(), "whatzapp" | "instakram" | "banka_policie" | "diecord") {
                    ctx.side_contacts = sc;
                }
            }

            // Sync item metadata & listing cleanly so ctx.title ALWAYS matches ctx.listing!
            if row.uses_items != 0 && !cms_items.is_empty() {
                // Use picked custom CMS item if random roll landed on one, otherwise match the exact item chosen by build_run_context
                let picked_is_custom = picked_cms_item
                    .map(|it| !FACEBAZAR_ITEMS.iter().any(|b| b.id == it.id))
                    .unwrap_or(false);
                let matched_builtin_cms = ctx
                    .item_id
                    .as_deref()
                    .and_then(|id| cms_items.iter().find(|c| c.id == id));
                let target_it = if picked_is_custom {
                    picked_cms_item
                } else {
                    matched_builtin_cms.or(picked_cms_item)
                };

                if let Some(it) = target_it {
                    let is_builtin_item = FACEBAZAR_ITEMS.iter().any(|b| b.id == it.id);
                    let admin_edited_media = it.legit_photo_url.starts_with("/api/media/")
                        || it.scam_photo_url.starts_with("/api/media/")
                        || it.proof_photo_url.starts_with("/api/media/");
                    if !is_builtin_item || admin_edited_media || matched_builtin_cms.is_none() {
                        let prev_name = ctx.item_name.clone().unwrap_or_default();
                        let price = if is_scam { it.scam_price.clone() } else { it.legit_price.clone() };
                        let photo_url = if ctx.uses_stolen_photo {
                            it.scam_photo_url.clone()
                        } else {
                            it.legit_photo_url.clone()
                        };
                        ctx.item_id = Some(it.id.clone());
                        ctx.item_name = Some(it.name.clone());
                        ctx.proof_photo_url = Some(it.proof_photo_url.clone());
                        if !prev_name.is_empty() && prev_name != it.name {
                            ctx.briefing = ctx.briefing.replace(&prev_name, &it.name);
                            ctx.opening_message = ctx.opening_message.replace(&prev_name, &it.name);
                            ctx.system_prompt = ctx.system_prompt.replace(&prev_name, &it.name);
                        }
                        ctx.listing = Some(ListingCard {
                            title: it.name.clone(),
                            price,
                            condition: it.condition.clone(),
                            city: it.city.clone(),
                            description: it.description.clone(),
                            photo: PhotoAttachment {
                                url: photo_url,
                                caption: format!("Fotka z inzerátu: {}", it.name),
                                is_stolen: ctx.uses_stolen_photo,
                                reveal_note: if ctx.uses_stolen_photo {
                                    "Fotku lze najít na internetu přes Google Lens / TinEye.".to_string()
                                } else {
                                    "Autentická domácí fotka.".to_string()
                                },
                                proof_note: None,
                            },
                        });
                    }
                    ctx.title = format!("{}: {}", row.platform_display, it.name);
                } else {
                    ctx.title = if let Some(ref name) = ctx.item_name {
                        format!("{}: {}", row.platform_display, name)
                    } else {
                        row.title.clone()
                    };
                }
            } else {
                ctx.title = if row.uses_items != 0 {
                    if let Some(ref name) = ctx.item_name {
                        format!("{}: {}", row.platform_display, name)
                    } else {
                        row.title.clone()
                    }
                } else {
                    row.title.clone()
                };
            }
            return Ok((ctx, is_scam));
        }
    }

    // Custom scenario built via Admin CMS!
    let contact_name = if is_scam {
        if row.contact_name_scam.trim().is_empty() { "Neznámý kontakt".to_string() } else { row.contact_name_scam.clone() }
    } else if row.contact_name_legit.trim().is_empty() {
        "Ověřený kontakt".to_string()
    } else {
        row.contact_name_legit.clone()
    };

    let uses_stolen = is_scam && (bytes[2] % 3 != 0);
    let listing = picked_cms_item.map(|it| {
        let price = if is_scam && (bytes[3] % 2 == 0) {
            it.scam_price.clone()
        } else {
            it.legit_price.clone()
        };
        let photo_url = if uses_stolen { it.scam_photo_url.clone() } else { it.legit_photo_url.clone() };
        ListingCard {
            title: it.name.clone(),
            price,
            condition: it.condition.clone(),
            city: it.city.clone(),
            description: it.description.clone(),
            photo: PhotoAttachment {
                url: photo_url,
                caption: format!("Fotka z inzerátu: {}", it.name),
                is_stolen: uses_stolen,
                reveal_note: if uses_stolen {
                    "Fotku lze najít na webu přes Google Lens / TinEye.".to_string()
                } else {
                    "Originální domácí fotka.".to_string()
                },
                proof_note: None,
            },
        }
    });

    let red_flags: Vec<String> = serde_json::from_str(&row.red_flags_json).unwrap_or_default();
    let safe_signs: Vec<String> = serde_json::from_str(&row.safe_signs_json).unwrap_or_default();
    let custom_clues: Vec<String> = serde_json::from_str(&row.clues_json).unwrap_or_default();
    let side_contacts: Vec<SideContactSpec> = serde_json::from_str(&row.side_contacts_json).unwrap_or_default();

    let prof_variant = bytes[1] % 3;
    let (joined_date, rating_str, activity_str) = if is_scam {
        match prof_variant {
            0 => ("Účet založen před 6 dny", "0 recenzí", "Nový účet bez historie."),
            1 => ("Účet založen před 3 týdny", "★ 5.0 (2 recenze)", "Velmi malý počet recenzí."),
            _ => ("Člen od 2024", "★ 4.7 (10 recenzí)", "Profil má střední počet recenzí - sleduj chování v chatu!"),
        }
    } else {
        match prof_variant {
            0 => ("Ověřený účet od 2021", "★ 4.9 (36 recenzí)", "Dlouhodobá čistá historie."),
            1 => ("Ověřený účet od 2020", "★ 4.9 (48 recenzí)", "Desítky kladných recenzí."),
            _ => ("Člen od 2024", "★ 4.8 (12 recenzí)", "Občasný prodejce s běžnou historií."),
        }
    };

    let profile = ProfileCard {
        display_name: contact_name.clone(),
        handle: format!("@{}", contact_name.to_lowercase().replace(' ', ".")),
        avatar: if listing.is_some() { "🛍️".to_string() } else { "💬".to_string() },
        joined_date: joined_date.to_string(),
        bio: row.subtitle.clone(),
        location: picked_cms_item.map(|i| i.city.clone()).unwrap_or_else(|| "Česká republika".to_string()),
        stats: vec![("Hodnocení".to_string(), rating_str.to_string())],
        recent_activity: activity_str.to_string(),
    };

    let ctx = RunContext {
        scenario_id: row.id.clone(),
        platform: row.platform.clone(),
        platform_display: row.platform_display.clone(),
        title: row.title.clone(),
        base_xp: row.base_xp.max(10),
        contact_name,
        contact_status: "Online · Klikni pro profil".to_string(),
        contact_avatar: picked_cms_item.map(|i| i.emoji_icon.clone()).unwrap_or_else(|| "💬".to_string()),
        profile,
        briefing: row.subtitle.clone(),
        opening_message: if is_scam { row.opening_scam } else { row.opening_legit },
        opening_tactic: if is_scam { "Úvodní zpráva".to_string() } else { "Běžná komunikace".to_string() },
        opening_danger_note: "Sleduj profil, formulace i požadavky v chatu.".to_string(),
        listing,
        item_id: picked_cms_item.map(|i| i.id.clone()),
        item_name: picked_cms_item.map(|i| i.name.clone()),
        uses_stolen_photo: uses_stolen,
        proof_photo_url: picked_cms_item.map(|i| i.proof_photo_url.clone()),
        system_prompt: if is_scam { row.scam_prompt } else { row.legit_prompt },
        learning_tip_scam: row.learning_tip_scam,
        learning_tip_legit: row.learning_tip_legit,
        red_flags_scam: red_flags,
        safe_signs_legit: safe_signs,
        custom_clues,
        side_contacts,
    };

    Ok((ctx, is_scam))
}

// ---- Public Routes ----

pub async fn get_themes(
    State(state): State<AppState>,
) -> Result<Json<Vec<CmsThemeRow>>, (StatusCode, Json<ApiError>)> {
    let themes: Vec<CmsThemeRow> = sqlx::query_as("SELECT * FROM cms_themes ORDER BY name ASC")
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(themes))
}

pub async fn get_media(
    State(state): State<AppState>,
    Path(media_id): Path<String>,
) -> Result<Response, (StatusCode, Json<ApiError>)> {
    let row: Option<(String, String)> =
        sqlx::query_as("SELECT content_type, data_base64 FROM cms_media WHERE id = $1")
            .bind(&media_id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let (ct, b64) = row.ok_or_else(|| err_resp(StatusCode::NOT_FOUND, "Obrázek nenalezen."))?;
    let bytes = decode_base64(&b64).map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e))?;

    let mut builder = Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, &ct)
        .header(header::CACHE_CONTROL, "public, max-age=86400");
    if ct == "image/svg+xml" {
        builder = builder.header(
            header::CONTENT_SECURITY_POLICY,
            "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        );
    }

    Ok(builder.body(Body::from(bytes)).unwrap())
}

pub async fn get_decorations(
    State(state): State<AppState>,
) -> Result<Json<Vec<CmsDecorationRow>>, (StatusCode, Json<ApiError>)> {
    let list: Vec<CmsDecorationRow> = sqlx::query_as(
        "SELECT * FROM cms_decorations WHERE enabled = 1 ORDER BY unit_id ASC, top_pct ASC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(list))
}

// ---- Admin Routes ----

pub async fn admin_verify(headers: HeaderMap) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

pub async fn admin_get_state(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let units: Vec<CmsUnitRow> = sqlx::query_as("SELECT * FROM cms_units ORDER BY number ASC")
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let themes: Vec<CmsThemeRow> = sqlx::query_as("SELECT * FROM cms_themes ORDER BY name ASC")
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let items: Vec<CmsItemRow> = sqlx::query_as("SELECT * FROM cms_items ORDER BY name ASC")
        .fetch_all(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let scenarios: Vec<CmsScenarioRow> =
        sqlx::query_as("SELECT * FROM cms_scenarios ORDER BY unit_id ASC, sort_order ASC")
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let decorations: Vec<CmsDecorationRow> =
        sqlx::query_as("SELECT * FROM cms_decorations ORDER BY unit_id ASC, top_pct ASC")
            .fetch_all(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "units": units,
        "themes": themes,
        "items": items,
        "scenarios": scenarios,
        "decorations": decorations,
    })))
}

pub async fn admin_upsert_unit(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CmsUnitRow>,
) -> Result<Json<CmsUnitRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let id = if req.id.trim().is_empty() {
        format!("unit-{}", &Uuid::new_v4().to_string()[..8])
    } else {
        req.id.trim().to_string()
    };
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_units WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if exists.is_some() {
        sqlx::query("UPDATE cms_units SET number = $1, title = $2, subtitle = $3, theme = $4 WHERE id = $5")
            .bind(req.number)
            .bind(&req.title)
            .bind(&req.subtitle)
            .bind(&req.theme)
            .bind(&id)
            .execute(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        sqlx::query("INSERT INTO cms_units (id, number, title, subtitle, theme) VALUES ($1,$2,$3,$4,$5)")
            .bind(&id)
            .bind(req.number)
            .bind(&req.title)
            .bind(&req.subtitle)
            .bind(&req.theme)
            .execute(&state.db)
            .await
            .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }
    Ok(Json(CmsUnitRow { id, ..req }))
}

pub async fn admin_delete_unit(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(unit_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    sqlx::query("DELETE FROM cms_units WHERE id = $1")
        .bind(&unit_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

pub async fn admin_upsert_theme(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CmsThemeRow>,
) -> Result<Json<CmsThemeRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let id = if req.id.trim().is_empty() {
        format!("theme-{}", &Uuid::new_v4().to_string()[..8])
    } else {
        req.id.trim().to_lowercase()
    };
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_themes WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if exists.is_some() {
        sqlx::query(
            "UPDATE cms_themes SET name=$1, tagline=$2, layout_style=$3, frame_border=$4, header_bg=$5, chat_bg=$6, bubble_other=$7, bubble_user=$8, accent_color=$9, badge_text=$10 WHERE id=$11",
        )
        .bind(&req.name)
        .bind(&req.tagline)
        .bind(&req.layout_style)
        .bind(&req.frame_border)
        .bind(&req.header_bg)
        .bind(&req.chat_bg)
        .bind(&req.bubble_other)
        .bind(&req.bubble_user)
        .bind(&req.accent_color)
        .bind(&req.badge_text)
        .bind(&id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        sqlx::query(
            "INSERT INTO cms_themes (id, name, tagline, layout_style, frame_border, header_bg, chat_bg, bubble_other, bubble_user, accent_color, badge_text) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        )
        .bind(&id)
        .bind(&req.name)
        .bind(&req.tagline)
        .bind(&req.layout_style)
        .bind(&req.frame_border)
        .bind(&req.header_bg)
        .bind(&req.chat_bg)
        .bind(&req.bubble_other)
        .bind(&req.bubble_user)
        .bind(&req.accent_color)
        .bind(&req.badge_text)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }
    Ok(Json(CmsThemeRow { id, ..req }))
}

pub async fn admin_delete_theme(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(theme_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    sqlx::query("DELETE FROM cms_themes WHERE id = $1")
        .bind(&theme_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

pub async fn admin_upsert_item(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CmsItemRow>,
) -> Result<Json<CmsItemRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let id = if req.id.trim().is_empty() {
        format!("item-{}", &Uuid::new_v4().to_string()[..8])
    } else {
        req.id.trim().to_string()
    };
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_items WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if exists.is_some() {
        sqlx::query(
            "UPDATE cms_items SET name=$1, legit_price=$2, scam_price=$3, condition=$4, description=$5, city=$6, emoji_icon=$7, legit_photo_url=$8, scam_photo_url=$9, proof_photo_url=$10 WHERE id=$11",
        )
        .bind(&req.name)
        .bind(&req.legit_price)
        .bind(&req.scam_price)
        .bind(&req.condition)
        .bind(&req.description)
        .bind(&req.city)
        .bind(&req.emoji_icon)
        .bind(&req.legit_photo_url)
        .bind(&req.scam_photo_url)
        .bind(&req.proof_photo_url)
        .bind(&id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        sqlx::query(
            "INSERT INTO cms_items (id, name, legit_price, scam_price, condition, description, city, emoji_icon, legit_photo_url, scam_photo_url, proof_photo_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        )
        .bind(&id)
        .bind(&req.name)
        .bind(&req.legit_price)
        .bind(&req.scam_price)
        .bind(&req.condition)
        .bind(&req.description)
        .bind(&req.city)
        .bind(&req.emoji_icon)
        .bind(&req.legit_photo_url)
        .bind(&req.scam_photo_url)
        .bind(&req.proof_photo_url)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }
    Ok(Json(CmsItemRow { id, ..req }))
}

pub async fn admin_delete_item(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(item_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    sqlx::query("DELETE FROM cms_items WHERE id = $1")
        .bind(&item_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

pub async fn admin_upsert_scenario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CmsScenarioRow>,
) -> Result<Json<CmsScenarioRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let id = if req.id.trim().is_empty() {
        format!("sc-{}", &Uuid::new_v4().to_string()[..8])
    } else {
        req.id.trim().to_string()
    };
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_scenarios WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if exists.is_some() {
        sqlx::query(
            r#"
            UPDATE cms_scenarios SET
                unit_id=$1, sort_order=$2, title=$3, subtitle=$4, platform=$5, platform_display=$6,
                difficulty=$7, base_xp=$8, scam_chance_pct=$9, uses_items=$10,
                contact_name_scam=$11, contact_name_legit=$12, opening_scam=$13, opening_legit=$14,
                scam_prompt=$15, legit_prompt=$16, learning_tip_scam=$17, learning_tip_legit=$18,
                red_flags_json=$19, safe_signs_json=$20, clues_json=$21, side_contacts_json=$22,
                enabled=$23
            WHERE id=$24
            "#,
        )
        .bind(&req.unit_id)
        .bind(req.sort_order)
        .bind(&req.title)
        .bind(&req.subtitle)
        .bind(&req.platform)
        .bind(&req.platform_display)
        .bind(&req.difficulty)
        .bind(req.base_xp)
        .bind(req.scam_chance_pct)
        .bind(req.uses_items)
        .bind(&req.contact_name_scam)
        .bind(&req.contact_name_legit)
        .bind(&req.opening_scam)
        .bind(&req.opening_legit)
        .bind(&req.scam_prompt)
        .bind(&req.legit_prompt)
        .bind(&req.learning_tip_scam)
        .bind(&req.learning_tip_legit)
        .bind(&req.red_flags_json)
        .bind(&req.safe_signs_json)
        .bind(&req.clues_json)
        .bind(&req.side_contacts_json)
        .bind(req.enabled)
        .bind(&id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        Ok(Json(CmsScenarioRow { id, ..req }))
    } else {
        sqlx::query(
            r#"
            INSERT INTO cms_scenarios (
                id, unit_id, sort_order, title, subtitle, platform, platform_display,
                difficulty, base_xp, scam_chance_pct, uses_items,
                contact_name_scam, contact_name_legit, opening_scam, opening_legit,
                scam_prompt, legit_prompt, learning_tip_scam, learning_tip_legit,
                red_flags_json, safe_signs_json, clues_json, side_contacts_json,
                is_custom, enabled
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,1,$24)
            "#,
        )
        .bind(&id)
        .bind(&req.unit_id)
        .bind(req.sort_order)
        .bind(&req.title)
        .bind(&req.subtitle)
        .bind(&req.platform)
        .bind(&req.platform_display)
        .bind(&req.difficulty)
        .bind(req.base_xp)
        .bind(req.scam_chance_pct)
        .bind(req.uses_items)
        .bind(&req.contact_name_scam)
        .bind(&req.contact_name_legit)
        .bind(&req.opening_scam)
        .bind(&req.opening_legit)
        .bind(&req.scam_prompt)
        .bind(&req.legit_prompt)
        .bind(&req.learning_tip_scam)
        .bind(&req.learning_tip_legit)
        .bind(&req.red_flags_json)
        .bind(&req.safe_signs_json)
        .bind(&req.clues_json)
        .bind(&req.side_contacts_json)
        .bind(req.enabled)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        Ok(Json(CmsScenarioRow { id, is_custom: 1, ..req }))
    }
}

pub async fn admin_delete_scenario(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(sc_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    sqlx::query("DELETE FROM cms_scenarios WHERE id = $1")
        .bind(&sc_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

pub async fn admin_upload_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<UploadMediaReq>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let ct = req.content_type.split(';').next().unwrap_or("").trim().to_lowercase();
    if !matches!(
        ct.as_str(),
        "image/svg+xml" | "image/png" | "image/jpeg" | "image/webp" | "image/gif"
    ) {
        return Err(err_resp(
            StatusCode::BAD_REQUEST,
            "Nepodporovaný typ souboru. Povoleno: SVG, GIF, WebP, PNG, JPEG.",
        ));
    }
    let b64 = req
        .data_base64
        .split(',')
        .next_back()
        .unwrap_or(&req.data_base64)
        .trim()
        .to_string();
    if b64.len() > 2_500_000 {
        return Err(err_resp(StatusCode::BAD_REQUEST, "Obrázek je příliš velký (max ~1.8 MB)."));
    }
    if ct == "image/svg+xml" {
        let decoded = decode_base64(&b64)
            .map_err(|_| err_resp(StatusCode::BAD_REQUEST, "Neplatný base64 obsah SVG souboru."))?;
        let svg_text = std::str::from_utf8(&decoded)
            .map_err(|_| err_resp(StatusCode::BAD_REQUEST, "SVG musí být platné UTF-8."))?
            .to_lowercase();
        if svg_text.contains("<script")
            || svg_text.contains("javascript:")
            || svg_text.contains("<foreignobject")
        {
            return Err(err_resp(
                StatusCode::BAD_REQUEST,
                "SVG nesmí obsahovat <script>, foreignObject ani javascript: odkazy.",
            ));
        }
    }
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO cms_media (id, content_type, data_base64, created_at) VALUES ($1,$2,$3,$4)")
        .bind(&id)
        .bind(&ct)
        .bind(&b64)
        .bind(&now)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(serde_json::json!({
        "id": id,
        "url": format!("/api/media/{}", id),
    })))
}

pub async fn admin_upsert_decoration(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CmsDecorationRow>,
) -> Result<Json<CmsDecorationRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    let id = if req.id.trim().is_empty() {
        format!("dec-{}", &Uuid::new_v4().to_string()[..8])
    } else {
        req.id.trim().to_string()
    };
    let side = if req.side == "left" { "left".to_string() } else { "right".to_string() };
    let top_pct = req.top_pct.clamp(5, 92);
    let size_px = req.size_px.clamp(80, 260);
    let scene_kind = if req.scene_kind == "custom" {
        "custom".to_string()
    } else {
        "builtin".to_string()
    };

    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM cms_decorations WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if exists.is_some() {
        sqlx::query(
            "UPDATE cms_decorations SET unit_id=$1, title=$2, side=$3, top_pct=$4, size_px=$5, scene_kind=$6, preset_id=$7, custom_url=$8, caption=$9, enabled=$10 WHERE id=$11",
        )
        .bind(&req.unit_id)
        .bind(&req.title)
        .bind(&side)
        .bind(top_pct)
        .bind(size_px)
        .bind(&scene_kind)
        .bind(&req.preset_id)
        .bind(&req.custom_url)
        .bind(&req.caption)
        .bind(req.enabled)
        .bind(&id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    } else {
        sqlx::query(
            "INSERT INTO cms_decorations (id, unit_id, title, side, top_pct, size_px, scene_kind, preset_id, custom_url, caption, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        )
        .bind(&id)
        .bind(&req.unit_id)
        .bind(&req.title)
        .bind(&side)
        .bind(top_pct)
        .bind(size_px)
        .bind(&scene_kind)
        .bind(&req.preset_id)
        .bind(&req.custom_url)
        .bind(&req.caption)
        .bind(req.enabled)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    }

    Ok(Json(CmsDecorationRow {
        id,
        side,
        top_pct,
        size_px,
        scene_kind,
        ..req
    }))
}

pub async fn admin_delete_decoration(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(dec_id): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&headers)?;
    sqlx::query("DELETE FROM cms_decorations WHERE id = $1")
        .bind(&dec_id)
        .execute(&state.db)
        .await
        .map_err(|e| err_resp(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(Json(serde_json::json!({ "ok": true })))
}
