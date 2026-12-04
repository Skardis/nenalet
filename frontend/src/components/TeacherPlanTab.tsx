import { Clock, BookOpen, Shield, MessageSquareWarning } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const TIMELINE = [
  {
    time: "0–5 min",
    title: "1. Hook — Rychlý test na tabuli",
    desc: "Učitel promítne 1 nenápadnou úvodní zprávu a zeptá se třídy: poznali byste hned, jestli jde o podvod, nebo poctivého člověka?",
  },
  {
    time: "5–15 min",
    title: "2. Jednotka 1 — Naučné mikro-lekce a FaceBazar",
    desc: "Žáci se přihlásí přezdívkou a PINem. Projdou 3 krátké lekce (Co je manipulace, Falešné domény, Jak ověřit fotku) a pak řeší náhodný inzerát na FaceBazaru.",
  },
  {
    time: "15–30 min",
    title: "3. Jednotka 2 — Diecord, Stream, WhatZapp & Vintex",
    desc: "Každý žák dostane jinou kombinaci poctivých i podvodných konverzací. Musí komunikovat, žádat fotky s papírkem a ověřovat obrázky dřív, než udělí verdikt.",
  },
  {
    time: "30–40 min",
    title: "4. Společný rozbor & Žebříček třídy",
    desc: "Učitel promítne žebříček třídy a společně rozeberou Rentgen konverzací: proč AI podvodník nepřišel s pastí hned v 1. zprávě a jak se poznala kradená fotka.",
  },
  {
    time: "40–45 min",
    title: "5. Shrnutí — 3 zlatá pravidla přežití",
    desc: "1) Zastav se, když někdo spěchá. 2) Ověř fotku a člověka jiným kanálem. 3) Nikdy neposílej hesla, SMS kódy, občanku ani CVC z karty.",
  },
]

export function TeacherPlanTab() {
  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="size-5 text-primary" />
              Metodika 45minutové vyučovací hodiny (10–15 let)
            </CardTitle>
            <Badge variant="default">Téma: Manipulace a podvodné zprávy</Badge>
          </div>
          <CardDescription>
            Připravený plán pro učitele. V záložce Cesta lze navíc přepnout tlačítko „Učitel / Demo: Odemknout vše“ pro okamžité promítnutí libovolné platformy.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-3">
        {TIMELINE.map((step) => (
          <Card key={step.time}>
            <CardContent className="p-4 flex items-start gap-4">
              <div className="shrink-0 rounded-lg bg-secondary px-3 py-1.5 text-xs font-bold text-primary flex items-center gap-1.5">
                <Clock className="size-3.5" />
                {step.time}
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-sm">{step.title}</div>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageSquareWarning className="size-4 text-amber-400" />
              4 hlavní manipulační techniky
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>• <strong className="text-foreground">Postupná důvěra:</strong> Podvodník nepoužije past v 1. zprávě, nejdřív se tváří mile.</p>
            <p>• <strong className="text-foreground">Časový nátlak:</strong> „Píše mi další zájemce“, „Zbývají 2 minuty“.</p>
            <p>• <strong className="text-foreground">Falešná doména:</strong> Diecord místo Discord, Stream místo Steam, .top odkazy.</p>
            <p>• <strong className="text-foreground">Výmluva proti ověření:</strong> Nemůže volat, nemůže poslat fotku s papírkem.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="size-4 text-emerald-400" />
              3 zlatá pravidla + Fér jednání
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-1.5">
            <p>1. <strong className="text-foreground">Ověř fotku:</strong> Klikni na fotku a zkontroluj, jestli nepochází z e-shopu.</p>
            <p>2. <strong className="text-foreground">Ověř jiným kanálem:</strong> Zavolej mámě nebo kámošovi na původní kontakt.</p>
            <p>3. <strong className="text-foreground">Respektuj hranice:</strong> Poctivý prodejce ti vyfotí zboží s papírkem, ale nepošle občanku.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
