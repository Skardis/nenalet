import { useState, type ReactNode } from "react"

interface TermDef {
  pattern: RegExp
  meaning: string
}

const GLOSSARY_TERMS: TermDef[] = [
  {
    pattern: /Reverse Image Search/gi,
    meaning: "Zpětné vyhledávání obrázků — nástroj, který najde, jestli se fotka už někdy objevila na internetu.",
  },
  {
    pattern: /Typosquatting/gi,
    meaning: "Trik s drobným překlepem ve webové adrese (např. diecord.xyz nebo facebazar.top místo originálu).",
  },
  {
    pattern: /Google Lens/gi,
    meaning: "Vyhledávač obrázků od Googlu (lens.google.com) — vložíš fotku přes Ctrl+V a ukáže její původ.",
  },
  {
    pattern: /TinEye/gi,
    meaning: "Vyhledávač obrázků (tineye.com), který přesně ukáže, kdy a na jakém webu byla fotka poprvé.",
  },
  {
    pattern: /Falešn\w*\s+autorit\w*/gi,
    meaning: "Podvodník se vydává za rodiče, učitele, admina nebo banku, aby ses bál(a) mu odporovat a jednal(a) bez ověření.",
  },
  {
    pattern: /Red\s*flagy?/gi,
    meaning: "Varovné znamení („červená vlajka“), které upozorňuje, že v chování druhé strany nebo nabídce něco nehraje.",
  },
  {
    pattern: /Phishing\w*/gi,
    meaning: "Podvodné zprávy nebo falešné stránky, které z tebe chtějí vylákat heslo, SMS kód nebo platební kartu.",
  },
  {
    pattern: /Manipulac\w*/gi,
    meaning: "Snaha ovlivnit tvoje rozhodnutí přes strach, umělý spěch, pocit viny nebo chamtivost.",
  },
  {
    pattern: /Scammer\w*/gi,
    meaning: "Internetový podvodník, který se snaží z lidí vylákat peníze, účty nebo citlivé údaje.",
  },
  {
    pattern: /\bScam\w*/gi,
    meaning: "Internetový podvod nebo falešná nabídka.",
  },
  {
    pattern: /\bFOMO\b/g,
    meaning: "Strach, že něco promeškáš („Fear Of Missing Out“) — proto na tebe podvodník spěchá.",
  },
  {
    pattern: /\bLegit\b/gi,
    meaning: "Pravý, poctivý a bezpečný — opak podvodu.",
  },
  {
    pattern: /\+rep\b/gi,
    meaning: "Komentář „dobrá reputace“ na herním profilu — podvodníci si je často píšou sami z falešných účtů.",
  },
]

function GlossaryBadge({ label, meaning }: { label: string; meaning: string }) {
  const [open, setOpen] = useState(false)

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        className="inline border-b-2 border-dashed border-[#FFD621] text-[#FFD621] font-semibold cursor-help hover:bg-[#FFD621]/15 rounded-xs px-0.5 transition-colors"
      >
        {label}
      </button>
      {open && (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-60 sm:w-64 rounded-xl border border-[#FFD621]/70 bg-[#070042] px-3 py-2 text-[11px] leading-snug text-[#EDEDFE] shadow-2xl pointer-events-auto text-left font-normal"
        >
          <span className="block font-extrabold text-[#FFD621] mb-0.5">{label}</span>
          {meaning}
        </span>
      )}
    </span>
  )
}

export function GlossaryText({ text }: { text: string }) {
  // Build combined regex preserving earliest match order
  interface MatchPiece {
    start: number
    end: number
    label: string
    meaning: string
  }

  const allMatches: MatchPiece[] = []
  for (const term of GLOSSARY_TERMS) {
    const flags = term.pattern.flags.includes("g") ? term.pattern.flags : `${term.pattern.flags}g`
    const re = new RegExp(term.pattern.source, flags)
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      allMatches.push({
        start: m.index,
        end: m.index + m[0].length,
        label: m[0],
        meaning: term.meaning,
      })
    }
  }

  allMatches.sort((a, b) => a.start - b.start || b.end - a.end)

  // Deduplicate overlapping matches
  const nonOverlapping: MatchPiece[] = []
  let cursor = 0
  for (const m of allMatches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m)
      cursor = m.end
    }
  }

  if (nonOverlapping.length === 0) {
    return <>{text}</>
  }

  const nodes: ReactNode[] = []
  let pos = 0
  nonOverlapping.forEach((m, idx) => {
    if (m.start > pos) {
      nodes.push(text.slice(pos, m.start))
    }
    nodes.push(<GlossaryBadge key={`${idx}-${m.start}`} label={m.label} meaning={m.meaning} />)
    pos = m.end
  })
  if (pos < text.length) {
    nodes.push(text.slice(pos))
  }

  return <>{nodes}</>
}
