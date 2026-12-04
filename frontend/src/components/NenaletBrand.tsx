export function NenaletLogo({ className = "h-16 w-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 820 500"
      className={className}
      aria-label="NeNaleť logo"
    >
      <defs>
        <mask id="n-interlock-brand">
          <rect width="820" height="500" fill="white" />
          <path
            d="M 110 412 C 138 355, 162 215, 174 102 L 222 422 C 232 305, 250 175, 274 68"
            fill="none"
            stroke="black"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M 102 276 C 64 282, 54 328, 62 378 C 68 414, 92 426, 112 406 C 142 365, 164 218, 174 102 L 222 422 C 232 305, 250 175, 274 68"
          strokeWidth="15"
        />
        <path
          d="M 102 276 C 165 282, 235 286, 295 276 C 345 268, 375 212, 445 186 C 535 152, 635 162, 748 202"
          strokeWidth="15.5"
          mask="url(#n-interlock-brand)"
        />
        <path
          d="M 326 144 C 354 144, 376 130, 376 112 C 376 94, 360 84, 344 84 C 324 84, 312 104, 312 128 C 312 154, 330 166, 362 164 C 374 163, 384 160, 392 156"
          strokeWidth="11"
        />
        <path
          d="M 366 364 C 364 342, 348 332, 330 332 C 308 332, 294 352, 294 378 C 294 404, 308 420, 330 420 C 350 420, 364 402, 366 376 C 368 398, 376 416, 392 418"
          strokeWidth="11"
        />
        <path
          d="M 454 246 C 446 305, 442 368, 446 402 C 448 416, 456 420, 468 414"
          strokeWidth="11"
        />
        <path
          d="M 520 378 C 546 378, 566 366, 566 350 C 566 336, 552 328, 538 328 C 518 328, 506 346, 506 374 C 506 402, 522 420, 550 420 C 564 420, 576 416, 586 410"
          strokeWidth="11"
        />
        <path
          d="M 642 268 C 636 318, 632 372, 636 404 C 638 416, 646 420, 658 416"
          strokeWidth="11"
        />
        <path d="M 616 322 L 664 326" strokeWidth="10.5" />
        <path d="M 684 268 L 690 292 L 716 272" strokeWidth="10.5" />
      </g>
    </svg>
  )
}

export function NenaletNIcon({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 320"
      className={className}
      aria-label="N icon"
    >
      <defs>
        <mask id="n-cut-mini">
          <rect width="320" height="320" fill="white" />
          <path
            d="M 90 250 C 110 212, 126 118, 134 48 L 166 256 C 174 180, 186 98, 204 28"
            fill="none"
            stroke="black"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" transform="translate(8, 14)">
        <path
          d="M 84 162 C 58 166, 52 196, 58 228 C 62 252, 78 260, 92 246 C 112 220, 126 122, 134 48 L 166 256 C 174 180, 186 98, 204 28"
          strokeWidth="15"
        />
        <path
          d="M 84 162 C 130 166, 178 170, 222 160 C 244 155, 258 142, 276 134"
          strokeWidth="15.5"
          mask="url(#n-cut-mini)"
        />
      </g>
    </svg>
  )
}
