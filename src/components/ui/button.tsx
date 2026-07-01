import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-medium whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        outline: "bg-white/[0.04] text-foreground border border-white/[0.08]",
        secondary: "bg-white/[0.04] text-foreground border border-white/[0.08]",
        ghost: "text-muted-foreground",
        destructive: "bg-[#3b1219] text-red-400 border border-red-500/20",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-1.5 px-4",
        xs: "h-6 gap-1 px-2.5 text-xs",
        sm: "h-7 gap-1 px-3 text-xs",
        lg: "h-10 gap-2 px-5",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  children,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), "btn-press", className)}
      {...props}
    >
      {variant !== "link" && variant !== "ghost" && (
        <span className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-200 group-hover/button:opacity-100 bg-white/[0.06]" />
      )}
      <span className="relative z-10 inline-flex items-center gap-inherit">{children}</span>
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
