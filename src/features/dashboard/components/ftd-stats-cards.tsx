import {
  ArrowDown01Icon,
  MoneyBag01Icon,
  PercentIcon,
  UserAccountIcon,
  UserAdd01Icon,
  UserCheck01Icon,
} from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { DashboardMetrics } from "@/api/generated/models"

interface FTDCardProps {
  title: string
  value: React.ReactNode
  description?: string
  icon: typeof UserAccountIcon
}

function FTDCard({ title, value, description, icon }: FTDCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <SolarIcon icon={icon} strokeWidth={2} className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold"><Sensitive>{value}</Sensitive></div>
        {description && <p className="mt-1 text-xs text-muted-foreground"><Sensitive>{description}</Sensitive></p>}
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

function fmtPercent(n: number | undefined) {
  return `${(n ?? 0).toFixed(1)}%`
}

export function FTDStatsCards({ metrics }: { metrics?: DashboardMetrics }) {
  const cards: FTDCardProps[] = [
    {
      title: "Cadastros Hoje",
      value: fmt(metrics?.registrationsToday),
      icon: UserAdd01Icon,
    },
    {
      title: "FTD Hoje",
      value: fmt(metrics?.ftdToday),
      icon: ArrowDown01Icon,
      description: `${fmtPercent(metrics?.ftdRateTodayPercent)} conversao`,
    },
    {
      title: "FTD Mesmo Dia",
      value: fmt(metrics?.sameDayFTDToday),
      icon: UserCheck01Icon,
      description: "Cadastrou + depositou hoje",
    },
    {
      title: "FTD Atrasado",
      value: fmt(metrics?.delayedFTDToday),
      icon: UserAccountIcon,
      description: "Cadastrou antes, depositou hoje",
    },
    {
      title: "Taxa FTD (Total)",
      value: fmtPercent(metrics?.ftdRatePercent),
      icon: PercentIcon,
      description: `${fmt(metrics?.totalFTDUsers)} de ${fmt(metrics?.totalUsers)}`,
    },
    {
      title: "Media Primeiro Deposito",
      value: <Sensitive type="money">{fmtCurrency(metrics?.avgFirstDeposit)}</Sensitive>,
      icon: MoneyBag01Icon,
    },
    {
      title: "Media Deposito/Usuario",
      value: <Sensitive type="money">{fmtCurrency(metrics?.avgDepositPerUser)}</Sensitive>,
      icon: MoneyBag01Icon,
    },
    {
      title: "Depositantes Unicos",
      value: fmt(metrics?.uniqueDepositors),
      icon: UserAccountIcon,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
      {cards.map((card) => (
        <FTDCard key={card.title} {...card} />
      ))}
    </div>
  )
}
