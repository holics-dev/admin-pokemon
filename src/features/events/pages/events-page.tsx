import { MoreHorizontalCircle01Icon, PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { useState } from "react"
import { useNavigate } from "react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useGetEvents, getGetEventsQueryKey } from "@/api/generated/endpoints/events/events"
import type { Event } from "@/api/generated/models"
import { ResolveEventDialog } from "./resolve-event-dialog"
import { customFetch } from "@/lib/orval-fetch"
import { httpClient } from "@/lib/http-client"
import { format } from "date-fns"

interface LocalCategory {
  id: string
  name: string
}

function useToggleEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ eventId, isActive }: { eventId: string; isActive: boolean }) => {
      return customFetch(`/v1/admin/events/${eventId}/toggle`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
    },
  })
}

function useToggleEventEntries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ eventId, disabled }: { eventId: string; disabled: boolean }) => {
      return customFetch(`/v1/admin/events/${eventId}/disable-entries`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
    },
  })
}

export function EventsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [toggleTarget, setToggleTarget] = useState<{ id: string; title: string; isActive: boolean } | null>(null)
  const [entriesTarget, setEntriesTarget] = useState<{ id: string; title: string; entriesDisabled: boolean } | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<{ id: string; title: string } | null>(null)
  const [archivePending, setArchivePending] = useState(false)
  const [resolveEvent, setResolveEvent] = useState<{ id: string; title: string } | null>(null)

  const [createEventOpen, setCreateEventOpen] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newTicker, setNewTicker] = useState("")
  const [newSubtitle, setNewSubtitle] = useState("")
  const [newCategoryId, setNewCategoryId] = useState("")
  const [newRules, setNewRules] = useState("")
  const [createEventPending, setCreateEventPending] = useState(false)

  const [createMarketOpen, setCreateMarketOpen] = useState(false)
  const [marketEventId, setMarketEventId] = useState("")
  const [marketTitle, setMarketTitle] = useState("")
  const [marketYesTitle, setMarketYesTitle] = useState("Sim")
  const [marketNoTitle, setMarketNoTitle] = useState("Nao")
  const [marketCloseAt, setMarketCloseAt] = useState("")
  const [createMarketPending, setCreateMarketPending] = useState(false)

  const { data: response, isLoading } = useGetEvents({
    page: String(page),
    limit: String(limit),
    search: search || undefined,
  })

  const { data: categoriesResponse } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => httpClient<{ categories: LocalCategory[] }>("/v1/admin/categories"),
    staleTime: 60_000,
  })

  const localCategories = (categoriesResponse as Record<string, unknown>)?.categories as LocalCategory[] ?? []

  const toggleMutation = useToggleEvent()
  const entriesMutation = useToggleEventEntries()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })

  const handleToggleConfirm = () => {
    if (!toggleTarget) return
    const newActive = !toggleTarget.isActive
    toggleMutation.mutate(
      { eventId: toggleTarget.id, isActive: newActive },
      {
        onSuccess: () => {
          toast.success(newActive ? "Evento ativado" : "Evento desativado")
          setToggleTarget(null)
        },
        onError: (err) => {
          toast.error(`Erro: ${err instanceof Error ? err.message : "erro desconhecido"}`)
          setToggleTarget(null)
        },
      },
    )
  }

  const handleEntriesConfirm = () => {
    if (!entriesTarget) return
    const disable = !entriesTarget.entriesDisabled
    entriesMutation.mutate(
      { eventId: entriesTarget.id, disabled: disable },
      {
        onSuccess: () => {
          toast.success(disable ? "Entradas encerradas" : "Entradas reativadas")
          setEntriesTarget(null)
        },
        onError: (err) => {
          toast.error(`Erro: ${err instanceof Error ? err.message : "erro desconhecido"}`)
          setEntriesTarget(null)
        },
      },
    )
  }

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return
    setArchivePending(true)
    try {
      await httpClient(`/v1/admin/events/${archiveTarget.id}/archive`, {
        method: "POST",
        body: JSON.stringify({}),
      })
      toast.success("Evento deletado (movido para arquivados)")
      setArchiveTarget(null)
      invalidate()
    } catch (e) {
      toast.error((e as Error)?.message || "Erro ao deletar evento")
    } finally {
      setArchivePending(false)
    }
  }

  const handleCreateEvent = async () => {
    if (!newTitle || !newTicker || !newCategoryId) return
    setCreateEventPending(true)
    try {
      await httpClient("/v1/admin/events", {
        method: "POST",
        body: JSON.stringify({
          title: newTitle,
          ticker: newTicker,
          subtitle: newSubtitle || undefined,
          categoryId: newCategoryId,
          rulesSummary: newRules || undefined,
        }),
      })
      toast.success("Evento criado")
      setCreateEventOpen(false)
      setNewTitle("")
      setNewTicker("")
      setNewSubtitle("")
      setNewCategoryId("")
      setNewRules("")
      invalidate()
    } catch (e) {
      toast.error((e as Error)?.message || "Erro ao criar evento")
    } finally {
      setCreateEventPending(false)
    }
  }

  const openCreateMarket = (eventId: string) => {
    setMarketEventId(eventId)
    setMarketTitle("")
    setMarketYesTitle("Sim")
    setMarketNoTitle("Nao")
    setMarketCloseAt("")
    setCreateMarketOpen(true)
  }

  const handleCreateMarket = async () => {
    if (!marketTitle || !marketEventId) return
    setCreateMarketPending(true)
    try {
      await httpClient("/v1/admin/markets", {
        method: "POST",
        body: JSON.stringify({
          eventId: marketEventId,
          title: marketTitle,
          yesTitle: marketYesTitle || "Sim",
          noTitle: marketNoTitle || "Nao",
          closeAt: marketCloseAt || undefined,
        }),
      })
      toast.success("Mercado criado")
      setCreateMarketOpen(false)
      invalidate()
    } catch (e) {
      toast.error((e as Error)?.message || "Erro ao criar mercado")
    } finally {
      setCreateMarketPending(false)
    }
  }

  const events = response?.data?.events ?? []
  const meta = response?.data?.meta

  const columns: Column<Event>[] = [
    {
      key: "title",
      header: "Evento",
      cell: (row) => (
        <button
          type="button"
          className="flex items-center gap-3 text-left hover:opacity-80"
          onClick={() => navigate(`/events/${row.id ?? ""}/stats`)}
        >
          {row.imageUrl && (
            <img src={row.imageUrl} alt={row.title} className="size-10 rounded-md object-cover" />
          )}
          <div>
            <div className="font-medium">{row.title}</div>
            <div className="text-xs text-muted-foreground">{row.ticker} · {row.categoryName}</div>
          </div>
        </button>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.isActive ? "active" : "inactive"} />,
    },
    {
      key: "entries",
      header: "Entradas",
      cell: (row) => (
        <StatusBadge status={(row as { entriesDisabledAt?: string | null }).entriesDisabledAt ? "encerradas" : "ativas"} />
      ),
    },
    {
      key: "flags",
      header: "Flags",
      cell: (row) => (
        <div className="flex gap-1">
          {row.isTrending && <StatusBadge status="trending" />}
          {row.isNew && <StatusBadge status="new" />}
          {row.showOnTop && <StatusBadge status="featured" />}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Criado em",
      cell: (row) => (row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy") : "-"),
    },
    {
      key: "actions",
      header: "",
      cell: (row) => {
        const closeAtRaw = (row as { closeAt?: string | null }).closeAt
        const ended = !row.isActive || (closeAtRaw ? new Date(closeAtRaw) <= new Date() : false)
        return (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" />}>
            <SolarIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate(`/events/${row.id ?? ""}/edit`)}>Editar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(`/events/${row.id ?? ""}/stats`)}>Estatísticas</DropdownMenuItem>
            <DropdownMenuItem onClick={() => openCreateMarket(row.id ?? "")}>Criar Mercado</DropdownMenuItem>
            {ended && (
              <DropdownMenuItem onClick={() => setResolveEvent({ id: row.id ?? "", title: row.title ?? "" })}>
                Resolução
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={row.isActive ? "text-red-500 focus:text-red-500" : "text-green-500 focus:text-green-500"}
              onClick={() => setToggleTarget({ id: row.id ?? "", title: row.title ?? "", isActive: row.isActive ?? false })}
            >
              {row.isActive ? "Desativar Evento" : "Ativar Evento"}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={(row as { entriesDisabledAt?: string | null }).entriesDisabledAt ? "text-green-500 focus:text-green-500" : "text-amber-500 focus:text-amber-500"}
              onClick={() => setEntriesTarget({ id: row.id ?? "", title: row.title ?? "", entriesDisabled: !!(row as { entriesDisabledAt?: string | null }).entriesDisabledAt })}
            >
              {(row as { entriesDisabledAt?: string | null }).entriesDisabledAt ? "Reativar Entradas" : "Encerrar Entradas"}
            </DropdownMenuItem>
            {!row.isActive && (
              <DropdownMenuItem
                className="text-red-500 focus:text-red-500"
                onClick={() => setArchiveTarget({ id: row.id ?? "", title: row.title ?? "" })}
              >
                Deletar Evento
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        )
      },
      className: "w-[50px]",
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eventos"
        description="Gerenciar eventos e seus mercados"
      />
      <DataTable
        columns={columns}
        data={events}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar eventos..."
        onPageChange={setPage}
        onLimitChange={setLimit}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate("/events/resolved")}>
              Resolvidos
            </Button>
            <Button variant="outline" onClick={() => navigate("/events/archived")}>
              Arquivados
            </Button>
            <Button onClick={() => navigate("/events/create")}>
              <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
              Criar Evento
            </Button>
          </>
        }
        onSearch={setSearch}
      />

      <AlertDialog open={!!toggleTarget} onOpenChange={(open) => !open && setToggleTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleTarget?.isActive ? "Desativar evento?" : "Ativar evento?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.isActive
                ? `"${toggleTarget?.title}" sera desativado e todos os seus mercados serao pausados.`
                : `"${toggleTarget?.title}" sera reativado e seus mercados voltarao a aceitar operacoes.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={toggleMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleConfirm}
              disabled={toggleMutation.isPending}
              className={toggleTarget?.isActive ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
            >
              {toggleMutation.isPending ? "Processando..." : toggleTarget?.isActive ? "Desativar" : "Ativar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!entriesTarget} onOpenChange={(open) => !open && setEntriesTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {entriesTarget?.entriesDisabled ? "Reativar entradas?" : "Encerrar entradas?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {entriesTarget?.entriesDisabled
                ? `"${entriesTarget?.title}" voltara a aceitar entradas em todos os seus mercados.`
                : `"${entriesTarget?.title}" deixara de aceitar novas entradas instantaneamente em todos os seus mercados. As entradas ja feitas permanecem.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={entriesMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEntriesConfirm}
              disabled={entriesMutation.isPending}
              className={entriesTarget?.entriesDisabled ? "bg-green-600 hover:bg-green-700" : "bg-amber-600 hover:bg-amber-700"}
            >
              {entriesMutation.isPending ? "Processando..." : entriesTarget?.entriesDisabled ? "Reativar" : "Encerrar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!archiveTarget} onOpenChange={(open) => !open && setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar evento?</AlertDialogTitle>
            <AlertDialogDescription>
              "{archiveTarget?.title}" e todos os mercados, ordens e entradas atribuídos a ele serão removidos. O evento vai para os arquivados e pode ser recuperado depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archivePending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveConfirm}
              disabled={archivePending}
              className="bg-red-600 hover:bg-red-700"
            >
              {archivePending ? "Deletando..." : "Deletar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={createEventOpen} onOpenChange={setCreateEventOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Evento</DialogTitle>
            <DialogDescription>Criar um novo evento manualmente</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Titulo</label>
              <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Ex: Eleicao Presidencial 2026" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Ticker</label>
              <Input value={newTicker} onChange={(e) => setNewTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} placeholder="Ex: ELECTION-BR-2026" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Categoria</label>
              <Select value={newCategoryId} onValueChange={(v) => setNewCategoryId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {localCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Subtitulo</label>
              <Input value={newSubtitle} onChange={(e) => setNewSubtitle(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Regras</label>
              <Textarea value={newRules} onChange={(e) => setNewRules(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateEventOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateEvent} disabled={!newTitle || !newTicker || !newCategoryId || createEventPending}>
              {createEventPending ? "Criando..." : "Criar Evento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createMarketOpen} onOpenChange={setCreateMarketOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Mercado</DialogTitle>
            <DialogDescription>Adicionar um novo mercado ao evento</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Titulo do Mercado</label>
              <Input value={marketTitle} onChange={(e) => setMarketTitle(e.target.value)} placeholder="Ex: Quem vence a eleicao?" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Opcao Sim</label>
                <Input value={marketYesTitle} onChange={(e) => setMarketYesTitle(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Opcao Nao</label>
                <Input value={marketNoTitle} onChange={(e) => setMarketNoTitle(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Data de Fechamento</label>
              <Input type="datetime-local" value={marketCloseAt} onChange={(e) => setMarketCloseAt(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateMarketOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateMarket} disabled={!marketTitle || createMarketPending}>
              {createMarketPending ? "Criando..." : "Criar Mercado"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ResolveEventDialog event={resolveEvent} onClose={() => setResolveEvent(null)} />
    </div>
  )
}
