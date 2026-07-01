import { useState } from "react"
import { useParams, useNavigate } from "react-router"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Sensitive } from "@/components/sensitive"
import { DataTable, type Column } from "@/components/data-table"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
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
import { httpClient, apiPost } from "@/lib/http-client"

interface InfluencerDetail {
  id: string
  userId: string
  name: string
  code: string
  status: string
  userEmail: string
  firstName: string
  createdAt: string
  stats: {
    totalRegistrations: number
    totalFtds: number
    totalRedepositors: number
    totalDeposited: number
    totalWithdrawn: number
    totalWagered: number
    totalBonusActivated: number
    totalBettors: number
  }
}

interface InfluencerUser {
  id: string
  email: string
  firstName: string
  createdAt: string
  isActive: boolean
  linkSlug: string
  linkCampaign: string | null
  balance: number
  totalDeposited: number
  depositCount: number
  totalWithdrawn: number
  totalWagered: number
  orderCount: number
  totalBonus: number
}

interface InfluencerLink {
  id: string
  slug: string
  campaign: string | null
  isActive: boolean
  clicks: number
  registrations: number
  createdAt: string
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function StatCard({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-3 text-center">
      <div className="text-xl font-bold"><Sensitive>{value}</Sensitive></div>
      <div className="text-xs text-muted-foreground">{label}</div>
      {sub && <div className="text-[10px] text-muted-foreground mt-0.5"><Sensitive>{sub}</Sensitive></div>}
    </div>
  )
}

export function InfluencerDetailPage() {
  const { influencerId } = useParams<{ influencerId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkName, setLinkName] = useState("")
  const [linkCampaign, setLinkCampaign] = useState("")
  const [linkCreating, setLinkCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<InfluencerLink | null>(null)
  const [usersPage, setUsersPage] = useState(1)

  const { data: infRes, isLoading } = useQuery({
    queryKey: ["admin-influencer", influencerId],
    queryFn: () => httpClient<{ influencer: InfluencerDetail }>(`/v1/admin/influencers/${influencerId}`),
    enabled: !!influencerId,
  })

  const { data: linksRes } = useQuery({
    queryKey: ["admin-influencer-links", influencerId],
    queryFn: () => httpClient<{ links: InfluencerLink[] }>(`/v1/admin/influencers/${influencerId}/links`),
    enabled: !!influencerId,
  })

  const { data: usersRes, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-influencer-users", influencerId, usersPage],
    queryFn: () => httpClient<{ users: InfluencerUser[]; meta: { total: number } }>(`/v1/admin/influencers/${influencerId}/users?page=${usersPage}&limit=20`),
    enabled: !!influencerId,
  })

  const inf = infRes?.influencer
  const links = linksRes?.links ?? []
  const users = usersRes?.users ?? []
  const usersMeta = usersRes?.meta
  const stats = inf?.stats

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-influencer", influencerId] })
    queryClient.invalidateQueries({ queryKey: ["admin-influencer-links", influencerId] })
    queryClient.invalidateQueries({ queryKey: ["admin-influencer-users"] })
  }

  const handleCreateLink = async () => {
    setLinkCreating(true)
    try {
      await apiPost(`/v1/admin/influencers/${influencerId}/links`, {
        name: linkName.trim() || undefined,
        campaign: linkCampaign.trim() || undefined,
      })
      toast.success("Link criado")
      setLinkOpen(false)
      setLinkName("")
      setLinkCampaign("")
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao criar link")
    } finally {
      setLinkCreating(false)
    }
  }

  const handleToggleLink = async (linkId: string) => {
    try {
      await httpClient(`/v1/admin/influencers/links/${linkId}/toggle`, { method: "PATCH" })
      toast.success("Status do link alterado")
      invalidate()
    } catch {
      toast.error("Erro ao alterar status")
    }
  }

  const handleDeleteLink = async () => {
    if (!deleteTarget) return
    try {
      await httpClient(`/v1/admin/influencers/links/${deleteTarget.id}`, { method: "DELETE" })
      toast.success("Link deletado")
      setDeleteTarget(null)
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao deletar link")
    }
  }

  const handleToggleInfluencer = async () => {
    try {
      await httpClient(`/v1/admin/influencers/${influencerId}/toggle`, { method: "PATCH" })
      toast.success("Status alterado")
      invalidate()
    } catch {
      toast.error("Erro ao alterar status")
    }
  }

