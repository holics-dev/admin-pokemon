import { useState } from "react"
import { format } from "date-fns"
import { Sensitive } from "@/components/sensitive"
import { useParams, useNavigate } from "react-router"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { DataTable, type Column } from "@/components/data-table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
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
import { FloatingInput } from "@/components/ui/floating-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { useGetUser, useBlockUser } from "@/api/generated/endpoints/users/users"
import { httpClient } from "@/lib/http-client"
import { useAuthStore } from "@/stores/auth-store"
import { useCreateAuditUserNote, useDeleteAuditNote } from "@/api/generated/endpoints/audit/audit"
import type { UserDeposit } from "@/api/generated/models/userDeposit"
import type { UserWithdrawal } from "@/api/generated/models/userWithdrawal"
import type { UserOrder } from "@/api/generated/models/userOrder"
import type { UserTrade } from "@/api/generated/models/userTrade"
import type { UserActivityLog } from "@/api/generated/models/userActivityLog"
import type { UserNote } from "@/api/generated/models/userNote"
import type { UserBonus } from "@/api/generated/models/userBonus"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    (n ?? 0) / 100,
  )
}

function fmtDate(d: string | undefined | null) {
  if (!d) return "-"
  return format(new Date(d), "dd/MM/yyyy HH:mm")
}

function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className="truncate text-right text-sm font-medium">{value}</span>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4 text-center">
      <div className="text-2xl font-bold"><Sensitive>{value}</Sensitive></div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  )
}

