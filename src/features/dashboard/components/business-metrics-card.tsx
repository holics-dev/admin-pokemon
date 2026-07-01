import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sensitive } from "@/components/sensitive"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

function fmt(n: number) {
  return new Intl.NumberFormat("pt-BR").format(n)
}

interface MetricProps {
  label: string
  value: string
  color?: string
  sub?: string
}

function Metric({ label, value, color, sub }: MetricProps) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold leading-tight ${color ?? ""}`}><Sensitive type="money">{value}</Sensitive></p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  )
}

export function BusinessMetricsCard({ data, housePnl }: { data?: Record<string, unknown>; housePnl?: Record<string, unknown> }) {
  if (!data) return null

  const biz = data ?? {}
  const ggr = (biz.ggr as number) ?? 0
  const ggrTotal = (biz.ggrTotal as number) ?? 0
  const ngr = (biz.ngr as number) ?? 0
  const rtp = (biz.rtp as number) ?? 0
  const arpu = (biz.arpu as number) ?? 0
  const avgBet = (biz.avgBetSize as number) ?? 0
  const betsPerUser = (biz.betsPerUser as number) ?? 0
  const redepositors = (biz.redepositors as number) ?? 0
  const redepositVolume = (biz.redepositVolume as number) ?? 0
  const bonusUsed = (biz.bonusUsed as number) ?? 0
  const bonusWagered = (biz.bonusWagered as number) ?? 0
  const realWagered = (biz.realWagered as number) ?? 0

  const pnl = housePnl ?? {}
  const margin = (pnl.marginPercent as number) ?? 0
  const totalBets = (pnl.totalBets as number) ?? 0
  const wagered = (pnl.wagered as number) ?? 0

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Receita e Performance (Periodo)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
          <Metric
            label="Lucro Bruto (GGR)"
            value={fmtCurrency(ggr)}
            color={ggr >= 0 ? "text-green-600" : "text-red-600"}
            sub={`Apostado - Pago (somente saldo real). Total historico: ${fmtCurrency(ggrTotal)}`}
          />
          <Metric
            label="Lucro Liquido (NGR)"
            value={fmtCurrency(ngr)}
            color={ngr >= 0 ? "text-green-600" : "text-red-600"}
            sub="Lucro bruto descontando bonus completados"
          />
          <Metric
            label="Margem da Casa"
            value={`${margin}%`}
            color={margin >= 0 ? "text-green-600" : "text-red-600"}
            sub="Porcentagem do volume que fica com a casa"
          />
          <Metric
            label="Retorno ao Jogador (RTP)"
            value={`${rtp}%`}
            color={rtp <= 80 ? "text-green-600" : "text-red-600"}
            sub="Quanto do apostado volta pro jogador. Ideal: abaixo de 80%"
          />
          <Metric
            label="Receita por Apostador (ARPU)"
            value={fmtCurrency(arpu)}
            sub="Lucro medio gerado por cada apostador unico"
          />
          <Metric
            label="Volume Total Apostado"
            value={fmtCurrency(wagered)}
            sub={`Dinheiro real: ${fmtCurrency(realWagered)} · Com bonus: ${fmtCurrency(bonusWagered)}`}
          />
          <Metric
            label="Quantidade de Apostas"
            value={fmt(totalBets)}
            sub={`Media de ${betsPerUser.toFixed(1)} apostas por usuario`}
          />
          <Metric
            label="Valor Medio por Aposta"
            value={fmtCurrency(avgBet)}
            sub="Quanto cada aposta vale em media"
          />
          <Metric
            label="Usuarios que Redepositaram"
            value={fmt(redepositors)}
            sub={`Depositaram ${fmtCurrency(redepositVolume)} no total`}
          />
          <Metric
            label="Bonus Completados"
            value={fmtCurrency(bonusUsed)}
            sub="Valor de bonus que os usuarios completaram o rollover"
          />
        </div>
      </CardContent>
    </Card>
  )
}
