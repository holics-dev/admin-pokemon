import { useState } from "react"
import { format } from "date-fns"
import { useParams, useNavigate } from "react-router"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import { Sensitive } from "@/components/sensitive"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { DataTable, type Column } from "@/components/data-table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useGetUser } from "@/api/generated/endpoints/users/users"
import { useCreateAuditUserNote, useDeleteAuditNote } from "@/api/generated/endpoints/audit/audit"
import type { UserDeposit } from "@/api/generated/models/userDeposit"
import type { UserWithdrawal } from "@/api/generated/models/userWithdrawal"
import type { UserOrder } from "@/api/generated/models/userOrder"
import type { UserTrade } from "@/api/generated/models/userTrade"
import type { UserActivityLog } from "@/api/generated/models/userActivityLog"
import type { UserNote } from "@/api/generated/models/userNote"
import type { UserBonus } from "@/api/generated/models/userBonus"
import type { LoginLog } from "@/api/generated/models/loginLog"
import type { EmailLog } from "@/api/generated/models/emailLog"
import type { UserWatchlistItem } from "@/api/generated/models/userWatchlistItem"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}
function fmtDate(d: string | undefined | null) {
  return d ? format(new Date(d), "dd/MM/yyyy HH:mm") : "-"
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

const depositCols: Column<UserDeposit>[] = [
  { key: "amount", header: "Valor", cell: (r) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(r.amount)}</Sensitive></span> },
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
  { key: "confirmedAt", header: "Confirmado", cell: (r) => fmtDate(r.confirmedAt) },
  { key: "createdAt", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
]
const withdrawalCols: Column<UserWithdrawal>[] = [
  { key: "amount", header: "Valor", cell: (r) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(r.amount)}</Sensitive></span> },
  { key: "pix", header: "PIX", cell: (r) => <span className="text-xs">{r.pixType}: <Sensitive type="cpf">{r.pixKey ?? "-"}</Sensitive></span> },
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
  { key: "completedAt", header: "Concluido", cell: (r) => fmtDate(r.completedAt) },
  { key: "createdAt", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
]
const orderCols: Column<UserOrder>[] = [
  { key: "market", header: "Mercado", cell: (r) => <span className="max-w-56 truncate block text-sm">{r.marketTitle ?? "-"}</span> },
  { key: "side", header: "Lado", cell: (r) => <Badge variant={r.predictionSide === "YES" ? "default" : "destructive"}>{r.predictionSide}</Badge> },
  { key: "price", header: "Preco", cell: (r) => <Sensitive type="money">{fmtCurrency(r.price)}</Sensitive> },
  { key: "qty", header: "Qtd", cell: (r) => `${fmtNumber(r.quantityFilled)}/${fmtNumber(r.quantity)}` },
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
  { key: "cost", header: "Custo", cell: (r) => <Sensitive type="money">{fmtCurrency(r.costBasis)}</Sensitive> },
  { key: "date", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]
const tradeCols: Column<UserTrade>[] = [
  { key: "market", header: "Mercado", cell: (r) => <span className="max-w-56 truncate block text-sm">{r.marketTitle ?? "-"}</span> },
  { key: "taker", header: "Taker", cell: (r) => <Sensitive type="money">{fmtCurrency(r.takerPrice)}</Sensitive> },
  { key: "maker", header: "Maker", cell: (r) => <Sensitive type="money">{fmtCurrency(r.makerPrice)}</Sensitive> },
  { key: "qty", header: "Qtd", cell: (r) => fmtNumber(r.quantity) },
  { key: "date", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]
const activityCols: Column<UserActivityLog>[] = [
  { key: "method", header: "Metodo", cell: (r) => <Badge variant="outline" className="font-mono text-xs">{r.method}</Badge> },
  { key: "path", header: "Endpoint", cell: (r) => <span className="max-w-64 truncate block font-mono text-xs">{r.path}</span> },
  { key: "code", header: "Codigo", cell: (r) => <Badge variant={(r.statusCode ?? 0) >= 400 ? "destructive" : "secondary"}>{r.statusCode}</Badge> },
  { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip ?? "-"}</span> },
  { key: "duration", header: "Duracao", cell: (r) => r.duration != null ? `${r.duration}ms` : "-" },
  { key: "date", header: "Data", cell: (r) => r.createdAt ? format(new Date(r.createdAt), "dd/MM/yyyy HH:mm:ss") : "-" },
]
const bonusCols: Column<UserBonus>[] = [
  { key: "amount", header: "Valor", cell: (r) => <Sensitive type="money">{fmtCurrency(r.bonusAmount)}</Sensitive> },
  { key: "rollover", header: "Rollover", cell: (r) => <><Sensitive type="money">{fmtCurrency(r.rolloverProgress)}</Sensitive> / <Sensitive type="money">{fmtCurrency(r.rolloverTarget)}</Sensitive></> },
  { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status ?? "unknown"} /> },
  { key: "expires", header: "Expira", cell: (r) => fmtDate(r.expiresAt) },
  { key: "created", header: "Criado em", cell: (r) => fmtDate(r.createdAt) },
]

const loginCols: Column<LoginLog>[] = [
  { key: "success", header: "Resultado", cell: (r) => <Badge variant={r.success ? "default" : "destructive"}>{r.success ? "Sucesso" : "Falhou"}</Badge> },
  { key: "email", header: "Email", cell: (r) => <span className="text-xs"><Sensitive type="email">{r.email}</Sensitive></span> },
  { key: "provider", header: "Provedor", cell: (r) => <Badge variant="secondary" className="text-xs">{r.authProvider ?? "-"}</Badge> },
  { key: "ip", header: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip ?? "-"}</span> },
  { key: "userAgent", header: "Dispositivo", cell: (r) => <span className="max-w-48 truncate block text-xs">{r.userAgent ?? "-"}</span> },
  { key: "failReason", header: "Motivo", cell: (r) => r.failReason ? <span className="text-xs text-destructive">{r.failReason}</span> : null },
  { key: "date", header: "Data", cell: (r) => r.createdAt ? format(new Date(r.createdAt), "dd/MM/yyyy HH:mm:ss") : "-" },
]
const emailCols: Column<EmailLog>[] = [
  { key: "type", header: "Tipo", cell: (r) => <Badge variant="outline" className="text-xs">{r.type}</Badge> },
  { key: "email", header: "Email", cell: (r) => <span className="text-xs"><Sensitive type="email">{r.email}</Sensitive></span> },
  { key: "subject", header: "Assunto", cell: (r) => <span className="max-w-64 truncate block text-xs">{r.subject ?? "-"}</span> },
  { key: "status", header: "Status", cell: (r) => <Badge variant={r.status === "sent" ? "default" : "destructive"} className="text-xs">{r.status}</Badge> },
  { key: "date", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]
const watchlistCols: Column<UserWatchlistItem>[] = [
  { key: "eventTitle", header: "Evento", cell: (r) => <span className="max-w-64 truncate block text-sm">{r.eventTitle ?? "-"}</span> },
  { key: "eventTicker", header: "Ticker", cell: (r) => <Badge variant="outline" className="font-mono text-xs">{r.eventTicker ?? "-"}</Badge> },
  { key: "isActive", header: "Ativo", cell: (r) => <Badge variant={r.isActive ? "default" : "secondary"}>{r.isActive ? "Ativo" : "Inativo"}</Badge> },
  { key: "date", header: "Data", cell: (r) => fmtDate(r.createdAt) },
]

function NotesSection({ notes, userId }: { notes: UserNote[]; userId: string }) {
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
        onSuccess: () => { toast.success("Nota adicionada"); setContent(""); queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] }) },
        onError: () => toast.error("Falha ao adicionar nota"),
      },
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <Textarea placeholder="Escreva uma nota..." value={content} onChange={(e) => setContent(e.target.value)} rows={2} className="flex-1" />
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
                  variant="ghost" size="icon-xs"
                  className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  disabled={deleteNote.isPending}
                  onClick={() => deleteNote.mutate({ noteId: note.id! }, {
                    onSuccess: () => { toast.success("Excluido"); queryClient.invalidateQueries({ queryKey: [`/v1/admin/users/${userId}`] }) },
                  })}
                >&times;</Button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span>{note.adminEmail}</span><span>&middot;</span><span>{fmtDate(note.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function UserAuditDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()

  const { data: response, isLoading } = useGetUser(userId!)
  const user = response?.data?.user

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title="Usuario nao encontrado" />
        <Button variant="outline" onClick={() => navigate("/audit/users")}>Voltar</Button>
      </div>
    )
  }

  const initials = `${(user.firstName ?? "")[0] ?? ""}${(user.lastName ?? "")[0] ?? ""}`.toUpperCase() || "?"
  const wallet = user.wallet
  const analytics = user.analytics
  const utmData = user.utmData as Record<string, string> | null | undefined
  const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()
  const winRate = (analytics?.wins ?? 0) + (analytics?.losses ?? 0) > 0
    ? `${(((analytics?.wins ?? 0) / ((analytics?.wins ?? 0) + (analytics?.losses ?? 0))) * 100).toFixed(1)}%`
    : "0%"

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
              {user.phone && <><span>&middot;</span><span><Sensitive type="phone">{user.phone}</Sensitive></span></>}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StatusBadge status={user.isActive ? "active" : "blocked"} />
              {user.isEmailVerified && <Badge variant="outline" className="text-xs">Email Verificado</Badge>}
              {user.authProvider && <Badge variant="secondary" className="text-xs">{user.authProvider}</Badge>}
              {user.registrationBonusStatus && <Badge variant="outline" className="text-xs">Bonus: {user.registrationBonusStatus}</Badge>}
            </div>
          </div>
        </div>
        <Button variant="outline" onClick={() => navigate("/audit/users")}>Voltar para Lista</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-8">
        <StatBox label="Saldo" value={<Sensitive type="money">{fmtCurrency(wallet?.balance)}</Sensitive>} />
        <StatBox label="Retido" value={<Sensitive type="money">{fmtCurrency(wallet?.heldBalance)}</Sensitive>} />
        <StatBox label="Bonus" value={<Sensitive type="money">{fmtCurrency(wallet?.bonusBalance)}</Sensitive>} />
        <StatBox label="Depositado" value={<Sensitive type="money">{fmtCurrency(wallet?.totalDeposited)}</Sensitive>} />
        <StatBox label="Taxa de Vitoria" value={winRate} />
        <StatBox label="V / D" value={`${fmtNumber(analytics?.wins)} / ${fmtNumber(analytics?.losses)}`} />
        <StatBox label="Lucro" value={<Sensitive type="money">{fmtCurrency(analytics?.profit)}</Sensitive>} />
        <StatBox label="Operacoes" value={fmtNumber(analytics?.totalTrades)} />
      </div>

      <Tabs defaultValue="activity">
        <TabsList>
          <TabsTrigger value="activity">Log de Atividade ({user.recentActivity?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="orders">Ordens ({fmtNumber(user.ordersCount)})</TabsTrigger>
          <TabsTrigger value="trades">Operacoes ({fmtNumber(user.tradesCount)})</TabsTrigger>
          <TabsTrigger value="deposits">Depositos ({fmtNumber(user.depositsCount)})</TabsTrigger>
          <TabsTrigger value="withdrawals">Saques ({fmtNumber(user.withdrawalsCount)})</TabsTrigger>
          <TabsTrigger value="bonuses">Bonus ({user.bonuses?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="logins">Logins ({user.loginHistory?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="emails">Emails ({user.emailHistory?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="open-orders">Ordens Abertas ({user.openOrders?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="watchlist">Favoritos ({user.watchlist?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="profile">Perfil</TabsTrigger>
          <TabsTrigger value="campaign">Campanha</TabsTrigger>
          <TabsTrigger value="notes">Notas ({user.notes?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-4">
          <DataTable columns={activityCols} data={user.recentActivity ?? []} total={user.recentActivity?.length ?? 0} />
        </TabsContent>
        <TabsContent value="orders" className="mt-4">
          <DataTable columns={orderCols} data={user.recentOrders ?? []} total={user.recentOrders?.length ?? 0} />
        </TabsContent>
        <TabsContent value="trades" className="mt-4">
          <DataTable columns={tradeCols} data={user.recentTrades ?? []} total={user.recentTrades?.length ?? 0} />
        </TabsContent>
        <TabsContent value="deposits" className="mt-4">
          <DataTable columns={depositCols} data={user.recentDeposits ?? []} total={user.recentDeposits?.length ?? 0} />
        </TabsContent>
        <TabsContent value="withdrawals" className="mt-4">
          <DataTable columns={withdrawalCols} data={user.recentWithdrawals ?? []} total={user.recentWithdrawals?.length ?? 0} />
        </TabsContent>
        <TabsContent value="bonuses" className="mt-4">
          <DataTable columns={bonusCols} data={user.bonuses ?? []} total={user.bonuses?.length ?? 0} />
        </TabsContent>
        <TabsContent value="logins" className="mt-4">
          <DataTable columns={loginCols} data={user.loginHistory ?? []} total={user.loginHistory?.length ?? 0} />
        </TabsContent>
        <TabsContent value="emails" className="mt-4">
          <DataTable columns={emailCols} data={user.emailHistory ?? []} total={user.emailHistory?.length ?? 0} />
        </TabsContent>
        <TabsContent value="open-orders" className="mt-4">
          <DataTable columns={orderCols} data={user.openOrders ?? []} total={user.openOrders?.length ?? 0} />
        </TabsContent>
        <TabsContent value="watchlist" className="mt-4">
          <DataTable columns={watchlistCols} data={user.watchlist ?? []} total={user.watchlist?.length ?? 0} />
        </TabsContent>

        <TabsContent value="profile" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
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
                <InfoItem label="Provedor Auth" value={user.authProvider ?? "-"} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Datas e Rollover</CardTitle></CardHeader>
              <CardContent className="divide-y">
                <InfoItem label="Cadastrado em" value={fmtDate(user.createdAt)} />
                <InfoItem label="Ultimo Login" value={user.lastLoginDate ? fmtDate(user.lastLoginDate) : "Nunca"} />
                <InfoItem label="Atualizado" value={fmtDate(user.updatedAt)} />
                {wallet && (
                  <>
                    <InfoItem label="Meta Rollover" value={<Sensitive type="money">{fmtCurrency(wallet.depositRolloverTarget)}</Sensitive>} />
                    <InfoItem label="Progresso Rollover" value={<Sensitive type="money">{fmtCurrency(wallet.depositRolloverProgress)}</Sensitive>} />
                  </>
                )}
              </CardContent>
            </Card>
            {user.affiliateData && (
              <Card className="lg:col-span-2">
                <CardHeader><CardTitle>Programa de Afiliados</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <StatBox label="Codigo" value={user.affiliateData.code ?? "-"} />
                    <StatBox label="Status" value={user.affiliateData.status ?? "-"} />
                    <StatBox label="Taxa de Comissao" value={`${((user.affiliateData.commissionRate ?? 0) * 100).toFixed(1)}%`} />
                    <StatBox label="Total de Indicacoes" value={fmtNumber(user.affiliateData.totalReferrals)} />
                    <StatBox label="Comissao Ganha" value={<Sensitive type="money">{fmtCurrency(user.affiliateData.totalCommissionEarned)}</Sensitive>} />
                  </div>
                  <div className="mt-4 divide-y">
                    <InfoItem label="Total Depositos de Indicacoes" value={<Sensitive type="money">{fmtCurrency(user.affiliateData.totalDepositsFromReferrals)}</Sensitive>} />
                    <InfoItem label="Total Volume de Indicacoes" value={<Sensitive type="money">{fmtCurrency(user.affiliateData.totalVolumeFromReferrals)}</Sensitive>} />
                    <InfoItem label="Aprovado em" value={fmtDate(user.affiliateData.approvedAt)} />
                    <InfoItem label="Criado em" value={fmtDate(user.affiliateData.createdAt)} />
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="campaign" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {(utmData && Object.keys(utmData).length > 0) || user.landingUrl || user.btag ? (
              <Card>
                <CardHeader><CardTitle>Campanha e UTM</CardTitle></CardHeader>
                <CardContent className="divide-y">
                  {user.btag && <InfoItem label="btag" value={user.btag} />}
                  {user.landingUrl && (
                    <div className="py-2.5">
                      <div className="text-sm text-muted-foreground">Landing URL</div>
                      <div className="mt-1 break-all font-mono text-xs text-foreground/80">{user.landingUrl}</div>
                    </div>
                  )}
                  {utmData && Object.entries(utmData).map(([key, val]) => (
                    <InfoItem key={key} label={key} value={String(val)} />
                  ))}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="flex h-[200px] items-center justify-center text-muted-foreground">
                  Sem dados de campanha
                </CardContent>
              </Card>
            )}
            {user.referral ? (
              <Card>
                <CardHeader><CardTitle>Indicacao</CardTitle></CardHeader>
                <CardContent className="divide-y">
                  <InfoItem label="ID Afiliado" value={user.referral.affiliateId ?? "-"} />
                  <InfoItem label="Indicado por" value={user.referredByAffiliateId ?? "-"} />
                  <InfoItem label="Depositado" value={<Sensitive type="money">{fmtCurrency(user.referral.totalDeposited)}</Sensitive>} />
                  <InfoItem label="Volume" value={<Sensitive type="money">{fmtCurrency(user.referral.totalVolume)}</Sensitive>} />
                  <InfoItem label="Comissao" value={<Sensitive type="money">{fmtCurrency(user.referral.commissionGenerated)}</Sensitive>} />
                </CardContent>
              </Card>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <NotesSection notes={user.notes ?? []} userId={userId!} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
