import { useState, useRef, useEffect } from "react"
import { DayPicker } from "react-day-picker"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { SolarIcon, CalendarIcon } from "@/lib/icons"

interface DatePickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function DatePicker({ value, onChange, placeholder = "Selecionar data", className }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = value ? new Date(value + "T00:00:00") : undefined

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const display = selected ? format(selected, "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : placeholder

  return (
    <div className={`relative ${className ?? ""}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 h-10 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-sm text-foreground outline-none transition-colors hover:border-white/[0.12] focus:border-white/[0.15]"
      >
        <SolarIcon icon={CalendarIcon} size={16} className="text-muted-foreground/60 shrink-0" />
        <span className={`flex-1 text-left truncate ${selected ? "" : "text-muted-foreground/60"}`}>{display}</span>
      </button>

      {selected && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 text-muted-foreground/60 hover:text-foreground text-xs px-1"
        >
          Limpar
        </button>
      )}

      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 rounded-2xl bg-[#18181b] border border-white/[0.08] shadow-2xl animate-in fade-in-0 zoom-in-95 heroui-calendar p-4">
          <DayPicker
            mode="single"
            selected={selected}
            onSelect={(d) => {
              onChange(d ? format(d, "yyyy-MM-dd") : "")
              if (d) setOpen(false)
            }}
            locale={ptBR}
            showOutsideDays
          />
        </div>
      )}
    </div>
  )
}
