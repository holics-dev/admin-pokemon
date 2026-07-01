import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/status-badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { httpClient } from "@/lib/http-client"
import { getGetEventsQueryKey } from "@/api/generated/endpoints/events/events"

interface MarketStat {
  marketId: string
  title: string
  yesTitle: string
  noTitle: string
  result: "yes" | "no" | "void" | null
  isActive: boolean
  yesPct: number
  noPct: number
  bettors: number
  yesVolume: number
  noVolume: number
  totalVolume: number
  payoutIfYes: number
  payoutIfNo: number
  houseNetIfYes: number
  houseNetIfNo: number
}

interface ResolveTarget {
  marketId: string
  marketTitle: string
  result: "yes" | "no"
  label: string
  payout: number
  houseNet: number
}

function fmtBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

function fmtNet(cents: number): string {
  return (cents >= 0 ? "+" : "") + fmtBRL(cents)
}

function OutcomeRow({
  label,
  volume,
  payout,
  houseNet,
  variant,
  onResolve,
}: {
  label: string
  volume: number
  payout: number
  houseNet: number
  variant: "yes" | "no"
  onResolve: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="text-sm min-w-0">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground"> · apostado {fmtBRL(volume)} · paga {fmtBRL(payout)} · casa </span>
        <span className={houseNet >= 0 ? "text-green-500" : "text-red-500"}>{fmtNet(houseNet)}</span>
        {houseNet < 0 && (
          <span className="text-amber-500" title="Resolver este lado dá prejuízo à casa — avaliar auditoria">
            {" "}⚠
          </span>
        )}
      </div>
      <Button
        size="sm"
        className={variant === "yes" ? "bg-green-600 hover:bg-green-700 shrink-0" : "bg-red-600 hover:bg-red-700 shrink-0"}
        onClick={onResolve}
      >
        {label}
      </Button>
    </div>
  )
}

export function ResolveEventDialog({
  event,
  onClose,
}: {
  event: { id: string; title: string } | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [confirmTarget, setConfirmTarget] = useState<ResolveTarget | null>(null)
  const [pending, setPending] = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-event-resolution-stats", event?.id],
    queryFn: () => httpClient<{ stats: { markets: MarketStat[] } }>(`/v1/admin/events/${event!.id}/resolution-stats`),
    enabled: !!event,
  })
  const markets = (data as { stats?: { markets?: MarketStat[] } })?.stats?.markets ?? []

  const handleResolve = async () => {
    if (!confirmTarget) return
    setPending(true)
    try {
      await httpClient(`/v1/admin/markets/${confirmTarget.marketId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ result: confirmTarget.result }),
      })
      toast.success("Mercado resolvido")
      setConfirmTarget(null)
      await refetch()
      queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
    } catch (e) {
      toast.error((e as Error)?.message || "Erro ao resolver mercado")
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Resolver evento</DialogTitle>
            <DialogDescription>{event?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Carregando dados...</p>
            ) : markets.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum mercado neste evento.</p>
            ) : (
              markets.map((m) => (
                <div key={m.marketId} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">{m.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {m.yesTitle} {m.yesPct}% · {m.noTitle} {m.noPct}%
                      </div>
                    </div>
                    {m.result ? (
                      <StatusBadge status={`resolved: ${m.result}`} />
                    ) : (
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {m.bettors} apostador{m.bettors === 1 ? "" : "es"} · {fmtBRL(m.totalVolume)}
                      </span>
                    )}
                  </div>

                  {!m.result && (
                    <div className="border-t border-white/[0.06] pt-1.5">
                      <OutcomeRow
                        label={m.yesTitle}
                        volume={m.yesVolume}
                        payout={m.payoutIfYes}
                        houseNet={m.houseNetIfYes}
                        variant="yes"
                        onResolve={() =>
                          setConfirmTarget({
                            marketId: m.marketId,
                            marketTitle: m.title,
                            result: "yes",
                            label: m.yesTitle,
                            payout: m.payoutIfYes,
                            houseNet: m.houseNetIfYes,
                          })
                        }
                      />
                      <OutcomeRow
                        label={m.noTitle}
                        volume={m.noVolume}
                        payout={m.payoutIfNo}
                        houseNet={m.houseNetIfNo}
                        variant="no"
                        onResolve={() =>
                          setConfirmTarget({
                            marketId: m.marketId,
                            marketTitle: m.title,
                            result: "no",
                            label: m.noTitle,
                            payout: m.payoutIfNo,
                            houseNet: m.houseNetIfNo,
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmTarget} onOpenChange={(o) => !o && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resolver mercado?</AlertDialogTitle>
            <AlertDialogDescription>
              "{confirmTarget?.marketTitle}" será resolvido como <strong>{confirmTarget?.label}</strong>.
              <br />
              Paga <strong>{confirmTarget ? fmtBRL(confirmTarget.payout) : ""}</strong> aos ganhadores · resultado da casa{" "}
              <strong className={confirmTarget && confirmTarget.houseNet < 0 ? "text-red-500" : "text-green-500"}>
                {confirmTarget ? fmtNet(confirmTarget.houseNet) : ""}
              </strong>
              .
              <br />
              Esta ação é irreversível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResolve}
              disabled={pending}
              className={confirmTarget?.result === "yes" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {pending ? "Resolvendo..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
