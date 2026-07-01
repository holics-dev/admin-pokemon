import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sensitive } from "@/components/sensitive"

function fmtDate(d: string) {
  return new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
}

const TYPE_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  registro: { label: "Registro", variant: "secondary" },
  deposito: { label: "Deposito", variant: "default" },
  saque: { label: "Saque", variant: "destructive" },
}

export function RecentActivityCard({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Atividade Recente</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.map((item, i) => {
            const type = TYPE_LABELS[item.type as string] ?? { label: item.type as string, variant: "outline" as const }
            return (
              <div key={i} className="flex items-center justify-between gap-2 border-b pb-2 last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant={type.variant} className="shrink-0 text-xs">{type.label}</Badge>
                  <span className="truncate text-sm"><Sensitive>{item.detail as string}</Sensitive></span>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(item.ts as string)}</span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
