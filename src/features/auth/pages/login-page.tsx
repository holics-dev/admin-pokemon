import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod/v4"
import { BrandLogo } from "@/components/brand-logo"
import { LoginButton } from "@/components/login-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FloatingInput } from "@/components/ui/floating-input"
import { useAuthStore } from "@/stores/auth-store"
import { apiPost } from "@/lib/http-client"

const loginSchema = z.object({
  email: z.email("Email invalido"),
  password: z.string().min(1, "Senha e obrigatoria"),
})

const otpSchema = z.object({
  code: z.string().length(6, "Codigo deve ter 6 digitos"),
})

type LoginFormData = z.infer<typeof loginSchema>
type OtpFormData = z.infer<typeof otpSchema>

interface LoginResponse {
  auth: {
    requiresOtp: boolean
    adminId: string
    email: string
    sessionId?: string
    admin?: {
      id: string
      firstName: string
      lastName: string
      email: string
      needToChangePassword: boolean
      role: { id: string; name: string; level: number; permissions: Record<string, string[]> }
    }
  }
  ts: number
}

interface VerifyOtpResponse {
  auth: {
    admin: {
      id: string
      firstName: string
      lastName: string
      email: string
      role: { name: string; level: number; permissions: Record<string, string[]> }
    }
  }
  ts: number
}

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [step, setStep] = useState<"credentials" | "otp">("credentials")
  const [adminId, setAdminId] = useState("")
  const [adminEmail, setAdminEmail] = useState("")
  const [isPending, setIsPending] = useState(false)

  const credForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const otpForm = useForm<OtpFormData>({
    resolver: zodResolver(otpSchema),
  })

  const handleLogin = async (data: LoginFormData) => {
    setIsPending(true)
    try {
      const res = await apiPost<LoginResponse>("/v1/admin/auth/login", data)
      if (res.auth?.requiresOtp) {
        setAdminId(res.auth.adminId)
        setAdminEmail(res.auth.email)
        setStep("otp")
        toast.success("Codigo enviado para seu email")
      } else if (res.auth?.admin) {
        const admin = res.auth.admin
        login({
          id: admin.id,
          name: `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim(),
          email: admin.email,
          role: admin.role?.name ?? "Admin",
          roleLevel: admin.role?.level ?? 99,
          permissions: admin.role?.permissions ?? {},
        })
        toast.success("Bem-vindo de volta!")
        setTimeout(() => navigate("/dashboard"), 600)
      }
    } catch {
      toast.error("Credenciais invalidas. Tente novamente.")
    } finally {
      setIsPending(false)
    }
  }

  const handleOtp = async (data: OtpFormData) => {
    setIsPending(true)
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/v1/admin/auth/verify-otp`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminId, code: data.code }),
        },
      )
      const body = await res.json() as VerifyOtpResponse

      if (!res.ok) {
        toast.error((body as unknown as { error?: { message?: string } })?.error?.message || "Codigo invalido")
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
        toast.success("Bem-vindo de volta!")
        setTimeout(() => navigate("/dashboard"), 600)
      }
    } catch {
      toast.error("Erro ao verificar codigo")
    } finally {
      setIsPending(false)
    }
  }

  const handleResendOtp = async () => {
    try {
      await apiPost("/v1/admin/auth/re-otp", { adminId })
      toast.success("Novo codigo enviado")
    } catch {
      toast.error("Erro ao reenviar codigo")
    }
  }

  if (step === "otp") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle>Verificacao de Seguranca</CardTitle>
            <CardDescription>
              Enviamos um codigo de 6 digitos para<br />
              <span className="font-medium text-foreground">{adminEmail}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={otpForm.handleSubmit(handleOtp)}
              className="flex flex-col gap-4"
            >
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
                {...otpForm.register("code", {
                  onChange: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6) },
                })}
              />
              {otpForm.formState.errors.code?.message && (
                <p className="mt-1.5 text-xs text-destructive">{otpForm.formState.errors.code.message}</p>
              )}
              <div className="pt-1">
                <LoginButton isPending={isPending} isSuccess={false} label="Verificar" />
              </div>
              <button
                type="button"
                onClick={handleResendOtp}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Reenviar codigo
              </button>
              <button
                type="button"
                onClick={() => { setStep("credentials"); otpForm.reset() }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Voltar ao login
              </button>
            </form>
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
          <CardTitle>Bem-vindo de volta</CardTitle>
          <CardDescription>Entre para acessar o painel administrativo</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={credForm.handleSubmit(handleLogin)}
            className="flex flex-col gap-4"
          >
            <FloatingInput
              label="Email"
              type="email"
              error={credForm.formState.errors.email?.message}
              {...credForm.register("email")}
            />
            <FloatingInput
              label="Senha"
              type="password"
              error={credForm.formState.errors.password?.message}
              {...credForm.register("password")}
            />
            <div className="pt-1">
              <LoginButton isPending={isPending} isSuccess={false} />
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
