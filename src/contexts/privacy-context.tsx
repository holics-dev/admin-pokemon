import { createContext, useCallback, useContext, useMemo, useState } from "react"

interface PrivacyContextValue {
  isHidden: boolean
  toggle: () => void
}

const PrivacyContext = createContext<PrivacyContextValue | undefined>(undefined)

const STORAGE_KEY = "admin_privacy_mode"

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [isHidden, setIsHidden] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true"
    } catch {
      return false
    }
  })

  const toggle = useCallback(() => {
    setIsHidden((prev) => {
      const next = !prev
      try { localStorage.setItem(STORAGE_KEY, String(next)) } catch {}
      return next
    })
  }, [])

  const value = useMemo(() => ({ isHidden, toggle }), [isHidden, toggle])

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
}

export function usePrivacy() {
  const ctx = useContext(PrivacyContext)
  if (!ctx) throw new Error("usePrivacy must be used within PrivacyProvider")
  return ctx
}
