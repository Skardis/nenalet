import { useState } from "react"
import { Shuffle, Sparkles, UserCheck, X } from "lucide-react"

export const PLAYER_AVATAR_IDS = [
  "fox",
  "wolf",
  "owl",
  "cat",
  "dog",
  "bear",
  "panda",
  "frog",
  "bunny",
  "bot",
  "ninja",
  "alien",
] as const

export type PlayerAvatarId = (typeof PLAYER_AVATAR_IDS)[number]

export const PLAYER_ACCESSORY_IDS = [
  "none",
  "crown",
  "cap",
  "sunglasses",
  "headphones",
  "beanie",
  "wizardhat",
  "halo",
  "bow",
  "detective",
] as const

export type PlayerAccessoryId = (typeof PLAYER_ACCESSORY_IDS)[number]

export const PLAYER_AVATAR_LABELS: Record<string, string> = {
  fox: "Liška",
  wolf: "Vlk",
  owl: "Sova",
  cat: "Kočka",
  dog: "Pejsek",
  bear: "Medvěd",
  panda: "Panda",
  frog: "Žabka",
  bunny: "Králíček",
  bot: "Robůtek",
  ninja: "Ninja",
  alien: "Mimozemšťan",
  shield: "Strážce",
  wizard: "Čaroděj",
  teacher: "Učitel",
}

export const PLAYER_ACCESSORY_LABELS: Record<PlayerAccessoryId, string> = {
  none: "Bez doplňku",
  crown: "Korunka",
  cap: "Kšiltovka",
  sunglasses: "Cool brýle",
  headphones: "Sluchátka",
  beanie: "Čepice",
  wizardhat: "Kouzelník",
  halo: "Svatozář",
  bow: "Mašlička",
  detective: "Detektiv",
}

export function parsePlayerAvatar(raw?: string | null): {
  character: string
  accessory: PlayerAccessoryId
} {
  const clean = (raw || "fox").trim()
  if (clean.includes(":")) {
    const [ch, acc] = clean.split(":", 2)
    const validAcc = (PLAYER_ACCESSORY_IDS as readonly string[]).includes(acc)
      ? (acc as PlayerAccessoryId)
      : "none"
    return { character: ch || "fox", accessory: validAcc }
  }
  return { character: clean || "fox", accessory: "none" }
}

export function buildPlayerAvatar(character: string, accessory: PlayerAccessoryId): string {
  return accessory === "none" ? character : `${character}:${accessory}`
}

export function randomPlayerAvatar(exclude?: string): string {
  const randomChar = PLAYER_AVATAR_IDS[Math.floor(Math.random() * PLAYER_AVATAR_IDS.length)]
  const accPool = PLAYER_ACCESSORY_IDS.filter((a) => a !== "none")
  const randomAcc =
    Math.random() < 0.8
      ? accPool[Math.floor(Math.random() * accPool.length)]
      : ("none" as const)
  const candidate = buildPlayerAvatar(randomChar, randomAcc)
  if (exclude && candidate === exclude) {
    const nextChar =
      PLAYER_AVATAR_IDS[(PLAYER_AVATAR_IDS.indexOf(randomChar) + 1) % PLAYER_AVATAR_IDS.length]
    return buildPlayerAvatar(nextChar, randomAcc)
  }
  return candidate
}

export function formatPlayerAvatarLabel(raw?: string | null): string {
  const { character, accessory } = parsePlayerAvatar(raw)
  const charLabel = PLAYER_AVATAR_LABELS[character] || "Vlastní"
  if (accessory === "none") return charLabel
  return `${charLabel} · ${PLAYER_ACCESSORY_LABELS[accessory]}`
}

