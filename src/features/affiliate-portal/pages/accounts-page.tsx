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
  approveAccount,
  assignPlan,
  type AccountAdminRow,
  type AccountStatus,
  listAccounts,
  listCommissionPlans,
  qk,
  rejectAccount,
  suspendAccount,
  unsuspendAccount,
} from "../api"

type AccountDialog =
  | { kind: "approve"; account: AccountAdminRow }
  | { kind: "reject"; account: AccountAdminRow }
  | { kind: "suspend"; account: AccountAdminRow }
  | { kind: "assignPlan"; account: AccountAdminRow }
  | null

export function AffiliatePortalAccountsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<AccountStatus | "all">("all")
  const [onboarding, setOnboarding] = useState<"complete" | "pending" | "all">("all")
  const [dialog, setDialog] = useState<AccountDialog>(null)

  const filters = {
    page,
    limit,
    search: search || undefined,
    status: status === "all" ? undefined : status,
    onboarding: onboarding === "all" ? undefined : onboarding,
  }

  const { data, isLoading } = useQuery({
    queryKey: qk.accounts(filters),
    queryFn: () =>
      listAccounts({
        page,
        limit,
        search,
        status: status === "all" ? "" : status,
        onboarding: onboarding === "all" ? "" : onboarding,
      }),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["affiliate-portal", "accounts"] })

  const approve = useMutation({
    mutationFn: ({ id, dealId }: { id: string; dealId?: string }) => approveAccount(id, dealId),
    onSuccess: () => {
      toast.success("Afiliado aprovado")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao aprovar"),
  })

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectAccount(id, reason),
    onSuccess: () => {
      toast.success("Afiliado rejeitado")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao rejeitar"),
  })

  const suspend = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => suspendAccount(id, reason),
    onSuccess: () => {
      toast.success("Afiliado suspenso")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao suspender"),
  })

  const unsuspend = useMutation({
    mutationFn: (id: string) => unsuspendAccount(id),
    onSuccess: () => {
      toast.success("Afiliado reativado")
      invalidate()
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao reativar"),
  })

  const setPlan = useMutation({
    mutationFn: ({ id, dealId }: { id: string; dealId: string }) => assignPlan(id, dealId),
    onSuccess: () => {
      toast.success("Plano atribuido")
      invalidate()
      setDialog(null)
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao atribuir plano"),
  })

  const columns: Column<AccountAdminRow>[] = [
    {
      key: "affiliate",
      header: "Afiliado",
      cell: (row) => (
        <div className="min-w-0">
          <div className="truncate font-medium">
            {[row.firstName, row.lastName].filter(Boolean).join(" ") || (
              <span className="text-muted-foreground">(sem nome)</span>
            )}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            <Sensitive type="email">{row.email}</Sensitive>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "onboarding",
      header: "Onboarding",
      cell: (row) => (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
            row.isOnboardingComplete
              ? "border-emerald-500/20 text-emerald-400"
              : "border-zinc-500/20 text-zinc-400"
          }`}
        >
          {row.isOnboardingComplete ? "Completo" : "Pendente"}
        </span>
      ),
    },
    {
      key: "linked",
      header: "Usuario Vinculado",
      cell: (row) =>
        row.linkedUserEmail ? (
          <span className="text-xs text-emerald-400">
            <Sensitive type="email">{row.linkedUserEmail}</Sensitive>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "plan",
      header: "Plano CPA",
      cell: (row) =>
        row.dealName ? (
          <span className="text-sm">{row.dealName}</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "createdAt",
      header: "Criado",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {format(new Date(row.createdAt), "dd/MM/yy HH:mm")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "w-[180px]",
      cell: (row) => {
        if (row.status === "pending" || row.status === "rejected") {
          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-emerald-400"
                onClick={() => setDialog({ kind: "approve", account: row })}
                disabled={approve.isPending}
              >
                Aprovar
              </Button>
              {row.status === "pending" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-400"
                  onClick={() => setDialog({ kind: "reject", account: row })}
                  disabled={reject.isPending}
                >
                  Rejeitar
                </Button>
              )}
            </div>
          )
        }
        if (row.status === "approved") {
          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog({ kind: "assignPlan", account: row })}
              >
                Plano
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-amber-400"
                onClick={() => setDialog({ kind: "suspend", account: row })}
                disabled={suspend.isPending}
              >
                Suspender
              </Button>
            </div>
          )
        }
        if (row.status === "suspended") {
          return (
            <div className="flex items-center justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => unsuspend.mutate(row.id)}
                disabled={unsuspend.isPending}
              >
                Reativar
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
        title="Portal de Afiliados"
        description="Contas do novo portal de afiliados (independente do sistema legado)"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select value={status} onValueChange={(v) => { setStatus(v as AccountStatus | "all"); setPage(1) }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="pending">Pendente</SelectItem>
            <SelectItem value="approved">Aprovado</SelectItem>
            <SelectItem value="rejected">Rejeitado</SelectItem>
            <SelectItem value="suspended">Suspenso</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={onboarding}
          onValueChange={(v) => { setOnboarding(v as "complete" | "pending" | "all"); setPage(1) }}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Onboarding" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Qualquer onboarding</SelectItem>
            <SelectItem value="complete">Onboarding completo</SelectItem>
            <SelectItem value="pending">Onboarding pendente</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.accounts ?? []}
        total={data?.meta.total ?? 0}
        page={page}
        limit={limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email, nome ou CPF…"
        onSearch={(q) => { setSearch(q); setPage(1) }}
        onPageChange={setPage}
        onLimitChange={(l) => { setLimit(l); setPage(1) }}
      />

      {dialog?.kind === "approve" && (
        <ApproveDialog
          account={dialog.account}
          onCancel={() => setDialog(null)}
          onConfirm={(dealId) => approve.mutate({ id: dialog.account.id, dealId })}
          isPending={approve.isPending}
        />
      )}
      {dialog?.kind === "reject" && (
        <ReasonDialog
          title={`Rejeitar ${dialog.account.email}`}
          description="Motivo será enviado ao afiliado e gravado no registro."
          confirmLabel="Rejeitar"
          variant="destructive"
          onCancel={() => setDialog(null)}
          onConfirm={(reason) => reject.mutate({ id: dialog.account.id, reason })}
          isPending={reject.isPending}
        />
      )}
      {dialog?.kind === "suspend" && (
        <ReasonDialog
          title={`Suspender ${dialog.account.email}`}
          description="Sessões ativas serão destruídas. O afiliado não poderá mais acessar o portal."
          confirmLabel="Suspender"
          variant="destructive"
          onCancel={() => setDialog(null)}
          onConfirm={(reason) => suspend.mutate({ id: dialog.account.id, reason })}
          isPending={suspend.isPending}
        />
      )}
      {dialog?.kind === "assignPlan" && (
        <AssignPlanDialog
          account={dialog.account}
          onCancel={() => setDialog(null)}
          onConfirm={(dealId) => setPlan.mutate({ id: dialog.account.id, dealId })}
          isPending={setPlan.isPending}
        />
      )}
    </div>
  )
}

// ------------------------------------------------------------
// Dialogs
// ------------------------------------------------------------

function ApproveDialog(props: {
  account: AccountAdminRow
  onCancel: () => void
  onConfirm: (dealId: string | undefined) => void
  isPending: boolean
}) {
  const { data: plans } = useQuery({ queryKey: qk.plans(), queryFn: listCommissionPlans })
  const defaultPlan = plans?.find((p) => p.isDefault && p.isActive)
  const [dealId, setDealId] = useState<string>(
    props.account.dealId ?? defaultPlan?.id ?? "",
  )

  const activePlans = (plans ?? []).filter((p) => p.isActive)

  const selectedLabel = (() => {
    if (!dealId) return `Plano padrão${defaultPlan ? ` (${defaultPlan.name})` : ""}`
    const p = activePlans.find((pl) => pl.id === dealId)
    return p ? `${p.name} — R$${(p.cpaAmountCents / 100).toFixed(2)} CPA` : "Selecionar plano"
  })()

  return (
    <Dialog open onOpenChange={(o) => !o && props.onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Aprovar {props.account.email}</DialogTitle>
          <DialogDescription>
            Escolha um plano de comissão. Se deixar em branco, será atribuído o plano padrão.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>Plano CPA</Label>
          <Select
            value={dealId || "__default__"}
            onValueChange={(v) => {
              if (v) setDealId(v === "__default__" ? "" : v)
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Plano padrão">{selectedLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__default__">
                Plano padrão{defaultPlan ? ` (${defaultPlan.name})` : ""}
              </SelectItem>
              {activePlans.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name} — R${(p.cpaAmountCents / 100).toFixed(2)} CPA
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={props.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={() => props.onConfirm(dealId || undefined)}
            disabled={props.isPending}
          >
            {props.isPending ? "Aprovando…" : "Aprovar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AssignPlanDialog(props: {
  account: AccountAdminRow
  onCancel: () => void
  onConfirm: (dealId: string) => void
  isPending: boolean
}) {
  const { data: plans } = useQuery({ queryKey: qk.plans(), queryFn: listCommissionPlans })
  const [dealId, setDealId] = useState<string>(props.account.dealId ?? "")
  const activePlans = (plans ?? []).filter((p) => p.isActive)
  const selected = activePlans.find((p) => p.id === dealId)
  const selectedLabel = selected
    ? `${selected.name} — R$${(selected.cpaAmountCents / 100).toFixed(2)} CPA`
    : ""

  return (
    <Dialog open onOpenChange={(o) => !o && props.onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Atribuir plano</DialogTitle>
          <DialogDescription>
            Altera o plano CPA usado para calcular comissões futuras. Não afeta valores já pagos.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>Plano CPA</Label>
          <Select value={dealId} onValueChange={(v) => v && setDealId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecionar plano">{selectedLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {activePlans.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name} — R${(p.cpaAmountCents / 100).toFixed(2)} CPA
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={props.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => props.onConfirm(dealId)} disabled={!dealId || props.isPending}>
            {props.isPending ? "Salvando…" : "Salvar"}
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
  variant?: "destructive"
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
            placeholder="Ex: canais de marketing insuficientes"
            maxLength={500}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={props.isPending}>
            Cancelar
          </Button>
          <Button
            variant={props.variant === "destructive" ? "destructive" : "default"}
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
