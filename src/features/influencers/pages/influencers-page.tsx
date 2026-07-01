import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Sensitive } from "@/components/sensitive"
import { PageHeader } from "@/components/page-header"
import { DataTable, type Column } from "@/components/data-table"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloatingInput } from "@/components/ui/floating-input"
import { httpClient, apiPost } from "@/lib/http-client"

interface Influencer {
  id: string
  userId: string
  name: string
  code: string
  status: string
  userEmail: string
  totalRegistrations: number
  totalFtds: number
  totalDeposited: number
  totalLinks: number
  createdAt: string
}

interface SearchUser {
  id: string
  email: string
  firstName: string
  lastName: string
  cpf: string | null
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
}

export function InfluencersPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [userSearch, setUserSearch] = useState("")
  const [searchResults, setSearchResults] = useState<SearchUser[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null)
  const [creating, setCreating] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (userSearch.length < 2) { setSearchResults([]); setShowDropdown(false); return }
    setSearchLoading(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await httpClient<{ users: { data: SearchUser[] } }>(`/v1/admin/users?search=${encodeURIComponent(userSearch)}&limit=8`)
        const users = r?.users?.data ?? r?.users ?? []
        setSearchResults(Array.isArray(users) ? users : [])
        setShowDropdown(true)
      } catch {
        setSearchResults([])
      } finally {
        setSearchLoading(false)
      }
    }, 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [userSearch])

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [])

  const { data: res, isLoading } = useQuery({
    queryKey: ["admin-influencers", page, limit, search],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (search) params.set("search", search)
      return httpClient<{ influencers: Influencer[]; meta: { total: number } }>(`/v1/admin/influencers?${params}`)
    },
  })

  const influencers = res?.influencers ?? []
  const meta = res?.meta

  const handleSelectUser = (u: SearchUser) => {
    setSelectedUser(u)
    setUserSearch(`${u.firstName ?? ""} ${u.lastName ?? ""} — ${u.email}`.trim())
    setShowDropdown(false)
  }

  const handleCreate = async () => {
    if (!selectedUser) return
    const name = `${selectedUser.firstName ?? ""} ${selectedUser.lastName ?? ""}`.trim() || selectedUser.email
    setCreating(true)
    try {
      await apiPost("/v1/admin/influencers", { userId: selectedUser.id, name: name.trim() })
      toast.success("Influenciador criado")
      setCreateOpen(false)
      setSelectedUser(null)
      setUserSearch("")
      queryClient.invalidateQueries({ queryKey: ["admin-influencers"] })
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao criar influenciador")
    } finally {
      setCreating(false)
    }
  }

  const columns: Column<Influencer>[] = [
    {
      key: "name",
      header: "Influenciador",
      cell: (r) => (
        <div>
          <p className="font-medium"><Sensitive>{r.name}</Sensitive></p>
          <p className="text-xs text-muted-foreground"><Sensitive type="email">{r.userEmail}</Sensitive></p>
        </div>
      ),
    },
    {
      key: "code",
      header: "Codigo",
      cell: (r) => <span className="font-mono text-xs"><Sensitive>{r.code}</Sensitive></span>,
    },
    {
      key: "registrations",
      header: "Registros",
      cell: (r) => <span className="font-medium">{r.totalRegistrations ?? 0}</span>,
    },
    {
      key: "ftds",
      header: "FTDs",
      cell: (r) => <span className="font-medium">{r.totalFtds ?? 0}</span>,
    },
    {
      key: "deposited",
      header: "Vol. Depositos",
      cell: (r) => <span className="text-sm"><Sensitive type="money">{fmtCurrency(r.totalDeposited)}</Sensitive></span>,
    },
    {
      key: "links",
      header: "Links",
      cell: (r) => <Badge variant="secondary">{r.totalLinks ?? 0}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status === "active" ? "active" : "inactive"} />,
    },
    {
      key: "createdAt",
      header: "Criado",
      cell: (r) => <span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "",
      cell: (r) => (
        <Button size="sm" variant="outline" onClick={() => navigate(`/influencers/${r.id}`)}>
          Detalhes
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Influenciadores"
        description="Gerenciar influenciadores e seus links de tracking"
      />

      <DataTable
        columns={columns}
        data={influencers}
        isLoading={isLoading}
        page={page}
        limit={limit}
        total={meta?.total ?? 0}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        searchPlaceholder="Buscar por nome, email ou codigo..."
        actions={<Button onClick={() => setCreateOpen(true)}>Novo Influenciador</Button>}
      />

      <Dialog open={createOpen} onOpenChange={(open) => {
        setCreateOpen(open)
        if (!open) { setSelectedUser(null); setUserSearch(""); setSearchResults([]); setShowDropdown(false) }
      }}>
        <DialogContent className="sm:max-w-md overflow-visible">
          <DialogHeader>
            <DialogTitle>Novo Influenciador</DialogTitle>
            <DialogDescription>
              Busque um usuario por email ou CPF para torna-lo influenciador.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="relative" ref={dropdownRef}>
              {selectedUser ? (
                <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate"><Sensitive>{selectedUser.firstName} {selectedUser.lastName}</Sensitive></p>
                    <p className="text-xs text-muted-foreground truncate"><Sensitive type="email">{selectedUser.email}</Sensitive></p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-xs shrink-0" onClick={() => { setSelectedUser(null); setUserSearch(""); setSearchResults([]) }}>
                    Trocar
                  </Button>
                </div>
              ) : (
                <>
                  <FloatingInput
                    label="Buscar usuario (email ou CPF)"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    onFocus={() => { if (searchResults.length > 0) setShowDropdown(true) }}
                    autoComplete="off"
                  />
                  {showDropdown && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover shadow-lg">
                      {searchLoading && <div className="px-3 py-2 text-xs text-muted-foreground">Buscando...</div>}
                      {!searchLoading && searchResults.length === 0 && userSearch.length >= 2 && (
                        <div className="px-3 py-2 text-xs text-muted-foreground">Nenhum usuario encontrado</div>
                      )}
                      {searchResults.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className="w-full px-3 py-2 text-left hover:bg-muted/50 transition-colors flex items-center justify-between"
                          onClick={() => handleSelectUser(u)}
                        >
                          <div>
                            <p className="text-sm font-medium"><Sensitive>{u.firstName} {u.lastName}</Sensitive></p>
                            <p className="text-xs text-muted-foreground"><Sensitive type="email">{u.email}</Sensitive></p>
                          </div>
                          {u.cpf && <span className="text-[10px] text-muted-foreground font-mono"><Sensitive type="cpf">{u.cpf}</Sensitive></span>}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate} disabled={creating || !selectedUser}>
              {creating ? "Criando..." : "Criar Influenciador"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
