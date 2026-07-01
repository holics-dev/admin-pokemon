import { useState } from "react"
import { PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloatingInput } from "@/components/ui/floating-input"
import {
  useGetRoles,
  useToggleRoleStatus,
  getGetRolesQueryKey,
} from "@/api/generated/endpoints/roles/roles"
import { apiPost, httpClient } from "@/lib/http-client"

interface ActionDef {
  key: string
  label: string
}

interface PageDef {
  key: string
  label: string
  actions: ActionDef[]
}

interface ModuleGroup {
  label: string
  pages: PageDef[]
}

const CRUD: ActionDef[] = [
  { key: "R", label: "Ver" },
  { key: "C", label: "Criar" },
  { key: "U", label: "Editar" },
  { key: "D", label: "Deletar" },
]

const READ_ONLY: ActionDef[] = [{ key: "R", label: "Ver" }]

const MODULE_GROUPS: ModuleGroup[] = [
  { label: "Dashboard", pages: [
    { key: "Dashboard", label: "Painel", actions: READ_ONLY },
  ]},
  { label: "Usuarios", pages: [
    { key: "Users", label: "Usuarios", actions: [
      { key: "R", label: "Ver" },
      { key: "U", label: "Editar Perfil" },
      { key: "BLOCK", label: "Bloquear" },
      { key: "REFUND", label: "Reembolsar" },
      { key: "D", label: "Deletar" },
    ]},
    { key: "Affiliates", label: "Afiliados", actions: [
      { key: "R", label: "Ver" },
      { key: "U", label: "Aprovar/Rejeitar" },
    ]},
    { key: "AffiliatePortal", label: "Portal de Afiliados", actions: CRUD },
    { key: "Referrals", label: "Indicacoes", actions: READ_ONLY },
    { key: "Influencers", label: "Influenciadores", actions: [
      { key: "R", label: "Ver" },
      { key: "C", label: "Criar" },
      { key: "U", label: "Editar" },
    ]},
  ]},
  { label: "Financeiro", pages: [
    { key: "Deposits", label: "Depositos", actions: [
      { key: "R", label: "Ver" },
      { key: "U", label: "Isentar Rollover" },
    ]},
    { key: "Withdrawals", label: "Saques", actions: [
      { key: "R", label: "Ver" },
      { key: "APPROVE", label: "Aprovar" },
      { key: "REJECT", label: "Rejeitar" },
      { key: "PAY", label: "Pagar" },
      { key: "CANCEL", label: "Cancelar" },
    ]},
    { key: "Bonuses", label: "Cupons de Bonus", actions: CRUD },
    { key: "FeeRules", label: "Regras de Taxa", actions: CRUD },
  ]},
  { label: "Operacoes", pages: [
    { key: "Events", label: "Eventos", actions: [
      { key: "R", label: "Ver" },
      { key: "C", label: "Criar" },
      { key: "U", label: "Editar" },
      { key: "TOGGLE", label: "Ativar/Desativar" },
      { key: "D", label: "Deletar" },
    ]},
    { key: "Markets", label: "Mercados", actions: [
      { key: "R", label: "Ver" },
      { key: "C", label: "Criar" },
      { key: "U", label: "Editar" },
      { key: "RESOLVE", label: "Resolver" },
    ]},
    { key: "Categories", label: "Categorias", actions: [
      { key: "R", label: "Ver" },
      { key: "C", label: "Criar" },
      { key: "U", label: "Editar" },
    ]},
  ]},
  { label: "Auditoria", pages: [
    { key: "AuditUsers", label: "Auditoria de Usuarios", actions: [
      { key: "R", label: "Ver" },
      { key: "C", label: "Adicionar Nota" },
      { key: "D", label: "Remover Nota" },
    ]},
    { key: "AuditBonuses", label: "Auditoria de Bonus", actions: READ_ONLY },
    { key: "AuditCampaigns", label: "Auditoria de Campanhas", actions: READ_ONLY },
    { key: "AuditMarkets", label: "Auditoria de Mercados", actions: READ_ONLY },
  ]},
  { label: "Compliance", pages: [
    { key: "Compliance", label: "AML / LGPD / SARs", actions: CRUD },
  ]},
  { label: "Sistema", pages: [
    { key: "Staff", label: "Equipe (visualizar)", actions: READ_ONLY },
    { key: "Banners", label: "Banners", actions: CRUD },
    { key: "RegistrationBonus", label: "Bonus de Registro", actions: [
      { key: "R", label: "Ver" },
      { key: "U", label: "Editar" },
    ]},
    { key: "Settings", label: "Configuracoes", actions: [
      { key: "R", label: "Ver" },
      { key: "U", label: "Editar" },
    ]},
  ]},
]


function countPermissions(permission: Record<string, string[]> | undefined): number {
  if (!permission) return 0
  return Object.values(permission).reduce((acc, perms) => acc + perms.length, 0)
}

interface RoleFormData {
  name: string
  description: string
  level: number
  permission: Record<string, string[]>
}

const emptyForm: RoleFormData = { name: "", description: "", level: 3, permission: {} }

