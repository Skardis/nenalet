import { useState } from "react"
import {
  Search,
  X,
  Camera,
  Globe,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Eye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { resolveMediaUrl, type PhotoAttachment } from "@/lib/api"

interface Props {
  photo: PhotoAttachment | null
  onClose: () => void
}

export function PhotoVerifierModal({ photo, onClose }: Props) {
  const [scanning, setScanning] = useState(false)
  const [scanned, setScanned] = useState(false)

  if (!photo) return null

  function handleScan() {
    setScanning(true)
    setTimeout(() => {
      setScanning(false)
      setScanned(true)
    }, 900)
  }

  function handleClose() {
    setScanning(false)
    setScanned(false)
    onClose()
  }

  const { forensics } = photo
  const hasMatches = forensics.reverse_search_hits > 0

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-secondary/40">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Search className="size-4 text-sky-400" />
            Inspektor obrázku
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Image Preview */}
        <div className="p-5 space-y-4">
          <div className="relative rounded-xl overflow-hidden border border-border bg-black/40">
            <img
              src={resolveMediaUrl(photo.url)}
              alt={photo.caption}
              className="w-full max-h-72 object-contain mx-auto"
            />
            {scanning && (
              <div className="absolute inset-0 bg-indigo-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3">
                <Loader2 className="size-8 animate-spin text-sky-400" />
                <div className="text-xs font-semibold text-sky-200 tracking-wide">
                  Prohledávám internet (reverzní vyhledávání) &amp; EXIF...
                </div>
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">{photo.caption}</div>

          {!scanned ? (
            <Button
              size="lg"
              className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold border-b-4 border-sky-800 active:translate-y-0.5"
              onClick={handleScan}
              disabled={scanning}
            >
              <Search className="size-4" />
              {scanning ? "Ověřuji..." : "Ověřit obrázek (Reverzní vyhledávání & EXIF)"}
            </Button>
          ) : (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                hasMatches
                  ? "border-red-500/40 bg-red-950/25"
                  : "border-emerald-500/40 bg-emerald-950/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-sm">
                  {hasMatches ? (
                    <>
                      <AlertTriangle className="size-5 text-red-400" />
                      <span className="text-red-300">Staženo z internetu!</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-5 text-emerald-400" />
                      <span className="text-emerald-300">Fotka vypadá autenticky</span>
                    </>
                  )}
                </div>
                <Badge variant={hasMatches ? "destructive" : "success"}>
                  {hasMatches
                    ? `${forensics.reverse_search_hits} shod na internetu`
                    : "0 shod na internetu"}
                </Badge>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{forensics.verdict_hint}</p>

              <div className="space-y-2 pt-2 border-t border-border/50 text-xs">
                <div className="flex items-start gap-2">
                  <Camera className="size-4 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-foreground">EXIF / Zařízení: </span>
                    <span className="text-muted-foreground">{forensics.exif_camera}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Eye className="size-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-foreground">Vizuální stopa: </span>
                    <span className="text-muted-foreground">{forensics.visual_clue}</span>
                  </div>
                </div>

                {forensics.found_on.length > 0 && (
                  <div className="flex items-start gap-2">
                    <Globe className="size-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-foreground">Nalezeno na webech: </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {forensics.found_on.map((site) => (
                          <span
                            key={site}
                            className="px-2 py-0.5 rounded bg-red-500/20 border border-red-500/30 font-mono text-[11px] text-red-200"
                          >
                            {site}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
