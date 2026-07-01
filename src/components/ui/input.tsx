import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground/60 focus-visible:border-white/[0.08] focus-visible:bg-white/[0.06] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Input }
