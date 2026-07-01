import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  MoneyBag01Icon,
  Store02Icon,
  Ticket02Icon,
  UserAccountIcon,
  PercentCircleIcon,
  Wallet03Icon,
} from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { Sensitive } from "@/components/sensitive"

interface StatCardProps {
  title: string
  value: React.ReactNode
  description?: string
  icon: typeof UserAccountIcon
}

function StatCard({ title, value, description, icon }: StatCardProps) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>{title}</CardTitle>
        <SolarIcon icon={icon} strokeWidth={2} className="size-3.5 shrink-0 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-xl font-bold leading-none"><Sensitive>{value}</Sensitive></div>
        {description && <p className="mt-1.5 text-[11px] text-muted-foreground leading-tight"><Sensitive>{description}</Sensitive></p>}
      </CardContent>
    </Card>
  )
}

function fmt(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format((n ?? 0) / 100)
}

export function StatsCards({ metrics, mode = "overview" }: { metrics?: Record<string, unknown>; mode?: "overview" | "financial" }) {
  const m = metrics ?? {}

  const registrations = (m.registrationsInRange as number) ?? (m.newUsersInRange as number) ?? 0
  const ftdInRange = (m.ftdInRange as number) ?? 0
  const sameDayFTD = (m.sameDayFTD as number) ?? 0
  const ftdRate = registrations > 0 ? ((sameDayFTD / registrations) * 100).toFixed(1) : "0.0"
  const ftdRateAllTime = (m.ftdRatePercent as number) ?? 0
  const totalFTD = (m.totalFTDUsers as number) ?? 0
  const totalUsers = (m.totalUsers as number) ?? 0
  const depositsCount = (m.depositsInRange as number) ?? 0
  const uniqueDepositors = (m.uniqueDepositorsInRange as number) ?? 0
  const avgDepositsPerUser = depositsCount > 0 && uniqueDepositors > 0 ? (depositsCount / uniqueDepositors).toFixed(1) : "0"
  const pendingWithdrawals = (m.pendingWithdrawalsCount as number) ?? 0

  const overviewCards: StatCardProps[] = [
    {
      title: "Total Depositado (Periodo)",
      value: <Sensitive type="money">{fmtCurrency(m.depositAmountInRange as number)}</Sensitive>,
      icon: ArrowDown01Icon,
      description: `${fmt(depositsCount)} depositos de ${fmt(uniqueDepositors)} pessoas (${avgDepositsPerUser}x por pessoa)`,
    },
    {
      title: "Total Sacado (Periodo)",
      value: <Sensitive type="money">{fmtCurrency(m.withdrawalAmountInRange as number)}</Sensitive>,
      icon: ArrowUp01Icon,
      description: `${fmt(m.withdrawalsInRange as number)} saques realizados · ${fmt(pendingWithdrawals)} aguardando`,
    },
    {
      title: "Volume Apostado (Periodo)",
      value: <Sensitive type="money">{fmtCurrency(m.volumeInRange as number)}</Sensitive>,
      icon: MoneyBag01Icon,
      description: `${fmt(m.ordersInRange as number)} apostas feitas por ${fmt(m.uniqueBettorsInRange as number)} apostadores`,
    },
    {
      title: "Saldo da Casa",
      value: <Sensitive type="money">{fmtCurrency(m.houseBalance as number)}</Sensitive>,
      icon: Ticket02Icon,
      description: `${fmt(m.activeEvents as number)} eventos ativos no momento`,
    },
    {
      title: "Saldo Real dos Jogadores",
      value: <Sensitive type="money">{fmtCurrency(m.totalRealBalance as number)}</Sensitive>,
      icon: Wallet03Icon,
      description: "Saldo real (fora bonus) somado de todos os jogadores",
    },
    {
      title: "Saldo Bonus dos Jogadores",
      value: <Sensitive type="money">{fmtCurrency(m.totalBonusBalance as number)}</Sensitive>,
      icon: MoneyBag01Icon,
      description: "Saldo de bonus somado de todos os jogadores",
    },
    {
      title: "Total de Usuarios",
      value: fmt(totalUsers),
      icon: UserAccountIcon,
      description: `${fmt(registrations)} novos cadastros no periodo`,
    },
    {
      title: "Primeiro Deposito (FTD)",
      value: fmt(ftdInRange),
      icon: ArrowDown01Icon,
      description: `${ftdRate}% dos novos cadastros depositaram · ${fmt(sameDayFTD)} no mesmo dia`,
    },
    {
      title: "Mercados Criados",
      value: fmt(m.marketsCreatedInRange as number),
      icon: Store02Icon,
      description: `${fmt(m.activeMarkets as number)} ativos agora · ${fmt(m.marketsResolvedInRange as number)} ja resolvidos`,
    },
    {
      title: "Conversao FTD (Historico)",
      value: `${ftdRateAllTime}%`,
      icon: PercentCircleIcon,
      description: `${fmt(totalFTD)} ja depositaram de ${fmt(totalUsers)} cadastrados`,
    },
  ]

  const financialCards: StatCardProps[] = [
    {
      title: "Ticket Medio (1o Deposito)",
      value: <Sensitive type="money">{fmtCurrency(m.avgFirstDeposit as number)}</Sensitive>,
      icon: Wallet03Icon,
      description: "Valor medio do primeiro deposito dos usuarios",
    },
    {
      title: "Ticket Medio (Geral)",
      value: <Sensitive type="money">{fmtCurrency(m.avgDepositPerUser as number)}</Sensitive>,
      icon: Wallet03Icon,
      description: "Valor medio considerando todos os depositos",
    },
    {
      title: "FTD no Mesmo Dia",
      value: fmt(sameDayFTD),
      icon: UserAccountIcon,
      description: "Usuarios que cadastraram e depositaram no mesmo dia",
    },
    {
      title: "FTD Atrasado",
      value: fmt(ftdInRange - sameDayFTD),
      icon: UserAccountIcon,
      description: "Usuarios que cadastraram antes e depositaram no periodo",
    },
  ]

  const cards = mode === "financial" ? financialCards : overviewCards

  return (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.title} {...card} />
      ))}
    </div>
  )
}
