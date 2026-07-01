const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export const customFetch = async <T>(url: string, options: RequestInit = {}): Promise<T> => {
  const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`

  const response = await fetch(fullUrl, {
    ...options,
    credentials: "include",
    headers: {
      ...options.headers,
    },
  })

  if (!response.ok) {
    if (response.status === 401) {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/v1/admin/auth/refresh`, {
          method: "POST",
          credentials: "include",
        })
        if (refreshRes.ok) {
          const retry = await fetch(fullUrl, {
            ...options,
            credentials: "include",
            headers: { ...options.headers },
          })
          if (retry.ok) {
            const data = await retry.json()
            return { data, status: retry.status, headers: retry.headers } as T
          }
        }
        const body = await refreshRes.json().catch(() => null)
        if (body?.error?.code === "REQUIRES_RE_OTP") {
          localStorage.setItem("re_otp_admin_id", body?.error?.adminId || "")
          window.dispatchEvent(new CustomEvent("requireReOtp", { detail: { adminId: body?.error?.adminId } }))
          throw new Error("Session expired. Re-OTP required.")
        }
      } catch (e) {
        if ((e as Error).message?.includes("Re-OTP")) throw e
      }
      localStorage.removeItem("auth-storage")
      window.location.href = "/auth/login"
    }
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.error?.message ?? `HTTP ${response.status}`)
  }

  const data = await response.json()

  return { data, status: response.status, headers: response.headers } as T
}

export default customFetch
