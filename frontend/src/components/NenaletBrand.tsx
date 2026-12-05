export function NenaletLogo({ className = "h-12 w-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 340 76"
      className={className}
      role="img"
      aria-label="NeNaleť logo"
    >
      <defs>
        <linearGradient id="nn-term-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#08033b" />
          <stop offset="100%" stopColor="#120956" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="338"
        height="74"
        rx="14"
        fill="url(#nn-term-bg)"
        stroke="#7F7FF0"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <g stroke="#7F7FF0" strokeOpacity="0.12" strokeWidth="1">
        <path d="M2 19H338M2 38H338M2 57H338" />
      </g>
      <text
        x="22"
        y="50"
        fontFamily="'Share Tech Mono', 'JetBrains Mono', Menlo, Consolas, monospace"
        fontSize="40"
        fontWeight="700"
        letterSpacing="0.5"
      >
        <tspan fill="#ff4d5e">&gt;</tspan>
        <tspan fill="#b8b8f8" opacity="0.86"> Ne</tspan>
        <tspan fill="#EDEDFE">Naleť</tspan>
      </text>
      <rect x="292" y="21" width="16" height="33" rx="2" fill="#39ff7a">
        <animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite" />
      </rect>
    </svg>
  )
}

export function NenaletNIcon({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="NeNaleť ikona"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="#08033b"
        stroke="#7F7FF0"
        strokeOpacity="0.5"
        strokeWidth="2"
      />
      <g stroke="#7F7FF0" strokeOpacity="0.14" strokeWidth="1">
        <path d="M4 20H60M4 32H60M4 44H60" />
      </g>
      <text
        x="10"
        y="43"
        fontFamily="'Share Tech Mono', 'JetBrains Mono', Menlo, Consolas, monospace"
        fontSize="30"
        fontWeight="700"
      >
        <tspan fill="#ff4d5e">&gt;</tspan>
        <tspan fill="#EDEDFE">N</tspan>
      </text>
      <rect x="46" y="21" width="8" height="23" rx="1.5" fill="#39ff7a">
        <animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite" />
      </rect>
    </svg>
  )
}
