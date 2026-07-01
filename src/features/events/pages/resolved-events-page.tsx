import { useState } from "react"
import { useNavigate } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { httpClient } from "@/lib/http-client"

interface ResolvedEvent {
  id: string
  title: string | null
  ticker: string | null
  imageUrl: string | null
  categoryName: string | null
  result: string | null
  marketsCount: number
  distinctResults: number
  resolvedAt: string | null
  bettors: number
  totalStaked: number
  realizedPayout: number
  houseNet: number
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

function resultBadge(result: string | null) {
  const cfg =
    result === "yes"
      ? { label: "Sim", cls: "text-emerald-400 border-emerald-500/20" }
      : result === "no"
        ? { label: "Não", cls: "text-red-400 border-red-500/20" }
        : { label: "Anulado", cls: "text-zinc-400 border-zinc-500/20" }
  return (
    <span className={`inline-flex items-center rounded-lg border bg-[#1c1c21] px-2.5 py-1 text-xs font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

export function ResolvedEventsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")

  const { data, isLoading } = useQuery({
    queryKey: ["admin-resolved-events", page, limit, search],
    queryFn: () =>
      httpClient<{
        events: ResolvedEvent[]
        meta: { total: number; page: number; perPage: number; pages: number }
      }>(
        `/v1/admin/events/resolved?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
      ),
  })
  const events = (data as { events?: ResolvedEvent[] })?.events ?? []
  const meta = (data as { meta?: { total: number; page: number; perPage: number } })?.meta

  const columns: Column<ResolvedEvent>[] = [
    {
      key: "title",
      header: "Evento",
      cell: (row) => (
        <button
          type="button"
          className="flex max-w-[24rem] items-center gap-3 text-left hover:opacity-80"
          onClick={() => navigate(`/events/${row.id}/stats`)}
        >
          {row.imageUrl && <img src={row.imageUrl} alt="" className="size-10 shrink-0 rounded-md object-cover" />}
          <div className="min-w-0">
            <div className="truncate font-medium">{row.title}</div>
            <div className="truncate text-xs text-muted-foreground">
              {row.ticker} · {row.categoryName}
            </div>
          </div>
        </button>
      ),
    },
    {
      key: "result",
      header: "Resultado",
      cell: (row) =>
        row.marketsCount > 1 ? (
          <span className="text-xs text-muted-foreground">{row.marketsCount} mercados</span>
        ) : (
          resultBadge(row.result)
        ),
    },
    {
      key: "resolvedAt",
      header: "Resolvido em",
      cell: (row) => (row.resolvedAt ? format(new Date(row.resolvedAt), "dd/MM/yyyy HH:mm") : "-"),
    },
    {
      key: "bettors",
      header: "Apostadores",
      className: "tabular-nums",
      cell: (row) => row.bettors.toLocaleString("pt-BR"),
    },
    {
      key: "volume",
      header: "Volume",
      className: "tabular-nums",
      cell: (row) => brl(row.totalStaked),
    },
    {
      key: "paid",
      header: "Pago",
      className: "tabular-nums",
      cell: (row) => brl(row.realizedPayout),
    },
    {
      key: "houseNet",
      header: "Resultado casa",
      className: "tabular-nums",
      cell: (row) => (
        <span className={row.houseNet >= 0 ? "text-emerald-400" : "text-red-400"}>
          {row.houseNet >= 0 ? "+" : ""}
          {brl(row.houseNet)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eventos resolvidos"
        description="Histórico de eventos resolvidos e seus pagamentos — para auditoria"
        actions={
          <Button variant="outline" onClick={() => navigate("/events")}>
            Voltar
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={events}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar eventos resolvidos..."
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
      />
    </div>
  )
}
