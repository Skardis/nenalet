import { useEffect, useState } from "react"
import { Check, Copy, Download, ExternalLink, Maximize2, X } from "lucide-react"
import { resolveMediaUrl } from "@/lib/api"

function drawProofNoteSlip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  proofNote: string
) {
  const lines = proofNote
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length === 0) return

  const noteW = Math.round(Math.max(190, Math.min(width * 0.34, 340)))
  const lineH = Math.round(noteW * 0.16)
  const noteH = Math.round(Math.max(96, lines.length * lineH + noteW * 0.24))
  const padX = Math.round(width * 0.04)
  const padY = Math.round(height * 0.05)

  const cx = width - padX - noteW / 2
  const cy = height - padY - noteH / 2

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.065)

  // Soft realistic drop shadow on the desk
  ctx.shadowColor = "rgba(10, 12, 20, 0.42)"
  ctx.shadowBlur = Math.round(noteW * 0.08)
  ctx.shadowOffsetX = Math.round(noteW * 0.025)
  ctx.shadowOffsetY = Math.round(noteW * 0.035)

  // Warm slightly off-white torn/cut paper rectangle
  const x0 = -noteW / 2
  const y0 = -noteH / 2
  ctx.fillStyle = "#f9f6ec"
  ctx.beginPath()
  ctx.roundRect(x0, y0, noteW, noteH, 6)
  ctx.fill()

  // Reset shadow for paper details & ink
  ctx.shadowColor = "transparent"
  ctx.strokeStyle = "#dfd9c8"
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Faint ruled lines on the paper
  ctx.strokeStyle = "rgba(148, 175, 214, 0.38)"
  ctx.lineWidth = 1
  for (let i = 1; i <= lines.length + 1; i++) {
    const ly = y0 + Math.round(noteH * 0.22) + (i - 1) * lineH + 4
    if (ly < y0 + noteH - 8) {
      ctx.beginPath()
      ctx.moveTo(x0 + 12, ly)
      ctx.lineTo(x0 + noteW - 12, ly)
      ctx.stroke()
    }
  }

  // Ballpoint pen handwriting style
  const fontSize = Math.round(noteW * 0.11)
  ctx.fillStyle = "#162a5c"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  lines.forEach((line, idx) => {
    ctx.font =
      idx === 0
        ? `700 ${fontSize}px 'Segoe Print', 'Comic Sans MS', cursive, sans-serif`
        : `600 ${Math.round(fontSize * 0.88)}px 'Segoe Print', 'Comic Sans MS', cursive, sans-serif`
    const ly = y0 + Math.round(noteH * 0.36) + idx * lineH
    ctx.fillText(line, 0, ly, noteW - 22)
  })

  ctx.restore()
}

export function useCompositedPhotoUrl(
  photoUrl?: string | null,
  proofNote?: string | null
): string {
  const baseResolved = photoUrl ? resolveMediaUrl(photoUrl) : ""
  const [composited, setComposited] = useState<string>(baseResolved)

  useEffect(() => {
    if (!baseResolved) {
      setComposited("")
      return
    }
    if (!proofNote) {
      setComposited(baseResolved)
      return
    }

    let cancelled = false
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      if (cancelled) return
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth || 900
      canvas.height = img.naturalHeight || 675
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        setComposited(baseResolved)
        return
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      drawProofNoteSlip(ctx, canvas.width, canvas.height, proofNote)
      try {
        setComposited(canvas.toDataURL("image/png"))
      } catch {
        setComposited(baseResolved)
      }
    }
    img.onerror = () => {
      if (!cancelled) setComposited(baseResolved)
    }
    img.src = baseResolved

    return () => {
      cancelled = true
    }
  }, [baseResolved, proofNote])

  return composited || baseResolved
}

