import { useEffect, useState } from "react"
import QRCode from "qrcode"
import { Check, Copy, QrCode, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface JoinQrImageProps {
  url: string
  size?: number
  className?: string
}

export function JoinQrImage({ url, size = 180, className = "" }: JoinQrImageProps) {
  const [dataUrl, setDataUrl] = useState("")

  useEffect(() => {
    let active = true
    if (!url) {
      setDataUrl("")
      return
    }
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#070042",
        light: "#FFFFFF",
      },
    })
      .then((res) => {
        if (active) setDataUrl(res)
      })
      .catch(() => {
        if (active) setDataUrl("")
      })
    return () => {
      active = false
    }
  }, [url, size])

  if (!dataUrl) return null

  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl bg-white p-2.5 shadow-xl border-2 border-[#FFD621]/60 ${className}`}
    >
      <img
        src={dataUrl}
        alt="QR kód pro připojení"
        width={size}
        height={size}
        className="block rounded-lg"
        style={{ width: size, height: size }}
      />
    </div>
  )
}

interface JoinQrModalProps {
  open: boolean
  onClose: () => void
  title: string
  code: string
  url: string
  kind: "room" | "class"
}

export function JoinQrModal({
  open,
  onClose,
  title,
  code,
  url,
  kind,
}: JoinQrModalProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) setCopied(false)
  }, [open])

  if (!open || !url) return null

  function handleCopy() {
    navigator.clipboard.writeText(url).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border-2 border-[#7F7FF0]/55 bg-[#100956] p-6 text-center space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="text-left min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFD621]">
              <QrCode className="size-3.5" />
              {kind === "room"
                ? "QR kód pro připojení do místnosti"
                : "QR kód pro připojení do třídy"}
            </div>
            <h3 className="text-xl font-black text-white truncate m-0 mt-0.5">
              {title}
            </h3>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex justify-center">
          <JoinQrImage url={url} size={250} />
        </div>

        <div className="space-y-2">
          <div className="text-xs text-[#b8b8ea]">Kód pro ruční zadání</div>
          <div className="inline-block rounded-2xl bg-[#070042]/80 border border-[#FFD621]/45 px-5 py-2 text-3xl font-black tracking-[0.22em] text-[#FFD621]">
            {code}
          </div>
          <p className="text-[11px] text-[#b8b8ea] break-all m-0">{url}</p>
        </div>

        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Odkaz zkopírován!" : "Kopírovat odkaz"}
          </Button>
          <Button type="button" onClick={onClose}>
            Zavřít
          </Button>
        </div>
      </div>
    </div>
  )
}
