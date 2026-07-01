import { cn } from "@/lib/utils"
import { forwardRef, useState, useEffect, useRef } from "react"

interface FloatingInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export const FloatingInput = forwardRef<HTMLInputElement, FloatingInputProps>(
  ({ label, error, className, onChange, onBlur, onFocus, value, defaultValue, ...props }, ref) => {
    const [focused, setFocused] = useState(false)
    const [hasValue, setHasValue] = useState(false)
    const innerRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
      const v = value ?? defaultValue ?? ""
      setHasValue(String(v) !== "")
    }, [value, defaultValue])

    const isFloating = focused || hasValue

    return (
      <div className="relative">
        <input
          ref={(el) => {
            innerRef.current = el
            if (typeof ref === "function") ref(el)
            else if (ref) ref.current = el
          }}
          className={cn(
            "peer w-full rounded-lg border bg-transparent px-4 py-3 outline-none",
            "border-border transition-colors focus:border-primary",
            error && "border-destructive focus:border-destructive",
            className,
          )}
          placeholder=" "
          value={value}
          defaultValue={defaultValue}
          onFocus={(e) => {
            setFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            setHasValue(e.target.value !== "")
            onBlur?.(e)
          }}
          onChange={(e) => {
            setHasValue(e.target.value !== "")
            onChange?.(e)
          }}
          {...props}
        />
        <label
          className={cn(
            "pointer-events-none absolute left-4 top-3 text-muted-foreground transition-all duration-200",
            "peer-focus:-top-2.5 peer-focus:left-3 peer-focus:text-xs peer-focus:bg-card peer-focus:px-1",
            "peer-focus:text-primary",
            error && "peer-focus:text-destructive",
            isFloating && "-top-2.5 left-3 bg-card px-1 text-xs",
            isFloating && (error ? "text-destructive" : "text-primary"),
          )}
        >
          {label}
        </label>
        {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
      </div>
    )
  },
)
