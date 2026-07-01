import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sensitive } from "@/components/sensitive"

interface Summary {
  netResultCents?: number
  depositTotalCents?: number
  depositCount?: number
  withdrawPaidCents?: number
  withdrawPaidCount?: number
  withdrawPendingCents?: number
  withdrawPendingCount?: number
  stakedCents?: number
  payoutCents?: number
  grossProfitCents?: number
  houseMarginPct?: number
  activeUsers?: number
  nTrades?: number
  avgBetCents?: number
  maxBetCents?: number
  newUsers?: number
  ftd?: number
  ftdSamePeriod?: number
  ftdLate?: number
  redepositCount?: number
  redepositCents?: number
  payingUsers?: number
  payingUsersWhoBet?: number
  arpuCents?: number
  arppuCents?: number
  avgDepositCents?: number
  conversionPct?: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100)
}

function fmtNum(n = 0) {
  return new Intl.NumberFormat("pt-BR").format(n)
}

interface BigCardProps {
  title: string
  value: React.ReactNode
  description?: string
  tone?: "positive" | "negative" | "neutral"
}

function BigCard({ title, value, description, tone = "neutral" }: BigCardProps) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-500"
      : tone === "negative"
        ? "text-rose-500"
        : "text-foreground"
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold tracking-tight ${toneClass}`}>
          <Sensitive>{value}</Sensitive>
        </div>
        {description ? (
          <CardDescription className="mt-1 text-xs">{description}</CardDescription>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function ResultsHeadlineCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  const net = d.netResultCents ?? 0
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <BigCard
        title="Caixa Liquido (PIX)"
        value={fmtBRL(net)}
        description="Dinheiro que ENTROU em PIX menos o que SAIU em PIX (depositos - saques - pendentes)"
        tone={net >= 0 ? "positive" : "negative"}
      />
      <BigCard
        title="Total Depositado"
        value={fmtBRL(d.depositTotalCents)}
        description={`Quanto os jogadores colocaram (${fmtNum(d.depositCount)} depositos)`}
        tone="positive"
      />
      <BigCard
        title="Total Sacado"
        value={fmtBRL((d.withdrawPaidCents ?? 0) + (d.withdrawPendingCents ?? 0))}
        description={`Pago ${fmtBRL(d.withdrawPaidCents)} + Pendente ${fmtBRL(d.withdrawPendingCents)}`}
        tone="negative"
      />
      <BigCard
        title="Total Apostado"
        value={fmtBRL(d.stakedCents)}
        description={`Movimento dentro da plataforma (${fmtNum(d.nTrades)} apostas)`}
      />
      <BigCard
        title="Margem da Casa"
        value={`${(d.houseMarginPct ?? 0).toFixed(2)}%`}
        description={`% do total apostado que vira margem de jogo (estatistico): ${fmtBRL(d.grossProfitCents)}`}
        tone={(d.houseMarginPct ?? 0) >= 5 ? "positive" : "negative"}
      />
      <BigCard
        title="Jogadores Ativos"
        value={fmtNum(d.activeUsers)}
        description="Pessoas que apostaram no periodo"
      />
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mt-2">
      {children}
    </h2>
  )
}

export function ResultsAcquisitionCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Aquisicao</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <BigCard
          title="Novos Cadastros"
          value={fmtNum(d.newUsers)}
          description="Pessoas que se inscreveram no periodo"
        />
        <BigCard
          title="Novos que Depositaram"
          value={fmtNum(d.ftdSamePeriod)}
          description="Cadastraram e ja colocaram dinheiro"
        />
        <BigCard
          title="Primeiro Deposito"
          value={fmtNum(d.ftd)}
          description="Total de 1os depositos (novos + antigos)"
          tone="positive"
        />
        <BigCard
          title="Conversao"
          value={`${(d.conversionPct ?? 0).toFixed(1)}%`}
          description="Cadastros que viraram depositante"
          tone={(d.conversionPct ?? 0) >= 20 ? "positive" : "neutral"}
        />
        <BigCard
          title="FTD Atrasado"
          value={fmtNum(d.ftdLate)}
          description="Cadastrou antes, depositou agora (re-engajamento)"
        />
      </div>
    </div>
  )
}

export function ResultsEngagementCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Engajamento</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <BigCard
          title="Depositantes Unicos"
          value={fmtNum(d.payingUsers)}
          description="Pessoas diferentes que colocaram dinheiro"
        />
        <BigCard
          title="Redepositos"
          value={fmtNum(d.redepositCount)}
          description={`${fmtBRL(d.redepositCents)} em recargas`}
          tone="positive"
        />
        <BigCard
          title="Aposta Media"
          value={fmtBRL(d.avgBetCents)}
          description="Valor medio por aposta"
        />
        <BigCard
          title="Maior Aposta"
          value={fmtBRL(d.maxBetCents)}
          description="Maior aposta unica no periodo"
        />
      </div>
    </div>
  )
}

export function ResultsPerformanceCards({ data }: { data?: Summary }) {
  const d = data ?? {}
  return (
    <div className="space-y-3">
      <SectionTitle>Performance por Jogador</SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <BigCard
          title="Apostado por Jogador Ativo"
          value={fmtBRL(d.arpuCents)}
          description="ARPU - media de quanto cada jogador ativo apostou"
        />
        <BigCard
          title="Apostado por Pagante"
          value={fmtBRL(d.arppuCents)}
          description="ARPPU - quanto cada jogador que ja depositou apostou"
        />
        <BigCard
          title="Deposito Medio"
          value={fmtBRL(d.avgDepositCents)}
          description="Valor medio por deposito confirmado"
        />
      </div>
    </div>
  )
}
