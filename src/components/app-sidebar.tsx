import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import { SolarIcon } from "@/lib/icons"
import { SidebarLeftIcon, SidebarRightIcon } from "@/lib/icons"
import {
  overviewNavItems,
  operationsNavItems,
  usersNavItems,
  financeNavItems,
  auditNavItems,
  systemNavItems,
  type PermissionedNavItem,
} from "@/config/navigation"
import { useAuthStore } from "@/stores/auth-store"

function SidebarLogo() {
  const { open } = useSidebar()

  return (
    <div className="relative flex items-center justify-center overflow-hidden py-3 transition-all duration-200">
      <span
        aria-label="Slab"
        className={`shrink-0 text-lg font-bold tracking-tight transition-all duration-300 ${open ? "absolute size-0 opacity-0" : "opacity-100"}`}
      >
        s<span className="text-[#34D399]">.</span>
      </span>
      <span
        aria-label="Slab admin"
        className={`overflow-hidden text-xl font-bold tracking-tight transition-all duration-300 ${open ? "w-auto opacity-100" : "w-0 opacity-0"}`}
      >
        slab<span className="text-[#34D399]">.</span>
      </span>
    </div>
  )
}

function SidebarCollapseButton() {
  const { open, toggleSidebar } = useSidebar()

  return (
    <button
      onClick={toggleSidebar}
      className="flex items-center justify-center w-full h-10 rounded-xl border border-white/[0.08] bg-white/[0.04] text-muted-foreground hover:text-foreground hover:bg-white/[0.06] transition-colors"
    >
      <SolarIcon icon={open ? SidebarLeftIcon : SidebarRightIcon} strokeWidth={2} className="size-5" />
    </button>
  )
}

function useFilteredNav(items: PermissionedNavItem[]) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const roleLevel = useAuthStore((s) => s.user?.roleLevel ?? 99)

  return items.filter((item) => {
    if (roleLevel === 1) return true
    if (item.superAdminOnly) return false
    if (item.permission) return hasPermission(item.permission.module, item.permission.action)
    return true
  })
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const overview = useFilteredNav(overviewNavItems)
  const users = useFilteredNav(usersNavItems)
  const finance = useFilteredNav(financeNavItems)
  const audit = useFilteredNav(auditNavItems)
  const operations = useFilteredNav(operationsNavItems)
  const system = useFilteredNav(systemNavItems)

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarLogo />
      </SidebarHeader>
      <SidebarContent>
        {overview.length > 0 && <NavMain items={overview} label="Visao Geral" />}
        {users.length > 0 && <NavMain items={users} label="Usuarios" />}
        {finance.length > 0 && <NavMain items={finance} label="Financeiro" />}
        {audit.length > 0 && <NavMain items={audit} label="Auditoria" />}
        {operations.length > 0 && <NavMain items={operations} label="Operacoes" />}
        {system.length > 0 && <NavMain items={system} label="Sistema" />}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
        <SidebarCollapseButton />
      </SidebarFooter>
    </Sidebar>
  )
}
