import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"

type ButtonStatus = "idle" | "loading" | "success"

interface LoginButtonProps {
  isPending: boolean
  isSuccess: boolean
  className?: string
  label?: string
}

export function LoginButton({ isPending, isSuccess, className, label = "Entrar" }: LoginButtonProps) {
  const [status, setStatus] = useState<ButtonStatus>("idle")
  const { theme } = useTheme()
  const isDark = theme === "dark"

  useEffect(() => {
    if (isPending && status === "idle") {
      setStatus("loading")
    } else if (isSuccess && status === "loading") {
      setStatus("success")
    } else if (!isPending && !isSuccess) {
      const timeout = setTimeout(() => setStatus("idle"), 300)
      return () => clearTimeout(timeout)
    }
  }, [isPending, isSuccess, status])

  return (
    <button
      type="submit"
      disabled={status !== "idle"}
      className={cn(
        "relative mx-auto flex h-12 items-center justify-center overflow-hidden font-semibold transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] select-none focus:outline-none active:scale-[0.97] disabled:cursor-default",
        status === "loading"
          ? "w-12 rounded-full"
          : "w-full rounded-lg",
        status === "success"
          ? isDark
            ? "bg-emerald-500"
            : "bg-emerald-600"
          : status === "loading"
            ? isDark
              ? "bg-white"
              : "bg-zinc-900"
            : isDark
              ? "bg-teal-800 hover:bg-teal-700"
              : "bg-teal-600 hover:bg-teal-500",
        className,
      )}
    >
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center text-base font-semibold tracking-wide text-white transition-all duration-300",
          status === "idle"
            ? "translate-y-0 opacity-100"
            : "-translate-y-4 opacity-0",
        )}
      >
        {label}
      </span>

      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-all duration-300",
          status === "loading"
            ? "scale-100 opacity-100"
            : "scale-75 opacity-0",
        )}
      >
        <svg viewBox="0 0 26 26" className="size-7 animate-spin">
          <circle
            cx="13"
            cy="13"
            r="10"
            stroke={isDark ? "#52525b" : "#D0CCC6"}
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M13 3 A10 10 0 0 1 23 13"
            stroke={isDark ? "#27272a" : "white"}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </span>

      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-all duration-300",
          status === "success"
            ? "scale-100 opacity-100"
            : "scale-50 opacity-0",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none">
          <path
            d="M5 13l4 4L19 7"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(
              "transition-all duration-500",
              status === "success"
                ? "[stroke-dasharray:30] [stroke-dashoffset:0]"
                : "[stroke-dasharray:30] [stroke-dashoffset:30]",
            )}
          />
        </svg>
      </span>
    </button>
  )
}
