export const PLAYER_AVATAR_IDS = [
  "fox",
  "wolf",
  "owl",
  "cat",
  "bot",
  "shield",
  "ninja",
  "dog",
  "bear",
  "wizard",
] as const

export type PlayerAvatarId = (typeof PLAYER_AVATAR_IDS)[number]

export const PLAYER_AVATAR_LABELS: Record<string, string> = {
  fox: "Liška",
  wolf: "Vlk",
  owl: "Sova",
  cat: "Kočka",
  bot: "Robot",
  shield: "Strážce",
  ninja: "Ninja",
  dog: "Detektiv",
  bear: "Medvěd",
  wizard: "Čaroděj",
  teacher: "Učitel",
}

interface Props {
  avatar?: string | null
  className?: string
}

/**
 * Crisp custom flat-vector SVG player avatars styled in Coolors palette
 * (#070042 Deep Twilight, #7F7FF0 Soft Periwinkle, #EDEDFE Lavender, #FFD621 Gold).
 * Gracefully renders legacy emoji strings if older database records exist.
 */
export function PlayerAvatar({ avatar, className = "size-8" }: Props) {
  const id = (avatar || "fox").trim()

  switch (id) {
    case "fox":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Liška">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <path d="M10 14 L18 22 L12 28 Z" fill="#FFD621" />
          <path d="M38 14 L30 22 L36 28 Z" fill="#FFD621" />
          <path d="M12 22 C12 16, 36 16, 36 22 L24 38 Z" fill="#7F7FF0" />
          <path d="M16 25 L24 37 L32 25 C28 29, 20 29, 16 25 Z" fill="#EDEDFE" />
          <circle cx="19" cy="23" r="2.2" fill="#070042" />
          <circle cx="29" cy="23" r="2.2" fill="#070042" />
          <circle cx="24" cy="34" r="2" fill="#070042" />
        </svg>
      )
    case "wolf":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Vlk">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <path d="M12 11 L20 20 L11 26 Z" fill="#EDEDFE" />
          <path d="M36 11 L28 20 L37 26 Z" fill="#EDEDFE" />
          <polygon points="24,14 36,24 31,37 17,37 12,24" fill="#7F7FF0" />
          <polygon points="24,25 32,27 24,37 16,27" fill="#EDEDFE" />
          <circle cx="19" cy="23" r="2.1" fill="#FFD621" />
          <circle cx="29" cy="23" r="2.1" fill="#FFD621" />
          <circle cx="24" cy="31" r="2" fill="#070042" />
        </svg>
      )
    case "owl":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Sova">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <circle cx="24" cy="26" r="13" fill="#7F7FF0" />
          <circle cx="18.5" cy="24" r="5" fill="#EDEDFE" />
          <circle cx="29.5" cy="24" r="5" fill="#EDEDFE" />
          <circle cx="18.5" cy="24" r="2.3" fill="#070042" />
          <circle cx="29.5" cy="24" r="2.3" fill="#070042" />
          <polygon points="24,27 27,31 24,34 21,31" fill="#FFD621" />
          <path d="M14 14 L18 19 M34 14 L30 19" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      )
    case "cat":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Kočka">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <path d="M12 13 L21 20 L13 27 Z" fill="#7F7FF0" />
          <path d="M36 13 L27 20 L35 27 Z" fill="#7F7FF0" />
          <ellipse cx="24" cy="27" rx="12" ry="10.5" fill="#EDEDFE" />
          <circle cx="19.5" cy="25" r="2.1" fill="#070042" />
          <circle cx="28.5" cy="25" r="2.1" fill="#070042" />
          <polygon points="24,29 26.5,27 21.5,27" fill="#FFD621" />
          <path d="M21 31 Q24 33.5 27 31" fill="none" stroke="#070042" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case "bot":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Robot">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <line x1="24" y1="9" x2="24" y2="15" stroke="#FFD621" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="9" r="2.4" fill="#FFD621" />
          <rect x="12" y="15" width="24" height="20" rx="6" fill="#7F7FF0" />
          <rect x="15" y="19" width="18" height="8" rx="3" fill="#070042" />
          <circle cx="20" cy="23" r="2.2" fill="#FFD621" />
          <circle cx="28" cy="23" r="2.2" fill="#FFD621" />
          <line x1="18" y1="31" x2="30" y2="31" stroke="#EDEDFE" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case "shield":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Strážce">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <path d="M24 10 L36 15 V25 C36 32 30.5 36.5 24 39 C17.5 36.5 12 32 12 25 V15 Z" fill="#7F7FF0" />
          <path d="M24 14 L32 17.5 V24.5 C32 29.5 28.5 33 24 35 C19.5 33 16 29.5 16 24.5 V17.5 Z" fill="#070042" />
          <path d="M19.5 24.5 L22.8 28 L29 21" fill="none" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case "ninja":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Ninja">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <circle cx="24" cy="25" r="13" fill="#070042" stroke="#EDEDFE" strokeWidth="1.8" />
          <rect x="11" y="18" width="26" height="4.5" rx="2" fill="#7F7FF0" />
          <rect x="14" y="22.5" width="20" height="7" rx="3.5" fill="#EDEDFE" />
          <circle cx="19.5" cy="26" r="2" fill="#070042" />
          <circle cx="28.5" cy="26" r="2" fill="#070042" />
          <circle cx="24" cy="14" r="2" fill="#FFD621" />
        </svg>
      )
    case "dog":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Detektiv">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <ellipse cx="14" cy="24" rx="4" ry="8" fill="#7F7FF0" />
          <ellipse cx="34" cy="24" rx="4" ry="8" fill="#7F7FF0" />
          <circle cx="24" cy="25" r="11" fill="#EDEDFE" />
          <rect x="16" y="19" width="16" height="6.5" rx="3" fill="#070042" />
          <circle cx="20" cy="22.2" r="1.6" fill="#FFD621" />
          <circle cx="28" cy="22.2" r="1.6" fill="#FFD621" />
          <ellipse cx="24" cy="28.5" rx="2.5" ry="1.8" fill="#070042" />
          <circle cx="24" cy="36" r="3" fill="#FFD621" />
        </svg>
      )
    case "bear":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Medvěd">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <circle cx="14.5" cy="16" r="4.8" fill="#7F7FF0" />
          <circle cx="33.5" cy="16" r="4.8" fill="#7F7FF0" />
          <circle cx="14.5" cy="16" r="2.3" fill="#FFD621" />
          <circle cx="33.5" cy="16" r="2.3" fill="#FFD621" />
          <circle cx="24" cy="26" r="12.5" fill="#7F7FF0" />
          <ellipse cx="24" cy="29.5" rx="6.5" ry="5.2" fill="#EDEDFE" />
          <circle cx="19" cy="22.5" r="2" fill="#070042" />
          <circle cx="29" cy="22.5" r="2" fill="#070042" />
          <ellipse cx="24" cy="27.8" rx="2.6" ry="1.8" fill="#070042" />
          <path d="M21.5 31.2 Q24 33 26.5 31.2" fill="none" stroke="#070042" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case "wizard":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Čaroděj">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#7F7FF0" strokeWidth="2" />
          <polygon points="24,9 34,26 14,26" fill="#7F7FF0" />
          <ellipse cx="24" cy="26" rx="15" ry="3.5" fill="#7F7FF0" />
          <path d="M16 23.5 Q24 25 32 23.5" fill="none" stroke="#FFD621" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="24,14 25.2,17 28.2,17 25.8,18.8 26.7,21.6 24,19.9 21.3,21.6 22.2,18.8 19.8,17 22.8,17" fill="#FFD621" />
          <circle cx="19.5" cy="31.5" r="2.1" fill="#EDEDFE" />
          <circle cx="28.5" cy="31.5" r="2.1" fill="#EDEDFE" />
          <path d="M20 36 Q24 38.5 28 36" fill="none" stroke="#FFD621" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case "teacher":
    case "🎓":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Učitel">
          <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#181263" stroke="#FFD621" strokeWidth="2" />
          <polygon points="24,12 39,19 24,26 9,19" fill="#FFD621" />
          <path d="M15 23 V31 C15 34 33 34 33 31 V23" fill="#7F7FF0" />
          <line x1="36" y1="20.5" x2="36" y2="30" stroke="#EDEDFE" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="31" r="2" fill="#FFD621" />
        </svg>
      )
    default:
      return (
        <span className={`inline-flex items-center justify-center rounded-xl bg-[#181263] border border-[#7F7FF0]/40 ${className}`}>
          {id}
        </span>
      )
  }
}
