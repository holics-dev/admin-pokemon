import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { DateRangeFilter } from "@/components/date-range-filter"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useGetAuditBonuses, useGetAuditBonusStats } from "@/api/generated/endpoints/audit/audit"
import type { BonusAuditItem } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}
function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}
function fmtDate(d: string | undefined | null) {
  return d ? format(new Date(d), "dd/MM/yyyy HH:mm") : "-"
}

function StatBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="mt-1 text-xl font-bold"><Sensitive>{value}</Sensitive></div>
        {sub && <div className="mt-0.5 text-xs text-muted-foreground"><Sensitive>{sub}</Sensitive></div>}
      </CardContent>
    </Card>
  )
}

export function BonusAuditPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<string>("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const navigate = useNavigate()

  const { data: response, isLoading } = useGetAuditBonuses({
    page: String(page),
    limit: String(limit),
    search: search || undefined,
    status: status === "all" ? undefined : (status as "active"),
    startDate: dateFrom || undefined,
    endDate: dateTo ? `${dateTo}T23:59:59` : undefined,
  })

  const { data: statsResponse } = useGetAuditBonusStats()
  const stats = statsResponse?.data?.stats

  const bonuses = response?.data?.bonuses ?? []
  const meta = response?.data?.meta

  const globalRolloverPercent = (stats?.totalRolloverTarget ?? 0) > 0
    ? Math.round(((stats?.totalRolloverProgress ?? 0) / (stats?.totalRolloverTarget ?? 1)) * 100)
    : 0

  const columns: Column<BonusAuditItem>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:opacity-80"
          onClick={() => navigate(`/audit/users/${row.userId}`)}
        >
          <div className="font-medium"><Sensitive>{row.userName} {row.userLastName}</Sensitive></div>
          <div className="text-xs text-muted-foreground"><Sensitive type="email">{row.userEmail}</Sensitive></div>
        </button>
      ),
      className: "min-w-[180px]",
    },
    {
      key: "coupon",
      header: "Cupom",
      cell: (row) => row.couponCode
        ? <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{row.couponCode}</code>
        : <span className="text-muted-foreground">-</span>,
    },
    {
      key: "amount",
      header: "Bonus",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.bonusAmount)}</Sensitive></span>,
    },
    {
      key: "rollover",
      header: "Rollover",
      cell: (row) => (
        <div className="min-w-[120px] space-y-1">
          <Progress value={row.rolloverPercent ?? 0} className="h-2" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span><Sensitive type="money">{fmtCurrency(row.rolloverProgress)}</Sensitive></span>
            <span>{row.rolloverPercent ?? 0}%</span>
          </div>
        </div>
      ),
    },
    {
      key: "target",
      header: "Meta",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.rolloverTarget)}</Sensitive>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status ?? "unknown"} />,
    },
    {
      key: "wallet",
      header: "Bonus Carteira",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.walletBonus)}</Sensitive>,
    },
    {
      key: "withdrawRollover",
      header: "Rollover Saque",
      cell: (row) => {
        const target = row.walletRolloverTarget ?? 0
        const progress = row.walletRolloverProgress ?? 0
        const pct = target > 0 ? Math.round((progress / target) * 100) : 0
        return (
          <div className="min-w-[120px] space-y-1">
            <Progress value={pct} className="h-2" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span><Sensitive type="money">{fmtCurrency(progress)}</Sensitive></span>
              <span>{pct}%</span>
            </div>
          </div>
        )
      },
    },
    {
      key: "activated",
      header: "Ativado",
      cell: (row) => <span className="whitespace-nowrap text-xs">{fmtDate(row.activatedAt)}</span>,
    },
    {
      key: "expires",
      header: "Expira",
      cell: (row) => {
        if (!row.expiresAt) return "-"
        const expired = new Date(row.expiresAt) < new Date()
        return (
          <span className={`whitespace-nowrap text-xs ${expired ? "text-destructive" : ""}`}>
            {fmtDate(row.expiresAt)}
          </span>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria de Bonus"
        description="Acompanhe todos os bonus, rollovers e uso de cupons dos usuarios"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox
          label="Total de Bonus"
          value={fmtNumber(stats?.totalBonuses)}
          sub={`${fmtCurrency(stats?.totalBonusAmount)} distribuidos`}
        />
        <StatBox
          label="Ativos"
          value={fmtNumber(stats?.activeBonuses)}
          sub={`${fmtCurrency(stats?.activeBonusAmount)} em jogo`}
        />
        <StatBox label="Concluidos" value={fmtNumber(stats?.completedBonuses)} />
        <StatBox label="Expirados" value={fmtNumber(stats?.expiredBonuses)} />
        <StatBox
          label="Global Rollover"
          value={`${globalRolloverPercent}%`}
          sub={`${fmtCurrency(stats?.totalRolloverProgress)} / ${fmtCurrency(stats?.totalRolloverTarget)}`}
        />
      </div>

      <DataTable
        columns={columns}
        data={bonuses}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email ou nome..."
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        actions={
          <>
          <DateRangeFilter
            from={dateFrom}
            to={dateTo}
            onFromChange={(v) => { setDateFrom(v); setPage(1) }}
            onToChange={(v) => { setDateTo(v); setPage(1) }}
          />
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos", active: "Ativo", completed: "Concluido", expired: "Expirado", forfeited: "Perdido" }[status] ?? status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">Ativo</SelectItem>
              <SelectItem value="completed">Concluido</SelectItem>
              <SelectItem value="expired">Expirado</SelectItem>
              <SelectItem value="forfeited">Perdido</SelectItem>
            </SelectContent>
          </Select>
          </>
        }
      />
    </div>
  )
}