export function RolesPage() {
  const queryClient = useQueryClient()
  const { data: response, isLoading } = useGetRoles()
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<RoleFormData>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const roles = response?.data?.roles ?? []

  const toggleMutation = useToggleRoleStatus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetRolesQueryKey() })
        toast.success("Status da funcao atualizado")
      },
      onError: () => toast.error("Falha ao alterar status da funcao"),
    },
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetRolesQueryKey() })

  const openCreate = () => {
    setFormData(emptyForm)
    setEditingId(null)
    setFormOpen(true)
  }

  const openEdit = (role: { id?: string; name?: string; description?: string | null; permission?: Record<string, string[]>; level?: number }) => {
    setFormData({
      name: role.name ?? "",
      description: role.description ?? "",
      level: role.level ?? 3,
      permission: role.permission ? { ...role.permission } : {},
    })
    setEditingId(role.id ?? null)
    setFormOpen(true)
  }

  const openDuplicate = (role: { name?: string; description?: string | null; permission?: Record<string, string[]>; level?: number }) => {
    setFormData({
      name: `${role.name ?? ""} (Copia)`,
      description: role.description ?? "",
      level: role.level ?? 3,
      permission: role.permission ? { ...role.permission } : {},
    })
    setEditingId(null)
    setFormOpen(true)
  }

  const togglePerm = (module: string, action: string) => {
    setFormData((prev) => {
      const perms = { ...prev.permission }
      const current = perms[module] ?? []
      if (current.includes(action)) {
        perms[module] = current.filter((a) => a !== action)
        if (perms[module].length === 0) delete perms[module]
      } else {
        perms[module] = [...current, action]
      }
      return { ...prev, permission: perms }
    })
  }

  const toggleAllModule = (moduleKey: string) => {
    const page = MODULE_GROUPS.flatMap(g => g.pages).find(p => p.key === moduleKey)
    if (!page) return
    setFormData((prev) => {
      const perms = { ...prev.permission }
      const current = perms[moduleKey] ?? []
      if (current.length === page.actions.length) {
        delete perms[moduleKey]
      } else {
        perms[moduleKey] = page.actions.map((a) => a.key)
      }
      return { ...prev, permission: perms }
    })
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("Nome obrigatorio"); return }
    setSaving(true)
    try {
      if (editingId) {
        await httpClient(`/v1/admin/roles/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(formData),
        })
        toast.success("Cargo atualizado")
      } else {
        await apiPost("/v1/admin/roles", formData)
        toast.success("Cargo criado")
      }
      setFormOpen(false)
      invalidate()
    } catch (e: unknown) {
      toast.error((e as Error)?.message || "Erro ao salvar cargo")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Funcoes e Permissoes"
        description="Gerenciar funcoes administrativas e suas permissoes"
      />
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
          Criar Funcao
        </Button>
      </div>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-[200px] animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => {
            const permCount = countPermissions(role.permission)
            return (
              <Card key={role.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{role.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      {role.isDefault && <Badge variant="secondary">Padrao</Badge>}
                      <StatusBadge status={role.isActive ? "active" : "inactive"} />
                    </div>
                  </div>
                  <CardDescription>
                    Nivel {role.level} &middot; {permCount} permissoes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {role.permission &&
                      Object.keys(role.permission)
                        .slice(0, 6)
                        .map((key) => (
                          <Badge key={key} variant="outline" className="text-xs">
                            {key}
                          </Badge>
                        ))}
                    {role.permission && Object.keys(role.permission).length > 6 && (
                      <Badge variant="outline" className="text-xs">
                        +{Object.keys(role.permission).length - 6} mais
                      </Badge>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(role)}>
                        Editar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openDuplicate(role)}>
                        Duplicar
                      </Button>
                    </div>
                    {(role.level ?? 0) > 1 && (
                      <Switch
                        checked={role.isActive ?? false}
                        onCheckedChange={() =>
                          role.id && toggleMutation.mutate({ roleId: role.id })
                        }
                        disabled={toggleMutation.isPending}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Cargo" : "Criar Cargo"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Altere as permissoes e informacoes do cargo." : "Defina o nome, nivel e permissoes do novo cargo."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4 shrink-0">
            <div className="grid grid-cols-[1fr_120px] gap-4">
              <FloatingInput
                label="Nome do Cargo"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              />
              <FloatingInput
                label="Nivel (2-10)"
                type="number"
                min={2}
                max={10}
                value={String(formData.level)}
                onChange={(e) => setFormData((p) => ({ ...p, level: Number(e.target.value) || 3 }))}
              />
            </div>
            <FloatingInput
              label="Descricao (opcional)"
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="min-h-0 flex-1 flex flex-col overflow-hidden">
            <p className="text-sm font-medium mb-3 shrink-0">Permissoes por Modulo</p>
            <div className="border border-border rounded-lg min-h-0 flex-1 overflow-y-auto divide-y divide-border">
              {MODULE_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="px-4 py-2 bg-muted/30">
                    <span className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">{group.label}</span>
                  </div>
                  {group.pages.map((page) => {
                    const pagePerms = formData.permission[page.key] ?? []
                    const allChecked = pagePerms.length === page.actions.length
                    return (
                      <div key={page.key} className="px-4 py-2.5 flex items-center justify-between gap-3 border-t border-border">
                        <div className="flex items-center gap-2 min-w-[140px]">
                          <Checkbox
                            checked={allChecked}
                            onCheckedChange={() => toggleAllModule(page.key)}
                          />
                          <span className="text-xs font-medium">{page.label}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {page.actions.map((action) => (
                            <label key={action.key} className="flex items-center gap-1.5 cursor-pointer">
                              <Checkbox
                                checked={pagePerms.includes(action.key)}
                                onCheckedChange={() => togglePerm(page.key, action.key)}
                              />
                              <span className="text-[11px] text-muted-foreground">{action.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !formData.name}>
              {saving ? "Salvando..." : editingId ? "Salvar Alteracoes" : "Criar Cargo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
