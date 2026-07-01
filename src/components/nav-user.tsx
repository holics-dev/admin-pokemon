import {
  CheckmarkBadgeIcon,
  LogoutIcon,
  NotificationIcon,
  Settings05Icon,
  UnfoldMoreIcon,
} from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { useNavigate } from "react-router"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useAuthStore } from "@/stores/auth-store"
import { Sensitive } from "@/components/sensitive"

export function NavUser() {
  const { isMobile } = useSidebar()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  if (!user) return null

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const handleLogout = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000"
      await fetch(`${apiUrl}/v1/admin/auth/logout`, { method: "POST", credentials: "include" })
    } catch {}
    logout()
    navigate("/auth/login")
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" className="rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.06] aria-expanded:bg-white/[0.06]" />}
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="rounded-lg text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold text-foreground"><Sensitive>{user.name}</Sensitive></span>
              <span className="truncate text-xs text-muted-foreground"><Sensitive type="email">{user.email}</Sensitive></span>
            </div>
            <SolarIcon icon={UnfoldMoreIcon} strokeWidth={2} className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar>
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium"><Sensitive>{user.name}</Sensitive></span>
                    <span className="truncate text-xs"><Sensitive type="email">{user.email}</Sensitive></span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <SolarIcon icon={CheckmarkBadgeIcon} strokeWidth={2} />
                Perfil
              </DropdownMenuItem>
              <DropdownMenuItem>
                <SolarIcon icon={Settings05Icon} strokeWidth={2} />
                Configuracoes
              </DropdownMenuItem>
              <DropdownMenuItem>
                <SolarIcon icon={NotificationIcon} strokeWidth={2} />
                Notificacoes
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <SolarIcon icon={LogoutIcon} strokeWidth={2} />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
