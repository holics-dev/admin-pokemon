import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router"
import { Sensitive } from "@/components/sensitive"
import { useQuery } from "@tanstack/react-query"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DateRangeFilter } from "@/components/date-range-filter"
import type { Deposit } from "@/api/generated/models"
import { httpClient } from "@/lib/http-client"

function getDateRangeFromStrings(from: string, to: string) {
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const fromDate = from ? new Date(from + "T00:00:00") : todayStart
  const toBase = to ? new Date(to + "T00:00:00") : todayStart
  const toDate = new Date(toBase.getTime() + 86400000)
  return { start: fromDate, end: toDate }
}

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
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

export function DepositsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("createdAt")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const initial = todayStr()
  const [dateFrom, setDateFrom] = useState(initial)
  const [dateTo, setDateTo] = useState(initial)

  const range = getDateRangeFromStrings(dateFrom, dateTo)

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(key)
      setSortOrder("desc")
    }
  }

  const { data: response, isLoading } = useQuery({
    queryKey: ["admin-deposits", page, limit, search, status, sortBy, sortOrder, range.start.toISOString()],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("page", String(page))
      params.set("limit", String(limit))
      if (search) params.set("search", search)
      if (status !== "all") params.set("status", status)
      params.set("sortBy", sortBy)
      params.set("sortOrder", sortOrder)
      params.set("startDate", range.start.toISOString())
      params.set("endDate", range.end.toISOString())
      return httpClient(`/v1/admin/deposits?${params.toString()}`)
    },
  })

  const { data: statsResponse } = useQuery({
    queryKey: ["admin-deposit-stats", range.start.toISOString()],
    queryFn: () =>
      httpClient(`/v1/admin/deposits/stats?startDate=${range.start.toISOString()}&endDate=${range.end.toISOString()}`),
  })

  const stats = (statsResponse as Record<string, unknown>)?.stats as Record<string, unknown> | undefined
  const depositsData = (response as Record<string, unknown>)?.deposits as Deposit[] | undefined
  const meta = (response as Record<string, unknown>)?.meta as Record<string, number> | undefined
  const deposits = depositsData ?? []

  const columns: Column<Deposit>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            const uid = (row as { userId?: string | number }).userId
            if (uid) navigate(`/users/${uid}`)
          }}
          className="text-left hover:underline hover:text-primary transition-colors cursor-pointer"
        >
          <div className="font-medium"><Sensitive>{row.userName ?? "-"}</Sensitive></div>
          <div className="text-xs text-muted-foreground"><Sensitive type="email">{row.userEmail}</Sensitive></div>
        </button>
      ),
    },
    {
      key: "amount",
      header: "Valor",
      sortKey: "amount",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.amount)}</Sensitive></span>,
    },
    {
      key: "method",
      header: "Metodo",
      cell: (row) => row.method ?? "PIX",
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status ?? "pending"} />,
    },
    {
      key: "createdAt",
      header: "Data",
      sortKey: "createdAt",
      cell: (row) => (row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy HH:mm") : "-"),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Depositos" description="Acompanhar e gerenciar depositos" />
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={(v) => { setDateFrom(v); setPage(1) }}
          onToChange={(v) => { setDateTo(v); setPage(1) }}
          className="w-[220px]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox
          label="Total de Depositos"
          value={<Sensitive type="money">{fmtCurrency(stats?.totalAmount as number)}</Sensitive>}
          sub={`${fmtNumber(stats?.totalCount as number)} transacoes`}
        />
        <StatBox label="Confirmados" value={fmtNumber(stats?.confirmedCount as number)} />
        <StatBox label="Pendentes" value={fmtNumber(stats?.pendingCount as number)} />
        <StatBox label="Falharam" value={fmtNumber(stats?.failedCount as number)} />
        <StatBox label="Expirados" value={fmtNumber(stats?.expiredCount as number)} />
      </div>

      <DataTable
        columns={columns}
        data={deposits}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar depositos..."
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        onSort={handleSort}
        actions={
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos os Status", pending: "Pendente", confirmed: "Confirmado", failed: "Falhou", expired: "Expirado" }[status] ?? status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="confirmed">Confirmado</SelectItem>
              <SelectItem value="failed">Falhou</SelectItem>
              <SelectItem value="expired">Expirado</SelectItem>
            </SelectContent>
          </Select>
        }
      />
    </div>
  )
}
