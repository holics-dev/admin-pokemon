import { MoreHorizontalCircle01Icon, PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { format } from "date-fns"
import { useState } from "react"
import { Link } from "react-router"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useGetMarkets } from "@/api/generated/endpoints/markets/markets"
import type { Market } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

export function MarketsPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [isActive, setIsActive] = useState<string>("all")

  const { data: response, isLoading } = useGetMarkets({
    page: String(page),
    limit: String(limit),
    isActive: isActive === "all" ? undefined : (isActive as "true" | "false"),
  })

  const markets = response?.data?.markets ?? []
  const meta = response?.data?.meta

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
      cell: (row) => (
        <StatusBadge status={row.result ? `resolved: ${row.result}` : row.isActive ? "active" : "inactive"} />
      ),
    },
    {
      key: "volume",
      header: "Volume",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.volume)}</Sensitive>,
      className: "text-right",
    },
    {
      key: "poolSize",
      header: "Tamanho do Pool",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.poolSize)}</Sensitive>,
      className: "text-right",
    },
    {
      key: "closeAt",
      header: "Fecha em",
      cell: (row) => (row.closeAt ? format(new Date(row.closeAt), "dd/MM/yyyy HH:mm") : "-"),
    },
    {
      key: "actions",
      header: "",
      cell: () => (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" />}>
            <SolarIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Ver Detalhes</DropdownMenuItem>
            <DropdownMenuItem>Editar</DropdownMenuItem>
            <DropdownMenuItem>Resolver</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      className: "w-[50px]",
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mercados"
        description="Visualizar e gerenciar mercados de predicao"
      />
      <DataTable
        columns={columns}
        data={markets}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        onPageChange={setPage}
        onLimitChange={setLimit}
        actions={<>
          <Select value={isActive} onValueChange={(v) => v && setIsActive(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos", true: "Ativo", false: "Inativo" }[isActive] ?? isActive}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="true">Ativo</SelectItem>
              <SelectItem value="false">Inativo</SelectItem>
            </SelectContent>
          </Select>
          <Button render={<Link to="/markets/create" />}>
            <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
            Criar Mercado
          </Button>
        </>}
      />
    </div>
  )
}
