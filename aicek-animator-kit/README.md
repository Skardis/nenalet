# 🎨 Aiček — Kit pro tvorbu vektorových SVG animací (NeNaleť!)

Tato složka obsahuje vše potřebné, aby mohl **jiný AI agent** vytvářet nové vektorové animace maskota **Aička** (celé tělo robopejska) pro hru **NeNaleť!**.

---

## 📋 Hotový prompt pro předání jinému agentovi

Zkopíruj a pošli jinému agentovi tento text (doplň jen požadovanou akci na konci):

> Přečti si složku `aicek-animator-kit/` v kořenu repozitáře (`README.md`, `AICEK_BASE_TEMPLATE.svg` a `EXAMPLE_SLEEPING_AICEK.svg`).
> Vytvoř novou plynulou celotělovou vektorovou SVG animaci Aička (robopejska) přesně podle zadané palety, tlouštěk čar a proporcí.
> Výstup ulož jako samostatný validní `.svg` soubor do `aicek-animator-kit/out/<nazev>.svg` (použij SVG SMIL `<animate>` / `<animateTransform>`, aby animace fungovala uvnitř `<img>` po nahrání v Admin panelu!).
>
> **Zadání animace:** `<SEM NAPIŠ CO MÁ AIČEK DĚLAT — např. „Aiček žongluje se třemi míčky“, „Aiček pije horké kakao“, „Aiček hraje na kytaru“>`

---

## 🐶 Vizuální styl a anatomie Aička (povinné dodržet!)

Aiček je roztomilý kulatý bílý robopejsek s tmavě šedými svěšenými ušima, černým displejem místo očí (svítící žluté LED oči), tyrkysovým obojkem a zlatou známkou **`Aiček`**.

### Barevná paleta
| Část těla | Hex barva | Poznámka |
|---|---|---|
| Obrysy / linky | `#2b2126` | Tmavě hnědočerná (`stroke-width="3.2"` až `"3.8"`, detaily `"2.2"`–`"2.5"`) |
| Hlavní bílé tělo a hlava | `#f8fafc` | Měkce bílá |
| Stíny (bříško, brada, zadní packa) | `#dce5f0` | Chladný světle modrošedý stín |
| Svěšená uši | `#4f5256` | Tmavě šedá |
| Mechanické klouby a kroužky | `#525a62` | Šedé kroužky na nohách a kyčelní disk |
| Displej / hledí (visor) | `#171923` | Okraj `#0e1017`, jemný odlesk `#ffffff` s `stroke-opacity="0.16"` |
| LED oči (svítící žlutá) | `#ffd835` | Ideálně s SVG `<filter>` glow (`feGaussianBlur stdDeviation="2"`) |
| Nos | `#20242c` | Oválný lesklý čumáček |
| Tyrkysový obojek | `#3c7a89` | Kolem krku |
| Zlatá známka | `#f5c518` | Okraj `#785200`, tmavý text `Aiček` (`#2b2126`) |
| Akcenty / hvězdičky / Zzz | `#FFD621` / `#7F7FF0` / `#38bdf8` | Ladí s tmavě fialovým pozadím mapy (`#070042` – `#100956`) |
| Stín pod pejskem | `#030021` | `opacity="0.45"` |

---

## ⚙️ Technická pravidla pro animovaný SVG soubor

1. **Čisté SVG bez externích závislostí:**
   - Vždy uveď `xmlns="http://www.w3.org/2000/svg"` a `viewBox="0 0 265 175"` (pro širší nebo vyšší scény klidně `0 0 280 185`).
   - Nepoužívej `<script>` ani externí fonty — bezpečný bezskriptový SVG.
2. **Animace přes SVG SMIL (`<animate>` a `<animateTransform>`):**
   - V aplikaci se nahrané vlastní dekorace vykreslují jako `<img src="/api/media/...">`.
   - Prohlížeče v `<img>` spolehlivě přehrávají **SMIL** (`<animate>`, `<animateTransform>`, `<animateMotion>`) s `repeatCount="indefinite"`.
   - Vždy používej plynulé smyčky (např. `values="0; -4; 0"` s `dur="2.8s"` a `repeatCount="indefinite"`).
3. **Průhledné pozadí:**
   - Nekresli za Aíčka žádný obdélník pozadí — jen měkký eliptický stín pod ním (`#030021`, `opacity="0.45"`), aby krásně seděl na mapě kurzů.
4. **Výrazy očí na displeji:**
   - Normální / hravý: zářící žluté obloučky `^ ^` nebo kulaté/oválné LED oči se zorničkou.
   - Spící: pixelová žlutá písmena `Z Z` (`<path d="M47 59 H57 L47 71 H57" />`).
   - Soustředěný / čtoucí: oválné oči, které se pomalu posouvají ze strany na stranu.

---

## 🚀 Jak hotovou animaci přidat do hry

### Způsob A: Přes Admin panel (bez zásahu do kódu — doporučeno!)
1. Přihlas se jako Admin → otevři **Admin Panel → Dekorace Aička na mapě**.
2. Klikni **Přidat dekoraci** (nebo uprav existující), vyber **Typ: Vlastní obrázek / animované SVG**.
3. Nahraj vygenerovaný `.svg` soubor, nastav stranu (`left` / `right`), pozici (`top_pct` např. `18`–`78`) a bublinu po kliknutí.

### Způsob B: Jako vestavěný preset s podporou hráčských skinů
Pokud chceš, aby Aiček v animaci nosil i skiny hráče (čepici, hada, brýle...), přidej nový `case "<id>"` do `BuiltinFullBodyScene` a do `BUILTIN_SCENE_PRESETS` v souboru `frontend/src/components/AicekMapScene.tsx`.
