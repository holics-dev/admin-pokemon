import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sensitive } from "@/components/sensitive"

interface Summary {
  netResultCents?: number
  depositTotalCents?: number
  withdrawPaidCents?: number
  stakedCents?: number
  grossProfitCents?: number
  newUsers?: number
  ftd?: number
  activeUsers?: number
  houseLiabilityCents?: number
  heldBalanceCents?: number
  usersWithBalance?: number
  bonusDistributedCents?: number
  bonusDistributedCount?: number
  bonusConsumedCents?: number
  cashflowRealCents?: number
  runRateMonthCents?: number
  ltvCents?: number
  pctWhoWithdrew?: number
  avgBetsPerUser?: number
  pctNoSource?: number
  delta?: {
    netResultPct?: number
    depositPct?: number
    withdrawPct?: number
    stakedPct?: number
    grossProfitPct?: number
    newUsersPct?: number
    ftdPct?: number
    activeUsersPct?: number
  }
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100)
}

function fmtNum(n = 0) {
  return new Intl.NumberFormat("pt-BR").format(n)
}

function DeltaBadge({ pct }: { pct?: number }) {
  if (pct === undefined || pct === null) return null
  const positive = pct >= 0
  const color = positive ? "text-emerald-500" : "text-rose-500"
  const arrow = positive ? "▲" : "▼"
  return (
    <span className={`ml-2 text-xs font-medium ${color}`}>
      {arrow} {Math.abs(pct).toFixed(1)}%
    </span>
  )
}

interface DeltaCardProps {
  title: string
  value: React.ReactNode
  description?: string
  delta?: number
  tone?: "positive" | "negative" | "neutral"
}

function DeltaCard({ title, value, description, delta, tone = "neutral" }: DeltaCardProps) {
  const toneClass =
    tone === "positive" ? "text-emerald-500" : tone === "negative" ? "text-rose-500" : "text-foreground"
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold tracking-tight ${toneClass}`}>
          <Sensitive>{value}</Sensitive>
          <DeltaBadge pct={delta} />
        </div>
        {description ? <CardDescription className="mt-1 text-xs">{description}</CardDescription> : null}
      </CardContent>
    </Card>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mt-2">
      {children}
    </h2>
  )
}

export function ResultsGrowthCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Crescimento vs Periodo Anterior</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DeltaCard
          title="Caixa Liquido (PIX)"
          value={fmtBRL(d.netResultCents)}
          description="PIX in - PIX out, vs periodo anterior"
          delta={d.delta?.netResultPct}
          tone={(d.netResultCents ?? 0) >= 0 ? "positive" : "negative"}
        />
        <DeltaCard
          title="Depositos"
          value={fmtBRL(d.depositTotalCents)}
          delta={d.delta?.depositPct}
          description="vs periodo anterior"
        />
        <DeltaCard
          title="Total Apostado"
          value={fmtBRL(d.stakedCents)}
          delta={d.delta?.stakedPct}
          description="vs periodo anterior"
        />
        <DeltaCard
          title="Margem de Jogo (estatistica)"
          value={fmtBRL(d.grossProfitCents)}
          delta={d.delta?.grossProfitPct}
          description="apostado - pago aos vencedores (vira saldo, nao caixa)"
        />
        <DeltaCard
          title="Novos Cadastros"
          value={fmtNum(d.newUsers)}
          delta={d.delta?.newUsersPct}
          description="vs periodo anterior"
        />
        <DeltaCard
          title="FTD"
          value={fmtNum(d.ftd)}
          delta={d.delta?.ftdPct}
          description="vs periodo anterior"
        />
        <DeltaCard
          title="Jogadores Ativos"
          value={fmtNum(d.activeUsers)}
          delta={d.delta?.activeUsersPct}
          description="vs periodo anterior"
        />
        <DeltaCard
          title="Projecao Mensal (run rate)"
          value={fmtBRL(d.runRateMonthCents)}
          description="net diario medio x 30 dias"
          tone={(d.runRateMonthCents ?? 0) >= 0 ? "positive" : "negative"}
        />
      </div>
    </div>
  )
}

export function ResultsLiquidityCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Caixa, Passivo & Bonus</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DeltaCard
          title="Passivo Total"
          value={fmtBRL(d.houseLiabilityCents)}
          description={`Saldo total de ${fmtNum(d.usersWithBalance)} jogadores`}
          tone="negative"
        />
        <DeltaCard
          title="Saldo Retido"
          value={fmtBRL(d.heldBalanceCents)}
          description="Saques em processamento"
        />
        <DeltaCard
          title="Bonus Distribuido"
          value={fmtBRL(d.bonusDistributedCents)}
          description={`${fmtNum(d.bonusDistributedCount)} bonus dados no periodo`}
        />
        <DeltaCard
          title="Cashflow Real"
          value={fmtBRL(d.cashflowRealCents)}
          description="depositos - saques - bonus distribuido"
          tone={(d.cashflowRealCents ?? 0) >= 0 ? "positive" : "negative"}
        />
      </div>
    </div>
  )
}

export function ResultsEconomicsCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Unit Economics</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DeltaCard
          title="LTV por FTD"
          value={fmtBRL(d.ltvCents)}
          description="Receita historica / total FTD lifetime"
        />
        <DeltaCard
          title="% Sacadores / Pagantes"
          value={`${(d.pctWhoWithdrew ?? 0).toFixed(1)}%`}
          description="Quantos % dos pagantes ja sacaram"
        />
        <DeltaCard
          title="Apostas/Jogador"
          value={(d.avgBetsPerUser ?? 0).toFixed(1)}
          description="Frequencia media por jogador ativo"
        />
        <DeltaCard
          title="Cadastros Sem Origem"
          value={`${(d.pctNoSource ?? 0).toFixed(1)}%`}
          description="% sem UTM (gap de tracking)"
        />
      </div>
    </div>
  )
}
