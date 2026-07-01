import { Fragment } from "react"
import { Link, useLocation } from "react-router"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { usePrivacy } from "@/contexts/privacy-context"
import { EyeIcon, EyeClosedIcon, SolarIcon } from "@/lib/icons"

function buildBreadcrumbs(pathname: string) {
  const segments = pathname.split("/").filter(Boolean)
  return segments.map((segment, index) => ({
    label: segment
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    href: "/" + segments.slice(0, index + 1).join("/"),
    isLast: index === segments.length - 1,
  }))
}

export function Header() {
  const location = useLocation()
  const breadcrumbs = buildBreadcrumbs(location.pathname)
  const { isHidden, toggle } = usePrivacy()

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.08] px-4">
      <SidebarTrigger className="md:hidden -ml-1" />
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbs.map((crumb, index) => (
            <Fragment key={crumb.href}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {crumb.isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link to={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center">
        <button
          type="button"
          onClick={toggle}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
          title={isHidden ? "Mostrar dados" : "Ocultar dados"}
        >
          <SolarIcon icon={isHidden ? EyeClosedIcon : EyeIcon} size={18} />
        </button>
      </div>
    </header>
  )
}
