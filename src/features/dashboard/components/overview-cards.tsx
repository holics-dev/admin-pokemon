import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

function fmt(n: unknown) {
  return new Intl.NumberFormat("pt-BR").format((n as number) ?? 0)
}

interface MetricRowProps {
  label: string
  value: React.ReactNode
}

function MetricRow({ label, value }: MetricRowProps) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium"><Sensitive>{value}</Sensitive></span>
    </div>
  )
}

export function OverviewCards({ metrics }: { metrics?: Record<string, unknown> }) {
  const m = metrics ?? {}
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Usuarios</CardTitle>
          <CardDescription>Metricas de registro</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <MetricRow label="Total de Usuarios" value={fmt(m.totalUsers)} />
          <MetricRow label="Usuarios Ativos" value={fmt(m.activeUsers)} />
          <MetricRow label="Novos no Periodo" value={fmt(m.newUsersInRange)} />
          <MetricRow label="Novos Esta Semana" value={fmt(m.newUsersThisWeek)} />
          <MetricRow label="Novos Este Mes" value={fmt(m.newUsersThisMonth)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mercados e Eventos</CardTitle>
          <CardDescription>Conteudo da plataforma</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <MetricRow label="Total de Mercados" value={fmt(m.totalMarkets)} />
          <MetricRow label="Mercados Ativos" value={fmt(m.activeMarkets)} />
          <MetricRow label="Mercados Resolvidos" value={fmt(m.resolvedMarkets)} />
          <MetricRow label="Total de Eventos" value={fmt(m.totalEvents)} />
          <MetricRow label="Eventos Ativos" value={fmt(m.activeEvents)} />
        </CardContent>
      </Card>
    </div>
  )
}