function getDepositColumns(
  onWaive: ((deposit: UserDeposit) => void) | null,
): Column<UserDeposit>[] {
  const cols: Column<UserDeposit>[] = [
    { key: "amount", header: "Valor", cell: (r) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(r.amount)}</Sensitive></span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
    {
      key: "rollover",
      header: "Rollover",
      cell: (r) => {
        const waived = (r as Record<string, unknown>).rolloverWaived === true
        return waived ? (
          <Badge variant="outline" className="border-amber-500/40 text-amber-400">Isento</Badge>
        ) : (
          <span className="text-muted-foreground text-xs">1x</span>
        )
      },
    },
    { key: "confirmedAt", header: "Confirmado", cell: (r) => fmtDate(r.confirmedAt) },
    { key: "createdAt", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
  ]
  if (onWaive) {
    cols.push({
      key: "waive",
      header: "",
      cell: (r) => {
        const waived = (r as Record<string, unknown>).rolloverWaived === true
        const isConfirmed = r.status === "confirmed"
        if (!isConfirmed || waived) return null
        return (
          <Button size="sm" variant="outline" className="text-xs" onClick={() => onWaive(r)}>
            Zerar rollover
          </Button>
        )
      },
    })
  }
  return cols
}

const withdrawalColumns: Column<UserWithdrawal>[] = [
  { key: "amount", header: "Valor", cell: (r) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(r.amount)}</Sensitive></span> },
  { key: "pix", header: "PIX", cell: (r) => (
    <div className="text-xs">
      <span className="text-muted-foreground">{r.pixType}:</span> <Sensitive type="cpf">{r.pixKey ?? "-"}</Sensitive>
    </div>
  )},
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
  { key: "completedAt", header: "Concluido", cell: (r) => fmtDate(r.completedAt) },
  { key: "createdAt", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
]

type OrderWithOutcome = UserOrder & {
  marketResult?: string | null
  outcome?: "won" | "lost" | "pending" | "void"
  profitLoss?: number
}

function OutcomeBadge({ outcome, marketResult, orderStatus }: { outcome?: string; marketResult?: string | null; orderStatus?: string | null }) {
  if (orderStatus === "canceled" || orderStatus === "rejected") {
    return <Badge variant="outline" className="text-muted-foreground">—</Badge>
  }
  if (outcome === "won") {
    return <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20">Ganhou</Badge>
  }
  if (outcome === "lost") {
    return <Badge className="bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/20">Perdeu</Badge>
  }
  if (outcome === "void" || marketResult === "void") {
    return <Badge variant="outline" className="text-muted-foreground">Void</Badge>
  }
  return <Badge variant="outline" className="text-amber-400 border-amber-500/30">Pendente</Badge>
}

function getOrderColumns(onRefund: ((order: UserOrder) => void) | null): Column<UserOrder>[] {
  const cols: Column<UserOrder>[] = [
    { key: "marketTitle", header: "Mercado", cell: (r: UserOrder) => <span className="max-w-56 truncate block text-sm">{r.marketTitle ?? "-"}</span> },
    { key: "side", header: "Lado", cell: (r: UserOrder) => <Badge variant={r.predictionSide === "YES" ? "default" : "destructive"}>{r.predictionSide}</Badge> },
    { key: "price", header: "Preco", cell: (r: UserOrder) => <Sensitive type="money">{fmtCurrency(r.price)}</Sensitive>, className: "text-right" },
    { key: "qty", header: "Qtd", cell: (r: UserOrder) => `${fmtNumber(r.quantityFilled)}/${fmtNumber(r.quantity)}` },
    { key: "status", header: "Status", cell: (r: UserOrder) => <StatusBadge status={r.status ?? "unknown"} /> },
    {
      key: "outcome",
      header: "Resultado",
      cell: (r: UserOrder) => {
        const row = r as OrderWithOutcome
        return <OutcomeBadge outcome={row.outcome} marketResult={row.marketResult} orderStatus={r.status} />
      },
    },
    { key: "cost", header: "Custo", cell: (r: UserOrder) => <Sensitive type="money">{fmtCurrency(r.costBasis)}</Sensitive>, className: "text-right" },
    {
      key: "pnl",
      header: "P/L",
      cell: (r: UserOrder) => {
        const row = r as OrderWithOutcome
        const pnl = row.profitLoss ?? 0
        if (row.outcome !== "won" && row.outcome !== "lost") {
          return <span className="text-muted-foreground text-xs">—</span>
        }
        const color = pnl > 0 ? "text-emerald-400" : pnl < 0 ? "text-red-400" : "text-muted-foreground"
        const sign = pnl > 0 ? "+" : ""
        return (
          <span className={`font-semibold ${color}`}>
            <Sensitive type="money">{sign}{fmtCurrency(pnl)}</Sensitive>
          </span>
        )
      },
      className: "text-right",
    },
    { key: "createdAt", header: "Data", cell: (r: UserOrder) => fmtDate(r.createdAt) },
  ]
  if (onRefund) {
    cols.push({
      key: "refund",
      header: "",
      cell: (r: UserOrder) => r.status === "filled" || r.status === "partial" ? (
        <Button size="sm" variant="outline" className="text-xs" onClick={() => onRefund(r)}>
          Reembolsar
        </Button>
      ) : null,
    })
  }
  return cols
}

const tradeColumns: Column<UserTrade>[] = [
  { key: "marketTitle", header: "Mercado", cell: (r) => <span className="max-w-56 truncate block text-sm">{r.marketTitle ?? "-"}</span> },
  { key: "takerPrice", header: "Taker", cell: (r) => <Sensitive type="money">{fmtCurrency(r.takerPrice)}</Sensitive>, className: "text-right" },
  { key: "makerPrice", header: "Maker", cell: (r) => <Sensitive type="money">{fmtCurrency(r.makerPrice)}</Sensitive>, className: "text-right" },
  { key: "quantity", header: "Qtd", cell: (r) => fmtNumber(r.quantity), className: "text-right" },
  { key: "createdAt", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]

const activityColumns: Column<UserActivityLog>[] = [
  { key: "method", header: "Metodo", cell: (r) => <Badge variant="outline" className="font-mono text-xs">{r.method}</Badge> },
  { key: "path", header: "Caminho", cell: (r) => <span className="max-w-64 truncate block font-mono text-xs">{r.path}</span> },
  { key: "statusCode", header: "Codigo", cell: (r) => {
    const code = r.statusCode ?? 0
    return <Badge variant={code >= 400 ? "destructive" : "secondary"}>{code}</Badge>
  }},
  { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip ?? "-"}</span> },
  { key: "duration", header: "Duracao", cell: (r) => r.duration != null ? `${r.duration}ms` : "-" },
  { key: "createdAt", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]

const TERMINAL_BONUS_STATUSES = new Set(["completed", "expired", "forfeited", "canceled", "merged"])

function getBonusColumns(
  onCancel: ((bonus: UserBonus) => void) | null,
): Column<UserBonus>[] {
  const cols: Column<UserBonus>[] = [
    { key: "source", header: "Origem", cell: (r) => {
      const src = (r as Record<string, unknown>).source as string | undefined
      if (src === "referral") return <Badge variant="outline">Indicacao</Badge>
      return <Badge variant="secondary">Cupom</Badge>
    }},
    { key: "amount", header: "Valor", cell: (r) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(r.bonusAmount)}</Sensitive></span> },
    { key: "target", header: "Rollover", cell: (r) => {
      const progress = Number(r.rolloverProgress ?? 0)
      const target = Number(r.rolloverTarget ?? 0)
      const pct = target > 0 ? Math.min(100, Math.round((progress / target) * 100)) : 0
      return <div className="flex items-center gap-2">
        <Sensitive type="money">{fmtCurrency(progress)}</Sensitive>
        <span className="text-muted-foreground">/</span>
        <Sensitive type="money">{fmtCurrency(target)}</Sensitive>
        <Badge variant="outline" className="text-[10px]">{pct}%</Badge>
      </div>
    }},
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
    { key: "activatedAt", header: "Ativado", cell: (r) => fmtDate((r as Record<string, unknown>).activatedAt as string) },
    { key: "completedAt", header: "Resgatado", cell: (r) => {
      const completed = (r as Record<string, unknown>).completedAt as string | null
      return completed ? <span className="text-emerald-400">{fmtDate(completed)}</span> : <span className="text-muted-foreground">-</span>
    }},
    { key: "expires", header: "Expira", cell: (r) => fmtDate(r.expiresAt) },
    { key: "createdAt", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
  ]
  if (onCancel) {
    cols.push({
      key: "cancel",
      header: "",
      cell: (r) => {
        const src = (r as Record<string, unknown>).source as string | undefined
        const status = (r.status ?? "").toLowerCase()
        if (src === "referral" || TERMINAL_BONUS_STATUSES.has(status)) return null
        return (
          <Button size="sm" variant="outline" className="text-xs" onClick={() => onCancel(r)}>
            Cancelar
          </Button>
        )
      },
    })
  }
  return cols
}

function NotesTab({ notes, userId }: { notes: UserNote[]; userId: string }) {
  const [content, setContent] = useState("")
  const queryClient = useQueryClient()
  const createNote = useCreateAuditUserNote()
  const deleteNote = useDeleteAuditNote()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return
    createNote.mutate(
      { userId, data: { content: content.trim() } },
      {
        onSuccess: () => {
          toast.success("Nota adicionada")
          setContent("")
          queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] })
        },
        onError: () => toast.error("Falha ao adicionar nota"),
      },
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <Textarea
              placeholder="Escreva uma nota..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={2}
              className="flex-1"
            />
            <Button type="submit" disabled={createNote.isPending || !content.trim()} className="self-end">
              {createNote.isPending ? "..." : "Adicionar"}
            </Button>
          </form>
        </CardContent>
      </Card>
      {notes.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma nota ainda.</p>
      ) : (
        <div className="space-y-2">
          {notes.map((note) => (
            <div key={note.id} className="group rounded-2xl bg-white/[0.04] p-4">
              <div className="flex items-start justify-between gap-4">
                <p className="whitespace-pre-wrap text-sm">{note.content}</p>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  disabled={deleteNote.isPending}
                  onClick={() =>
                    deleteNote.mutate(
                      { noteId: note.id! },
                      {
                        onSuccess: () => {
                          toast.success("Nota excluida")
                          queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] })
                        },
                        onError: () => toast.error("Falha ao excluir nota"),
                      },
                    )
                  }
                >
                  &times;
                </Button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span>{note.adminEmail}</span>
                <span>&middot;</span>
                <span>{fmtDate(note.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: response, isLoading } = useGetUser(userId!)
  const user = response?.data?.user

  const [editOpen, setEditOpen] = useState(false)
  const [editEmail, setEditEmail] = useState("")
  const [editCpf, setEditCpf] = useState("")
  const [editPhone, setEditPhone] = useState("")
  const [editPending, setEditPending] = useState(false)
  const [refundTarget, setRefundTarget] = useState<UserOrder | null>(null)
  const [refundPending, setRefundPending] = useState(false)
  const [cancelBonusTarget, setCancelBonusTarget] = useState<UserBonus | null>(null)
  const [cancelBonusPending, setCancelBonusPending] = useState(false)
  const [waiveTarget, setWaiveTarget] = useState<UserDeposit | null>(null)
  const [waivePending, setWaivePending] = useState(false)
  const [addBalanceOpen, setAddBalanceOpen] = useState(false)
  const [addBalanceAmount, setAddBalanceAmount] = useState("")
  const [addBalanceType, setAddBalanceType] = useState<"real" | "bonus">("real")
  const [addBalanceReason, setAddBalanceReason] = useState("")
  const [addBalancePending, setAddBalancePending] = useState(false)

  const hasPermission = useAuthStore((s) => s.hasPermission)
  const roleLevel = useAuthStore((s) => s.user?.roleLevel)
  const isSuperAdmin = roleLevel === 1
  const canEdit = hasPermission("Users", "U")
  const canBlock = hasPermission("Users", "BLOCK")
  const canRefund = hasPermission("Users", "REFUND")
  const canCancelBonus = isSuperAdmin || hasPermission("Users", "CANCEL_BONUS")
  const canWaiveRollover = isSuperAdmin || hasPermission("Users", "WAIVE_ROLLOVER")
  const blockMutation = useBlockUser()

  const invalidateUser = () => queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] })

  const openEdit = () => {
    setEditEmail(user?.email ?? "")
    setEditCpf(user?.cpf ?? "")
    setEditPhone(user?.phone ?? "")
    setEditOpen(true)
  }

  const handleEditSave = async () => {
    setEditPending(true)
    try {
      await httpClient(`/v1/admin/users/${userId}/profile`, {
        method: "PATCH",
        body: JSON.stringify({ email: editEmail, cpf: editCpf, phone: editPhone }),
      })
      toast.success("Perfil atualizado")
      setEditOpen(false)
      invalidateUser()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao atualizar")
    } finally {
      setEditPending(false)
    }
  }

  const handleRefund = async () => {
    if (!refundTarget?.id) return
    setRefundPending(true)
    try {
      await httpClient(`/v1/admin/users/orders/${refundTarget.id}/refund`, { method: "POST" })
      toast.success(`Ordem reembolsada: ${fmtCurrency(refundTarget.costBasis)}`)
      setRefundTarget(null)
      invalidateUser()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao reembolsar")
    } finally {
      setRefundPending(false)
    }
  }

  const handleCancelBonus = async () => {
    if (!cancelBonusTarget?.id || !userId) return
    setCancelBonusPending(true)
    try {
      await httpClient(`/v1/admin/users/${userId}/bonuses/${cancelBonusTarget.id}/cancel`, {
        method: "POST",
      })
      toast.success("Bonus cancelado")
      setCancelBonusTarget(null)
      invalidateUser()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao cancelar bonus")
    } finally {
      setCancelBonusPending(false)
    }
  }

  const handleWaiveRollover = async () => {
    if (!waiveTarget?.id || !userId) return
    setWaivePending(true)
    try {
      await httpClient(`/v1/admin/users/${userId}/deposits/${waiveTarget.id}/waive-rollover`, {
        method: "POST",
      })
      toast.success(`Rollover zerado: ${fmtCurrency(waiveTarget.amount)}`)
      setWaiveTarget(null)
      invalidateUser()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao zerar rollover")
    } finally {
      setWaivePending(false)
    }
  }

  const handleAddBalance = async () => {
    const cents = Math.round(Number(addBalanceAmount) * 100)
    if (!cents || cents <= 0 || !userId) return
    if (!addBalanceReason.trim()) { toast.error("Motivo e obrigatorio"); return }
    setAddBalancePending(true)
    try {
      await httpClient(`/v1/admin/users/${userId}/add-balance`, {
        method: "POST",
        body: JSON.stringify({ amountCents: cents, type: addBalanceType, reason: addBalanceReason.trim() }),
      })
      toast.success(`R$${Number(addBalanceAmount).toFixed(2)} adicionado como ${addBalanceType === "bonus" ? "bonus" : "saldo real"}`)
      setAddBalanceOpen(false)
      setAddBalanceAmount("")
      setAddBalanceType("real")
      setAddBalanceReason("")
      invalidateUser()
      queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] })
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao adicionar saldo")
    } finally {
      setAddBalancePending(false)
    }
  }

  const handleBlock = () => {
    if (!userId) return
    blockMutation.mutate(
      { userId, data: { blocked: !!user?.isActive } },
      {
        onSuccess: () => {
          toast.success(user?.isActive ? "Usuario bloqueado" : "Usuario desbloqueado")
          invalidateUser()
        },
      },
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-[400px] animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title="Usuario nao encontrado" />
        <Button variant="outline" onClick={() => navigate("/users")}>
          Voltar para Usuarios
        </Button>
      </div>
    )
  }

  const initials = `${(user.firstName ?? "")[0] ?? ""}${(user.lastName ?? "")[0] ?? ""}`.toUpperCase() || "?"
  const wallet = user.wallet
  const utmData = user.utmData as Record<string, string> | null | undefined
  const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="size-14">
            <AvatarImage src={user.profileImage ?? undefined} />
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold"><Sensitive>{fullName || user.email}</Sensitive></h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span><Sensitive type="email">{user.email}</Sensitive></span>
              {user.cpf && <><span>&middot;</span><span><Sensitive type="cpf">{user.cpf}</Sensitive></span></>}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StatusBadge status={user.isActive ? "active" : "blocked"} />
              {user.isEmailVerified && <Badge variant="outline" className="text-xs">Email Verificado</Badge>}
              {user.isOnboardingComplete && <Badge variant="outline" className="text-xs">Onboarding Completo</Badge>}
              {user.registrationBonusStatus && <Badge variant="outline" className="text-xs">Bonus: {user.registrationBonusStatus}</Badge>}
              {user.authProvider && <Badge variant="secondary" className="text-xs">{user.authProvider}</Badge>}
            </div>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" onClick={() => navigate("/users")}>Voltar</Button>
          {canEdit && <Button variant="outline" onClick={openEdit}>Editar Perfil</Button>}
          {isSuperAdmin && <Button onClick={() => setAddBalanceOpen(true)}>Adicionar Saldo</Button>}
          {canBlock && (
            <Button
              variant={user.isActive ? "destructive" : "default"}
              onClick={handleBlock}
              disabled={blockMutation.isPending}
            >
              {user.isActive ? "Bloquear Usuario" : "Desbloquear Usuario"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <StatBox label="Saldo" value={<Sensitive type="money">{fmtCurrency(wallet?.balance)}</Sensitive>} />
        <StatBox label="Retido" value={<Sensitive type="money">{fmtCurrency(wallet?.heldBalance)}</Sensitive>} />
        <StatBox label="Bonus" value={<Sensitive type="money">{fmtCurrency(wallet?.bonusBalance)}</Sensitive>} />
        <StatBox label="Total Depositado" value={<Sensitive type="money">{fmtCurrency(wallet?.totalDeposited)}</Sensitive>} />
        <StatBox label="Ordens" value={fmtNumber(user.ordersCount)} />
        <StatBox label="Operacoes" value={fmtNumber(user.tradesCount)} />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Visao Geral</TabsTrigger>
          <TabsTrigger value="deposits">Depositos ({fmtNumber(user.depositsCount)})</TabsTrigger>
          <TabsTrigger value="withdrawals">Saques ({fmtNumber(user.withdrawalsCount)})</TabsTrigger>
          <TabsTrigger value="orders">Ordens ({fmtNumber(user.ordersCount)})</TabsTrigger>
          <TabsTrigger value="trades">Operacoes ({fmtNumber(user.tradesCount)})</TabsTrigger>
          <TabsTrigger value="bonuses">Bonus ({user.bonuses?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="activity">Atividade</TabsTrigger>
          <TabsTrigger value="notes">Notas ({user.notes?.length ?? 0})</TabsTrigger>
          {isSuperAdmin && <TabsTrigger value="adjustments">Ajustes ({user.balanceAdjustments?.length ?? 0})</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview">
          {user.analytics && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatBox
                label="Taxa de Vitoria"
                value={
                  (user.analytics.wins ?? 0) + (user.analytics.losses ?? 0) > 0
                    ? `${(((user.analytics.wins ?? 0) / ((user.analytics.wins ?? 0) + (user.analytics.losses ?? 0))) * 100).toFixed(1)}%`
                    : "0%"
                }
              />
              <StatBox label="Vitorias / Derrotas" value={`${fmtNumber(user.analytics.wins)} / ${fmtNumber(user.analytics.losses)}`} />
              <StatBox label="Lucro / Prejuizo" value={<Sensitive type="money">{fmtCurrency(user.analytics.profit)}</Sensitive>} />
              <StatBox label="Total Operado" value={<Sensitive type="money">{fmtCurrency(user.analytics.totalTraded)}</Sensitive>} />
              <StatBox label="Total Operacoes" value={fmtNumber(user.analytics.totalTrades)} />
              <StatBox label="Depositos Confirmados" value={fmtNumber(user.analytics.confirmedDepositCount)} />
              <StatBox label="Total Depositos Confirmados" value={<Sensitive type="money">{fmtCurrency(user.analytics.totalConfirmedDeposits)}</Sensitive>} />
            </div>
          )}
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <Card>
                <CardHeader><CardTitle>Informacoes Pessoais</CardTitle></CardHeader>
                <CardContent className="divide-y">
                  <InfoItem label="Usuario" value={user.username ?? "-"} />
                  <InfoItem label="Telefone" value={<Sensitive type="phone">{user.phone ?? "-"}</Sensitive>} />
                  <InfoItem label="CPF" value={<Sensitive type="cpf">{user.cpf ?? "-"}</Sensitive>} />
                  <InfoItem label="Data de Nascimento" value={user.dateOfBirth ? format(new Date(user.dateOfBirth), "dd/MM/yyyy") : "-"} />
                  <InfoItem label="Localizacao" value={[user.city, user.stateCode, user.countryCode].filter(Boolean).join(", ") || "-"} />
                  <InfoItem label="Idioma" value={user.locale ?? "-"} />
                  <InfoItem label="Moeda" value={user.currencyCode ?? "-"} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Datas</CardTitle></CardHeader>
                <CardContent className="divide-y">
                  <InfoItem label="Cadastrado em" value={fmtDate(user.createdAt)} />
                  <InfoItem label="Ultimo Login" value={user.lastLoginDate ? fmtDate(user.lastLoginDate) : "Nunca"} />
                  <InfoItem label="Atualizado" value={fmtDate(user.updatedAt)} />
                </CardContent>
              </Card>

              {wallet && (
                <Card>
                  <CardHeader><CardTitle>Status do Rollover</CardTitle></CardHeader>
                  <CardContent className="divide-y">
                    <InfoItem label="Meta" value={<Sensitive type="money">{fmtCurrency(wallet.depositRolloverTarget)}</Sensitive>} />
                    <InfoItem label="Progresso" value={<Sensitive type="money">{fmtCurrency(wallet.depositRolloverProgress)}</Sensitive>} />
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="space-y-6">
              {(utmData && Object.keys(utmData).length > 0) || user.landingUrl || user.btag ? (
                <Card>
                  <CardHeader><CardTitle>Campanha e Rastreamento</CardTitle></CardHeader>
                  <CardContent className="divide-y">
                    {user.btag && <InfoItem label="btag" value={user.btag} />}
                    {user.landingUrl && (
                      <div className="py-2.5">
                        <div className="text-sm text-muted-foreground">Landing URL</div>
                        <div className="mt-1 break-all text-xs font-mono text-foreground/80">{user.landingUrl}</div>
                      </div>
                    )}
                    {utmData && Object.entries(utmData).map(([key, val]) => (
                      <InfoItem key={key} label={key} value={String(val)} />
                    ))}
                  </CardContent>
                </Card>
              ) : null}

              {user.referral && (
                <Card>
                  <CardHeader><CardTitle>Indicacao</CardTitle></CardHeader>
                  <CardContent className="divide-y">
                    <InfoItem label="ID Afiliado" value={user.referral.affiliateId ?? "-"} />
                    <InfoItem label="Indicado por" value={user.referredByAffiliateId ?? "-"} />
                    <InfoItem label="Depositado via Indicacao" value={<Sensitive type="money">{fmtCurrency(user.referral.totalDeposited)}</Sensitive>} />
                    <InfoItem label="Volume" value={<Sensitive type="money">{fmtCurrency(user.referral.totalVolume)}</Sensitive>} />
                    <InfoItem label="Comissao" value={<Sensitive type="money">{fmtCurrency(user.referral.commissionGenerated)}</Sensitive>} />
                  </CardContent>
                </Card>
              )}

              {user.walletAddress && (
                <Card>
                  <CardHeader><CardTitle>Carteira</CardTitle></CardHeader>
                  <CardContent>
                    <div className="break-all font-mono text-xs"><Sensitive>{user.walletAddress}</Sensitive></div>
                  </CardContent>
                </Card>
              )}

            </div>
          </div>
        </TabsContent>

        <TabsContent value="deposits" className="mt-4">
          <DataTable
            columns={getDepositColumns(canWaiveRollover ? setWaiveTarget : null)}
            data={user.recentDeposits ?? []}
            total={user.recentDeposits?.length ?? 0}
          />
        </TabsContent>

        <TabsContent value="withdrawals" className="mt-4">
          <DataTable columns={withdrawalColumns} data={user.recentWithdrawals ?? []} total={user.recentWithdrawals?.length ?? 0} />
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <DataTable columns={getOrderColumns(canRefund ? setRefundTarget : null)} data={user.recentOrders ?? []} total={user.recentOrders?.length ?? 0} />
        </TabsContent>

        <TabsContent value="trades" className="mt-4">
          <DataTable columns={tradeColumns} data={user.recentTrades ?? []} total={user.recentTrades?.length ?? 0} />
        </TabsContent>

        <TabsContent value="bonuses" className="mt-4">
          <DataTable
            columns={getBonusColumns(canCancelBonus ? setCancelBonusTarget : null)}
            data={user.bonuses ?? []}
            total={user.bonuses?.length ?? 0}
          />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <DataTable columns={activityColumns} data={user.recentActivity ?? []} total={user.recentActivity?.length ?? 0} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <NotesTab notes={user.notes ?? []} userId={userId!} />
        </TabsContent>

        {isSuperAdmin && (
          <TabsContent value="adjustments" className="mt-4">
            <DataTable
              columns={[
                { key: "createdAt", header: "Data", cell: (r) => r.createdAt ? format(new Date(r.createdAt as string), "dd/MM/yyyy HH:mm") : "-" },
                { key: "type", header: "Tipo", cell: (r) => <Badge variant={r.type === "bonus" ? "default" : "secondary"}>{r.type === "bonus" ? "Bonus" : "Saldo Real"}</Badge> },
                { key: "amountCents", header: "Valor", cell: (r) => <span className="font-medium text-emerald-400">+{fmtCurrency(r.amountCents as number)}</span> },
                { key: "previousBalance", header: "Saldo anterior", cell: (r) => r.previousBalance != null ? <span className="text-muted-foreground tabular-nums">{fmtCurrency(r.previousBalance as number)}</span> : <span className="text-muted-foreground/50">—</span> },
                { key: "newBalance", header: "Novo saldo", cell: (r) => r.newBalance != null ? <span className="font-medium text-foreground tabular-nums">{fmtCurrency(r.newBalance as number)}</span> : <span className="text-muted-foreground/50">—</span> },
                { key: "reason", header: "Motivo", cell: (r) => String(r.reason ?? "") },
                { key: "adminEmail", header: "Admin", cell: (r) => String(r.adminEmail ?? "") },
              ] as Column<Record<string, unknown>>[]}
              data={(user.balanceAdjustments ?? []) as Record<string, unknown>[]}
              total={user.balanceAdjustments?.length ?? 0}
            />
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Perfil</DialogTitle>
            <DialogDescription>Alterar email, CPF ou telefone do usuario.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <FloatingInput label="Email" type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
            <FloatingInput label="CPF" value={editCpf} onChange={(e) => setEditCpf(e.target.value)} />
            <FloatingInput label="Telefone" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleEditSave} disabled={editPending}>
              {editPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addBalanceOpen} onOpenChange={setAddBalanceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Saldo</DialogTitle>
            <DialogDescription>Adicionar saldo real ou bonus ao usuario <strong>{user?.email}</strong></DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Valor (R$)</label>
              <Input
                type="number"
                min="0.01"
                max="1000"
                step="0.01"
                placeholder="0.00"
                value={addBalanceAmount}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  if (e.target.value === "" || (val >= 0 && val <= 1000)) setAddBalanceAmount(e.target.value)
                }}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Tipo</label>
              <Select value={addBalanceType} onValueChange={(v) => setAddBalanceType(v as "real" | "bonus")}>
                <SelectTrigger>
                  <SelectValue>{addBalanceType === "real" ? "Saldo Real" : "Bonus"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="real">Saldo Real</SelectItem>
                  <SelectItem value="bonus">Bonus</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Motivo</label>
              <Textarea
                placeholder="Motivo da adicao de saldo..."
                value={addBalanceReason}
                onChange={(e) => setAddBalanceReason(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddBalanceOpen(false)}>Cancelar</Button>
            <Button onClick={handleAddBalance} disabled={!addBalanceAmount || Number(addBalanceAmount) <= 0 || Number(addBalanceAmount) > 1000 || !addBalanceReason.trim() || addBalancePending}>
              {addBalancePending ? "Adicionando..." : `Adicionar R$${Number(addBalanceAmount || 0).toFixed(2)}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!refundTarget} onOpenChange={(open) => !open && setRefundTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Reembolso</AlertDialogTitle>
            <AlertDialogDescription>
              Reembolsar a ordem de <strong><Sensitive type="money">{fmtCurrency(refundTarget?.costBasis)}</Sensitive></strong> no mercado <strong>{refundTarget?.marketTitle}</strong>?
              O valor sera creditado de volta no saldo do usuario.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={refundPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRefund} disabled={refundPending}>
              {refundPending ? "Processando..." : "Confirmar Reembolso"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!cancelBonusTarget} onOpenChange={(open) => !open && setCancelBonusTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar Bonus</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelBonusTarget?.status === "active" ? (
                <>
                  Cancelar o bonus de{" "}
                  <strong><Sensitive type="money">{fmtCurrency(cancelBonusTarget?.bonusAmount)}</Sensitive></strong>?
                  O valor sera deduzido do saldo de bonus do usuario e o rollover associado sera descartado.
                </>
              ) : (
                <>
                  Cancelar este bonus pendente? Ele nao sera mais ativado no proximo deposito.
                </>
              )}
              <br />
              <span className="mt-2 block text-xs text-muted-foreground">
                Esta acao e irreversivel e sera registrada no log de auditoria.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelBonusPending}>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBonus} disabled={cancelBonusPending}>
              {cancelBonusPending ? "Cancelando..." : "Cancelar Bonus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!waiveTarget} onOpenChange={(open) => !open && setWaiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Zerar Rollover do Deposito</AlertDialogTitle>
            <AlertDialogDescription>
              Zerar o rollover de <strong><Sensitive type="money">{fmtCurrency(waiveTarget?.amount)}</Sensitive></strong>?
              <br />
              O usuario deixara de precisar cumprir o rollover (1x) referente a este deposito para sacar.
              <br />
              <span className="mt-2 block text-xs text-muted-foreground">
                Esta acao e irreversivel e sera registrada no log de auditoria.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={waivePending}>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={handleWaiveRollover} disabled={waivePending}>
              {waivePending ? "Processando..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
