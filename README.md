# NeNaleť! — Interaktivní hra proti manipulaci a podvodům

Vzdělávací webová aplikace pro **45minutovou vyučovací hodinu** pro děti **10–15 let** na téma **Manipulace a podvodné zprávy**.

## Stack
- **Backend (`/backend`):** Rust (`axum`, `tokio`, `sqlx` + SQLite, `reqwest`)
- **Frontend (`/frontend`):** Vite + React + TypeScript + Tailwind CSS + shadcn/ui
- **Gamifikace & DB:** SQLite (`game.db`) — profily žáků (přezdívka + PIN + avatar), XP, levely, hodnosti, série (streak), odznaky a žebříček třídy.

## Spuštění (2 terminály)

### 1. Backend (Rust, port `3001`)
```bash
cd backend
cargo run
```

### 2. Frontend (Vite, port `5173`)
```bash
export PATH="$HOME/.local/share/fnm/aliases/default/bin:$PATH"
cd frontend
npm run dev
```
Pak otevři `http://localhost:5173`. Vite automaticky proxyuje `/api` na `http://127.0.0.1:3001`.

## Přepínání AI modelu (`backend/.env`)
Vše se mění na jednom místě v `backend/.env` (bez zásahu do kódu):
- `AI_PROVIDER=openai_compat` — funguje pro **Plzeň API (`https://ai-api.k8s.plzen.eu/v1`)**, OpenAI, Groq, OpenRouter i Ollama.
- `AI_PROVIDER=gemini` — nativní **Google Gemini API** (`gemini-2.5-flash`).
- `AI_PROVIDER=mock` — offline režim bez externího API.

> Pokud externí AI API dočasně neodpovídá (např. 403 / výpadek Wi-Fi na prezentaci), backend automaticky a plynule přepne na záložní scénářový režim, takže hra nikdy nespadne.
