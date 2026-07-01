import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { Sensitive } from "@/components/sensitive"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import {
  useApproveWithdrawal,
  useRejectWithdrawal,
  usePayWithdrawal,
} from "@/api/generated/endpoints/withdrawals/withdrawals"
import type { Withdrawal } from "@/api/generated/models"
import { httpClient } from "@/lib/http-client"
import { Textarea } from "@/components/ui/textarea"
import { useAuthStore } from "@/stores/auth-store"
import { DateRangeFilter } from "@/components/date-range-filter"

function getDateRangeFromStrings(from: string, to: string) {
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const fromDate = from ? new Date(from + "T00:00:00") : todayStart
  const toBase = to ? new Date(to + "T00:00:00") : todayStart
  const toDate = new Date(toBase.getTime() + 86400000)
  return { start: fromDate, end: toDate }
}

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}

function StatBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="mt-1 text-xl font-bold"><Sensitive>{value}</Sensitive></div>
        {sub && <div className="mt-0.5 text-xs text-muted-foreground"><Sensitive>{sub}</Sensitive></div>}
      </CardContent>
    </Card>
  )
}

type ExtendedWithdrawal = Withdrawal & {
  userWithdrawCount?: number
  userLastWithdrawAt?: string | null
  userTotalDeposited?: number
  userTotalWithdrawn?: number
  userNetPnl?: number
}

