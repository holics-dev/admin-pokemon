import { format } from "date-fns"
import { useState } from "react"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { useGetMarkets, useResolveMarket } from "@/api/generated/endpoints/markets/markets"
import type { Market } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

export function MarketResolutionPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const queryClient = useQueryClient()

  const { data: response, isLoading } = useGetMarkets({
    page: String(page),
    limit: String(limit),
    isActive: "true",
  })

  const markets = response?.data?.markets ?? []
  const meta = response?.data?.meta

  const resolveMutation = useResolveMarket()

  const handleResolve = (marketId: string, result: "yes" | "no") => {
    resolveMutation.mutate(
      { marketId, data: { result } },
      {
        onSuccess: () => {
          toast.success("Mercado resolvido")
          queryClient.invalidateQueries({ queryKey: ["/v1/admin/markets"] })
        },
        onError: () => toast.error("Falha ao resolver mercado"),
      },
    )
  }

  const columns: Column<Market>[] = [
    {
      key: "title",
      header: "Mercado",
      cell: (row) => (
        <div>
          <div className="font-medium">{row.title}</div>
          <div className="text-xs text-muted-foreground">{row.eventTitle ?? row.eventTicker}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.isActive ? "active" : "inactive"} />,
    },
    {
      key: "volume",
      header: "Volume",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.volume)}</Sensitive>,
      className: "text-right",
    },
    {
      key: "closes",
      header: "Fecha em",
      cell: (row) => (row.closeAt ? format(new Date(row.closeAt), "dd/MM/yyyy HH:mm") : "-"),
    },
    {
      key: "actions",
      header: "Resolver",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-emerald-500 hover:bg-emerald-500/10"
            onClick={() => handleResolve(row.id!, "yes")}
            disabled={resolveMutation.isPending}
          >
            Sim
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-red-500 hover:bg-red-500/10"
            onClick={() => handleResolve(row.id!, "no")}
            disabled={resolveMutation.isPending}
          >
            Nao
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Resolucao de Mercados" description="Resolver mercados ativos para finalizar resultados" />
      <DataTable
        columns={columns}
        data={markets}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />
    </div>
  )
}
