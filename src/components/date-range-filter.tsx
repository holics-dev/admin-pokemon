import { useState, useRef, useEffect } from "react"
import { DayPicker, type DateRange } from "react-day-picker"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { SolarIcon } from "@/lib/icons"
import { CalendarIcon } from "@/lib/icons"

interface DateRangeFilterProps {
  from: string
  to: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
  placeholder?: string
  className?: string
}

type PresetKey = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "lastMonth" | "clear"

const PRESETS: Array<{ key: PresetKey; label: string }> = [
  { key: "today", label: "Hoje" },
  { key: "yesterday", label: "Ontem" },
  { key: "last7", label: "Últimos 7 dias" },
  { key: "last30", label: "Últimos 30 dias" },
  { key: "thisMonth", label: "Este mês" },
  { key: "lastMonth", label: "Mês passado" },
  { key: "clear", label: "Limpar" },
]

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function computePreset(key: PresetKey): { from?: Date; to?: Date } {
  const today = startOfDay(new Date())
  switch (key) {
    case "today":
      return { from: today, to: today }
    case "yesterday": {
      const y = new Date(today.getTime() - 86400000)
      return { from: y, to: y }
    }
    case "last7": {
      const from = new Date(today.getTime() - 6 * 86400000)
      return { from, to: today }
    }
    case "last30": {
      const from = new Date(today.getTime() - 29 * 86400000)
      return { from, to: today }
    }
    case "thisMonth": {
      const from = new Date(today.getFullYear(), today.getMonth(), 1)
      return { from, to: today }
    }
    case "lastMonth": {
      const from = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const to = new Date(today.getFullYear(), today.getMonth(), 0)
      return { from, to }
    }
    case "clear":
      return { from: undefined, to: undefined }
  }
}

function matchesPreset(from: string, to: string): PresetKey | null {
  if (!from && !to) return "clear"
  for (const p of PRESETS) {
    if (p.key === "clear") continue
    const r = computePreset(p.key)
    const rFrom = r.from ? format(r.from, "yyyy-MM-dd") : ""
    const rTo = r.to ? format(r.to, "yyyy-MM-dd") : ""
    if (rFrom === from && rTo === to) return p.key
  }
  return null
}

export function DateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  placeholder = "Selecionar período",
  className,
}: DateRangeFilterProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected: DateRange = {
    from: from ? new Date(from + "T00:00:00") : undefined,
    to: to ? new Date(to + "T00:00:00") : undefined,
  }

  const handleSelect = (range: DateRange | undefined) => {
    if (range?.from) onFromChange(format(range.from, "yyyy-MM-dd"))
    else onFromChange("")
    if (range?.to) onToChange(format(range.to, "yyyy-MM-dd"))
    else onToChange("")
  }

  const applyPreset = (key: PresetKey) => {
    const r = computePreset(key)
    onFromChange(r.from ? format(r.from, "yyyy-MM-dd") : "")
    onToChange(r.to ? format(r.to, "yyyy-MM-dd") : "")
    if (key !== "clear") setOpen(false)
  }

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const displayFrom = selected.from ? format(selected.from, "d/M/yyyy") : ""
  const displayTo = selected.to ? format(selected.to, "d/M/yyyy") : ""
  const activePreset = matchesPreset(from, to)
  const activePresetLabel =
    activePreset && activePreset !== "clear"
      ? PRESETS.find((p) => p.key === activePreset)?.label
      : null
  const displayText = activePresetLabel
    ? activePresetLabel
    : displayFrom && displayTo
      ? displayFrom === displayTo
        ? displayFrom
        : `${displayFrom} — ${displayTo}`
      : displayFrom || placeholder

  return (
    <div className={`relative ${className ?? ""}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 h-9 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-xs text-foreground outline-none transition-colors hover:border-white/[0.12] focus:border-white/[0.15]"
      >
        <SolarIcon icon={CalendarIcon} size={14} className="text-muted-foreground/60 shrink-0" />
        <span className="flex-1 text-left truncate">{displayText}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 rounded-2xl bg-[#1c1c21] border border-white/[0.08] shadow-2xl animate-in fade-in-0 zoom-in-95 heroui-calendar flex">
          <div className="flex flex-col gap-0.5 p-2 border-r border-white/[0.06] min-w-[150px]">
            {PRESETS.map((preset) => {
              const isActive = activePreset === preset.key
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => applyPreset(preset.key)}
                  className={`text-left text-xs px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? "bg-white/[0.08] text-foreground"
                      : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
          <div className="p-4">
            <DayPicker
              mode="range"
              selected={selected}
              onSelect={handleSelect}
              locale={ptBR}
              showOutsideDays
            />
          </div>
        </div>
      )}
    </div>
  )
}