export function WithdrawalsPage() {
  const navigate = useNavigate()
  const [payTarget, setPayTarget] = useState<Withdrawal | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Withdrawal | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [cancelPending, setCancelPending] = useState(false)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("createdAt")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const initial = todayStr()
  const [dateFrom, setDateFrom] = useState(initial)
  const [dateTo, setDateTo] = useState(initial)
  const queryClient = useQueryClient()

  const hasPermission = useAuthStore((s) => s.hasPermission)
  const roleLevel = useAuthStore((s) => s.user?.roleLevel)
  const isSuperAdmin = roleLevel === 1
  const canCancelWithdrawal = isSuperAdmin || hasPermission("Financial", "CANCEL_WITHDRAWAL")

  const range = getDateRangeFromStrings(dateFrom, dateTo)

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(key)
      setSortOrder("desc")
    }
  }

  const { data: response, isLoading } = useQuery({
    queryKey: ["admin-withdrawals", page, limit, search, status, sortBy, sortOrder, range.start.toISOString()],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("page", String(page))
      params.set("limit", String(limit))
      if (search) params.set("search", search)
      if (status !== "all") params.set("status", status)
      params.set("sortBy", sortBy)
      params.set("sortOrder", sortOrder)
      params.set("startDate", range.start.toISOString())
      params.set("endDate", range.end.toISOString())
      return httpClient(`/v1/admin/withdrawals?${params.toString()}`)
    },
  })

  const { data: statsResponse } = useQuery({
    queryKey: ["admin-withdrawal-stats", range.start.toISOString()],
    queryFn: () =>
      httpClient(`/v1/admin/withdrawals/stats?startDate=${range.start.toISOString()}&endDate=${range.end.toISOString()}`),
  })

  const stats = (statsResponse as Record<string, unknown>)?.stats as Record<string, unknown> | undefined
  const withdrawalsData = (response as Record<string, unknown>)?.withdrawals as Withdrawal[] | undefined
  const meta = (response as Record<string, unknown>)?.meta as Record<string, number> | undefined
  const withdrawals = withdrawalsData ?? []

  const approveMutation = useApproveWithdrawal()
  const rejectMutation = useRejectWithdrawal()
  const payMutation = usePayWithdrawal()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-withdrawals"] })
    queryClient.invalidateQueries({ queryKey: ["admin-withdrawal-stats"] })
  }

  const handleApprove = (id: string) => {
    approveMutation.mutate({ id }, { onSuccess: () => { toast.success("Saque aprovado"); invalidate() } })
  }

  const handleReject = (id: string) => {
    rejectMutation.mutate(
      { id, data: { reason: "Rejeitado pelo admin" } },
      { onSuccess: () => { toast.success("Saque rejeitado"); invalidate() } },
    )
  }

  const handleCancelConfirm = async () => {
    if (!cancelTarget?.id) return
    const trimmed = cancelReason.trim()
    if (trimmed.length < 3) { toast.error("Informe um motivo com ao menos 3 caracteres"); return }
    setCancelPending(true)
    try {
      await httpClient(`/v1/admin/withdrawals/${cancelTarget.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: trimmed }),
      })
      toast.success(`Saque cancelado: ${fmtCurrency(cancelTarget.amount)} devolvidos ao usuario`)
      setCancelTarget(null)
      setCancelReason("")
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao cancelar saque")
    } finally {
      setCancelPending(false)
    }
  }

  const handlePayConfirm = () => {
    if (!payTarget) return
    payMutation.mutate(
      {
        id: payTarget.id!,
        data: {
          amount: payTarget.amount ?? 0,
          pixKey: payTarget.pixKey ?? "",
          pixType: payTarget.pixType ?? "CPF",
        },
      },
      {
        onSuccess: () => {
          toast.success("Pagamento enviado via HorsePay")
          setPayTarget(null)
          invalidate()
          const poll = setInterval(() => invalidate(), 3000)
          setTimeout(() => clearInterval(poll), 30000)
        },
        onError: () => { toast.error("Pagamento falhou. Verifique os dados PIX e tente novamente."); setPayTarget(null) },
      },
    )
  }

  const columns: Column<Withdrawal>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (row.userId) navigate(`/users/${row.userId}`)
          }}
          className="text-left hover:underline hover:text-primary transition-colors cursor-pointer"
        >
          <div className="font-medium"><Sensitive>{row.userName ?? "-"}</Sensitive></div>
          <div className="text-xs text-muted-foreground"><Sensitive type="email">{row.userEmail}</Sensitive></div>
        </button>
      ),
    },
    {
      key: "amount",
      header: "Valor",
      sortKey: "amount",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.amount)}</Sensitive></span>,
    },
    {
      key: "pix",
      header: "PIX",
      cell: (row) => (
        <div className="text-xs">
          <span className="text-muted-foreground">{row.pixType}:</span> <Sensitive type="cpf">{row.pixKey ?? "-"}</Sensitive>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status ?? "pending"} />,
    },
    {
      key: "userHistory",
      header: "Histórico",
      cell: (row) => {
        const r = row as ExtendedWithdrawal
        return (
          <div className="text-xs">
            <div className="text-muted-foreground">
              <span className="font-semibold text-foreground">{r.userWithdrawCount ?? 0}</span> saques
            </div>
            {r.userLastWithdrawAt ? (
              <div className="text-muted-foreground">
                Último: {format(new Date(r.userLastWithdrawAt), "dd/MM HH:mm")}
              </div>
            ) : (
              <div className="text-muted-foreground">Sem saques anteriores</div>
            )}
          </div>
        )
      },
    },
    {
      key: "userPnl",
      header: "Lucro/Prejuízo",
      cell: (row) => {
        const r = row as ExtendedWithdrawal
        const pnl = r.userNetPnl ?? 0
        const isProfit = pnl > 0
        const isLoss = pnl < 0
        const color = isProfit
          ? "text-emerald-400"
          : isLoss
          ? "text-red-400"
          : "text-muted-foreground"
        const sign = isProfit ? "+" : ""
        return (
          <div className="text-xs">
            <div className={`font-bold ${color}`}>
              <Sensitive type="money">{sign}{fmtCurrency(pnl)}</Sensitive>
            </div>
            <div className="text-muted-foreground">
              D: <Sensitive type="money">{fmtCurrency(r.userTotalDeposited ?? 0)}</Sensitive> |
              S: <Sensitive type="money">{fmtCurrency(r.userTotalWithdrawn ?? 0)}</Sensitive>
            </div>
          </div>
        )
      },
    },
    {
      key: "approvedBy",
      header: "Aprovado por",
      cell: (row) => {
        if (!row.approvedBy) return <span className="text-muted-foreground text-xs">-</span>
        const isAuto = row.approvedBy === "auto"
        return (
          <div className="text-xs">
            <span className={isAuto ? "text-emerald-400" : "text-blue-400"}>{isAuto ? "Automatico" : row.approvedBy}</span>
            {row.approvedAt && <div className="text-muted-foreground">{format(new Date(row.approvedAt), "dd/MM HH:mm")}</div>}
          </div>
        )
      },
    },
    {
      key: "createdAt",
      header: "Solicitado",
      sortKey: "createdAt",
      cell: (row) => (row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy HH:mm") : "-"),
    },
    {
      key: "actions",
      header: "Acoes",
      cell: (row) =>
        row.status === "pending" ? (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-emerald-500 hover:bg-emerald-500/10"
              onClick={() => handleApprove(row.id!)}
              disabled={approveMutation.isPending}
            >
              Aprovar
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-red-500 hover:bg-red-500/10"
              onClick={() => handleReject(row.id!)}
              disabled={rejectMutation.isPending}
            >
              Rejeitar
            </Button>
          </div>
        ) : row.status === "processing" ? (
          (() => {
            const hasExternalId = !!(row as Record<string, unknown>).externalId
            if (hasExternalId) {
              return <span className="text-xs text-muted-foreground">Aguardando HorsePay</span>
            }
            return (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-blue-500 hover:bg-blue-500/10"
                  onClick={() => setPayTarget(row)}
                >
                  Pagar
                </Button>
                {canCancelWithdrawal && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-500 hover:bg-red-500/10"
                    onClick={() => setCancelTarget(row)}
                  >
                    Cancelar
                  </Button>
                )}
              </div>
            )
          })()
        ) : row.reasonForRejection ? (
          <span className="text-xs text-muted-foreground">{row.reasonForRejection}</span>
        ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Saques" description="Gerencie solicitacoes de saque e aprovacoes" />
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={(v) => { setDateFrom(v); setPage(1) }}
          onToChange={(v) => { setDateTo(v); setPage(1) }}
          className="w-[220px]"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox
          label="Total Solicitado"
          value={<Sensitive type="money">{fmtCurrency(stats?.totalAmount as number)}</Sensitive>}
          sub={`${fmtNumber(stats?.totalCount as number)} solicitacoes`}
        />
        <StatBox
          label="Pendente"
          value={<Sensitive type="money">{fmtCurrency(stats?.pendingAmount as number)}</Sensitive>}
          sub={`${fmtNumber(stats?.pendingCount as number)} aguardando`}
        />
        <StatBox label="Processando" value={fmtNumber(stats?.processingCount as number)} />
        <StatBox
          label="Concluido"
          value={<Sensitive type="money">{fmtCurrency(stats?.completedAmount as number)}</Sensitive>}
          sub={`${fmtNumber(stats?.completedCount as number)} pagos`}
        />
        <StatBox
          label="Rejeitado"
          value={<Sensitive type="money">{fmtCurrency(stats?.rejectedAmount as number)}</Sensitive>}
          sub={`${fmtNumber(stats?.rejectedCount as number)} negados`}
        />
      </div>

      <DataTable
        columns={columns}
        data={withdrawals}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email, nome..."
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        onSort={handleSort}
        actions={
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos os Status", pending: "Pendente", processing: "Processando", completed: "Concluido", rejected: "Rejeitado", canceled: "Cancelado" }[status] ?? status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="processing">Processando</SelectItem>
              <SelectItem value="completed">Concluido</SelectItem>
              <SelectItem value="rejected">Rejeitado</SelectItem>
              <SelectItem value="canceled">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <AlertDialog open={!!payTarget} onOpenChange={(open) => !open && setPayTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Pagamento</AlertDialogTitle>
            <AlertDialogDescription>
              Enviar <Sensitive type="money">{fmtCurrency(payTarget?.amount)}</Sensitive> via PIX para {payTarget?.pixType}: {payTarget?.pixKey}?
              Isso vai chamar a HorsePay para processar o saque.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={payMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handlePayConfirm} disabled={payMutation.isPending}>
              {payMutation.isPending ? "Processando..." : "Confirmar Pagamento"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null)
            setCancelReason("")
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar Saque</AlertDialogTitle>
            <AlertDialogDescription>
              Cancelar saque de <strong><Sensitive type="money">{fmtCurrency(cancelTarget?.amount)}</Sensitive></strong> do usuario{" "}
              <strong><Sensitive type="email">{cancelTarget?.userEmail ?? cancelTarget?.userName ?? "-"}</Sensitive></strong>?
              <br />
              O valor sera liberado do saldo retido e voltara ao saldo disponivel do usuario.
              <br />
              <span className="mt-2 block text-xs text-muted-foreground">
                Esta acao e irreversivel e sera registrada no log de auditoria.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <label className="mb-1.5 block text-sm font-medium">Motivo do cancelamento *</label>
            <Textarea
              placeholder="Informe o motivo (minimo 3 caracteres)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelPending}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              disabled={cancelPending || cancelReason.trim().length < 3}
            >
              {cancelPending ? "Cancelando..." : "Confirmar Cancelamento"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
