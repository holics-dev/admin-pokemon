import { useState } from "react"
import { useNavigate } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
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
import { httpClient } from "@/lib/http-client"

interface ArchivedEvent {
  batchId: string
  eventId: string
  ticker: string | null
  title: string | null
  archivedAt: string
  marketsCount: number
  ordersCount: number
  tradesCount: number
}

export function ArchivedEventsPage() {
  const navigate = useNavigate()
  const [restoreTarget, setRestoreTarget] = useState<ArchivedEvent | null>(null)
  const [restorePending, setRestorePending] = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-archived-events"],
    queryFn: () => httpClient<{ archived: ArchivedEvent[] }>("/v1/admin/events/archived"),
  })
  const archived = (data as { archived?: ArchivedEvent[] })?.archived ?? []

  const handleRestore = async () => {
    if (!restoreTarget) return
    setRestorePending(true)
    try {
      await httpClient(`/v1/admin/events/archived/${restoreTarget.batchId}/restore`, {
        method: "POST",
        body: JSON.stringify({}),
      })
      toast.success("Evento restaurado")
      setRestoreTarget(null)
      refetch()
    } catch (e) {
      toast.error((e as Error)?.message || "Erro ao restaurar evento")
    } finally {
      setRestorePending(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eventos arquivados"
        description="Eventos deletados — recuperáveis com seus mercados, ordens e entradas"
        actions={
          <Button variant="outline" onClick={() => navigate("/events")}>
            Voltar
          </Button>
        }
      />

      <div className="rounded-lg border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-muted-foreground">Carregando...</div>
        ) : archived.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">Nenhum evento arquivado.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b border-white/[0.06]">
              <tr>
                <th className="px-4 py-3 font-medium">Evento</th>
                <th className="px-4 py-3 font-medium">Mercados</th>
                <th className="px-4 py-3 font-medium">Ordens</th>
                <th className="px-4 py-3 font-medium">Deletado em</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {archived.map((a) => (
                <tr key={a.batchId} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium">{a.title}</div>
                    <div className="text-xs text-muted-foreground">{a.ticker}</div>
                  </td>
                  <td className="px-4 py-3">{a.marketsCount}</td>
                  <td className="px-4 py-3">{a.ordersCount}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {a.archivedAt ? format(new Date(a.archivedAt), "dd/MM/yyyy HH:mm") : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => setRestoreTarget(a)}>
                      Restaurar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <AlertDialog open={!!restoreTarget} onOpenChange={(open) => !open && setRestoreTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar evento?</AlertDialogTitle>
            <AlertDialogDescription>
              "{restoreTarget?.title}" e seus mercados, ordens e entradas voltarão para a plataforma exatamente como estavam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restorePending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRestore}
              disabled={restorePending}
              className="bg-green-600 hover:bg-green-700"
            >
              {restorePending ? "Restaurando..." : "Restaurar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
