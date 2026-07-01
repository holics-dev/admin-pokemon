import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { PageHeader } from "@/components/page-header"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Sensitive } from "@/components/sensitive"
import { httpClient } from "@/lib/http-client"
import { DateRangeFilter } from "@/components/date-range-filter"

interface ActivityLog {
  id: string
  adminId: string
  adminEmail: string
  roleName: string | null
  action: string
  method: string
  path: string
  statusCode: number | null
  ip: string | null
  location: string | null
  userAgent: string | null
  duration: number | null
  details: Record<string, unknown> | null
  createdAt: string
}

interface StaffMember {
  id: string
  firstName: string
  lastName: string
  email: string
  role: { id: string; name: string }
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  })
}

function methodBadge(method: string) {
  const colors: Record<string, string> = {
    GET: "bg-blue-500/20 text-blue-400",
    POST: "bg-green-500/20 text-green-400",
    PUT: "bg-yellow-500/20 text-yellow-400",
    PATCH: "bg-orange-500/20 text-orange-400",
    DELETE: "bg-red-500/20 text-red-400",
  }
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-mono font-bold ${colors[method] || "bg-muted text-muted-foreground"}`}>{method}</span>
}

function actionLabel(action: string) {
  const labels: Record<string, string> = {
    VIEW_DASHBOARD: "Visualizou Dashboard",
    VIEW_USERS: "Visualizou Usuarios",
    VIEW_STAFF: "Visualizou Equipe",
    VIEW_INVITES: "Visualizou Convites",
    VIEW_ACTIVITY_LOGS: "Visualizou Logs",
    VIEW_ROLES: "Visualizou Cargos",
    VIEW_EVENTS: "Visualizou Eventos",
    VIEW_MARKETS: "Visualizou Mercados",
    VIEW_WITHDRAWALS: "Visualizou Saques",
    VIEW_DEPOSITS: "Visualizou Depositos",
    VIEW_SUPPORT: "Visualizou Suporte",
    VIEW_AUDIT: "Visualizou Auditoria",
    VIEW_REFERRALS: "Visualizou Indicacoes",
    INVITE_STAFF: "Convidou Membro",
    MANAGE_STAFF: "Gerenciou Equipe",
    CREATE_ROLE: "Criou Cargo",
    UPDATE_ROLE: "Atualizou Cargo",
    CREATE_EVENT: "Criou Evento",
    UPDATE_EVENT: "Atualizou Evento",
    DELETE_EVENT: "Deletou Evento",
    CREATE_MARKET: "Criou Mercado",
    UPDATE_MARKET: "Atualizou Mercado",
    CREATE_TICKET: "Criou Ticket",
  }
  return labels[action] || action.replace(/_/g, " ")
}

function statusBadge(code: number | null) {
  if (!code) return null
  if (code >= 200 && code < 300) return <span className="text-green-400 text-xs font-mono">{code}</span>
  if (code >= 400 && code < 500) return <span className="text-yellow-400 text-xs font-mono">{code}</span>
  if (code >= 500) return <span className="text-red-400 text-xs font-mono">{code}</span>
  return <span className="text-muted-foreground text-xs font-mono">{code}</span>
}

function getDateRangeFromStrings(from: string, to: string): { startDate?: string; endDate?: string } {
  const range: { startDate?: string; endDate?: string } = {}
  if (from) {
    const d = new Date(from + "T00:00:00")
    range.startDate = d.toISOString()
  }
  if (to) {
    const d = new Date(to + "T00:00:00")
    range.endDate = new Date(d.getTime() + 86400000).toISOString()
  }
  return range
}

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function ActivityLogsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [adminFilter, setAdminFilter] = useState("")
  const initial = todayStr()
  const [dateFrom, setDateFrom] = useState(initial)
  const [dateTo, setDateTo] = useState(initial)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const dateRange = getDateRangeFromStrings(dateFrom, dateTo)

  const { data: staffRes } = useQuery({
    queryKey: ["admin-staff-list"],
    queryFn: () => httpClient<{ staff: StaffMember[]; meta: { total: number } }>("/v1/admin/staff?limit=100"),
  })

  const params = new URLSearchParams()
  params.set("page", String(page))
  params.set("limit", String(limit))
  if (adminFilter) params.set("adminId", adminFilter)
  if (dateRange.startDate) params.set("startDate", dateRange.startDate)
  if (dateRange.endDate) params.set("endDate", dateRange.endDate)

  const { data: logsRes, isLoading } = useQuery({
    queryKey: ["admin-activity-logs", page, limit, adminFilter, dateFrom, dateTo],
    queryFn: () => httpClient<{ logs: ActivityLog[]; meta: { total: number; page: number; perPage: number; pages: number } }>(`/v1/admin/staff/activity-logs?${params.toString()}`),
  })

  const logs = logsRes?.logs ?? []
  const meta = logsRes?.meta
  const staffList = staffRes?.staff ?? []

  const columns: Column<ActivityLog>[] = [
    {
      key: "createdAt",
      header: "Data/Hora",
      cell: (row) => <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(row.createdAt)}</span>,
    },
    {
      key: "admin",
      header: "Admin",
      cell: (row) => (
        <div>
          <p className="text-xs font-medium"><Sensitive type="email">{row.adminEmail}</Sensitive></p>
          {row.roleName && <p className="text-[10px] text-muted-foreground">{row.roleName}</p>}
        </div>
      ),
    },
    {
      key: "action",
      header: "Acao",
      cell: (row) => (
        <div className="flex items-center gap-2">
          {methodBadge(row.method)}
          <span className="text-xs">{actionLabel(row.action)}</span>
        </div>
      ),
    },
    {
      key: "path",
      header: "Endpoint",
      cell: (row) => <span className="text-[11px] font-mono text-muted-foreground">{row.path}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => statusBadge(row.statusCode),
    },
    {
      key: "ip",
      header: "IP / Local",
      cell: (row) => (
        <div>
          <p className="text-xs font-mono">{row.ip}</p>
          {row.location && <p className="text-[10px] text-muted-foreground">{row.location}</p>}
        </div>
      ),
    },
    {
      key: "duration",
      header: "Tempo",
      cell: (row) => row.duration ? <span className="text-xs text-muted-foreground">{row.duration}ms</span> : null,
    },
    {
      key: "details",
      header: "",
      cell: (row) => row.details ? (
        <Button
          size="sm"
          variant="ghost"
          className="text-xs h-6"
          onClick={() => setExpandedRow(expandedRow === row.id ? null : row.id)}
        >
          {expandedRow === row.id ? "Fechar" : "Detalhes"}
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs de Atividade"
        description="Historico completo de acoes administrativas"
      />

      <div className="flex flex-wrap gap-3">
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={(v) => { setDateFrom(v); setPage(1) }}
          onToChange={(v) => { setDateTo(v); setPage(1) }}
          className="w-[220px]"
        />

        <Select value={adminFilter} onValueChange={(v) => v !== null && setAdminFilter(v === "all" ? "" : v)}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="Todos os admins">
              {adminFilter ? <Sensitive type="email">{staffList.find((s) => s.id === adminFilter)?.email ?? "Admin"}</Sensitive> : "Todos os admins"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent side="bottom" sideOffset={4} alignItemWithTrigger={false}>
            <SelectItem value="all">Todos os admins</SelectItem>
            {staffList.map((s) => (
              <SelectItem key={s.id} value={s.id}><Sensitive type="email">{s.email}</Sensitive></SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="sm"
          className="self-center"
          onClick={() => queryClient.invalidateQueries({ queryKey: ["admin-activity-logs"] })}
        >
          Atualizar
        </Button>

        {meta && (
          <Badge variant="secondary" className="self-center">
            {meta.total} registros
          </Badge>
        )}
      </div>

      <DataTable
        columns={columns}
        data={logs}
        isLoading={isLoading}
        page={page}
        limit={limit}
        total={meta?.total ?? 0}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />

      {expandedRow && (() => {
        const row = logs.find((l) => l.id === expandedRow)
        if (!row?.details) return null
        return (
          <div className="border border-border rounded-lg p-4 bg-muted/30">
            <div className="flex justify-between items-center mb-2">
              <p className="text-sm font-medium">Detalhes — {actionLabel(row.action)}</p>
              <Button size="sm" variant="ghost" onClick={() => setExpandedRow(null)}>Fechar</Button>
            </div>
            <pre className="text-xs bg-muted/50 rounded p-3 overflow-x-auto whitespace-pre-wrap">
              {JSON.stringify(row.details, null, 2)}
            </pre>
            {row.userAgent && (
              <p className="text-[10px] text-muted-foreground mt-2">User-Agent: {row.userAgent}</p>
            )}
          </div>
        )
      })()}
    </div>
  )
}
