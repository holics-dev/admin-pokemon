import { useState, useEffect } from "react"
import { useSearchParams, useNavigate } from "react-router"
import { toast } from "sonner"
import { BrandLogo } from "@/components/brand-logo"
import { LoginButton } from "@/components/login-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FloatingInput } from "@/components/ui/floating-input"
import { Badge } from "@/components/ui/badge"

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

interface InviteInfo {
  id: string
  email: string
  roleName: string
  invitedByEmail: string
  expiresAt: string
}

type Step = "loading" | "info" | "otp" | "form" | "success" | "error"

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get("token") || ""
  const [step, setStep] = useState<Step>("loading")
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [errorMsg, setErrorMsg] = useState("")
  const [otp, setOtp] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    if (!token) {
      setStep("error")
      setErrorMsg("Token de convite nao encontrado")
      return
    }

    fetch(`${API}/v1/admin/staff/invite/${token}`)
      .then(async (res) => {
        const body = await res.json()
        if (!res.ok) {
          setStep("error")
          setErrorMsg(body?.error?.message || "Convite invalido ou expirado")
          return
        }
        setInvite(body.invite)
        setStep("info")
      })
      .catch(() => {
        setStep("error")
        setErrorMsg("Erro ao carregar convite")
      })
  }, [token])

  const handleSendOtp = async () => {
    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/staff/invite/${token}/send-otp`, { method: "POST" })
      if (res.ok) {
        setStep("otp")
        toast.success("Codigo OTP enviado para seu email")
      } else {
        const body = await res.json()
        toast.error(body?.error?.message || "Erro ao enviar OTP")
      }
    } catch {
      toast.error("Erro ao enviar OTP")
    } finally {
      setIsPending(false)
    }
  }

  const handleAccept = async () => {
    if (!firstName.trim() || !lastName.trim()) { toast.error("Nome obrigatorio"); return }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/.test(password)) { toast.error("Senha deve ter no minimo 8 caracteres, incluindo maiuscula, minuscula, numero e caractere especial"); return }
    if (password !== confirmPassword) { toast.error("Senhas nao conferem"); return }

    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/staff/invite/${token}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: firstName.trim(), lastName: lastName.trim(), password, otp }),
      })
      const body = await res.json()
      if (!res.ok) {
        toast.error(body?.error?.message || "Erro ao aceitar convite")
        if (body?.error?.message?.includes("OTP")) setStep("otp")
        setIsPending(false)
        return
      }
      setStep("success")
    } catch {
      toast.error("Erro ao aceitar convite")
    } finally {
      setIsPending(false)
    }
  }

  if (step === "loading") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardContent className="flex h-32 items-center justify-center">
            <p className="text-muted-foreground">Carregando convite...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (step === "error") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle className="text-destructive">Convite Invalido</CardTitle>
            <CardDescription>{errorMsg}</CardDescription>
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

  if (step === "success") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle className="text-green-500">Conta Criada!</CardTitle>
            <CardDescription>
              Sua conta administrativa foi criada com sucesso. Voce ja pode fazer login.
            </CardDescription>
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

  if (step === "info") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle>Convite para Equipe</CardTitle>
            <CardDescription>
              Voce foi convidado para o painel administrativo da Slab
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{invite?.email}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Cargo</span>
                <Badge variant="secondary">{invite?.roleName}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Convidado por</span>
                <span className="font-medium">{invite?.invitedByEmail}</span>
              </div>
            </div>
            <button
              onClick={handleSendOtp}
              disabled={isPending}
              className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? "Enviando..." : "Aceitar e Verificar Email"}
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (step === "otp") {
    return (
      <div className="flex flex-col gap-6">
        <BrandLogo className="flex items-center justify-center" />
        <Card className="border-border/50 bg-card">
          <CardHeader className="text-center">
            <CardTitle>Verificacao de Email</CardTitle>
            <CardDescription>
              Enviamos um codigo de 6 digitos para <span className="font-medium text-foreground">{invite?.email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={(e) => { e.preventDefault(); if (otp.length === 6) setStep("form"); else toast.error("Codigo deve ter 6 digitos") }}>
              <input
                type="text"
                maxLength={6}
                autoComplete="off"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full rounded-lg border border-border bg-transparent px-4 py-3 outline-none transition-colors focus:border-primary text-center text-2xl tracking-[0.5em] font-mono"
              />
              <div className="pt-4">
                <LoginButton isPending={false} isSuccess={false} label="Continuar" />
              </div>
            </form>
            <button
              type="button"
              onClick={() => { setOtp(""); handleSendOtp() }}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Reenviar codigo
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
          <CardTitle>Criar sua Conta</CardTitle>
          <CardDescription>
            Complete seu cadastro para acessar o painel como <Badge variant="secondary" className="ml-1">{invite?.roleName}</Badge>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); handleAccept() }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FloatingInput label="Nome" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <FloatingInput label="Sobrenome" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <FloatingInput label="Senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <FloatingInput label="Confirmar Senha" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            <div className="pt-1">
              <LoginButton isPending={isPending} isSuccess={false} label="Criar Conta" />
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
