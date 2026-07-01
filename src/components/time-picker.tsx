import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { SolarIcon, ClockIcon } from "@/lib/icons"

interface TimePickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"))
const ITEM_H = 36
const COL_H = 198

function part(value: string, index: number): string | undefined {
  if (!value.includes(":")) return undefined
  return value.split(":")[index]?.padStart(2, "0")
}

function Column({
  label,
  items,
  selected,
  onSelect,
  scrollRef,
}: {
  label: string
  items: string[]
  selected: string | undefined
  onSelect: (v: string) => void
  scrollRef: React.RefObject<HTMLDivElement | null>
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-[11px] font-medium text-[#52525b]">{label}</div>
      <div
        ref={scrollRef}
        className="no-scrollbar flex flex-col items-center gap-1 overflow-y-auto py-2"
        style={{ height: COL_H, width: 46 }}
      >
        {items.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onSelect(v)}
            style={{ width: ITEM_H, height: ITEM_H }}
            className={`flex shrink-0 items-center justify-center rounded-full text-[13px] tabular-nums transition-colors ${
              selected === v
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#fafafa]"
            }`}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  )
}

export function TimePicker({ value, onChange, placeholder = "Selecionar hora", disabled, className }: TimePickerProps) {
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom")
  const ref = useRef<HTMLDivElement>(null)
  const hoursRef = useRef<HTMLDivElement>(null)
  const minutesRef = useRef<HTMLDivElement>(null)
  const scrolledRef = useRef(false)

  const selectedHour = part(value, 0)
  const selectedMinute = part(value, 1)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  useLayoutEffect(() => {
    if (!open || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const POPOVER_H = 300
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    setPlacement(below < POPOVER_H && above > below ? "top" : "bottom")
  }, [open])

  useEffect(() => {
    if (!open) {
      scrolledRef.current = false
      return
    }
    if (scrolledRef.current) return
    scrolledRef.current = true
    const center = (container: HTMLDivElement | null, idx: number) => {
      if (!container || idx < 0) return
      const item = container.children[idx] as HTMLElement | undefined
      if (item) container.scrollTop = item.offsetTop - container.clientHeight / 2 + item.clientHeight / 2
    }
    center(hoursRef.current, selectedHour === undefined ? -1 : Number(selectedHour))
    center(minutesRef.current, selectedMinute === undefined ? -1 : Number(selectedMinute))
  }, [open, selectedHour, selectedMinute])

  const selectHour = (h: string) => onChange(`${h}:${selectedMinute ?? "00"}`)
  const selectMinute = (m: string) => onChange(`${selectedHour ?? "00"}:${m}`)

  return (
    <div className={`relative ${className ?? ""}`} ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`flex w-full items-center gap-2 h-10 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-sm text-foreground outline-none transition-colors ${
          disabled ? "opacity-50 cursor-not-allowed" : "hover:border-white/[0.12] focus:border-white/[0.15]"
        }`}
      >
        <SolarIcon icon={ClockIcon} size={16} className="text-muted-foreground/60 shrink-0" />
        <span className={`flex-1 text-left tabular-nums ${value ? "" : "text-muted-foreground/60"}`}>
          {value || placeholder}
        </span>
      </button>

      {open && !disabled && (
        <div
          className={`absolute left-0 z-50 w-fit rounded-2xl bg-[#18181b] border border-white/[0.08] shadow-2xl animate-in fade-in-0 zoom-in-95 p-3 ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="text-center text-sm font-semibold text-[#fafafa] tabular-nums pb-2.5 mb-1.5 border-b border-white/[0.06]">
            {value || "--:--"}
          </div>
          <div className="flex items-stretch gap-1">
            <Column label="Horas" items={HOURS} selected={selectedHour} onSelect={selectHour} scrollRef={hoursRef} />
            <div className="w-px self-stretch bg-white/[0.06]" />
            <Column label="Minutos" items={MINUTES} selected={selectedMinute} onSelect={selectMinute} scrollRef={minutesRef} />
          </div>
        </div>
      )}
    </div>
  )
}
