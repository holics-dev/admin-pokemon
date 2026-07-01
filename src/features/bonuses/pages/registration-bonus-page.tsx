import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod/v4"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  useGetRegistrationBonusConfig,
  useUpdateRegistrationBonusConfig,
  getGetRegistrationBonusConfigQueryKey,
} from "@/api/generated/endpoints/system-config/system-config"

const bonusSchema = z.object({
  enabled: z.boolean(),
  amount: z.number().min(0, "O valor deve ser positivo"),
  rolloverMultiplier: z.number().min(1, "O multiplicador de rollover deve ser no minimo 1x"),
  expiryDays: z.number().min(1, "Os dias de expiracao devem ser no minimo 1"),
})

type BonusFormData = z.infer<typeof bonusSchema>

export function RegistrationBonusPage() {
  const queryClient = useQueryClient()
  const { data: response, isLoading } = useGetRegistrationBonusConfig()

  const config = response?.data?.config

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BonusFormData>({
    resolver: zodResolver(bonusSchema),
    values: config
      ? {
          enabled: config.enabled ?? false,
          amount: config.amount ?? 0,
          rolloverMultiplier: config.rolloverMultiplier ?? 1,
          expiryDays: config.expiryDays ?? 7,
        }
      : { enabled: false, amount: 0, rolloverMultiplier: 1, expiryDays: 7 },
  })

  const updateMutation = useUpdateRegistrationBonusConfig({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetRegistrationBonusConfigQueryKey() })
        toast.success("Bonus de registro atualizado")
      },
      onError: () => toast.error("Falha ao atualizar configuracao de bonus"),
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Bonus de Registro" />
        <div className="h-[300px] animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registration Bonus"
        description="Configure o bonus que novos usuarios recebem ao se registrar"
      />
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Configuracao do Bonus</CardTitle>
          <CardDescription>Defina o valor e as condicoes para bonus de registro</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => updateMutation.mutate({ data: d }))}>
            <FieldGroup>
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel>Ativado</FieldLabel>
                  <Switch
                    checked={watch("enabled")}
                    onCheckedChange={(v) => setValue("enabled", v)}
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="amount">Valor do Bonus (R$)</FieldLabel>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  {...register("amount", { valueAsNumber: true })}
                />
                {errors.amount && <FieldError>{errors.amount.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="rolloverMultiplier">Multiplicador de Rollover (x)</FieldLabel>
                <Input
                  id="rolloverMultiplier"
                  type="number"
                  step="0.5"
                  {...register("rolloverMultiplier", { valueAsNumber: true })}
                />
                {errors.rolloverMultiplier && (
                  <FieldError>{errors.rolloverMultiplier.message}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="expiryDays">Dias para Expirar</FieldLabel>
                <Input
                  id="expiryDays"
                  type="number"
                  step="1"
                  {...register("expiryDays", { valueAsNumber: true })}
                />
                {errors.expiryDays && <FieldError>{errors.expiryDays.message}</FieldError>}
              </Field>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Salvando..." : "Salvar Configuracao"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
