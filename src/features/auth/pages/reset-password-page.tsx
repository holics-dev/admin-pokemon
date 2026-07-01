import { useState } from "react"
import { useSearchParams, useNavigate } from "react-router"
import { toast } from "sonner"
import { BrandLogo } from "@/components/brand-logo"
import { LoginButton } from "@/components/login-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FloatingInput } from "@/components/ui/floating-input"

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const adminId = searchParams.get("adminId") || ""
  const [otp, setOtp] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [success, setSuccess] = useState(false)

  if (!adminId) {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle className="text-destructive">Link Invalido</CardTitle>
            <CardDescription>Este link de reset de senha e invalido.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <button onClick={() => navigate("/auth/login")} className="text-sm text-primary hover:underline">
              Ir para o login
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle className="text-green-500">Senha Redefinida!</CardTitle>
            <CardDescription>Sua senha foi alterada com sucesso. Faca login com a nova senha.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pt-2">
            <button
              onClick={() => navigate("/auth/login")}
              className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium hover:bg-primary/90"
            >
              Fazer Login
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) { toast.error("Codigo deve ter 6 digitos"); return }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/.test(password)) { toast.error("Senha deve ter no minimo 8 caracteres, incluindo maiuscula, minuscula, numero e caractere especial"); return }
    if (password !== confirmPassword) { toast.error("Senhas nao conferem"); return }

    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/staff/password-reset/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, otp, newPassword: password }),
      })
      const body = await res.json()
      if (!res.ok) {
        toast.error(body?.error?.message || "Erro ao redefinir senha")
        setIsPending(false)
        return
      }
      setSuccess(true)
    } catch {
      toast.error("Erro ao redefinir senha")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BrandLogo className="flex items-center justify-center" />
      <Card className="border-border/50 bg-card">
        <CardHeader className="text-center">
          <CardTitle>Redefinir Senha</CardTitle>
          <CardDescription>
            Insira o codigo OTP recebido no email e defina sua nova senha.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              maxLength={6}
              autoComplete="off"
              data-lpignore="true"
              data-form-type="other"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full rounded-lg border border-border bg-transparent px-4 py-3 outline-none transition-colors focus:border-primary text-center text-2xl tracking-[0.5em] font-mono"
            />
            <FloatingInput
              label="Nova Senha"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <FloatingInput
              label="Confirmar Nova Senha"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <div className="pt-1">
              <LoginButton isPending={isPending} isSuccess={false} label="Redefinir Senha" />
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
