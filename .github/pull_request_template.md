## Co tento PR mění?
- 

## Dotčené oblasti
- [ ] Backend (`backend/src/...`)
- [ ] Frontend (`frontend/src/...`)
- [ ] Nový scénář / kurz / obsah

## Kontrola před sloučením
- [ ] `cd backend && cargo check && cargo build` bez chyb
- [ ] `cd frontend && npm run build` bez chyb
- [ ] `cd frontend && VITE_STATIC_MODE=true VITE_BASE_PATH=/nenalet/ npm run build` bez chyb
- [ ] Žádné `.env` ani `*.db` soubory v commitu
- [ ] Otestováno i na mobilní šířce (bez přetékání)
