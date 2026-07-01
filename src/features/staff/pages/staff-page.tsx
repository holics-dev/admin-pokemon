import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Sensitive } from "@/components/sensitive"
import { toast } from "sonner"
import { PageHeader } from "@/components/page-header"
import { DataTable, type Column } from "@/components/data-table"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FloatingInput } from "@/components/ui/floating-input"
import { useQuery } from "@tanstack/react-query"
import { httpClient, apiPost } from "@/lib/http-client"

interface StaffMember {
  id: string
  firstName: string
  lastName: string
  userName: string | null
  email: string
  isActive: boolean
  createdAt: string
  role: { id: string; name: string; level: number }
}

interface Role {
  id: string
  name: string
  level: number
  isActive: boolean
}

interface Invite {
  id: string
  email: string
  status: string
  expiresAt: string
  createdAt: string
  invitedByEmail: string
  role: { id: string; name: string }
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

export function StaffPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRoleId, setInviteRoleId] = useState("")
  const [invitePending, setInvitePending] = useState(false)
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null)
  const [removeTarget, setRemoveTarget] = useState<StaffMember | null>(null)
  const [editTarget, setEditTarget] = useState<StaffMember | null>(null)
  const [editRoleId, setEditRoleId] = useState("")
  const [editPending, setEditPending] = useState(false)
  const [tab, setTab] = useState<"staff" | "invites">("staff")

  const { data: staffRes, isLoading } = useQuery({
    queryKey: ["admin-staff", page, limit, search],
    queryFn: () => httpClient<{ staff: StaffMember[]; meta: { total: number; page: number; perPage: number; pages: number }; ts: number }>(`/v1/admin/staff?page=${page}&limit=${limit}${search ? `&search=${search}` : ""}`),
  })

  const { data: rolesRes } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => httpClient<{ roles: Role[]; ts: number }>("/v1/admin/roles"),
  })

  const { data: invitesRes } = useQuery({
    queryKey: ["admin-invites"],
    queryFn: () => httpClient<{ invites: Invite[]; meta: { total: number }; ts: number }>("/v1/admin/staff/invites?limit=50"),
    enabled: tab === "invites",
  })

  const staff = staffRes?.staff ?? []
  const meta = staffRes?.meta
  const roles = rolesRes?.roles?.filter((r: Role) => r.level > 1) ?? []
  const invites = invitesRes?.invites ?? []

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-staff"] })
    queryClient.invalidateQueries({ queryKey: ["admin-invites"] })
  }

  const handleInvite = async () => {
    if (!inviteEmail || !inviteRoleId) return
    setInvitePending(true)
    try {
      await apiPost("/v1/admin/staff/invite", { email: inviteEmail, roleId: inviteRoleId })
      toast.success("Convite enviado com sucesso")
      setInviteOpen(false)
      setInviteEmail("")
      setInviteRoleId("")
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao enviar convite")
    } finally {
      setInvitePending(false)
    }
  }

  const handleDeactivate = async () => {
    if (!deactivateTarget) return
    try {
      await apiPost(`/v1/admin/staff/${deactivateTarget.id}/deactivate` as unknown as string, undefined)
      toast.success("Membro desativado")
      setDeactivateTarget(null)
      invalidate()
    } catch {
      toast.error("Erro ao desativar membro")
    }
  }

  const handleRemove = async () => {
    if (!removeTarget) return
    try {
      await httpClient(`/v1/admin/staff/${removeTarget.id}`, { method: "DELETE" })
      toast.success("Membro removido")
      setRemoveTarget(null)
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao remover membro")
    }
  }

  const handleToggleActive = async (member: StaffMember) => {
    try {
      await httpClient(`/v1/admin/staff/${member.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !member.isActive }),
      })
      toast.success(member.isActive ? "Membro desativado" : "Membro reativado")
      invalidate()
    } catch {
      toast.error("Erro ao alterar status")
    }
  }

  const handleEditSave = async () => {
    if (!editTarget || !editRoleId) return
    setEditPending(true)
    try {
      await httpClient(`/v1/admin/staff/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({ roleId: editRoleId }),
      })
      toast.success("Cargo atualizado")
      setEditTarget(null)
      invalidate()
    } catch {
      toast.error("Erro ao atualizar cargo")
    } finally {
      setEditPending(false)
    }
  }

  const handleResetPassword = async (member: StaffMember) => {
    try {
      await apiPost(`/v1/admin/staff/${member.id}/reset-password`)
      toast.success(`Email de reset enviado para ${member.email}`)
    } catch {
      toast.error("Erro ao enviar reset de senha")
    }
  }

  const handleResendInvite = async (invite: Invite) => {
    try {
      await apiPost(`/v1/admin/staff/invites/${invite.id}/resend`)
      toast.success("Convite reenviado")
      invalidate()
    } catch {
      toast.error("Erro ao reenviar convite")
    }
  }

  const staffColumns: Column<StaffMember>[] = [
    {
      key: "name",
      header: "Nome",
      cell: (row) => (
        <div>
          <p className="font-medium"><Sensitive>{row.firstName} {row.lastName}</Sensitive></p>
          <p className="text-xs text-muted-foreground"><Sensitive type="email">{row.email}</Sensitive></p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Cargo",
      cell: (row) => (
        <Badge variant={row.role.level === 1 ? "default" : "secondary"}>
          {row.role.name}
        </Badge>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={row.isActive ? "active" : "inactive"} />
          {row.role.level > 1 && (
            <Switch
              checked={row.isActive}
              onCheckedChange={() => handleToggleActive(row)}
            />
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Criado em",
      cell: (row) => <span className="text-sm text-muted-foreground">{fmtDate(row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "",
      cell: (row) => row.role.level > 1 ? (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => { setEditTarget(row); setEditRoleId(row.role.id) }}>
            Editar Cargo
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleResetPassword(row)}>
            Reset Senha
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setRemoveTarget(row)}>
            Remover
          </Button>
        </div>
      ) : null,
    },
  ]

  const inviteColumns: Column<Invite>[] = [
    { key: "email", header: "Email", cell: (row: Invite) => <span className="font-medium"><Sensitive type="email">{row.email}</Sensitive></span> },
    { key: "role", header: "Cargo", cell: (row: Invite) => <Badge variant="secondary">{row.role.name}</Badge> },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusBadge status={row.status === "pending" ? "pending" : row.status === "accepted" ? "active" : "inactive"} />
      ),
    },
    { key: "invitedByEmail", header: "Convidado por", cell: (row: Invite) => <span className="text-sm text-muted-foreground"><Sensitive type="email">{row.invitedByEmail}</Sensitive></span> },
    { key: "expiresAt", header: "Expira em", cell: (row: Invite) => <span className="text-sm text-muted-foreground">{fmtDate(row.expiresAt)}</span> },
    {
      key: "actions",
      header: "",
      cell: (row) => row.status === "pending" ? (
        <Button size="sm" variant="outline" onClick={() => handleResendInvite(row)}>
          Reenviar
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestao de Equipe"
        description="Gerenciar contas da equipe administrativa"
      />

      <Tabs defaultValue="staff" onValueChange={(v) => setTab(v as "staff" | "invites")}>
        <TabsList>
          <TabsTrigger value="staff">Membros</TabsTrigger>
          <TabsTrigger value="invites">Convites</TabsTrigger>
        </TabsList>
        <TabsContent value="staff" className="mt-4">
          <DataTable
            columns={staffColumns}
            data={staff}
            isLoading={isLoading}
            page={page}
            limit={limit}
            total={meta?.total ?? 0}
            onPageChange={setPage}
            onLimitChange={setLimit}
            onSearch={setSearch}
            searchPlaceholder="Buscar por nome ou email..."
            actions={<Button onClick={() => setInviteOpen(true)}>Convidar Membro</Button>}
          />
        </TabsContent>
        <TabsContent value="invites" className="mt-4">
          <DataTable
            columns={inviteColumns}
            data={invites}
            isLoading={false}
            page={1}
            limit={50}
            total={invites.length}
            onPageChange={() => {}}
            onLimitChange={() => {}}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convidar Novo Membro</DialogTitle>
            <DialogDescription>
              Um email de convite sera enviado com um link para criar a conta. O convidado precisara verificar seu email com OTP.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <FloatingInput
              label="Email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <Select value={inviteRoleId} onValueChange={(v) => v && setInviteRoleId(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecionar cargo">
                  {inviteRoleId ? `${roles.find((r: Role) => r.id === inviteRoleId)?.name ?? ''} — Nivel ${roles.find((r: Role) => r.id === inviteRoleId)?.level ?? ''}` : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent side="bottom" sideOffset={4} alignItemWithTrigger={false}>
                {roles.map((r: Role) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} — Nivel {r.level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancelar</Button>
            <Button onClick={handleInvite} disabled={invitePending || !inviteEmail || !inviteRoleId}>
              {invitePending ? "Enviando..." : "Enviar Convite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Cargo</DialogTitle>
            <DialogDescription>
              Alterar o cargo de {editTarget?.firstName} {editTarget?.lastName}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={editRoleId} onValueChange={(v) => v && setEditRoleId(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecionar cargo">
                  {editRoleId ? `${roles.find((r: Role) => r.id === editRoleId)?.name ?? ''} — Nivel ${roles.find((r: Role) => r.id === editRoleId)?.level ?? ''}` : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent side="bottom" sideOffset={4} alignItemWithTrigger={false}>
                {roles.map((r: Role) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} — Nivel {r.level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>Cancelar</Button>
            <Button onClick={handleEditSave} disabled={editPending}>
              {editPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar Membro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja desativar {deactivateTarget?.firstName} {deactivateTarget?.lastName}? Ele perdera acesso ao painel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivate}>Desativar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Membro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover permanentemente <strong><Sensitive>{removeTarget?.firstName} {removeTarget?.lastName}</Sensitive></strong> (<Sensitive type="email">{removeTarget?.email}</Sensitive>)? Esta acao nao pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remover Permanentemente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
