import { useState } from "react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Switch } from "@/components/ui/switch"
import {
  createCommissionPlan,
  deactivateCommissionPlan,
  listCommissionPlans,
  qk,
  updateCommissionPlan,
  type CommissionPlanRow,
} from "../api"

function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    (cents ?? 0) / 100,
  )
}

export function AffiliatePortalPlansPage() {
  const queryClient = useQueryClient()
  const { data: plans, isLoading } = useQuery({ queryKey: qk.plans(), queryFn: listCommissionPlans })

  const [dialog, setDialog] = useState<
    { kind: "create" } | { kind: "edit"; plan: CommissionPlanRow } | null
  >(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.plans() })

  const deactivate = useMutation({
    mutationFn: (id: string) => deactivateCommissionPlan(id),
    onSuccess: () => {
      toast.success("Plano desativado")
      invalidate()
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao desativar"),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planos de Comissao"
        description="Planos CPA aplicados aos afiliados do portal"
        actions={
          <Button onClick={() => setDialog({ kind: "create" })}>Novo plano</Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-[180px] animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : plans && plans.length === 0 ? (
        <Card>
          <CardContent className="flex h-[160px] items-center justify-center">
            <p className="text-muted-foreground">Nenhum plano cadastrado</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(plans ?? []).map((plan) => (
            <Card key={plan.id} className={plan.isDefault ? "border-primary/40" : undefined}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{plan.name}</CardTitle>
                    {plan.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{plan.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {plan.isDefault && (
                      <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
                        Padrao
                      </span>
                    )}
                    {!plan.isActive && (
                      <span className="inline-flex items-center rounded-full border border-zinc-500/30 bg-zinc-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        Inativo
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">CPA</span>
                  <span className="font-mono">{formatBRL(plan.cpaAmountCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">FTD mínimo</span>
                  <span className="font-mono">{formatBRL(plan.minDepositForFtdCents)}</span>
                </div>
                <div className="flex gap-2 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setDialog({ kind: "edit", plan })}
                  >
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-400"
                    disabled={plan.isDefault || !plan.isActive || deactivate.isPending}
                    onClick={() => deactivate.mutate(plan.id)}
                  >
                    Desativar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {dialog?.kind === "create" && (
        <PlanDialog
          mode="create"
          onCancel={() => setDialog(null)}
          onSaved={() => {
            invalidate()
            setDialog(null)
          }}
        />
      )}
      {dialog?.kind === "edit" && (
        <PlanDialog
          mode="edit"
          plan={dialog.plan}
          onCancel={() => setDialog(null)}
          onSaved={() => {
            invalidate()
            setDialog(null)
          }}
        />
      )}
    </div>
  )
}

function PlanDialog(props: {
  mode: "create" | "edit"
  plan?: CommissionPlanRow
  onCancel: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(props.plan?.name ?? "")
  const [description, setDescription] = useState(props.plan?.description ?? "")
  const [cpaReais, setCpaReais] = useState(
    props.plan ? (props.plan.cpaAmountCents / 100).toString() : "",
  )
  const [minDepositReais, setMinDepositReais] = useState(
    props.plan ? (props.plan.minDepositForFtdCents / 100).toString() : "20",
  )
  const [isActive, setIsActive] = useState(props.plan?.isActive ?? true)
  const [isDefault, setIsDefault] = useState(props.plan?.isDefault ?? false)

  const save = useMutation({
    mutationFn: async () => {
      const cpaCents = Math.round(Number(cpaReais) * 100)
      const minDepCents = Math.round(Number(minDepositReais) * 100)
      if (!name.trim() || name.trim().length < 2) throw new Error("Nome inválido")
      if (!Number.isFinite(cpaCents) || cpaCents < 0) throw new Error("CPA inválido")
      if (!Number.isFinite(minDepCents) || minDepCents < 0) throw new Error("FTD mínimo inválido")

      if (props.mode === "create") {
        return createCommissionPlan({
          name: name.trim(),
          description: description.trim() || null,
          cpaAmountCents: cpaCents,
          minDepositForFtdCents: minDepCents,
          isActive,
          isDefault,
        })
      }
      return updateCommissionPlan(props.plan!.id, {
        name: name.trim(),
        description: description.trim() || null,
        cpaAmountCents: cpaCents,
        minDepositForFtdCents: minDepCents,
        isActive,
        isDefault,
      })
    },
    onSuccess: () => {
      toast.success(props.mode === "create" ? "Plano criado" : "Plano atualizado")
      props.onSaved()
    },
    onError: (err: { message?: string }) => toast.error(err?.message ?? "Falha ao salvar"),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && props.onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {props.mode === "create" ? "Novo plano" : `Editar ${props.plan?.name}`}
          </DialogTitle>
          <DialogDescription>
            CPA é o valor pago por FTD qualificado. FTD mínimo é o depósito mínimo para contar como
            conversão.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </div>
          <div className="space-y-2">
            <Label>Descricao (opcional)</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>CPA (R$)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={cpaReais}
                onChange={(e) => setCpaReais(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>FTD mínimo (R$)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={minDepositReais}
                onChange={(e) => setMinDepositReais(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-white/[0.08] px-3 py-2">
            <div>
              <Label>Plano ativo</Label>
              <p className="text-xs text-muted-foreground">
                Planos inativos não podem ser atribuídos a novos afiliados
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-white/[0.08] px-3 py-2">
            <div>
              <Label>Plano padrão</Label>
              <p className="text-xs text-muted-foreground">
                Atribuído automaticamente na aprovação se nenhum for escolhido
              </p>
            </div>
            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onCancel} disabled={save.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
