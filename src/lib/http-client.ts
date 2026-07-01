const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

class HttpError extends Error {
  status: number
  data: unknown

  constructor(status: number, data: unknown) {
    super(`HTTP Error ${status}`)
    this.name = "HttpError"
    this.status = status
    this.data = data
  }
}

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/v1/admin/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
    if (res.ok) return true

    const body = await res.json().catch(() => null)
    if (body?.error?.code === "REQUIRES_RE_OTP") {
      const adminId = body?.error?.adminId
      localStorage.setItem("re_otp_admin_id", adminId || "")
      window.dispatchEvent(new CustomEvent("requireReOtp", { detail: { adminId } }))
      return false
    }
  } catch {}
  return false
}

function handleUnauthorized() {
  localStorage.removeItem("auth-storage")
  window.location.href = "/auth/login"
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type")
  if (contentType?.includes("application/json")) {
    return response.json() as Promise<T>
  }
  return response.text() as unknown as T
}

export async function httpClient<T>(url: string, options: RequestInit = {}): Promise<T> {
  const fullUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`

  const response = await fetch(fullUrl, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })

  if (response.status === 401) {
    const refreshed = await tryRefresh()
    if (refreshed) {
      const retry = await fetch(fullUrl, {
        ...options,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      })
      if (retry.ok) return parseResponse<T>(retry)
    }
    handleUnauthorized()
    throw new HttpError(401, null)
  }

  if (!response.ok) {
    const errorData = await parseResponse(response).catch(() => null)
    throw new HttpError(response.status, errorData)
  }

  return parseResponse<T>(response)
}

export async function apiGet<T>(
  url: string,
  params?: Record<string, unknown> | object,
): Promise<T> {
  const searchParams = new URLSearchParams()
  if (params) {
    for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value))
      }
    }
  }
  const query = searchParams.toString()
  const fullUrl = query ? `${url}?${query}` : url

  return httpClient<T>(fullUrl)
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  return httpClient<T>(url, {
    method: "POST",
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  return httpClient<T>(url, {
    method: "PUT",
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  return httpClient<T>(url, {
    method: "PATCH",
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function apiDelete<T>(url: string): Promise<T> {
  return httpClient<T>(url, { method: "DELETE" })
}

export { HttpError }
