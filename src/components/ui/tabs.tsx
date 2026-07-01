import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import { useRef, useState, useEffect, useCallback } from "react"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list relative inline-flex w-fit items-center rounded-xl p-1 text-muted-foreground bg-white/[0.04] border border-white/[0.08]",
  {
    variants: {
      variant: {
        default: "",
        line: "rounded-none bg-transparent border-0 border-b border-white/[0.08] p-0",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  children,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  const listRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const [hoverIndicator, setHoverIndicator] = useState<{ left: number; width: number } | null>(null)
  const [mounted, setMounted] = useState(false)

  const updateIndicator = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const active = list.querySelector('[data-active]') as HTMLElement
    if (active) {
      setIndicator({
        left: active.offsetLeft,
        width: active.offsetWidth,
      })
    }
  }, [])

  useEffect(() => {
    setMounted(true)
    updateIndicator()
    const observer = new MutationObserver(updateIndicator)
    if (listRef.current) observer.observe(listRef.current, { attributes: true, subtree: true, attributeFilter: ['data-active'] })
    return () => observer.disconnect()
  }, [updateIndicator])

  const handleMouseEnter = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest('[data-slot="tabs-trigger"]') as HTMLElement
    if (target) {
      setHoverIndicator({ left: target.offsetLeft, width: target.offsetWidth })
    }
  }

  const handleMouseLeave = () => setHoverIndicator(null)

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      onMouseMove={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {variant !== "line" && mounted && (
        <>
          {hoverIndicator && (
            <span
              className="absolute top-1 bottom-1 rounded-lg bg-white/[0.04] transition-all duration-200 ease-out pointer-events-none"
              style={{ left: hoverIndicator.left, width: hoverIndicator.width }}
            />
          )}
          <span
            className="absolute top-1 bottom-1 rounded-lg bg-white/[0.1] transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] pointer-events-none"
            style={{ left: indicator.left, width: indicator.width }}
          />
        </>
      )}
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 select-none text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
        "data-active:text-foreground",
        "group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:py-2 group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:data-active:border-b-2 group-data-[variant=line]/tabs-list:data-active:border-foreground group-data-[variant=line]/tabs-list:data-active:mb-[-1px]",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