function CharacterGraphic({ character }: { character: string }) {
  switch (character) {
    case "fox":
      return (
        <g>
          <path d="M10 15 L19 22 L12 31 Z" fill="#f97316" stroke="#2b1710" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M38 15 L29 22 L36 31 Z" fill="#f97316" stroke="#2b1710" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 18 L17 22 L13 26 Z" fill="#fef3c7" />
          <path d="M36 18 L31 22 L35 26 Z" fill="#fef3c7" />
          <circle cx="24" cy="27.5" r="12" fill="#fb923c" stroke="#2b1710" strokeWidth="1.6" />
          <path d="M13.5 29 C17 26, 20 29, 24 34 C28 29, 31 26, 34.5 29 C32.5 36.5, 28 39.5, 24 39.5 C20 39.5, 15.5 36.5, 13.5 29 Z" fill="#fff7ed" />
          <circle cx="19" cy="25.5" r="2.2" fill="#1e1b4b" />
          <circle cx="29" cy="25.5" r="2.2" fill="#1e1b4b" />
          <circle cx="18.3" cy="24.7" r="0.8" fill="#ffffff" />
          <circle cx="28.3" cy="24.7" r="0.8" fill="#ffffff" />
          <ellipse cx="16.5" cy="29.5" rx="2.1" ry="1.2" fill="#f43f5e" opacity="0.45" />
          <ellipse cx="31.5" cy="29.5" rx="2.1" ry="1.2" fill="#f43f5e" opacity="0.45" />
          <ellipse cx="24" cy="31" rx="2.4" ry="1.7" fill="#1e1b4b" />
          <path d="M21.5 34 Q24 36 26.5 34" fill="none" stroke="#1e1b4b" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case "wolf":
      return (
        <g>
          <path d="M11 13 L20 20 L12 29 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M37 13 L28 20 L36 29 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="24" cy="27.5" r="12" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M13 28 C17 25, 20 28, 24 33 C28 28, 31 25, 35 28 C33.5 36, 28.5 39.5, 24 39.5 C19.5 39.5, 14.5 36, 13 28 Z" fill="#e2e8f0" />
          <circle cx="19" cy="25" r="2.2" fill="#FFD621" stroke="#0f172a" strokeWidth="0.9" />
          <circle cx="29" cy="25" r="2.2" fill="#FFD621" stroke="#0f172a" strokeWidth="0.9" />
          <ellipse cx="24" cy="31" rx="2.5" ry="1.8" fill="#0f172a" />
          <path d="M21.5 34.5 Q24 36.2 26.5 34.5" fill="none" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case "owl":
      return (
        <g>
          <path d="M13 14 L19 19 L14 23 Z" fill="#a855f7" stroke="#2e1065" strokeWidth="1.4" />
          <path d="M35 14 L29 19 L34 23 Z" fill="#a855f7" stroke="#2e1065" strokeWidth="1.4" />
          <circle cx="24" cy="28" r="12" fill="#8b5cf6" stroke="#2e1065" strokeWidth="1.6" />
          <circle cx="19" cy="25.5" r="4.8" fill="#faf5ff" />
          <circle cx="29" cy="25.5" r="4.8" fill="#faf5ff" />
          <circle cx="19" cy="25.5" r="2.2" fill="#1e1b4b" />
          <circle cx="29" cy="25.5" r="2.2" fill="#1e1b4b" />
          <circle cx="18.3" cy="24.7" r="0.8" fill="#ffffff" />
          <circle cx="28.3" cy="24.7" r="0.8" fill="#ffffff" />
          <polygon points="24,28 27,31.5 24,35 21,31.5" fill="#FFD621" stroke="#78350f" strokeWidth="1" />
        </g>
      )
    case "cat":
      return (
        <g>
          <path d="M12 14 L20 20 L13 27 Z" fill="#f472b6" stroke="#500724" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M36 14 L28 20 L35 27 Z" fill="#f472b6" stroke="#500724" strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="24" cy="28.5" rx="12.2" ry="11" fill="#fbcfe8" stroke="#500724" strokeWidth="1.6" />
          <circle cx="19.2" cy="26.5" r="2.1" fill="#1e1b4b" />
          <circle cx="28.8" cy="26.5" r="2.1" fill="#1e1b4b" />
          <circle cx="18.5" cy="25.7" r="0.8" fill="#ffffff" />
          <circle cx="28.1" cy="25.7" r="0.8" fill="#ffffff" />
          <polygon points="24,30.5 26,28.5 22,28.5" fill="#ec4899" />
          <path d="M21 32.5 Q24 34.8 27 32.5" fill="none" stroke="#500724" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11.5 28.5 L16 29 M11.5 31.5 L16 31 M36.5 28.5 L32 29 M36.5 31.5 L32 31" stroke="#500724" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )
    case "dog":
      return (
        <g>
          <ellipse cx="12.5" cy="27" rx="4" ry="8.5" fill="#b45309" stroke="#2b1710" strokeWidth="1.5" />
          <ellipse cx="35.5" cy="27" rx="4" ry="8.5" fill="#b45309" stroke="#2b1710" strokeWidth="1.5" />
          <circle cx="24" cy="27.5" r="11.5" fill="#fde68a" stroke="#2b1710" strokeWidth="1.6" />
          <circle cx="19" cy="25.5" r="2.1" fill="#1e1b4b" />
          <circle cx="29" cy="25.5" r="2.1" fill="#1e1b4b" />
          <circle cx="18.3" cy="24.7" r="0.8" fill="#ffffff" />
          <circle cx="28.3" cy="24.7" r="0.8" fill="#ffffff" />
          <ellipse cx="24" cy="30" rx="2.8" ry="2" fill="#2b1710" />
          <path d="M21 33.5 Q24 36.2 27 33.5" fill="none" stroke="#2b1710" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case "bear":
      return (
        <g>
          <circle cx="14" cy="18.5" r="4.8" fill="#a16207" stroke="#2b1710" strokeWidth="1.5" />
          <circle cx="34" cy="18.5" r="4.8" fill="#a16207" stroke="#2b1710" strokeWidth="1.5" />
          <circle cx="14" cy="18.5" r="2.2" fill="#fde68a" />
          <circle cx="34" cy="18.5" r="2.2" fill="#fde68a" />
          <circle cx="24" cy="28" r="12" fill="#ca8a04" stroke="#2b1710" strokeWidth="1.6" />
          <ellipse cx="24" cy="31.5" rx="6.2" ry="4.8" fill="#fef3c7" />
          <circle cx="19" cy="25" r="2" fill="#1e1b4b" />
          <circle cx="29" cy="25" r="2" fill="#1e1b4b" />
          <ellipse cx="24" cy="29.8" rx="2.5" ry="1.8" fill="#2b1710" />
          <path d="M21.5 33 Q24 35 26.5 33" fill="none" stroke="#2b1710" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case "panda":
      return (
        <g>
          <circle cx="14" cy="18" r="4.6" fill="#1e293b" />
          <circle cx="34" cy="18" r="4.6" fill="#1e293b" />
          <circle cx="24" cy="28" r="12" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.6" />
          <ellipse cx="18.8" cy="26" rx="3.4" ry="4" transform="rotate(-14 18.8 26)" fill="#1e293b" />
          <ellipse cx="29.2" cy="26" rx="3.4" ry="4" transform="rotate(14 29.2 26)" fill="#1e293b" />
          <circle cx="19" cy="25.5" r="1.4" fill="#ffffff" />
          <circle cx="29" cy="25.5" r="1.4" fill="#ffffff" />
          <ellipse cx="24" cy="31.2" rx="2.3" ry="1.5" fill="#1e293b" />
          <path d="M21.5 34 Q24 36 26.5 34" fill="none" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case "frog":
      return (
        <g>
          <circle cx="17" cy="19.5" r="4.8" fill="#4ade80" stroke="#14532d" strokeWidth="1.5" />
          <circle cx="31" cy="19.5" r="4.8" fill="#4ade80" stroke="#14532d" strokeWidth="1.5" />
          <ellipse cx="24" cy="29" rx="13" ry="10.5" fill="#4ade80" stroke="#14532d" strokeWidth="1.6" />
          <circle cx="17" cy="19.5" r="2.7" fill="#ffffff" />
          <circle cx="31" cy="19.5" r="2.7" fill="#ffffff" />
          <circle cx="17" cy="19.5" r="1.4" fill="#0f172a" />
          <circle cx="31" cy="19.5" r="1.4" fill="#0f172a" />
          <ellipse cx="16.5" cy="30.5" rx="2.3" ry="1.3" fill="#fb7185" opacity="0.55" />
          <ellipse cx="31.5" cy="30.5" rx="2.3" ry="1.3" fill="#fb7185" opacity="0.55" />
          <path d="M18.5 31 Q24 35.5 29.5 31" fill="none" stroke="#14532d" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )
    case "bunny":
      return (
        <g>
          <ellipse cx="18" cy="14.5" rx="3.4" ry="8.5" fill="#f1f5f9" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="30" cy="14.5" rx="3.4" ry="8.5" fill="#f1f5f9" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="18" cy="15" rx="1.6" ry="5.5" fill="#fda4af" />
          <ellipse cx="30" cy="15" rx="1.6" ry="5.5" fill="#fda4af" />
          <circle cx="24" cy="29" r="11" fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />
          <circle cx="19.5" cy="27.5" r="2" fill="#1e1b4b" />
          <circle cx="28.5" cy="27.5" r="2" fill="#1e1b4b" />
          <circle cx="18.8" cy="26.8" r="0.7" fill="#ffffff" />
          <circle cx="27.8" cy="26.8" r="0.7" fill="#ffffff" />
          <ellipse cx="24" cy="31" rx="2.2" ry="1.4" fill="#fb7185" />
          <path d="M21.5 33.8 Q24 35.8 26.5 33.8" fill="none" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )
    case "bot":
      return (
        <g>
          <line x1="24" y1="10" x2="24" y2="16" stroke="#FFD621" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="10" r="2.3" fill="#FFD621" />
          <rect x="12" y="16" width="24" height="21" rx="7" fill="#7F7FF0" stroke="#1e1b4b" strokeWidth="1.6" />
          <rect x="15" y="20" width="18" height="8.5" rx="3.5" fill="#070042" />
          <circle cx="19.5" cy="24.2" r="2.1" fill="#FFD621" />
          <circle cx="28.5" cy="24.2" r="2.1" fill="#FFD621" />
          <path d="M18.5 32.2 Q24 34.8 29.5 32.2" fill="none" stroke="#EDEDFE" strokeWidth="2" strokeLinecap="round" />
        </g>
      )
    case "ninja":
      return (
        <g>
          <circle cx="24" cy="27" r="12.5" fill="#1e293b" stroke="#EDEDFE" strokeWidth="1.6" />
          <rect x="11.5" y="19" width="25" height="4.5" rx="2" fill="#7F7FF0" />
          <rect x="14.5" y="23.5" width="19" height="7" rx="3.5" fill="#fef3c7" />
          <circle cx="19.5" cy="27" r="2" fill="#0f172a" />
          <circle cx="28.5" cy="27" r="2" fill="#0f172a" />
          <circle cx="24" cy="16" r="1.8" fill="#FFD621" />
        </g>
      )
    case "alien":
      return (
        <g>
          <line x1="24" y1="10" x2="24" y2="16" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="10" r="2.4" fill="#38bdf8" />
          <ellipse cx="24" cy="27.5" rx="12" ry="11.5" fill="#38bdf8" stroke="#082f49" strokeWidth="1.6" />
          <circle cx="19" cy="25" r="2.8" fill="#082f49" />
          <circle cx="29" cy="25" r="2.8" fill="#082f49" />
          <circle cx="24" cy="22" r="1.6" fill="#FFD621" />
          <circle cx="18.2" cy="24.2" r="0.9" fill="#ffffff" />
          <circle cx="28.2" cy="24.2" r="0.9" fill="#ffffff" />
          <path d="M19.5 32.5 Q24 35.8 28.5 32.5" fill="none" stroke="#082f49" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )
    case "shield":
      return (
        <g>
          <path d="M24 11 L36 16 V26 C36 33 30.5 37.5 24 40 C17.5 37.5 12 33 12 26 V16 Z" fill="#7F7FF0" />
          <path d="M24 15 L32 18.5 V25.5 C32 30.5 28.5 34 24 36 C19.5 34 16 30.5 16 25.5 V18.5 Z" fill="#070042" />
          <path d="M19.5 25.5 L22.8 29 L29 22" fill="none" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )
    case "wizard":
      return (
        <g>
          <polygon points="24,9 34,26 14,26" fill="#7F7FF0" />
          <ellipse cx="24" cy="26" rx="15" ry="3.5" fill="#7F7FF0" />
          <path d="M16 23.5 Q24 25 32 23.5" fill="none" stroke="#FFD621" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19.5" cy="31.5" r="2.1" fill="#EDEDFE" />
          <circle cx="28.5" cy="31.5" r="2.1" fill="#EDEDFE" />
          <path d="M20 36 Q24 38.5 28 36" fill="none" stroke="#FFD621" strokeWidth="2" strokeLinecap="round" />
        </g>
      )
    case "teacher":
    case "🎓":
      return (
        <g>
          <polygon points="24,12 39,19 24,26 9,19" fill="#FFD621" />
          <path d="M15 23 V31 C15 34 33 34 33 31 V23" fill="#7F7FF0" />
          <line x1="36" y1="20.5" x2="36" y2="30" stroke="#EDEDFE" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="31" r="2" fill="#FFD621" />
        </g>
      )
    default:
      return null
  }
}

function AccessoryGraphic({ accessory }: { accessory: PlayerAccessoryId }) {
  switch (accessory) {
    case "crown":
      return (
        <path
          d="M15 16 L17.5 8 L24 13 L30.5 8 L33 16 Z"
          fill="#FFD621"
          stroke="#78350f"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )
    case "cap":
      return (
        <g>
          <path d="M14 18 C15 10, 33 10, 34 18 Z" fill="#38bdf8" stroke="#082f49" strokeWidth="1.4" />
          <path d="M13 17.5 H39 C38 19.8, 33 20, 29 19 H14 Z" fill="#0284c7" stroke="#082f49" strokeWidth="1.2" />
        </g>
      )
    case "sunglasses":
      return (
        <g>
          <rect x="13.5" y="21.5" width="9" height="6" rx="2" fill="#0f172a" stroke="#FFD621" strokeWidth="1.4" />
          <rect x="25.5" y="21.5" width="9" height="6" rx="2" fill="#0f172a" stroke="#FFD621" strokeWidth="1.4" />
          <line x1="22.5" y1="24" x2="25.5" y2="24" stroke="#FFD621" strokeWidth="1.5" />
        </g>
      )
    case "headphones":
      return (
        <g>
          <path d="M11 26 C11 11, 37 11, 37 26" fill="none" stroke="#FFD621" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="8.5" y="22.5" width="4.5" height="9" rx="2.2" fill="#7F7FF0" stroke="#070042" strokeWidth="1.2" />
          <rect x="35" y="22.5" width="4.5" height="9" rx="2.2" fill="#7F7FF0" stroke="#070042" strokeWidth="1.2" />
        </g>
      )
    case "beanie":
      return (
        <g>
          <circle cx="24" cy="8.5" r="2.7" fill="#FFD621" />
          <path d="M14 18 C14 10.5, 34 10.5, 34 18 Z" fill="#ec4899" stroke="#500724" strokeWidth="1.4" />
          <rect x="13" y="16" width="22" height="4" rx="2" fill="#fbcfe8" stroke="#500724" strokeWidth="1.2" />
        </g>
      )
    case "wizardhat":
      return (
        <g>
          <polygon points="24,5 32.5,17.5 15.5,17.5" fill="#7F7FF0" stroke="#1e1b4b" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="24" cy="17.5" rx="12.5" ry="2.6" fill="#7F7FF0" stroke="#1e1b4b" strokeWidth="1.3" />
          <circle cx="24" cy="12" r="1.5" fill="#FFD621" />
        </g>
      )
    case "halo":
      return (
        <ellipse
          cx="24"
          cy="10"
          rx="9.5"
          ry="2.6"
          fill="none"
          stroke="#FFD621"
          strokeWidth="2.3"
        />
      )
    case "bow":
      return (
        <g transform="translate(31, 14)">
          <path d="M0 0 L-5 -3.2 V3.2 Z" fill="#f43f5e" stroke="#4c0519" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M0 0 L5 -3.2 V3.2 Z" fill="#f43f5e" stroke="#4c0519" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="1.8" fill="#FFD621" />
        </g>
      )
    case "detective":
      return (
        <g>
          <path d="M15 17 L18 10.5 H30 L33 17 Z" fill="#92400e" stroke="#2b1710" strokeWidth="1.3" strokeLinejoin="round" />
          <ellipse cx="24" cy="17" rx="13.5" ry="2.6" fill="#b45309" stroke="#2b1710" strokeWidth="1.3" />
          <line x1="16.5" y1="15" x2="31.5" y2="15" stroke="#FFD621" strokeWidth="1.8" />
        </g>
      )
    default:
      return null
  }
}

interface Props {
  avatar?: string | null
  className?: string
}

/**
 * Modular cartoon SVG avatar renderer supporting `<character>:<accessory>` IDs
 * as well as legacy plain IDs and emojis.
 */
export function PlayerAvatar({ avatar, className = "size-8" }: Props) {
  const { character, accessory } = parsePlayerAvatar(avatar)
  const known = Boolean(PLAYER_AVATAR_LABELS[character]) || character === "🎓"

  if (!known) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-[#181263] border border-[#7F7FF0]/40 ${className}`}
      >
        {character}
      </span>
    )
  }

  const isTeacher = character === "teacher" || character === "🎓"

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-label={formatPlayerAvatarLabel(avatar)}
    >
      <defs>
        <linearGradient id="avatarTileBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b146b" />
          <stop offset="100%" stopColor="#0d0745" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="12.5"
        fill="url(#avatarTileBg)"
        stroke={isTeacher ? "#FFD621" : "#7F7FF0"}
        strokeWidth="2"
      />
      <CharacterGraphic character={character} />
      <AccessoryGraphic accessory={accessory} />
    </svg>
  )
}

export function AvatarBuilder({
  value,
  onChange,
  onDone,
}: {
  value: string
  onChange: (nextAvatar: string) => void
  onDone?: () => void
}) {
  const [tab, setTab] = useState<"char" | "acc">("char")
  const { character, accessory } = parsePlayerAvatar(value)

  return (
    <div className="space-y-2.5 pt-2 border-t border-[#7F7FF0]/25">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-[#070042]/80 border border-[#7F7FF0]/30 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTab("char")}
            className={`px-2.5 py-1 rounded-md cursor-pointer inline-flex items-center gap-1 transition ${
              tab === "char" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/80 hover:text-white"
            }`}
          >
            <UserCheck className="size-3" /> Postava
          </button>
          <button
            type="button"
            onClick={() => setTab("acc")}
            className={`px-2.5 py-1 rounded-md cursor-pointer inline-flex items-center gap-1 transition ${
              tab === "acc" ? "bg-[#FFD621] text-[#070042]" : "text-[#EDEDFE]/80 hover:text-white"
            }`}
          >
            <Sparkles className="size-3" /> Doplněk
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(randomPlayerAvatar(value))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#7F7FF0]/35 bg-[#100956] hover:border-[#FFD621]/70 px-2 py-1 text-[10px] font-bold text-[#EDEDFE] cursor-pointer"
          >
            <Shuffle className="size-3 text-[#FFD621]" /> Náhodná
          </button>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="rounded-lg bg-[#FFD621] text-[#070042] px-2.5 py-1 text-[10px] font-extrabold cursor-pointer"
            >
              Hotovo
            </button>
          )}
        </div>
      </div>

      {tab === "char" ? (
        <div className="grid grid-cols-6 gap-1.5">
          {PLAYER_AVATAR_IDS.map((charId) => {
            const active = character === charId
            return (
              <button
                key={charId}
                type="button"
                title={PLAYER_AVATAR_LABELS[charId]}
                onClick={() => onChange(buildPlayerAvatar(charId, accessory))}
                className={`p-1 rounded-xl flex flex-col items-center justify-center gap-0.5 border cursor-pointer transition ${
                  active
                    ? "bg-[#7F7FF0]/35 border-[#FFD621] scale-105 shadow"
                    : "bg-[#070042]/50 border-[#7F7FF0]/25 hover:border-[#7F7FF0]/65"
                }`}
              >
                <PlayerAvatar avatar={buildPlayerAvatar(charId, accessory)} className="size-8" />
                <span className="text-[9px] font-semibold text-[#EDEDFE]/85 truncate max-w-full">
                  {PLAYER_AVATAR_LABELS[charId]}
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-1.5">
          {PLAYER_ACCESSORY_IDS.map((accId) => {
            const active = accessory === accId
            return (
              <button
                key={accId}
                type="button"
                title={PLAYER_ACCESSORY_LABELS[accId]}
                onClick={() => onChange(buildPlayerAvatar(character, accId))}
                className={`p-1 rounded-xl flex flex-col items-center justify-center gap-0.5 border cursor-pointer transition ${
                  active
                    ? "bg-[#FFD621]/20 border-[#FFD621] scale-105 shadow"
                    : "bg-[#070042]/50 border-[#7F7FF0]/25 hover:border-[#7F7FF0]/65"
                }`}
              >
                <PlayerAvatar avatar={buildPlayerAvatar(character, accId)} className="size-8" />
                <span className="text-[9px] font-semibold text-[#EDEDFE]/85 truncate max-w-full">
                  {PLAYER_ACCESSORY_LABELS[accId]}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function AvatarPickerModal({
  open,
  value,
  onChange,
  onClose,
}: {
  open: boolean
  value: string
  onChange: (nextAvatar: string) => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<"char" | "acc">("char")
  const { character, accessory } = parsePlayerAvatar(value)

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#FFD621]/55 bg-[#100956] text-[#EDEDFE] shadow-2xl p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#7F7FF0]/25 pb-2.5">
          <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <Sparkles className="size-4 text-[#FFD621]" /> Vyber si svého avatara
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full bg-[#070042]/80 border border-[#7F7FF0]/40 text-[#EDEDFE] hover:bg-[#7F7FF0]/30 flex items-center justify-center cursor-pointer"
            aria-label="Zavřít výběr avatara"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Large Live Preview */}
        <div className="rounded-2xl bg-[#070042]/75 border border-[#7F7FF0]/35 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <PlayerAvatar avatar={value} className="size-20 sm:size-24 shrink-0 shadow-lg" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFD621]">
                Aktuální vzhled
              </div>
              <div className="text-sm sm:text-base font-extrabold text-white truncate">
                {formatPlayerAvatarLabel(value)}
              </div>
              <div className="text-[11px] text-[#b8b8ea] mt-0.5">
                Nakombinuj postavu a doplněk
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange(randomPlayerAvatar(value))}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#7F7FF0]/45 bg-[#100956] hover:border-[#FFD621] px-3 py-2 text-xs font-bold text-[#EDEDFE] cursor-pointer transition"
          >
            <Shuffle className="size-3.5 text-[#FFD621]" /> Náhodný
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070042]/85 border border-[#7F7FF0]/30 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setTab("char")}
            className={`py-2 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5 transition ${
              tab === "char" ? "bg-[#7F7FF0] text-[#070042]" : "text-[#EDEDFE]/80 hover:text-white"
            }`}
          >
            <UserCheck className="size-3.5" /> Postava ({PLAYER_AVATAR_IDS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("acc")}
            className={`py-2 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5 transition ${
              tab === "acc" ? "bg-[#FFD621] text-[#070042]" : "text-[#EDEDFE]/80 hover:text-white"
            }`}
          >
            <Sparkles className="size-3.5" /> Doplněk ({PLAYER_ACCESSORY_IDS.length})
          </button>
        </div>

        {/* Spacious Selection Grid */}
        {tab === "char" ? (
          <div className="grid grid-cols-4 gap-2">
            {PLAYER_AVATAR_IDS.map((charId) => {
              const active = character === charId
              return (
                <button
                  key={charId}
                  type="button"
                  onClick={() => onChange(buildPlayerAvatar(charId, accessory))}
                  className={`p-2 rounded-2xl flex flex-col items-center justify-center gap-1 border cursor-pointer transition ${
                    active
                      ? "bg-[#7F7FF0]/35 border-[#FFD621] scale-[1.03] shadow-lg"
                      : "bg-[#070042]/55 border-[#7F7FF0]/25 hover:border-[#7F7FF0]/70"
                  }`}
                >
                  <PlayerAvatar avatar={buildPlayerAvatar(charId, accessory)} className="size-12 sm:size-14" />
                  <span className="text-[11px] font-bold text-[#EDEDFE] truncate max-w-full">
                    {PLAYER_AVATAR_LABELS[charId]}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {PLAYER_ACCESSORY_IDS.map((accId) => {
              const active = accessory === accId
              return (
                <button
                  key={accId}
                  type="button"
                  onClick={() => onChange(buildPlayerAvatar(character, accId))}
                  className={`p-2 rounded-2xl flex flex-col items-center justify-center gap-1 border cursor-pointer transition ${
                    active
                      ? "bg-[#FFD621]/20 border-[#FFD621] scale-[1.03] shadow-lg"
                      : "bg-[#070042]/55 border-[#7F7FF0]/25 hover:border-[#7F7FF0]/70"
                  }`}
                >
                  <PlayerAvatar avatar={buildPlayerAvatar(character, accId)} className="size-12 sm:size-14" />
                  <span className="text-[11px] font-bold text-[#EDEDFE] truncate max-w-full">
                    {PLAYER_ACCESSORY_LABELS[accId]}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#FFD621] hover:bg-[#ffe14d] text-[#070042] font-extrabold text-sm cursor-pointer shadow-lg transition"
        >
          Použít avatara
        </button>
      </div>
    </div>
  )
}
