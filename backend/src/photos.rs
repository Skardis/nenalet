use axum::{
    extract::Query,
    http::{header, StatusCode},
    response::IntoResponse,
};
use serde::Deserialize;

use crate::items::{find_item, FACEBAZAR_ITEMS};

#[derive(Debug, Deserialize)]
pub struct PhotoQuery {
    pub item: String,
    #[serde(default)]
    pub stolen: bool,
    pub variant: Option<String>,
    pub note: Option<String>,
}

fn escape_xml(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

fn category_illustration(category: &str, accent: &str, stolen: bool) -> String {
    let secondary = if stolen { "#1e293b" } else { "#0f172a" };
    match category {
        "console" => format!(
            r##"
            <g transform="translate(205, 95)">
              <rect x="0" y="15" width="110" height="175" rx="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/>
              <rect x="35" y="15" width="40" height="175" fill="#1e293b"/>
              <rect x="39" y="25" width="4" height="150" rx="2" fill="{accent}"/>
              <rect x="135" y="105" width="115" height="70" rx="28" fill="{secondary}" stroke="#475569" stroke-width="3"/>
              <circle cx="165" cy="140" r="12" fill="#334155"/>
              <circle cx="220" cy="133" r="5" fill="{accent}"/>
              <circle cx="230" cy="143" r="5" fill="#22c55e"/>
              <circle cx="210" cy="143" r="5" fill="#f43f5e"/>
              <circle cx="220" cy="153" r="5" fill="#eab308"/>
            </g>
            "##
        ),
        "phone" => format!(
            r##"
            <g transform="translate(245, 78)">
              <rect x="0" y="0" width="150" height="235" rx="24" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
              <rect x="10" y="12" width="130" height="211" rx="16" fill="url(#screenGrad)"/>
              <rect x="52" y="18" width="46" height="11" rx="5.5" fill="#020617"/>
              <circle cx="75" cy="115" r="34" fill="{accent}" opacity="0.28"/>
              <circle cx="75" cy="115" r="18" fill="{accent}"/>
              <rect x="40" y="185" width="70" height="8" rx="4" fill="#e2e8f0" opacity="0.7"/>
            </g>
            "##
        ),
        "audio" => format!(
            r##"
            <g transform="translate(220, 90)">
              <path d="M 30 130 C 30 35, 170 35, 170 130" fill="none" stroke="{secondary}" stroke-width="18" stroke-linecap="round"/>
              <path d="M 30 130 C 30 35, 170 35, 170 130" fill="none" stroke="{accent}" stroke-width="6" stroke-linecap="round"/>
              <rect x="12" y="115" width="38" height="72" rx="18" fill="{secondary}" stroke="{accent}" stroke-width="3"/>
              <rect x="150" y="115" width="38" height="72" rx="18" fill="{secondary}" stroke="{accent}" stroke-width="3"/>
            </g>
            "##
        ),
        "bike" => format!(
            r##"
            <g transform="translate(175, 115)">
              <circle cx="60" cy="120" r="50" fill="none" stroke="#334155" stroke-width="10"/>
              <circle cx="60" cy="120" r="10" fill="{accent}"/>
              <circle cx="230" cy="120" r="50" fill="none" stroke="#334155" stroke-width="10"/>
              <circle cx="230" cy="120" r="10" fill="{accent}"/>
              <path d="M 60 120 L 130 55 L 200 55 L 145 120 Z" fill="none" stroke="{accent}" stroke-width="9" stroke-linejoin="round"/>
              <line x1="200" y1="55" x2="230" y2="120" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
              <line x1="115" y1="40" x2="145" y2="40" stroke="#1e293b" stroke-width="9" stroke-linecap="round"/>
              <line x1="190" y1="38" x2="215" y2="38" stroke="#1e293b" stroke-width="8" stroke-linecap="round"/>
            </g>
            "##
        ),
        "fashion" => format!(
            r##"
            <g transform="translate(215, 95)">
              <path d="M 50 25 L 85 10 C 98 24, 112 24, 125 10 L 160 25 L 205 68 L 180 96 L 158 78 L 158 188 L 52 188 L 52 78 L 30 96 L 5 68 Z" fill="{accent}" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
              <rect x="82" y="85" width="46" height="14" rx="4" fill="#ffffff" opacity="0.85"/>
              <rect x="75" y="130" width="60" height="32" rx="8" fill="#0f172a" opacity="0.25"/>
            </g>
            "##
        ),
        "skin" => format!(
            r##"
            <g transform="translate(160, 115)">
              <rect x="0" y="0" width="320" height="150" rx="18" fill="#0f172a" stroke="{accent}" stroke-width="3"/>
              <polygon points="35,95 145,50 255,50 285,78 195,98 160,122 125,95" fill="{accent}" opacity="0.9"/>
              <rect x="28" y="20" width="90" height="18" rx="6" fill="{accent}" opacity="0.3"/>
              <text x="40" y="33" font-family="monospace" font-size="11" font-weight="bold" fill="#f8fafc">FACTORY NEW</text>
            </g>
            "##
        ),
        "lego" => format!(
            r##"
            <g transform="translate(205, 110)">
              <rect x="10" y="55" width="210" height="105" rx="12" fill="{accent}" stroke="#854d0e" stroke-width="3"/>
              <rect x="32" y="34" width="36" height="21" rx="4" fill="{accent}" stroke="#854d0e" stroke-width="3"/>
              <rect x="97" y="34" width="36" height="21" rx="4" fill="{accent}" stroke="#854d0e" stroke-width="3"/>
              <rect x="162" y="34" width="36" height="21" rx="4" fill="{accent}" stroke="#854d0e" stroke-width="3"/>
              <circle cx="115" cy="108" r="24" fill="#fef08a" opacity="0.5"/>
            </g>
            "##
        ),
        _ => format!(
            r##"
            <g transform="translate(185, 95)">
              <rect x="15" y="10" width="240" height="150" rx="12" fill="#0f172a" stroke="#475569" stroke-width="4"/>
              <rect x="27" y="22" width="216" height="122" rx="6" fill="url(#screenGrad)"/>
              <circle cx="135" cy="83" r="34" fill="{accent}" opacity="0.35"/>
              <polygon points="123,67 156,83 123,99" fill="{accent}"/>
              <rect x="115" y="160" width="40" height="22" fill="#334155"/>
              <rect x="85" y="182" width="100" height="10" rx="5" fill="#475569"/>
            </g>
            "##
        ),
    }
}

pub async fn render_photo(Query(q): Query<PhotoQuery>) -> impl IntoResponse {
    let item = find_item(&q.item).unwrap_or(&FACEBAZAR_ITEMS[0]);
    let safe_name = escape_xml(item.name);
    let accent = item.accent_color;
    let illustration = category_illustration(item.category, accent, q.stolen);
    let cam_tag = match q.variant.as_deref() {
        Some("detail") => "IMG_4035_ZOOM.JPG",
        Some("verification") => "IMG_4041_OVERENI.JPG",
        _ => "IMG_4029.JPG · DNES",
    };

    let note_svg = if !q.stolen {
        if let Some(note_text) = q.note.as_deref().filter(|s| !s.trim().is_empty()) {
            let safe_note = escape_xml(note_text);
            format!(
                r##"
                <g transform="translate(385, 250) rotate(-4)">
                  <rect x="0" y="0" width="215" height="96" rx="6" fill="#fef08a" stroke="#eab308" stroke-width="2" filter="url(#shadow)"/>
                  <rect x="80" y="-8" width="54" height="16" rx="2" fill="#ffffff" opacity="0.55"/>
                  <text x="16" y="34" font-family="'Comic Sans MS', 'Segoe Print', cursive, sans-serif" font-size="15" font-weight="bold" fill="#1e293b">{safe_note}</text>
                  <text x="16" y="64" font-family="'Comic Sans MS', 'Segoe Print', cursive, sans-serif" font-size="13" fill="#475569">Vyfoceno doma dnes ✓</text>
                </g>
                "##
            )
        } else {
            String::new()
        }
    } else {
        String::new()
    };

    let svg = if q.stolen {
        let source_hint = escape_xml(item.stolen_sources.first().copied().unwrap_or("eshop-katalog.eu"));
        format!(
            r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <defs>
    <linearGradient id="studioBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="75%" stop-color="#f1f5f9"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="{accent}"/>
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#0f172a" flood-opacity="0.18"/>
    </filter>
  </defs>
  <rect width="640" height="420" fill="url(#studioBg)"/>
  <ellipse cx="320" cy="315" rx="185" ry="22" fill="#94a3b8" opacity="0.3"/>
  <g filter="url(#shadow)">
    {illustration}
  </g>
  <rect x="22" y="20" width="128" height="28" rx="6" fill="#0f172a"/>
  <text x="34" y="38" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#f8fafc">TOP PRODUKT</text>
  <g opacity="0.45" transform="translate(430, 355) rotate(-6)">
    <rect x="0" y="0" width="195" height="34" rx="4" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="12" y="22" font-family="monospace" font-size="12" font-weight="bold" fill="#475569">{source_hint}</text>
  </g>
  <rect x="0" y="376" width="640" height="44" fill="#0f172a" opacity="0.88"/>
  <text x="20" y="403" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#f8fafc">{safe_name}</text>
</svg>"##
        )
    } else {
        format!(
            r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
  <defs>
    <linearGradient id="wallBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3b2f26"/>
      <stop offset="100%" stop-color="#1e1b18"/>
    </linearGradient>
    <linearGradient id="deskBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#78553a"/>
      <stop offset="100%" stop-color="#4e3522"/>
    </linearGradient>
    <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="{accent}"/>
    </linearGradient>
    <filter id="shadow" x="-15%" y="-15%" width="140%" height="140%">
      <feDropShadow dx="4" dy="10" stdDeviation="9" flood-color="#000000" flood-opacity="0.45"/>
    </filter>
  </defs>
  <rect width="640" height="275" fill="url(#wallBg)"/>
  <rect y="275" width="640" height="145" fill="url(#deskBg)"/>
  <line x1="0" y1="275" x2="640" y2="275" stroke="#9a7150" stroke-width="3" opacity="0.6"/>
  <ellipse cx="320" cy="318" rx="185" ry="20" fill="#000000" opacity="0.38"/>
  <g filter="url(#shadow)">
    {illustration}
  </g>
  {note_svg}
  <rect x="18" y="18" width="166" height="26" rx="13" fill="#000000" opacity="0.5"/>
  <circle cx="34" cy="31" r="4.5" fill="#22c55e"/>
  <text x="46" y="35" font-family="monospace" font-size="11" fill="#e2e8f0">{cam_tag}</text>
  <rect x="0" y="376" width="640" height="44" fill="#000000" opacity="0.65"/>
  <text x="20" y="403" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#f8fafc">{safe_name}</text>
</svg>"##
        )
    };

    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, "image/svg+xml; charset=utf-8"),
            (header::CACHE_CONTROL, "no-store"),
        ],
        svg,
    )
}
