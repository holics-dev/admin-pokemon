import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sensitive } from "@/components/sensitive"

function fmt(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format((n ?? 0) / 100)
}

function StatCard({ title, value, description, color }: { title: string; value: React.ReactNode; description?: string; color?: string }) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-xl font-bold leading-none ${color ?? ""}`}><Sensitive>{value}</Sensitive></div>
        {description && <p className="mt-1.5 text-[11px] text-muted-foreground leading-tight"><Sensitive>{description}</Sensitive></p>}
      </CardContent>
    </Card>
  )
}

function FunnelBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total * 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{fmt(value)} <span className="text-muted-foreground">({pct.toFixed(1)}%)</span></span>
      </div>
      <div className="h-2 rounded-full bg-muted">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  )
}

interface ExtendedData {
  [key: string]: unknown
}

export function OverviewExtended({ data }: { data?: ExtendedData }) {
  if (!data) return null
  const d = data

  return (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
      <StatCard title="Usuarios Online" value={fmt(d.online_users as number)} color="text-green-500" description="Ativos nos ultimos 5 min" />
      <StatCard title="Ativos no Periodo" value={fmt(d.active_users_today as number)} description="Com atividade no periodo" />
      <StatCard title="Velocidade Cadastro → Deposito" value={`${d.ftd_velocity_hours ?? '—'}h`} description="Tempo medio ate o 1o deposito" />
      <StatCard title="Mercados Vencidos" value={fmt(d.overdue_markets as number)} description="Sem resolucao apos prazo" />
    </div>
  )
}

export function UsersExtended({ data }: { data?: ExtendedData }) {
  if (!data) return null
  const d = data
  const total = (d.new_users as number ?? 0) + (d.active_users as number ?? 0) + (d.mature_users as number ?? 0)

  return (
    <>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <StatCard title="Novos (< 7 dias)" value={fmt(d.new_users as number)} description={total > 0 ? `${((d.new_users as number ?? 0) / total * 100).toFixed(1)}% do total` : undefined} />
        <StatCard title="Ativos (7-30 dias)" value={fmt(d.active_users as number)} />
        <StatCard title="Maduros (> 30 dias)" value={fmt(d.mature_users as number)} />
        <StatCard title="Lucrando" value={fmt(d.profitable_users as number)} color="text-green-500" description="Saldo + saques > depositos" />
        <StatCard title="No Prejuizo" value={fmt(d.losing_users as number)} color="text-red-500" description="Saldo + saques < depositos" />
        <StatCard title="Empate" value={fmt(d.breakeven_users as number)} description="Saldo + saques = depositos" />
        <StatCard title="Taxa de Onboarding" value={`${d.onboarding_rate ?? 0}%`} description={`${fmt(d.onboarded as number)} completaram`} />
        <StatCard title="Verificacao de Email" value={`${d.email_verify_rate ?? 0}%`} description={`${fmt(d.email_verified as number)} verificados`} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Funil do Usuario</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FunnelBar label="Cadastrados" value={d.registered as number ?? 0} total={d.registered as number ?? 1} color="bg-blue-500" />
          <FunnelBar label="Email Verificado" value={d.verified as number ?? 0} total={d.registered as number ?? 1} color="bg-blue-400" />
          <FunnelBar label="Onboarding Completo" value={d.onboarded as number ?? 0} total={d.registered as number ?? 1} color="bg-cyan-500" />
          <FunnelBar label="Depositaram" value={d.deposited as number ?? 0} total={d.registered as number ?? 1} color="bg-green-500" />
          <FunnelBar label="Apostaram" value={d.traded as number ?? 0} total={d.registered as number ?? 1} color="bg-emerald-500" />
          <FunnelBar label="Bonus Completado" value={d.bonus_completed as number ?? 0} total={d.registered as number ?? 1} color="bg-amber-500" />
        </CardContent>
      </Card>
    </>
  )
}

export function MarketsExtended({ data }: { data?: ExtendedData }) {
  if (!data) return null
  const d = data
  const totalResolved = (d.total_resolved as number) ?? 1

  return (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
      <StatCard title="Resultado YES" value={fmt(d.yes_count as number)} color="text-green-500" description={`${totalResolved > 0 ? ((d.yes_count as number ?? 0) / totalResolved * 100).toFixed(1) : 0}% dos resolvidos`} />
      <StatCard title="Resultado NO" value={fmt(d.no_count as number)} color="text-red-500" description={`${totalResolved > 0 ? ((d.no_count as number ?? 0) / totalResolved * 100).toFixed(1) : 0}%`} />
      <StatCard title="Resultado VOID" value={fmt(d.void_count as number)} color="text-amber-500" description={`${totalResolved > 0 ? ((d.void_count as number ?? 0) / totalResolved * 100).toFixed(1) : 0}%`} />
      <StatCard title="Mercados Vencidos" value={fmt(d.overdue_markets as number)} description="Sem resolucao apos prazo" />
    </div>
  )
}

export function FinancialExtended({ data }: { data?: ExtendedData }) {
  if (!data) return null
  const d = data

  return (
    <>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <StatCard title="Taxa Sucesso Deposito" value={`${d.deposit_success_rate ?? 0}%`} color={(d.deposit_success_rate as number ?? 0) >= 80 ? "text-green-500" : "text-red-500"} />
        <StatCard title="Depositos Confirmados" value={fmt(d.deposits_confirmed as number)} />
        <StatCard title="Depositos Falhados" value={fmt(d.deposits_failed as number)} />
        <StatCard title="Depositos Pendentes" value={fmt(d.deposits_pending as number)} description={`${fmt(d.deposits_expired as number)} expiraram`} />
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <StatCard title="Saques Completados" value={fmt(d.completed as number)} />
        <StatCard title="Saques Rejeitados" value={fmt(d.rejected as number)} />
        <StatCard title="Saques Pendentes" value={fmt((d.pending_w as number ?? 0) + (d.processing as number ?? 0))} description={`${fmt(d.processing as number)} processando`} />
        <StatCard title="Tempo Medio Saque" value={d.avg_hours_to_complete ? `${d.avg_hours_to_complete}h` : '—'} description="Da solicitacao ate pagamento" />
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <StatCard title="Bonus Distribuido" value={<Sensitive type="money">{fmtCurrency(d.total_bonus_given as number)}</Sensitive>} description="Total de bonus dados" />
        <StatCard title="Bonus Ativos" value={fmt(d.active_bonuses as number)} description="Em andamento" />
        <StatCard title="Rollover Completo" value={fmt(d.completed_bonuses as number)} color="text-green-500" description={fmtCurrency(d.completed_bonus_amount as number)} />
        <StatCard title="Bonus Expirados" value={fmt(d.expired_bonuses as number)} color="text-red-500" description="Nao completaram rollover" />
      </div>
    </>
  )
}
