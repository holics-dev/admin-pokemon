import {
  UserAccountIcon,
  ArrowDown01Icon,
  PercentCircleIcon,
  Wallet03Icon,
} from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface FtdCardProps {
  title: string
  value: React.ReactNode
  description?: string
  icon: typeof UserAccountIcon
}

function FtdCard({ title, value, description, icon }: FtdCardProps) {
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
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format((n ?? 0) / 100)
}

export function FtdCards({ metrics }: { metrics?: Record<string, unknown> }) {
  const m = metrics ?? {}

  const registrations = (m.registrationsInRange as number) ?? (m.newUsersInRange as number) ?? 0
  const ftdInRange = (m.ftdInRange as number) ?? 0
  const sameDayFTD = (m.sameDayFTD as number) ?? 0
  const ftdRate = registrations > 0 ? ((sameDayFTD / registrations) * 100).toFixed(1) : "0.0"
  const ftdRateAllTime = (m.ftdRatePercent as number) ?? 0
  const totalFTD = (m.totalFTDUsers as number) ?? 0
  const totalUsers = (m.totalUsers as number) ?? 0

  const cards: FtdCardProps[] = [
    {
      title: "Registros no Periodo",
      value: fmt(registrations),
      icon: UserAccountIcon,
    },
    {
      title: "FTD no Periodo",
      value: fmt(ftdInRange),
      icon: ArrowDown01Icon,
      description: `${ftdRate}% conversao`,
    },
    {
      title: "FTD Mesmo Dia",
      value: fmt(sameDayFTD),
      icon: UserAccountIcon,
      description: "Registrou e depositou no periodo",
    },
    {
      title: "FTD Atrasado",
      value: fmt(ftdInRange - sameDayFTD),
      icon: UserAccountIcon,
      description: "Registrou antes, depositou no periodo",
    },
    {
      title: "Taxa FTD (All Time)",
      value: `${ftdRateAllTime}%`,
      icon: PercentCircleIcon,
      description: `${fmt(totalFTD)} de ${fmt(totalUsers)}`,
    },
    {
      title: "Ticket Medio (1o Deposito)",
      value: <Sensitive type="money">{fmtCurrency(m.avgFirstDeposit as number)}</Sensitive>,
      icon: Wallet03Icon,
    },
    {
      title: "Ticket Medio / Deposito",
      value: <Sensitive type="money">{fmtCurrency(m.avgDepositPerUser as number)}</Sensitive>,
      icon: Wallet03Icon,
    },
    {
      title: "Depositantes Unicos (Periodo)",
      value: fmt(m.uniqueDepositorsInRange as number),
      icon: Wallet03Icon,
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <FtdCard key={card.title} {...card} />
      ))}
    </div>
  )
}
