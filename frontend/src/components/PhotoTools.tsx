import { useState } from "react"
import { Check, Copy, Download, ExternalLink, Maximize2, X } from "lucide-react"
import { resolveMediaUrl } from "@/lib/api"

/**
 * Returns a Google Lens URL that works reliably on both desktop and mobile browsers.
 * On public HTTP(S) origins, passes the direct image URL to `uploadbyurl` so Google Lens
 * scans the photo immediately instead of redirecting mobile users to a marketing landing page.
 */
export function getGoogleLensUrl(photoUrl?: string): string {
  if (typeof window !== "undefined" && photoUrl) {
    try {
      const resolved = resolveMediaUrl(photoUrl)
      const abs = new URL(resolved, window.location.origin)
      const isPublicHost =
        abs.hostname !== "localhost" &&
        abs.hostname !== "127.0.0.1" &&
        abs.hostname !== "::1"
      if ((abs.protocol === "https:" || abs.protocol === "http:") && isPublicHost) {
        return `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(abs.href)}`
      }
    } catch {
      // Fallback below
    }
  }
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  return isMobile ? "https://www.google.com/imghp?hl=cs" : "https://lens.google.com/"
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
  compact = false,
}: {
  photoUrl: string
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const resolved = resolveMediaUrl(photoUrl)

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
  caption,
  onClose,
}: {
  photoUrl: string | null
  caption?: string
  onClose: () => void
}) {
  const resolved = photoUrl ? resolveMediaUrl(photoUrl) : ""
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
              <CopyPhotoButton photoUrl={photoUrl} />
              <a
                href={resolved}
                download="obrazek-bazar.jpg"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7F7FF0]/40 bg-[#070042]/60 hover:bg-[#19126a] px-3 py-1.5 text-xs font-semibold text-[#EDEDFE]"
              >
                <Download className="size-3.5" /> Stáhnout
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={getGoogleLensUrl(photoUrl)}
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
            Tip: Tlačítko <strong>Google Lens</strong> na webu rovnou otevře vyhledání této fotky (na PC můžeš i kliknout <strong>Zkopírovat obrázek</strong> a vložit <strong>Ctrl+V</strong>, na mobilu fotku případně stáhni do <strong>TinEye</strong>).
          </p>
        </div>
      </div>
    </div>
  )
}
