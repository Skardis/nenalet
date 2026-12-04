import type { ParodyPlatform } from "@/lib/api"

export const PLATFORM_META: Record<
  ParodyPlatform,
  {
    name: string
    tagline: string
    accentText: string
    pillClass: string
  }
> = {
  facebazar: {
    name: "FaceBazar",
    tagline: "Místní inzerce",
    accentText: "text-[#38bdf8]",
    pillClass: "bg-[#1877F2]/20 text-sky-300 border-[#1877F2]/50",
  },
  vintex: {
    name: "Vintex",
    tagline: "Bazárek & oblečení",
    accentText: "text-[#2dd4bf]",
    pillClass: "bg-[#007782]/25 text-teal-300 border-[#007782]/60",
  },
  diecord: {
    name: "Diecord",
    tagline: "Hráčský chat",
    accentText: "text-[#818cf8]",
    pillClass: "bg-[#5865F2]/20 text-indigo-300 border-[#5865F2]/50",
  },
  instakram: {
    name: "Instakram",
    tagline: "Direct Messages",
    accentText: "text-pink-400",
    pillClass: "bg-pink-500/20 text-pink-300 border-pink-500/50",
  },
  stream: {
    name: "Stream",
    tagline: "Herní obchod",
    accentText: "text-sky-400",
    pillClass: "bg-[#1b2838] text-sky-300 border-sky-500/40",
  },
  whatzapp: {
    name: "WhatZapp",
    tagline: "Rychlé zprávy",
    accentText: "text-emerald-400",
    pillClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
}

export function PlatformLogo({
  platform,
  className = "size-8",
}: {
  platform: ParodyPlatform
  className?: string
}) {
  switch (platform) {
    case "facebazar":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="FaceBazar logo">
          <rect width="48" height="48" rx="14" fill="#1877F2" />
          <path d="M12 18 L16 11 H32 L36 18 Z" fill="#ffffff" opacity="0.92" />
          <rect x="13" y="19" width="22" height="17" rx="3" fill="#0f172a" opacity="0.22" />
          <text
            x="24"
            y="33"
            textAnchor="middle"
            fontFamily="system-ui, sans-serif"
            fontWeight="900"
            fontSize="14"
            fill="#ffffff"
          >
            fB
          </text>
        </svg>
      )
    case "vintex":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Vintex logo">
          <rect width="48" height="48" rx="14" fill="#007782" />
          <path
            d="M15 15 L24 35 L33 15"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="14" r="3" fill="#FFD621" />
        </svg>
      )
    case "diecord":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Diecord logo">
          <rect width="48" height="48" rx="14" fill="#5865F2" />
          <path
            d="M14 17 C19 14, 29 14, 34 17 L37 30 C33 34, 29 34, 27 32 L26 29 H22 L21 32 C19 34, 15 34, 11 30 Z"
            fill="#ffffff"
          />
          <path d="M17 22 L21 26 M21 22 L17 26" stroke="#5865F2" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="29.5" cy="24" r="2.6" fill="#5865F2" />
        </svg>
      )
    case "instakram":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Instakram logo">
          <defs>
            <linearGradient id="igParody" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="14" fill="url(#igParody)" />
          <rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#ffffff" strokeWidth="3" />
          <circle cx="24" cy="24" r="6" fill="none" stroke="#ffffff" strokeWidth="3" />
          <circle cx="31.5" cy="16.5" r="2" fill="#ffffff" />
        </svg>
      )
    case "stream":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="Stream logo">
          <defs>
            <linearGradient id="streamG" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1b2838" />
              <stop offset="100%" stopColor="#2a475e" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="14" fill="url(#streamG)" stroke="#66c0f4" strokeWidth="2" />
          <circle cx="30" cy="18" r="6" fill="none" stroke="#66c0f4" strokeWidth="3" />
          <circle cx="17" cy="31" r="4.5" fill="#66c0f4" />
          <line x1="17" y1="31" x2="27" y2="21" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )
    case "whatzapp":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="WhatZapp logo">
          <rect width="48" height="48" rx="14" fill="#16a34a" />
          <path
            d="M24 11 C16.5 11, 11 16.5, 11 23.5 C11 26.2, 11.9 28.7, 13.4 30.8 L12 36 L17.5 34.5 C19.5 35.6, 21.7 36, 24 36 C31.5 36, 37 30.5, 37 23.5 C37 16.5, 31.5 11, 24 11 Z"
            fill="#ffffff"
          />
          <path d="M25 16 L19.5 24.5 H24 L22.5 31 L28.5 22.5 H24 Z" fill="#16a34a" />
        </svg>
      )
  }
}
