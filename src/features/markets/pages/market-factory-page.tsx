import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod/v4"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { apiPost } from "@/lib/http-client"

const marketSchema = z.object({
  title: z.string().min(5, "Titulo deve ter pelo menos 5 caracteres"),
  description: z.string().min(10, "Descricao deve ter pelo menos 10 caracteres"),
  category: z.string().min(1, "Categoria e obrigatoria"),
  expiresAt: z.string().min(1, "Data de expiracao e obrigatoria"),
})

type MarketFormData = z.infer<typeof marketSchema>

export function MarketFactoryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<MarketFormData>({
    resolver: zodResolver(marketSchema),
  })

  const mutation = useMutation({
    mutationFn: (data: MarketFormData) => {
      return apiPost("/api/markets", data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["markets"] })
      toast.success("Mercado criado com sucesso")
      navigate("/markets")
    },
    onError: () => {
      toast.error("Falha ao criar mercado")
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Fabrica de Mercados" description="Criar um novo mercado de predicao" />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Novo Mercado</CardTitle>
          <CardDescription>Preencha os detalhes para criar um novo mercado de predicao</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="title">Titulo do Mercado</FieldLabel>
                <Input
                  id="title"
                  placeholder="O BTC vai atingir $100k ate o final de 2026?"
                  {...register("title")}
                />
                {errors.title && <FieldError>{errors.title.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="description">Descricao</FieldLabel>
                <Textarea
                  id="description"
                  placeholder="Descricao detalhada dos criterios de resolucao do mercado..."
                  rows={4}
                  {...register("description")}
                />
                {errors.description && <FieldError>{errors.description.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel>Categoria</FieldLabel>
                <Select onValueChange={(v) => v && setValue("category", String(v))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="crypto">Cripto</SelectItem>
                    <SelectItem value="sports">Esportes</SelectItem>
                    <SelectItem value="politics">Politica</SelectItem>
                    <SelectItem value="finance">Financas</SelectItem>
                    <SelectItem value="tech">Tecnologia</SelectItem>
                  </SelectContent>
                </Select>
                {errors.category && <FieldError>{errors.category.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="expiresAt">Data de Expiracao</FieldLabel>
                <Input id="expiresAt" type="datetime-local" {...register("expiresAt")} />
                {errors.expiresAt && <FieldError>{errors.expiresAt.message}</FieldError>}
              </Field>
              <div className="flex gap-2">
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Criando..." : "Criar Mercado"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate("/markets")}>
                  Cancelar
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
