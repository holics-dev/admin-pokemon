import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { customFetch } from "@/lib/orval-fetch"
import { getGetEventsQueryKey } from "@/api/generated/endpoints/events/events"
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

interface EventEntriesToggleButtonProps {
  eventId: string
  title: string
  entriesDisabled: boolean
  onDone?: () => void
}

export function EventEntriesToggleButton({
  eventId,
  title,
  entriesDisabled,
  onDone,
}: EventEntriesToggleButtonProps) {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async () =>
      customFetch(`/v1/admin/events/${eventId}/disable-entries`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled: !entriesDisabled }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
      queryClient.invalidateQueries({ queryKey: ["admin-event-detail"] })
      queryClient.invalidateQueries({ queryKey: ["event-stats"] })
      toast.success(entriesDisabled ? "Entradas reativadas" : "Entradas encerradas")
      setOpen(false)
      onDone?.()
    },
    onError: (err) => {
      toast.error(`Erro: ${err instanceof Error ? err.message : "erro desconhecido"}`)
    },
  })

  const label = entriesDisabled ? "Reativar Entradas" : "Encerrar Entradas"

  return (
    <>
      <Button
        variant="outline"
        className={entriesDisabled ? "text-green-600 border-green-600" : "text-amber-600 border-amber-600"}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {entriesDisabled ? "Reativar entradas?" : "Encerrar entradas?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {entriesDisabled
                ? `"${title}" voltara a aceitar entradas em todos os seus mercados.`
                : `"${title}" deixara de aceitar novas entradas instantaneamente em todos os seus mercados. As entradas ja feitas permanecem.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={entriesDisabled ? "bg-green-600 hover:bg-green-700" : "bg-amber-600 hover:bg-amber-700"}
            >
              {mutation.isPending ? "Processando..." : entriesDisabled ? "Reativar" : "Encerrar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
