import { useState } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Sensitive } from "@/components/sensitive"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  approvePayout,
  listPayouts,
  markPayoutPaid,
  type PayoutAdminRow,
  type PayoutStatus,
  qk,
  rejectPayout,
} from "../api"

function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    (cents ?? 0) / 100,
  )
}

type PayoutDialog =
  | { kind: "reject"; payout: PayoutAdminRow }
  | { kind: "markPaid"; payout: PayoutAdminRow }
  | null

export function AffiliatePortalPayoutsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<PayoutStatus | "all">("all")
  const [dialog, setDialog] = useState<PayoutDialog>(null)

  const filters = {
    page,
    limit,
    search: search || undefined,
    status: status === "all" ? undefined : status,
  }

  const { data, isLoading } = useQuery({
    queryKey: qk.payouts(filters),
    queryFn: () =>
      listPayouts({
        page,
        limit,
        search,
        status: status === "all" ? "" : status,
      }),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["affiliate-portal", "payouts"] })

  const approve = useMutation({
    mutationFn: (id: string) => approvePayout(id),
    onSuccess: () => {
      toast.success("Saque aprovado — marque como pago após efetuar PIX")
      invalidate()
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao aprovar"),
  })

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectPayout(id, reason),
    onSuccess: () => {
      toast.success("Saque rejeitado")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao rejeitar"),
  })

  const markPaid = useMutation({
    mutationFn: ({ id, externalPayoutId }: { id: string; externalPayoutId?: string }) =>
      markPayoutPaid(id, externalPayoutId),
    onSuccess: () => {
      toast.success("Saque marcado como pago")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao marcar pago"),
  })

  const columns: Column<PayoutAdminRow>[] = [
    {
      key: "affiliate",
      header: "Afiliado",
      cell: (row) => (
        <div className="min-w-0">
          <div className="truncate font-medium">
            {row.affiliateName ?? <span className="text-muted-foreground">(sem nome)</span>}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            <Sensitive type="email">{row.affiliateEmail}</Sensitive>
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Valor",
      cell: (row) => <span className="font-mono">{formatBRL(row.amountCents)}</span>,
    },
    {
      key: "pix",
      header: "PIX",
      cell: (row) => (
        <div className="min-w-0">
          <div className="truncate text-sm">
            <Sensitive>{row.pixKey}</Sensitive>
          </div>
          <div className="text-xs uppercase text-muted-foreground">{row.pixKeyType}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "createdAt",
      header: "Solicitado",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {format(new Date(row.createdAt), "dd/MM/yy HH:mm")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "w-[220px]",
      cell: (row) => {
        if (row.status === "requested") {
          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-emerald-400"
                onClick={() => approve.mutate(row.id)}
                disabled={approve.isPending}
              >
                Aprovar
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-400"
                onClick={() => setDialog({ kind: "reject", payout: row })}
                disabled={reject.isPending}
              >
                Rejeitar
              </Button>
            </div>
          )
        }
        if (row.status === "approved") {
          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-emerald-400"
                onClick={() => setDialog({ kind: "markPaid", payout: row })}
                disabled={markPaid.isPending}
              >
                Marcar pago
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-400"
                onClick={() => setDialog({ kind: "reject", payout: row })}
                disabled={reject.isPending}
              >
                Rejeitar
              </Button>
            </div>
          )
        }
        return null
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saques de Afiliados"
        description="Aprovação e pagamento manual de saques do portal de afiliados"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => { setStatus(v as PayoutStatus | "all"); setPage(1) }}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="requested">Solicitado</SelectItem>
            <SelectItem value="approved">Aprovado</SelectItem>
            <SelectItem value="paid">Pago</SelectItem>
            <SelectItem value="rejected">Rejeitado</SelectItem>
            <SelectItem value="cancelled">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.payouts ?? []}
        total={data?.meta.total ?? 0}
        page={page}
        limit={limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email, nome ou PIX…"
        onSearch={(q) => { setSearch(q); setPage(1) }}
        onPageChange={setPage}
        onLimitChange={(l) => { setLimit(l); setPage(1) }}
      />

      {dialog?.kind === "reject" && (
        <ReasonDialog
          title={`Rejeitar saque de ${formatBRL(dialog.payout.amountCents)}`}
          description="Motivo será registrado e o saldo ficará disponível para nova solicitação."
          confirmLabel="Rejeitar"
          onCancel={() => setDialog(null)}
          onConfirm={(reason) => reject.mutate({ id: dialog.payout.id, reason })}
          isPending={reject.isPending}
        />
      )}
      {dialog?.kind === "markPaid" && (
        <MarkPaidDialog
          payout={dialog.payout}
          onCancel={() => setDialog(null)}
          onConfirm={(extId) => markPaid.mutate({ id: dialog.payout.id, externalPayoutId: extId })}
          isPending={markPaid.isPending}
        />
      )}
    </div>
  )
}

function MarkPaidDialog(props: {
  payout: PayoutAdminRow
  onCancel: () => void
  onConfirm: (extId: string | undefined) => void
  isPending: boolean
}) {
  const [extId, setExtId] = useState("")

  return (
    <Dialog open onOpenChange={(o) => !o && props.onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Marcar saque como pago</DialogTitle>
          <DialogDescription>
            Confirme que o PIX de {formatBRL(props.payout.amountCents)} foi enviado para
            <br />
            <code className="text-xs">{props.payout.pixKey}</code>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>ID externo (opcional)</Label>
          <Input
            value={extId}
            onChange={(e) => setExtId(e.target.value)}
            placeholder="Ex: endToEndId do PIX"
            maxLength={255}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={props.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => props.onConfirm(extId.trim() || undefined)} disabled={props.isPending}>
            {props.isPending ? "Marcando…" : "Confirmar pagamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ReasonDialog(props: {
  title: string
  description: string
  confirmLabel: string
  onCancel: () => void
  onConfirm: (reason: string) => void
  isPending: boolean
}) {
  const [reason, setReason] = useState("")
  const isValid = reason.trim().length >= 3

  return (
    <Dialog open onOpenChange={(o) => !o && props.onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>Motivo</Label>
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex: PIX key inválida"
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={props.isPending}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={() => props.onConfirm(reason.trim())}
            disabled={!isValid || props.isPending}
          >
            {props.isPending ? "Processando…" : props.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
