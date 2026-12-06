import { useState } from "react"
import { ArrowLeft, ArrowRightLeft, Move3d, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AicekThree, type AicekThreeMode } from "@/components/AicekThree"
import { AICEK_SKINS, type AicekSkinId } from "@/lib/aicekSkins"

const TEST_SKINS: AicekSkinId[] = [
  "default",
  "cap",
  "headphones",
  "detective",
  "sunglasses",
  "crown",
]

const SHOWCASE_MODES: { mode: AicekThreeMode; title: string; subtitle: string }[] = [
  {
    mode: "chase",
    title: "Honí svůj ocásek (chase)",
    subtitle: "Skutečný 3D Z-buffer bez přeskakování uší, delší tělo zatočené do C",
  },
  {
    mode: "ball",
    title: "Na zádech s míčkem (ball)",
    subtitle: "Leží na zádech a předními packami odráží pruhovaný 3D míček",
  },
  {
    mode: "reading",
    title: "Čte příručku s brýlemi (reading)",
    subtitle: "Nasadí zlaté 3D brýle a listuje otevřenou kyber-příručkou",
  },
  {
    mode: "idle",
    title: "Volný 360° náhled (idle)",
    subtitle: "Chyť myší nebo prstem a otoč Aička ze všech úhlů",
  },
]

interface Props {
  onBack: () => void
}

export function ThreeShowcase({ onBack }: Props) {
  const [skin, setSkin] = useState<AicekSkinId>("default")

  const switchToZdog = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete("3d")
    url.searchParams.set("zdog", "1")
    window.location.href = url.toString()
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(127,127,240,0.2),_#070042_62%)] text-[#EDEDFE] p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="warning" className="gap-1">
                <Sparkles className="size-3" /> Three.js Toon 3D
              </Badge>
              <span className="text-xs text-[#b8b8ea] flex items-center gap-1">
                <Move3d className="size-3.5 text-[#7F7FF0]" /> Každou scénu lze otáčet myší/prstem
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black m-0">
              Testovací laboratoř: Three.js Aiček (Toon)
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button type="button" variant="outline" onClick={switchToZdog}>
              <ArrowRightLeft className="size-4" /> Porovnat se Zdog (/?zdog)
            </Button>
            <Button type="button" variant="outline" onClick={onBack}>
              <ArrowLeft className="size-4" /> Zpět do hry
            </Button>
          </div>
        </div>

        {/* Skin Switcher */}
        <Card className="border-[#7F7FF0]/40 bg-[#100956]/85">
          <CardContent className="p-4 flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#b8b8ea] mr-1">
              Testovací skiny:
            </span>
            {TEST_SKINS.map((sid) => {
              const meta = AICEK_SKINS.find((s) => s.id === sid)
              const active = skin === sid
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setSkin(sid)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold border cursor-pointer transition ${
                    active
                      ? "border-[#FFD621] bg-[#FFD621]/20 text-[#FFD621]"
                      : "border-[#7F7FF0]/35 bg-[#070042]/70 text-[#EDEDFE] hover:border-[#7F7FF0]"
                  }`}
                >
                  {meta?.name || sid}
                </button>
              )
            })}
          </CardContent>
        </Card>

        {/* 4 Interactive 3D Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SHOWCASE_MODES.map((item) => (
            <Card key={item.mode} className="border-[#7F7FF0]/40 bg-[#100956]/85 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.title}</CardTitle>
                <p className="text-xs text-[#b8b8ea] m-0">{item.subtitle}</p>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="rounded-2xl border border-[#7F7FF0]/25 bg-[#070042]/70 p-2 flex items-center justify-center">
                  <AicekThree
                    mode={item.mode}
                    skin={skin}
                    dragRotate
                    width={360}
                    height={250}
                    className="w-full max-w-[360px] h-auto"
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="text-center text-xs text-[#b8b8ea]">
          Tato verze používá WebGL Toon cel-shading s obrysy a skutečný Z-buffer, takže uši ani končetiny při otáčení neproblikávají. Zdog verze zůstává nedotčená na /?zdog.
        </p>
      </div>
    </div>
  )
}
