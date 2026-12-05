# NeNaleť! — Instrukce pro AI agenty (Multi-Agent Collaboration)

Tento projekt (**NeNaleť!**) je interaktivní český simulátor digitální bezpečnosti a kritického myšlení pro děti/studenty. Pracuje na něm více lidí a AI agentů současně — **dodržuj prosím následující pravidla**, abychom si nepřepisovali práci a nerozbili produkční build.

---

## 1. Git workflow (Kritické!)

1. **NIKDY nepushuj přímo na `main`**, pokud k tomu nemáš výslovný pokyn od vlastníka repozitáře.
2. Před každým novým úkolem si stáhni aktuální `main` a vytvoř si vlastní feature větev:
   ```bash
   git fetch origin
   git checkout -b feat/<kratky-popis> origin/main
   ```
   (např. `feat/nove-scenare`, `feat/ui-opravy`, `fix/mobilni-chat`).
3. Pracuj jen na souborech nutných pro svůj úkol. Neprováděj zbytečné globální refactory ani hromadné přeformátování nesouvisejících souborů.
4. Snaž se dělat menší, logicky uzavřené commity a pushovat do své větve:
   ```bash
   git push -u origin feat/<kratky-popis>
   ```
5. Po pushnutí své větve se změny sloučí do `main` přes **Pull Request** na GitHubu (nebo po kontrole a otestování buildů).
6. **NIKDY necommituj tajné ani lokální soubory**: `backend/.env`, `*.db`, `*.db-wal`, `*.db-shm`, `node_modules/`, `dist/`, `target/`.

---

## 2. Architektura projektu

- **`backend/`** — Rust (`axum 0.7`, `sqlx 0.8`, `tokio`, `reqwest`)
  - `src/main.rs` — HTTP API routy, auth, učitelský panel, chat smyčka, AI soudce
  - `src/db.rs` — inicializace tabulek a migrace (`AnyPool`)
  - `src/ai.rs` — komunikace s AI (Gemini / OpenAI-compat), generování odpovědí, kontextové rychlé odpovědi, vedlejší kontakty, AI soudce
  - `src/scenarios.rs` — definice vestavěných scénářů a vedlejších kontaktů
  - `src/lessons.rs` — definice interaktivních kurzů
  - `src/items.rs` — bazarové předměty a fotky
  - `src/cms.rs` — Admin CMS (`/api/admin/*`, `/api/themes`, `/api/media/:id`)
- **`frontend/`** — React + TypeScript + Vite + Tailwind CSS
  - `src/App.tsx` — hlavní routing (hra, učitel, `/unlock`, `/admin`)
  - `src/lib/api.ts` — API klient + typy
  - `src/lib/staticEngine.ts` — offline/statický engine pro GitHub Pages build (`VITE_STATIC_MODE=true`)
  - `src/lib/aicekSkins.ts` — skiny maskota Aička (uložené podle `userId`)
  - `src/components/` — UI komponenty (`LandingPage`, `LearningPath`, `LessonView`, `ChatView`, `VerdictModal`, `ResultXRayView`, `TeacherDashboard`, `AdminPanel`, atd.)

---

## 3. Technická pravidla, která se nesmí porušit

### Backend & Databáze (SQLite + PostgreSQL kompatibilita!)
- Backend používá `sqlx::AnyPool`: lokálně běží na **SQLite**, v produkci (Render/Neon) na **PostgreSQL**.
- **Všechny SQL dotazy musí fungovat na SQLite i PostgreSQL současně:**
  - Používej pouze typy `TEXT` a `BIGINT` (žádné `AUTOINCREMENT`, `SERIAL`, `BOOLEAN`, `BYTEA`).
  - Používej placeholdery `$1, $2, ...` (ne `?`).
  - Nepoužívej SQLite-only pragmy ani `INSERT OR REPLACE` / dialect-specific `ON CONFLICT`; pro upsert nejdřív udělej `SELECT id FROM ... WHERE id = $1` a pak `UPDATE` nebo `INSERT`.
- **Nikdy neposílej tajné údaje na frontend:** v odpovědích `/api/runs/start` ani `/api/runs/:id/message` nesmí nikdy uniknout `is_scam`, `scam_system_prompt` ani `legit_system_prompt` dokud run neskončí.

### Frontend & Design
- Aplikace musí fungovat **jak s backendem**, tak ve **statickém buildu** pro GitHub Pages (`VITE_STATIC_MODE=true`). Pokud přidáváš nové typy nebo metody do `api.ts`, ujisti se, že se rozumně chovají i při `USE_STATIC = true` (`staticEngine.ts`).
- Všechny nové komponenty musí být plně responzivní i pro úzké mobilní displeje (`min-w-0`, `max-w-full`, `overflow-x-hidden`, `break-words`).
- Respektuj stávající barevnou paletu (`#070042` Deep Twilight, `#100956`, `#7F7FF0` Soft Periwinkle, `#EDEDFE` Lavender, `#FFD621` Gold) a českou lokalizaci všech textů pro děti (10–15 let).

### Soubory s vysokým rizikem konfliktů
Před úpravou těchto souborů si dej extra pozor a drž změny malé a čisté:
- `backend/src/main.rs`
- `frontend/src/App.tsx`
- `frontend/src/lib/api.ts`

---

## 4. Povinná kontrola před každým commitem

Před každým `git commit` a `git push` ověř oba buildy:

```bash
# Backend (0 chyb)
cd backend && cargo check && cargo build

# Frontend standardní i statický build (0 TS/Vite chyb)
cd frontend && npm run build && VITE_STATIC_MODE=true VITE_BASE_PATH=/nenalet/ npm run build
```

Pokud něco neprojde, oprav to před pushem do své větve.
