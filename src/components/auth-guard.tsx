import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router"
import { useAuthStore } from "@/stores/auth-store"
import { httpClient } from "@/lib/http-client"
import {
  overviewNavItems,
  operationsNavItems,
  usersNavItems,
  financeNavItems,
  auditNavItems,
  systemNavItems,
} from "@/config/navigation"

interface MeResponse {
  admin: {
    id: string
    firstName: string
    lastName: string
    email: string
    role: {
      name: string
      level: number
      permissions: Record<string, string[]>
    }
  }
  ts: number
}

const ROUTE_PERMISSIONS: Record<string, { module: string; action: string }> = {
  "/dashboard": { module: "Dashboard", action: "R" },
  "/users": { module: "Users", action: "R" },
  "/affiliates": { module: "Affiliates", action: "R" },
  "/affiliate-portal": { module: "AffiliatePortal", action: "R" },
  "/influencers": { module: "Influencers", action: "R" },
  "/referrals": { module: "Referrals", action: "R" },
  "/deposits": { module: "Deposits", action: "R" },
  "/withdrawals": { module: "Withdrawals", action: "R" },
  "/bonus-coupons": { module: "Bonuses", action: "R" },
  "/fee-rules": { module: "FeeRules", action: "R" },
  "/events/categories": { module: "Categories", action: "R" },
  "/events/subcategories": { module: "Categories", action: "R" },
  "/events": { module: "Events", action: "R" },
  "/markets": { module: "Markets", action: "R" },
  "/audit/users": { module: "AuditUsers", action: "R" },
  "/audit/bonuses": { module: "AuditBonuses", action: "R" },
  "/audit/campaigns": { module: "AuditCampaigns", action: "R" },
  "/audit/markets": { module: "AuditMarkets", action: "R" },
  "/staff": { module: "Staff", action: "R" },
  "/system/registration-bonus": { module: "RegistrationBonus", action: "R" },
  "/feature-cards": { module: "Banners", action: "R" },
  "/system/kill-switch": { module: "Settings", action: "R" },
  "/settings": { module: "Settings", action: "R" },
}

function checkAccess(
  path: string,
  roleLevel: number,
  permissions: Record<string, string[]>,
): boolean {
  if (roleLevel === 1) return true

  for (const [route, perm] of Object.entries(ROUTE_PERMISSIONS)) {
    if (path === route || path.startsWith(route + "/")) {
      if (permissions["ALL"]) return true
      return permissions[perm.module]?.includes(perm.action) ?? false
    }
  }
  return true
}

const LANDING_NAV = [
  ...overviewNavItems,
  ...operationsNavItems,
  ...usersNavItems,
  ...financeNavItems,
  ...auditNavItems,
  ...systemNavItems,
]

function getLandingRoute(roleLevel: number, permissions: Record<string, string[]>): string {
  if (roleLevel === 1 || permissions["ALL"]) return "/dashboard"
  for (const item of LANDING_NAV) {
    const perm = item.permission
    if (!perm) return item.url
    if (permissions[perm.module]?.includes(perm.action)) return item.url
  }
  return "/dashboard"
}

export function AuthGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const updateUser = useAuthStore((s) => s.updateUser)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()
  const [loading, setLoading] = useState(!user?.roleLevel)
  const [ready, setReady] = useState(!!user?.roleLevel)

  useEffect(() => {
    if (!isAuthenticated) return
    if (user?.roleLevel !== undefined && user?.permissions) {
      setReady(true)
      setLoading(false)
      return
    }

    httpClient<MeResponse>("/v1/admin/auth/me")
      .then((res) => {
        const admin = res.admin
        if (admin) {
          updateUser({
            id: admin.id,
            name: `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim(),
            email: admin.email,
            role: admin.role.name,
            roleLevel: admin.role.level,
            permissions: admin.role.permissions ?? {},
          })
        }
      })
      .catch(() => {})
      .finally(() => {
        setReady(true)
        setLoading(false)
      })
  }, [isAuthenticated])

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />
  }

  if (loading || !ready) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  const roleLevel = user?.roleLevel ?? 1
  const permissions = user?.permissions ?? {}

  if (!checkAccess(location.pathname, roleLevel, permissions)) {
    const landing = getLandingRoute(roleLevel, permissions)
    return <Navigate to={landing === location.pathname ? "/auth/login" : landing} replace />
  }

  return <Outlet />
}

export function GuestGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
