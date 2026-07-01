import { PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { format } from "date-fns"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useGetBonusCoupons } from "@/api/generated/endpoints/bonus-coupons/bonus-coupons"
import type { BonusCoupon } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

const columns: Column<BonusCoupon>[] = [
  {
    key: "code",
    header: "Codigo",
    cell: (row) => <code className="rounded bg-muted px-2 py-1 text-sm font-mono">{row.code}</code>,
  },
  {
    key: "bonusAmount",
    header: "Valor do Bonus",
    cell: (row) => <Sensitive type="money">{fmtCurrency(row.bonusAmount)}</Sensitive>,
    className: "text-right",
  },
  {
    key: "bonusPercentage",
    header: "Bonus %",
    cell: (row) => (row.bonusPercentage != null ? `${row.bonusPercentage}%` : "-"),
    className: "text-right",
  },
  {
    key: "rollover",
    header: "Rollover",
    cell: (row) => `${row.rolloverMultiplier ?? 0}x`,
    className: "text-right",
  },
  {
    key: "usage",
    header: "Uso",
    cell: (row) => {
      const used = row.usedCount ?? 0
      const max = row.maxUses ?? 0
      const pct = max > 0 ? (used / max) * 100 : 0
      return (
        <div className="space-y-1">
          <Progress value={pct} className="h-2" />
          <span className="text-xs text-muted-foreground">
            {used} / {max > 0 ? max : "\u221E"}
          </span>
        </div>
      )
    },
  },
  {
    key: "firstDeposit",
    header: "Primeiro Deposito",
    cell: (row) =>
      row.firstDepositOnly ? (
        <Badge variant="secondary">Somente Primeiro Deposito</Badge>
      ) : (
        <span className="text-muted-foreground">-</span>
      ),
  },
  {
    key: "expires",
    header: "Expira em",
    cell: (row) =>
      row.expiresAt ? format(new Date(row.expiresAt), "dd/MM/yyyy") : "Nunca",
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => (
      <StatusBadge status={row.isActive ? "active" : "inactive"} />
    ),
  },
]

export function CouponsPage() {
  const { data: response, isLoading } = useGetBonusCoupons()

  const coupons = response?.data?.coupons ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cupons de Bonus"
        description="Gerencie codigos de cupom promocionais"
      />
      <DataTable
        columns={columns}
        data={coupons}
        total={coupons.length}
        page={1}
        limit={coupons.length || 10}
        isLoading={isLoading}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        actions={
          <Button>
            <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
            Criar Cupom
          </Button>
        }
      />
    </div>
  )
}
