import { PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useGetFeeRules } from "@/api/generated/endpoints/fee-rules/fee-rules"
import type { FeeRule } from "@/api/generated/models"

function fmtCurrency(n: number | null | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtFeeValue(value: number | null | undefined, isPercentage: boolean | undefined) {
  if (value == null) return "-"
  return isPercentage ? `${value}%` : fmtCurrency(value)
}

const columns: Column<FeeRule>[] = [
  {
    key: "feeName",
    header: "Nome da Regra",
    cell: (row) => <span className="font-medium">{row.feeName}</span>,
  },
  {
    key: "type",
    header: "Tipo",
    cell: (row) => (
      <Badge variant="outline">{row.isPercentage ? "Percentual" : "Fixo"}</Badge>
    ),
  },
  {
    key: "makerFee",
    header: "Taxa Maker",
    cell: (row) => fmtFeeValue(row.makerFee, row.isPercentage),
    className: "text-right",
  },
  {
    key: "takerFee",
    header: "Taxa Taker",
    cell: (row) => fmtFeeValue(row.takerFee, row.isPercentage),
    className: "text-right",
  },
  {
    key: "fee",
    header: "Taxa",
    cell: (row) => fmtFeeValue(row.fee, row.isPercentage),
    className: "text-right",
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => (
      <StatusBadge status={row.isActive ? "active" : "inactive"} />
    ),
  },
]

export function FeeEnginePage() {
  const { data: response, isLoading } = useGetFeeRules()

  const feeRules = response?.data?.feeRules ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Motor de Taxas"
        description="Gerencie regras de taxa e analise de receita"
      />
      <DataTable
        columns={columns}
        data={feeRules}
        total={feeRules.length}
        page={1}
        limit={feeRules.length || 10}
        isLoading={isLoading}
        onPageChange={() => {}}
        onLimitChange={() => {}}
        actions={
          <Button>
            <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
            Adicionar Regra
          </Button>
        }
      />
    </div>
  )
}
