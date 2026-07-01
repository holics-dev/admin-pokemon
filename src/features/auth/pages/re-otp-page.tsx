import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod/v4"
import { BrandLogo } from "@/components/brand-logo"
import { LoginButton } from "@/components/login-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuthStore } from "@/stores/auth-store"

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

const otpSchema = z.object({
  code: z.string().length(6, "Codigo deve ter 6 digitos"),
})

type OtpFormData = z.infer<typeof otpSchema>

export function ReOtpPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const adminId = localStorage.getItem("re_otp_admin_id") || ""
  const [isPending, setIsPending] = useState(false)
  const [otpSent, setOtpSent] = useState(false)

  const form = useForm<OtpFormData>({
    resolver: zodResolver(otpSchema),
  })

  const sendOtp = async () => {
    if (!adminId) {
      toast.error("Sessao invalida. Faca login novamente.")
      navigate("/auth/login")
      return
    }
    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/auth/re-otp`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId }),
      })
      if (res.ok) {
        setOtpSent(true)
        toast.success("Codigo enviado para seu email")
      } else {
        toast.error("Erro ao enviar codigo")
      }
    } catch {
      toast.error("Erro ao enviar codigo")
    } finally {
      setIsPending(false)
    }
  }

  const handleVerify = async (data: OtpFormData) => {
    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/auth/verify-otp`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, code: data.code }),
      })
      const body = await res.json()
      if (!res.ok) {
        toast.error(body?.error?.message || "Codigo invalido")
        setIsPending(false)
        return
      }
      const admin = body.auth?.admin
      if (admin) {
        login({
          id: admin.id,
          name: `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim(),
          email: admin.email,
          role: admin.role?.name ?? "Admin",
          roleLevel: admin.role?.level ?? 99,
          permissions: admin.role?.permissions ?? {},
        })
        localStorage.removeItem("re_otp_admin_id")
        toast.success("Sessao renovada!")
        navigate("/dashboard")
      }
    } catch {
      toast.error("Erro ao verificar codigo")
    } finally {
      setIsPending(false)
    }
  }

  if (!otpSent) {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle>Sessao Expirada</CardTitle>
            <CardDescription>
              Sua sessao expirou. Precisamos verificar sua identidade para continuar.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <button
              onClick={sendOtp}
              disabled={isPending}
              className="w-full bg-primary text-primary-foreground py-2 rounded-md font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? "Enviando..." : "Enviar codigo de verificacao"}
            </button>
            <button
              onClick={() => navigate("/auth/login")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Fazer login novamente
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <BrandLogo className="flex items-center justify-center" />
      <Card className="border-border/50 bg-card">
        <CardHeader className="text-center">
          <CardTitle>Verificacao de Seguranca</CardTitle>
          <CardDescription>
            Insira o codigo de 6 digitos enviado para seu email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleVerify)} className="flex flex-col gap-4">
            <input
              type="text"
              maxLength={6}
              autoComplete="off"
              data-lpignore="true"
              data-form-type="other"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="000000"
              className="w-full rounded-lg border border-border bg-transparent px-4 py-3 outline-none transition-colors focus:border-primary text-center text-2xl tracking-[0.5em] font-mono"
              {...form.register("code", {
                onChange: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6) },
              })}
            />
            {form.formState.errors.code?.message && (
              <p className="mt-1.5 text-xs text-destructive">{form.formState.errors.code.message}</p>
            )}
            <div className="pt-1">
              <LoginButton isPending={isPending} isSuccess={false} label="Verificar" />
            </div>
            <button
              type="button"
              onClick={sendOtp}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Reenviar codigo
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
