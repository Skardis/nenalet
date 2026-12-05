export function NenaletLogo({ className = "text-lg sm:text-xl" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="NeNaleť logo"
      className={`inline-flex items-center leading-none tracking-[0.02em] select-none ${className}`}
      style={{ fontFamily: "'Share Tech Mono', 'JetBrains Mono', Menlo, Consolas, monospace" }}
    >
      <span
        className="mr-1.5 font-bold text-[#FFD621]"
        style={{ textShadow: "0 0 12px rgba(255, 214, 33, 0.6)" }}
      >
        &gt;
      </span>
      <span className="text-[#EDEDFE]/75">Ne</span>
      <span
        className="text-white"
        style={{ textShadow: "0 0 14px rgba(127, 127, 240, 0.58)" }}
      >
        Naleť
      </span>
      <span
        aria-hidden="true"
        className="term-cursor-inline inline-block w-[0.42em] h-[0.82em] ml-1.5 rounded-[2px] bg-[#FFD621]"
        style={{ boxShadow: "0 0 10px rgba(255, 214, 33, 0.75)" }}
      />
    </span>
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
        fill="#0b0547"
        stroke="#7F7FF0"
        strokeOpacity="0.48"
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
        <tspan fill="#FFD621">&gt;</tspan>
        <tspan fill="#ffffff">N</tspan>
      </text>
      <rect x="46" y="21" width="8" height="23" rx="2" fill="#FFD621">
        <animate attributeName="opacity" values="1;0.08;1" dur="1.1s" repeatCount="indefinite" />
      </rect>
    </svg>
  )
}
