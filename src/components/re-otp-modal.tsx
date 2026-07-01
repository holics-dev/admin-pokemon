import { useState, useEffect, useRef } from "react"
import { toast } from "sonner"
import { BrandLogo } from "@/components/brand-logo"
import { LoginButton } from "@/components/login-button"
import { useAuthStore } from "@/stores/auth-store"

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000"
const AUTO_LOGOUT_MS = 10 * 60 * 1000

export function ReOtpModal({ adminId, onSuccess }: { adminId: string; onSuccess: () => void }) {
  const logout = useAuthStore((s) => s.logout)
  const login = useAuthStore((s) => s.login)
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const logoutTimerRef = useRef<ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    logoutTimerRef.current = setTimeout(() => {
      logout()
      localStorage.removeItem("re_otp_admin_id")
      window.location.href = "/auth/login"
    }, AUTO_LOGOUT_MS)
    return () => { if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current) }
  }, [])

  const sendOtp = async () => {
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

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) return
    setIsPending(true)
    try {
      const res = await fetch(`${API}/v1/admin/auth/verify-otp`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, code: otp }),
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
        if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current)
        toast.success("Sessao renovada!")
        onSuccess()
      }
    } catch {
      toast.error("Erro ao verificar codigo")
    } finally {
      setIsPending(false)
    }
  }

  const handleLogout = () => {
    logout()
    localStorage.removeItem("re_otp_admin_id")
    window.location.href = "/auth/login"
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-sm mx-4">
        <div className="rounded-2xl bg-card border border-white/[0.08] p-6 space-y-5">
          <div className="text-center">
            <BrandLogo className="flex items-center justify-center mb-4" />
            <h2 className="text-lg font-bold text-foreground">Sessao Expirada</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {otpSent ? "Insira o codigo enviado para seu email" : "Verifique sua identidade para continuar"}
            </p>
          </div>

          {!otpSent ? (
            <div className="space-y-3">
              <button
                onClick={sendOtp}
                disabled={isPending}
                className="btn-press w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium disabled:opacity-50"
              >
                {isPending ? "Enviando..." : "Enviar codigo de verificacao"}
              </button>
              <button
                onClick={handleLogout}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
              >
                Fazer login novamente
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-3">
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
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 outline-none transition-colors focus:border-white/[0.15] text-center text-2xl tracking-[0.5em] font-mono"
                autoFocus
              />
              <LoginButton isPending={isPending} isSuccess={false} label="Verificar" />
              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => { setOtp(""); sendOtp() }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Reenviar codigo
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sair
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
