import { ArrowRight01Icon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"

export interface NavItem {
  title: string
  url: string
  icon?: typeof ArrowRight01Icon
  items?: {
    title: string
    url: string
  }[]
}

function NavItemCollapsible({
  item,
  location,
}: { item: NavItem; location: ReturnType<typeof useLocation> }) {
  const isChildActive = item.items!.some((sub) => location.pathname === sub.url || location.pathname.startsWith(sub.url + '/'))
  const subRef = useRef<HTMLUListElement>(null)
  const [subActivePos, setSubActivePos] = useState<{ top: number; height: number } | null>(null)
  const [subCanAnimate, setSubCanAnimate] = useState(false)
  const [subHover, setSubHover] = useState<{ top: number; height: number } | null>(null)

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const sub = subRef.current
      if (!sub) return
      const active = sub.querySelector('[data-active]') as HTMLElement
      if (active) {
        const subRect = sub.getBoundingClientRect()
        const activeRect = active.getBoundingClientRect()
        setSubActivePos({ top: activeRect.top - subRect.top, height: activeRect.height })
        if (!subCanAnimate) requestAnimationFrame(() => setSubCanAnimate(true))
      } else {
        setSubActivePos(null)
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [location.pathname])

  const lastSubHoveredRef = useRef<HTMLElement | null>(null)

  const handleSubMouseMove = useCallback((e: React.MouseEvent) => {
    const btn = (e.target as HTMLElement).closest('[data-slot="sidebar-menu-sub-button"]') as HTMLElement
    if (!btn || btn === lastSubHoveredRef.current || !subRef.current) return
    lastSubHoveredRef.current = btn
    const subRect = subRef.current.getBoundingClientRect()
    const btnRect = btn.getBoundingClientRect()
    setSubHover({ top: btnRect.top - subRect.top, height: btnRect.height })
  }, [])

  return (
    <Collapsible
      defaultOpen={isChildActive}
      className="group/collapsible"
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger render={<SidebarMenuButton tooltip={item.title} data-active={isChildActive ? true : undefined} />}>
        {item.icon && <SolarIcon icon={item.icon} strokeWidth={2} />}
        <span>{item.title}</span>
        <SolarIcon
          icon={ArrowRight01Icon}
          strokeWidth={2}
          className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub
          ref={subRef}
          className="relative"
          onMouseMove={handleSubMouseMove}
          onMouseLeave={() => { lastSubHoveredRef.current = null; setSubHover(null) }}
        >
          {subActivePos && (
            <span
              className="absolute left-0 right-0 rounded-lg bg-white/[0.06] pointer-events-none z-0"
              style={{
                top: subActivePos.top,
                height: subActivePos.height,
                transition: subCanAnimate ? 'top 300ms cubic-bezier(0.22, 1, 0.36, 1), height 150ms ease' : 'none',
              }}
            />
          )}
          {subHover && (
            <span
              className="absolute left-0 right-0 rounded-lg bg-white/[0.04] pointer-events-none transition-all duration-150 ease-out z-0"
              style={{ top: subHover.top, height: subHover.height }}
            />
          )}
          {item.items!.map((subItem) => (
            <SidebarMenuSubItem key={subItem.title}>
              <SidebarMenuSubButton
                render={
                  <Link
                    to={subItem.url}
                    data-active={location.pathname === subItem.url ? true : undefined}
                  />
                }
              >
                <span>{subItem.title}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

function NavItemHoverPopover({
  item,
  location,
  isOpen,
  onOpen,
  onClose,
}: {
  item: NavItem
  location: ReturnType<typeof useLocation>
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const isActive = item.items!.some((sub) => location.pathname.startsWith(sub.url))

  return (
    <SidebarMenuItem onMouseEnter={onOpen} onMouseLeave={onClose}>
      <PopoverPrimitive.Root open={isOpen}>
        <PopoverPrimitive.Trigger
          render={
            <SidebarMenuButton tooltip={undefined} data-active={isActive ? true : undefined} />
          }
        >
          {item.icon && <SolarIcon icon={item.icon} strokeWidth={2} />}
          <span>{item.title}</span>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner side="right" align="start" sideOffset={8}>
            <PopoverPrimitive.Popup
              className="z-50 min-w-[180px] rounded-xl border border-white/[0.08] bg-[#1c1c21] p-1.5 text-foreground shadow-xl animate-in fade-in-0 zoom-in-95 data-[side=right]:slide-in-from-left-2"
              onMouseEnter={onOpen}
              onMouseLeave={onClose}
            >
              <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                {item.title}
              </div>
              {item.items!.map((subItem) => (
                <Link
                  key={subItem.title}
                  to={subItem.url}
                  data-active={location.pathname === subItem.url ? true : undefined}
                  className="flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors hover:bg-white/[0.06] data-[active]:bg-white/[0.06] data-[active]:text-foreground"
                >
                  {subItem.title}
                </Link>
              ))}
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </SidebarMenuItem>
  )
}

export function NavMain({ items, label }: { items: NavItem[]; label: string }) {
  const location = useLocation()
  const { open } = useSidebar()
  const [activePopover, setActivePopover] = useState<string | null>(null)
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [hoverHighlight, setHoverHighlight] = useState<{ top: number; height: number } | null>(null)
  const [activePos, setActivePos] = useState<{ top: number; height: number } | null>(null)
  const [canAnimate, setCanAnimate] = useState(false)

  const recalcActive = useCallback(() => {
    const menu = menuRef.current
    if (!menu) return
    const active = menu.querySelector('[data-active]') as HTMLElement
    if (active) {
      const isSubItem = active.closest('[data-slot="sidebar-menu-sub"]')
      const target = isSubItem
        ? isSubItem.closest('[data-slot="sidebar-menu-item"]')?.querySelector('[data-sidebar="menu-button"]') as HTMLElement
        : active
      if (target) {
        const menuRect = menu.getBoundingClientRect()
        const targetRect = target.getBoundingClientRect()
        setActivePos({ top: targetRect.top - menuRect.top, height: targetRect.height })
      }
    } else {
      setActivePos(null)
    }
  }, [])

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      recalcActive()
      if (!canAnimate) requestAnimationFrame(() => setCanAnimate(true))
    })
    return () => cancelAnimationFrame(raf)
  }, [location.pathname, recalcActive])

  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    let debounce: ReturnType<typeof setTimeout> | null = null
    const debouncedRecalc = () => {
      if (debounce) clearTimeout(debounce)
      debounce = setTimeout(() => requestAnimationFrame(recalcActive), 50)
    }
    const mo = new MutationObserver(debouncedRecalc)
    mo.observe(menu, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-active', 'data-open', 'hidden'] })
    const ro = new ResizeObserver(debouncedRecalc)
    ro.observe(menu)
    return () => { mo.disconnect(); ro.disconnect(); if (debounce) clearTimeout(debounce) }
  }, [recalcActive])

  const handleOpen = useCallback((title: string) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    setActivePopover(title)
  }, [])

  const handleClose = useCallback(() => {
    closeTimeoutRef.current = setTimeout(() => setActivePopover(null), 150)
  }, [])

  const lastHoveredRef = useRef<HTMLElement | null>(null)

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const btn = (e.target as HTMLElement).closest('[data-sidebar="menu-button"]') as HTMLElement
    if (!btn || btn === lastHoveredRef.current || !menuRef.current) return
    lastHoveredRef.current = btn
    const menuRect = menuRef.current.getBoundingClientRect()
    const btnRect = btn.getBoundingClientRect()
    setHoverHighlight({ top: btnRect.top - menuRect.top, height: btnRect.height })
  }, [])

  const handleMouseLeave = useCallback(() => {
    lastHoveredRef.current = null
    setHoverHighlight(null)
  }, [])

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <div
        ref={menuRef}
        className="relative"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {activePos && open && (
          <span
            className="absolute left-0 right-0 rounded-lg bg-white/[0.06] pointer-events-none z-0"
            style={{
              top: activePos.top,
              height: activePos.height,
              transition: canAnimate ? 'top 350ms cubic-bezier(0.22, 1, 0.36, 1), height 200ms ease' : 'none',
            }}
          />
        )}
        {hoverHighlight && open && (
          <span
            className="absolute left-0 right-0 rounded-lg bg-white/[0.04] pointer-events-none transition-all duration-150 ease-out z-0"
            style={{ top: hoverHighlight.top, height: hoverHighlight.height }}
          />
        )}
        <SidebarMenu>
          {items.map((item) =>
            item.items?.length ? (
              open ? (
                <NavItemCollapsible key={item.title} item={item} location={location} />
              ) : (
                <NavItemHoverPopover
                  key={item.title}
                  item={item}
                  location={location}
                  isOpen={activePopover === item.title}
                  onOpen={() => handleOpen(item.title)}
                  onClose={handleClose}
                />
              )
            ) : (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  render={
                    <Link
                      to={item.url}
                      data-active={location.pathname === item.url ? true : undefined}
                    />
                  }
                >
                  {item.icon && <SolarIcon icon={item.icon} strokeWidth={2} />}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ),
          )}
        </SidebarMenu>
      </div>
    </SidebarGroup>
  )
}
