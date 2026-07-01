import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface RetentionBucket {
  denom: number
  yes: number
  pct: number | null
}

interface Retention {
  windowFrom?: string
  windowTo?: string
  cohortSize: number
  d1: RetentionBucket
  d7: RetentionBucket
  d30: RetentionBucket
  returned: RetentionBucket
}

function pctLabel(b?: RetentionBucket) {
  if (!b) return "-"
  if (b.pct === null) return "—"
  return `${b.pct.toFixed(1)}%`
}

export function ResultsRetentionCard({ data }: { data?: Retention }) {
  const d = data
  return (
    <Card>
      <CardHeader>
        <CardTitle>Retencao por Coorte de FTD</CardTitle>
        <CardDescription>
          Coorte: ultimos 60 dias de novos depositantes (janela fixa, ignora o filtro acima — precisa de tempo decorrido pra fazer sentido).
          {d?.cohortSize !== undefined ? ` ${d.cohortSize} jogadores na coorte.` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div>
            <div className="text-xs uppercase text-muted-foreground">D1</div>
            <div className="text-2xl font-bold">{pctLabel(d?.d1)}</div>
            <div className="text-xs text-muted-foreground">{d?.d1.yes ?? 0} / {d?.d1.denom ?? 0}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground">D7</div>
            <div className="text-2xl font-bold">{pctLabel(d?.d7)}</div>
            <div className="text-xs text-muted-foreground">{d?.d7.yes ?? 0} / {d?.d7.denom ?? 0}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground">D30</div>
            <div className="text-2xl font-bold">{pctLabel(d?.d30)}</div>
            <div className="text-xs text-muted-foreground">{d?.d30.yes ?? 0} / {d?.d30.denom ?? 0}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground">Voltou ao menos 1x</div>
            <div className="text-2xl font-bold text-emerald-500">{pctLabel(d?.returned)}</div>
            <div className="text-xs text-muted-foreground">{d?.returned.yes ?? 0} / {d?.returned.denom ?? 0}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface Operations {
  amlOpenCount: number
  amlOpenAmountCents: number
  amlOpenHighCount: number
  avgWithdrawalMinutes: number
  completedWithdrawals: number
  manualApprovalPct: number
}

export function ResultsOperationsCard({ data }: { data?: Operations }) {
  const d = data
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tempo Medio de Saque</CardTitle>
        <CardDescription>
          Tempo entre o jogador solicitar o saque e o dinheiro cair na conta dele
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-6">
          <div>
            <div className="text-4xl font-bold tracking-tight">{(d?.avgWithdrawalMinutes ?? 0).toFixed(1)} <span className="text-xl font-normal text-muted-foreground">min</span></div>
            <div className="text-xs text-muted-foreground mt-1">Media de {d?.completedWithdrawals ?? 0} saques processados no periodo</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
