import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-lg border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-primary border-primary/20 shadow-[inset_0_0_6px_rgba(45,212,191,0.1)]",
        secondary:
          "bg-white/[0.06] text-foreground/80 border-white/[0.08] shadow-[inset_0_0_6px_rgba(255,255,255,0.03)]",
        destructive:
          "bg-[#3b1219]/60 text-red-400 border-red-500/20 shadow-[inset_0_0_6px_rgba(239,68,68,0.1)]",
        outline:
          "bg-white/[0.04] text-muted-foreground border-white/[0.08] shadow-[inset_0_0_6px_rgba(255,255,255,0.02)]",
        ghost:
          "bg-transparent text-muted-foreground border-transparent",
        link: "text-primary underline-offset-4 hover:underline border-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