  if (isLoading || !inf) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />)}
        </div>
      </div>
    )
  }

  const frontendUrl = import.meta.env.VITE_FRONTEND_URL || "https://slab.gg"

  const linkColumns: Column<InfluencerLink>[] = [
    { key: "slug", header: "Slug", cell: (r) => <span className="font-mono text-xs"><Sensitive>{r.slug}</Sensitive></span> },
    { key: "campaign", header: "Campanha", cell: (r) => r.campaign || <span className="text-muted-foreground">—</span> },
    { key: "url", header: "URL", cell: (r) => (
      <button
        className="text-xs text-primary hover:underline font-mono"
        onClick={() => { navigator.clipboard.writeText(`${frontendUrl}?ref=${r.slug}`); toast.success("Link copiado") }}
      >
        <Sensitive>{frontendUrl}?ref={r.slug}</Sensitive>
      </button>
    )},
    { key: "registrations", header: "Registros", cell: (r) => <span className="font-medium">{r.registrations}</span> },
    { key: "clicks", header: "Clicks", cell: (r) => <span>{r.clicks}</span> },
    { key: "status", header: "Ativo", cell: (r) => (
      <Switch checked={r.isActive} onCheckedChange={() => handleToggleLink(r.id)} />
    )},
    { key: "createdAt", header: "Criado", cell: (r) => <span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span> },
    { key: "delete", header: "", cell: (r) => (
      <Button size="sm" variant="destructive" className="text-xs h-7" onClick={() => setDeleteTarget(r)}>
        Deletar
      </Button>
    )},
  ]

  const userColumns: Column<InfluencerUser>[] = [
    {
      key: "user", header: "Usuario", cell: (r) => (
        <div>
          <p className="text-xs font-medium"><Sensitive>{r.firstName || r.email}</Sensitive></p>
          <p className="text-[10px] text-muted-foreground"><Sensitive type="email">{r.email}</Sensitive></p>
        </div>
      ),
    },
    { key: "link", header: "Link", cell: (r) => (
      <div>
        <span className="font-mono text-[10px]"><Sensitive>{r.linkSlug}</Sensitive></span>
        {r.linkCampaign && <p className="text-[10px] text-muted-foreground">{r.linkCampaign}</p>}
      </div>
    )},
    { key: "deposited", header: "Depositou", cell: (r) => <span className="text-xs"><Sensitive type="money">{fmtCurrency(r.totalDeposited)}</Sensitive></span> },
    { key: "deposits", header: "Dep.", cell: (r) => <span className="text-xs">{r.depositCount}</span> },
    { key: "wagered", header: "Apostou", cell: (r) => <span className="text-xs"><Sensitive type="money">{fmtCurrency(r.totalWagered)}</Sensitive></span> },
    { key: "withdrawn", header: "Sacou", cell: (r) => <span className="text-xs"><Sensitive type="money">{fmtCurrency(r.totalWithdrawn)}</Sensitive></span> },
    { key: "bonus", header: "Bonus", cell: (r) => <span className="text-xs"><Sensitive type="money">{fmtCurrency(r.totalBonus)}</Sensitive></span> },
    { key: "balance", header: "Saldo", cell: (r) => <span className="text-xs font-medium"><Sensitive type="money">{fmtCurrency(r.balance)}</Sensitive></span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.isActive ? "active" : "inactive"} /> },
    { key: "createdAt", header: "Registro", cell: (r) => <span className="text-[10px] text-muted-foreground">{fmtDate(r.createdAt)}</span> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold"><Sensitive>{inf.name}</Sensitive></h1>
            <StatusBadge status={inf.status === "active" ? "active" : "inactive"} />
            <Badge variant="outline" className="font-mono text-xs"><Sensitive>{inf.code}</Sensitive></Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5"><Sensitive type="email">{inf.userEmail}</Sensitive></p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/influencers")}>Voltar</Button>
          <Button variant={inf.status === "active" ? "destructive" : "default"} onClick={handleToggleInfluencer}>
            {inf.status === "active" ? "Desativar" : "Ativar"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-8">
        <StatCard label="Registros" value={stats?.totalRegistrations ?? 0} />
        <StatCard label="FTDs" value={stats?.totalFtds ?? 0} />
        <StatCard label="Redepositantes" value={stats?.totalRedepositors ?? 0} />
        <StatCard label="Apostadores" value={stats?.totalBettors ?? 0} />
        <StatCard label="Vol. Depositos" value={<Sensitive type="money">{fmtCurrency(stats?.totalDeposited ?? 0)}</Sensitive>} />
        <StatCard label="Vol. Saques" value={<Sensitive type="money">{fmtCurrency(stats?.totalWithdrawn ?? 0)}</Sensitive>} />
        <StatCard label="Vol. Apostas" value={<Sensitive type="money">{fmtCurrency(stats?.totalWagered ?? 0)}</Sensitive>} />
        <StatCard label="Bonus Ativados" value={<Sensitive type="money">{fmtCurrency(stats?.totalBonusActivated ?? 0)}</Sensitive>} />
      </div>

      <Tabs defaultValue="links">
        <TabsList>
          <TabsTrigger value="links">Links ({links.length})</TabsTrigger>
          <TabsTrigger value="users">Usuarios ({usersMeta?.total ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="links" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setLinkOpen(true)}>Criar Link</Button>
          </div>
          <DataTable columns={linkColumns} data={links} total={links.length} />
        </TabsContent>

        <TabsContent value="users" className="mt-4">
          <DataTable
            columns={userColumns}
            data={users}
            isLoading={usersLoading}
            page={usersPage}
            limit={20}
            total={usersMeta?.total ?? 0}
            onPageChange={setUsersPage}
            onLimitChange={() => {}}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Link</DialogTitle>
            <DialogDescription>
              Defina um nome para o slug e opcionalmente uma campanha. O link gerado sera: slab.gg?ref=slab{'{hash}'}{linkName ? `-${linkName.toLowerCase().replace(/[^a-z0-9]/g, '')}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <FloatingInput
              label="Nome do slug (ex: instabio, ytdesc)"
              value={linkName}
              onChange={(e) => setLinkName(e.target.value)}
            />
            <FloatingInput
              label="Campanha (opcional)"
              value={linkCampaign}
              onChange={(e) => setLinkCampaign(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateLink} disabled={linkCreating}>
              {linkCreating ? "Criando..." : "Criar Link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar Link</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja deletar o link <strong className="font-mono">{deleteTarget?.slug}</strong>
              {deleteTarget?.campaign && <> (campanha: <strong>{deleteTarget.campaign}</strong>)</>}?
              <br /><br />
              <span className="text-destructive font-medium">
                Os dados de tracking deste link serao perdidos permanentemente. Usuarios registrados por este link perderao a associacao com o influenciador.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteLink} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Deletar Permanentemente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
