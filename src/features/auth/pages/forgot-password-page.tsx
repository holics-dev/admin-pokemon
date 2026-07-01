import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { toast } from "sonner"
import { z } from "zod/v4"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { apiPost } from "@/lib/http-client"

const forgotSchema = z.object({
  email: z.email("Email invalido"),
})

type ForgotFormData = z.infer<typeof forgotSchema>

export function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
  })

  const mutation = useMutation({
    mutationFn: (data: ForgotFormData) => {
      return apiPost("/api/auth/forgot-password", data)
    },
    onSuccess: () => {
      toast.success("Link de recuperacao enviado para seu email.")
    },
    onError: () => {
      toast.error("Falha ao enviar link de recuperacao. Tente novamente.")
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-border/50 bg-card">
        <CardHeader className="text-center">
          <CardTitle>Esqueceu a senha?</CardTitle>
          <CardDescription>Digite seu email e enviaremos um link de recuperacao</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@slab.gg"
                  {...register("email")}
                />
                {errors.email && <FieldError>{errors.email.message}</FieldError>}
              </Field>
              <Button type="submit" className="w-full" disabled={mutation.isPending}>
                {mutation.isPending ? "Enviando..." : "Enviar link de recuperacao"}
              </Button>
              <div className="text-center text-sm">
                <Link
                  to="/auth/login"
                  className="text-muted-foreground underline-offset-4 hover:underline"
                >
                  Voltar ao login
                </Link>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
