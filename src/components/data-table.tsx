import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp01Icon, Search01Icon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => React.ReactNode
  className?: string
  sortKey?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  total?: number
  page?: number
  limit?: number
  isLoading?: boolean
  searchPlaceholder?: string
  sortBy?: string
  sortOrder?: "asc" | "desc"
  onPageChange?: (page: number) => void
  onLimitChange?: (limit: number) => void
  onSearch?: (search: string) => void
  onSort?: (key: string) => void
  actions?: React.ReactNode
}

export function DataTable<T>({
  columns,
  data,
  total = 0,
  page = 1,
  limit = 10,
  isLoading,
  searchPlaceholder = "Search...",
  sortBy,
  sortOrder,
  onPageChange,
  onLimitChange,
  onSearch,
  onSort,
  actions,
}: DataTableProps<T>) {
  return <DataTableImpl columns={columns as Column<Record<string, unknown>>[]} data={data as Record<string, unknown>[]} total={total} page={page} limit={limit} isLoading={isLoading} searchPlaceholder={searchPlaceholder} sortBy={sortBy} sortOrder={sortOrder} onPageChange={onPageChange} onLimitChange={onLimitChange} onSearch={onSearch} onSort={onSort} actions={actions} />
}

function PaginationPill({ page, totalPages, onPrev, onNext }: { page: number; totalPages: number; onPrev: () => void; onNext: () => void }) {
  const [prevPage, setPrevPage] = useState(page)
  const [animating, setAnimating] = useState(false)
  const [direction, setDirection] = useState<"up" | "down">("up")
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    if (page !== prevPage) {
      setDirection(page > prevPage ? "up" : "down")
      setAnimating(true)
      setPrevPage(page)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => setAnimating(false), 250)
    }
  }, [page, prevPage])

  return (
    <div className="inline-flex items-center gap-0 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
      <button
        onClick={onPrev}
        disabled={page <= 1}
        className="btn-press flex items-center justify-center size-8 rounded-lg bg-white text-black disabled:opacity-30"
      >
        <SolarIcon icon={ArrowLeft01Icon} strokeWidth={2.5} size={14} />
      </button>
      <div className="flex items-center gap-1.5 px-3 text-sm font-medium overflow-hidden h-8">
        <div className="relative h-5 overflow-hidden" style={{ width: `${String(page).length * 0.6 + 0.3}em` }}>
          <span
            key={page}
            className={`absolute inset-0 flex items-center justify-center text-foreground tabular-nums ${
              animating
                ? direction === "up"
                  ? "animate-[slideUp_250ms_ease-out]"
                  : "animate-[slideDown_250ms_ease-out]"
                : ""
            }`}
          >
            {page}
          </span>
        </div>
        <span className="text-muted-foreground text-xs">of</span>
        <span className="text-muted-foreground tabular-nums">{totalPages}</span>
      </div>
      <button
        onClick={onNext}
        disabled={page >= totalPages}
        className="btn-press flex items-center justify-center size-8 rounded-lg bg-white text-black disabled:opacity-30"
      >
        <SolarIcon icon={ArrowRight01Icon} strokeWidth={2.5} size={14} />
      </button>
    </div>
  )
}

function DataTableImpl<T extends Record<string, unknown>>({
  columns,
  data,
  total = 0,
  page = 1,
  limit = 20,
  isLoading,
  searchPlaceholder = "Buscar...",
  sortBy,
  sortOrder,
  onPageChange,
  onLimitChange,
  onSearch,
  onSort,
  actions,
}: DataTableProps<T>) {
  const [searchValue, setSearchValue] = useState("")
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)
  const totalPages = Math.ceil(total / limit) || 1

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleSearch = (value: string) => {
    setSearchValue(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onSearch?.(value)
    }, 2000)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm">
          <SolarIcon
            icon={Search01Icon}
            strokeWidth={2}
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.sortKey && onSort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() => onSort(col.sortKey!)}
                    >
                      {col.header}
                      {sortBy === col.sortKey ? (
                        <SolarIcon
                          icon={sortOrder === "asc" ? ArrowUp01Icon : ArrowDown01Icon}
                          strokeWidth={2}
                          size={14}
                        />
                      ) : (
                        <SolarIcon
                          icon={ArrowUp01Icon}
                          strokeWidth={2}
                          size={14}
                          className="opacity-0 group-hover:opacity-30"
                        />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={col.key}>
                      <div className="h-4 w-full animate-pulse rounded bg-muted" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  Nenhum resultado encontrado.
                </TableCell>
              </TableRow>
            ) : (
              data.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={col.key} className={col.className}>
                      {col.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-0 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1 text-sm">
          <span className="px-3 text-muted-foreground text-xs">Linhas</span>
          <Select value={String(limit)} onValueChange={(v) => v && onLimitChange?.(Number(v))}>
            <SelectTrigger className="h-7 w-[62px] rounded-lg border-white/[0.08] bg-white/[0.06] text-xs px-2">
              <SelectValue>{limit}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 30, 50].map((v) => (
                <SelectItem key={v} value={String(v)}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="px-3 text-muted-foreground text-xs tabular-nums">
            {total > 0
              ? `${(page - 1) * limit + 1}-${Math.min(page * limit, total)} of ${total}`
              : "0"}
          </span>
        </div>
        <PaginationPill page={page} totalPages={totalPages} onPrev={() => onPageChange?.(page - 1)} onNext={() => onPageChange?.(page + 1)} />
      </div>
    </div>
  )
}
