import { MoreHorizontalCircle01Icon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { Sensitive } from "@/components/sensitive"
import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { useGetUsers } from "@/api/generated/endpoints/users/users"
import { useBlockUser } from "@/api/generated/endpoints/users/users"
import { useQueryClient } from "@tanstack/react-query"
import type { User } from "@/api/generated/models"

function fmt(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function initials(user: User) {
  return `${(user.firstName ?? "")[0] ?? ""}${(user.lastName ?? "")[0] ?? ""}`.toUpperCase() || "?"
}

export function TradersPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [isActive, setIsActive] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("createdAt")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(key)
      setSortOrder("desc")
    }
  }

  const { data: response, isLoading } = useGetUsers({
    page: String(page),
    limit: String(limit),
    search: search || undefined,
    isActive: isActive === "all" ? undefined : (isActive as "true" | "false"),
    sortBy: sortBy as "createdAt",
    sortOrder,
  })

  const users = response?.data?.users ?? []
  const meta = response?.data?.meta

  const blockMutation = useBlockUser()

  const handleBlock = (userId: string, blocked: boolean) => {
    blockMutation.mutate(
      { userId, data: { blocked } },
      {
        onSuccess: () => {
          toast.success(blocked ? "Usuario bloqueado" : "Usuario desbloqueado")
          queryClient.invalidateQueries({ queryKey: ["users"] })
        },
      },
    )
  }

  const columns: Column<User>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback>{initials(row)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium">
              <Sensitive>{row.firstName} {row.lastName}</Sensitive>
            </div>
            <div className="truncate text-xs text-muted-foreground"><Sensitive type="email">{row.email}</Sensitive></div>
          </div>
        </div>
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
      cell: (row) => <span className="whitespace-nowrap"><Sensitive type="money">{fmt(row.balance)}</Sensitive></span>,
      className: "text-left",
    },
    {
      key: "bonus",
      header: "Bonus",
      cell: (row) => <span className="whitespace-nowrap"><Sensitive type="money">{fmt(row.bonusBalance)}</Sensitive></span>,
      className: "text-left",
    },
    {
      key: "totalDeposited",
      header: "Depositado",
      sortKey: "totalDeposited",
      cell: (row) => <span className="whitespace-nowrap"><Sensitive type="money">{fmt((row as Record<string, unknown>).totalDeposited as number)}</Sensitive></span>,
      className: "text-left",
    },
    {
      key: "createdAt",
      header: "Cadastrado em",
      sortKey: "createdAt",
      cell: (row) => <span className="whitespace-nowrap">{row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy") : "-"}</span>,
      className: "text-left",
    },
    {
      key: "lastLogin",
      header: "Ultimo Login",
      sortKey: "lastLoginDate",
      cell: (row) => <span className="whitespace-nowrap">{row.lastLoginDate ? format(new Date(row.lastLoginDate), "dd/MM/yyyy HH:mm") : "Nunca"}</span>,
      className: "text-left",
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" />}>
            <SolarIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate(`/users/${row.id}`)}>
              Ver Detalhes
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleBlock(row.id!, !row.isActive)}>
              {row.isActive ? "Bloquear Usuario" : "Desbloquear Usuario"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      className: "w-[50px]",
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Usuarios" description="Gerencie usuarios da plataforma e suas contas" />
      <DataTable
        columns={columns}
        data={users}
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
        actions={
          <Select value={isActive} onValueChange={(v) => v && setIsActive(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos", true: "Ativo", false: "Bloqueado" }[isActive] ?? isActive}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="true">Ativo</SelectItem>
              <SelectItem value="false">Bloqueado</SelectItem>
            </SelectContent>
          </Select>
        }
      />
    </div>
  )
}