async function copyImageAsPngToClipboard(src: string): Promise<boolean> {
  try {
    const img = new Image()
    img.crossOrigin = "anonymous"
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error("Image load failed"))
      img.src = src
    })

    const canvas = document.createElement("canvas")
    canvas.width = img.naturalWidth || 800
    canvas.height = img.naturalHeight || 600
    const ctx = canvas.getContext("2d")
    if (!ctx) return false
    ctx.drawImage(img, 0, 0)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    )
    if (!blob) return false

    if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
      return true
    }
    return false
  } catch {
    return false
  }
}

export function CopyPhotoButton({
  photoUrl,
  proofNote,
  compact = false,
}: {
  photoUrl: string
  proofNote?: string | null
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const resolved = useCompositedPhotoUrl(photoUrl, proofNote)

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation()
    const ok = await copyImageAsPngToClipboard(resolved)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } else {
      const a = document.createElement("a")
      a.href = resolved
      a.download = "overit-obrazek.png"
      a.click()
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Zkopírovat obrázek do schránky (pak vlož Ctrl+V do Google Lens / TinEye)"
      className={`inline-flex items-center gap-1.5 rounded-lg border font-semibold transition cursor-pointer ${
        copied
          ? "bg-emerald-600 border-emerald-400 text-white"
          : "bg-[#100956] hover:bg-[#19126a] border-[#7F7FF0]/45 text-[#EDEDFE]"
      } ${compact ? "px-2 py-1 text-[10px]" : "px-3 py-1.5 text-xs"}`}
    >
      {copied ? <Check className="size-3.5 text-[#FFD621]" /> : <Copy className="size-3.5 text-[#7F7FF0]" />}
      <span>{copied ? "Zkopírováno!" : compact ? "Zkopírovat" : "Zkopírovat obrázek"}</span>
    </button>
  )
}

export function PhotoLightboxModal({
  photoUrl,
  proofNote,
  caption,
  onClose,
}: {
  photoUrl: string | null
  proofNote?: string | null
  caption?: string
  onClose: () => void
}) {
  const resolved = useCompositedPhotoUrl(photoUrl, proofNote)
  if (!photoUrl) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#7F7FF0]/45 bg-[#100956] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#7F7FF0]/30 flex items-center justify-between gap-2 bg-[#070042]/70">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold truncate text-[#EDEDFE]">
            <Maximize2 className="size-4 text-[#FFD621] shrink-0" />
            <span className="truncate">{caption || "Náhled obrázku"}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="rounded-xl overflow-hidden border border-[#7F7FF0]/35 bg-black/50 flex items-center justify-center">
            <img
              src={resolved}
              alt={caption || "Fotka"}
              className="max-h-[58vh] w-auto object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CopyPhotoButton photoUrl={photoUrl} proofNote={proofNote} />
              <a
                href={resolved}
                download="obrazek-bazar.png"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7F7FF0]/40 bg-[#070042]/60 hover:bg-[#19126a] px-3 py-1.5 text-xs font-semibold text-[#EDEDFE]"
              >
                <Download className="size-3.5" /> Stáhnout
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://lens.google.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#7F7FF0]/25 border border-[#7F7FF0]/55 px-2.5 py-1.5 text-xs font-semibold text-[#EDEDFE] hover:bg-[#7F7FF0]/40"
              >
                Google Lens <ExternalLink className="size-3" />
              </a>
              <a
                href="https://tineye.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#FFD621]/15 border border-[#FFD621]/50 px-2.5 py-1.5 text-xs font-semibold text-[#FFD621] hover:bg-[#FFD621]/25"
              >
                TinEye <ExternalLink className="size-3" />
              </a>
            </div>
          </div>

          <p className="text-[11px] text-[#b8b8ea]">
            Tip: Klikni na <strong>Zkopírovat obrázek</strong>, otevři <strong>Google Lens</strong> a zmáčkni <strong>Ctrl+V</strong> (na mobilu obrázek stáhni a nahraj). Funguje stejně i při reálném nakupování!
          </p>
        </div>
      </div>
    </div>
  )
}
