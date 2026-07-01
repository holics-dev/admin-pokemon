import { format } from "date-fns"
import { useMemo, useState } from "react"
import { Sensitive } from "@/components/sensitive"
import { useNavigate } from "react-router"
import { SolarIcon } from "@/lib/icons"
import { FilterIcon } from "@/lib/icons"
import { type Column, DataTable } from "@/components/data-table"
import { DateRangeFilter } from "@/components/date-range-filter"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useGetUsers } from "@/api/generated/endpoints/users/users"
import type { User } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

export function UserAuditPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<string>("createdAt")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [minBalance, setMinBalance] = useState("")
  const [maxBalance, setMaxBalance] = useState("")
  const [minBonus, setMinBonus] = useState("")
  const [maxBonus, setMaxBonus] = useState("")
  const [hasBonus, setHasBonus] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const navigate = useNavigate()

  const handleSort = (key: string) => {
    if (sortBy === key) setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    else { setSortBy(key); setSortOrder("desc") }
  }

  const { data: response, isLoading } = useGetUsers({
    page: String(page),
    limit: String(limit),
    search: search || undefined,
    isActive: statusFilter === "all" ? undefined : (statusFilter as "true" | "false"),
    sortBy: sortBy as "createdAt",
    sortOrder,
    startDate: dateFrom || undefined,
    endDate: dateTo ? `${dateTo}T23:59:59` : undefined,
  })

  const rawUsers = response?.data?.users ?? []
  const meta = response?.data?.meta

  const hasActiveFilters = !!(minBalance || maxBalance || minBonus || maxBonus || hasBonus !== "all" || statusFilter !== "all" || dateFrom || dateTo)
  const activeFilterCount = [minBalance, maxBalance, minBonus, maxBonus, hasBonus !== "all" ? "1" : "", statusFilter !== "all" ? "1" : "", dateFrom, dateTo].filter(Boolean).length

  const filteredUsers = useMemo(() => {
    if (!minBalance && !maxBalance && !minBonus && !maxBonus && hasBonus === "all") return rawUsers
    return rawUsers.filter((u) => {
      const balance = u.balance ?? 0
      const bonus = u.bonusBalance ?? 0
      if (minBalance && balance < Number(minBalance) * 100) return false
      if (maxBalance && balance > Number(maxBalance) * 100) return false
      if (minBonus && bonus < Number(minBonus) * 100) return false
      if (maxBonus && bonus > Number(maxBonus) * 100) return false
      if (hasBonus === "yes" && bonus <= 0) return false
      if (hasBonus === "no" && bonus > 0) return false
      return true
    })
  }, [rawUsers, minBalance, maxBalance, minBonus, maxBonus, hasBonus])

  const clearFilters = () => {
    setMinBalance("")
    setMaxBalance("")
    setMinBonus("")
    setMaxBonus("")
    setHasBonus("all")
    setStatusFilter("all")
    setDateFrom("")
    setDateTo("")
  }

  const columns: Column<User>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <button
          type="button"
          className="flex items-center gap-3 text-left hover:opacity-80"
          onClick={() => navigate(`/audit/users/${row.id}`)}
        >
          <Avatar className="size-8">
            <AvatarFallback>
              {`${(row.firstName ?? "")[0] ?? ""}${(row.lastName ?? "")[0] ?? ""}`.toUpperCase() || "?"}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium"><Sensitive>{row.firstName} {row.lastName}</Sensitive></div>
            <div className="text-xs text-muted-foreground"><Sensitive type="email">{row.email}</Sensitive></div>
          </div>
        </button>
      ),
      className: "min-w-[200px]",
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.isActive ? "active" : "blocked"} />,
    },
    {
      key: "balance",
      header: "Saldo",
      sortKey: "balance",
      cell: (row) => <span className="whitespace-nowrap"><Sensitive type="money">{fmtCurrency(row.balance)}</Sensitive></span>,
    },
    {
      key: "bonus",
      header: "Bonus",
      cell: (row) => {
        const bonus = row.bonusBalance ?? 0
        return bonus > 0
          ? <Badge variant="default" className="text-xs"><Sensitive type="money">{fmtCurrency(bonus)}</Sensitive></Badge>
          : <span className="text-muted-foreground">-</span>
      },
    },
    {
      key: "deposited",
      header: "Depositado",
      sortKey: "totalDeposited",
      cell: (row) => <span className="whitespace-nowrap"><Sensitive type="money">{fmtCurrency((row as Record<string, unknown>).totalDeposited as number)}</Sensitive></span>,
    },
    {
      key: "provider",
      header: "Auth",
      cell: (row) => <Badge variant="secondary" className="text-xs">{row.authProvider ?? "-"}</Badge>,
    },
    {
      key: "lastLogin",
      header: "Ultimo Login",
      sortKey: "lastLoginDate",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs">
          {row.lastLoginDate ? format(new Date(row.lastLoginDate), "dd/MM/yyyy HH:mm") : "Nunca"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Cadastrado em",
      sortKey: "createdAt",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs">
          {row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy") : "-"}
        </span>
      ),
    },
  ]

  const filterButton = (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger
          render={
            <Button variant="outline" size="sm" className="relative gap-1.5">
              <SolarIcon icon={FilterIcon} strokeWidth={2} size={14} />
              Filtros
              {activeFilterCount > 0 && (
                <Badge variant="default" className="ml-1 size-5 justify-center rounded-full p-0 text-[10px]">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          }
        />
        <PopoverContent side="bottom" align="end" sideOffset={8} className="w-80 rounded-xl bg-[#1c1c21] border border-white/[0.08] p-5 space-y-4 shadow-xl">
          <div className="text-sm font-semibold text-foreground">Filtros</div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Data de cadastro</div>
            <DateRangeFilter
              from={dateFrom}
              to={dateTo}
              onFromChange={(v) => { setDateFrom(v); setPage(1) }}
              onToChange={(v) => { setDateTo(v); setPage(1) }}
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Status</div>
            <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
              <SelectTrigger className="h-9 text-xs w-full">
                <SelectValue>{{ all: "Todos", true: "Ativo", false: "Bloqueado" }[statusFilter] ?? statusFilter}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="true">Ativo</SelectItem>
                <SelectItem value="false">Bloqueado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Faixa de saldo (R$)</div>
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="Min" value={minBalance} onChange={(e) => setMinBalance(e.target.value)} className="h-9 text-xs flex-1" />
              <span className="text-xs text-muted-foreground shrink-0">—</span>
              <Input type="number" placeholder="Max" value={maxBalance} onChange={(e) => setMaxBalance(e.target.value)} className="h-9 text-xs flex-1" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Faixa de bonus (R$)</div>
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="Min" value={minBonus} onChange={(e) => setMinBonus(e.target.value)} className="h-9 text-xs flex-1" />
              <span className="text-xs text-muted-foreground shrink-0">—</span>
              <Input type="number" placeholder="Max" value={maxBonus} onChange={(e) => setMaxBonus(e.target.value)} className="h-9 text-xs flex-1" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Status do bonus</div>
            <Select value={hasBonus} onValueChange={(v) => v && setHasBonus(v)}>
              <SelectTrigger className="h-9 text-xs w-full">
                <SelectValue>{{ all: "Todos", yes: "Com bonus ativo", no: "Sem bonus" }[hasBonus] ?? hasBonus}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="yes">Com bonus ativo</SelectItem>
                <SelectItem value="no">Sem bonus</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={clearFilters}>
              Limpar filtros
            </Button>
          )}
        </PopoverContent>
      </Popover>

      {hasActiveFilters && (
        <span className="text-xs text-muted-foreground">
          {filteredUsers.length}/{rawUsers.length}
        </span>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria de Usuarios"
        description="Selecione um usuario para ver o historico completo de auditoria"
      />
      <DataTable
        columns={columns}
        data={filteredUsers}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email, nome, CPF..."
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        onSort={handleSort}
        actions={filterButton}
      />
    </div>
  )
}
