import { useState, useCallback, useMemo, useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SolarIcon, SearchIcon, ImportIcon, CalendarIcon } from "@/lib/icons"
import { httpClient } from "@/lib/http-client"

interface PolyMarket {
  id: string
  question: string
  slug: string
  yesTitle: string
  noTitle: string
  yesPrice: number
  noPrice: number
  volume: number
  endDate: string
  image: string
  active: boolean
  closed: boolean
  groupItemTitle: string
}

interface PolyTeam {
  name: string
  logo: string
  abbreviation: string
  color: string
}

interface PolyEvent {
  id: string
  title: string
  slug: string
  description: string
  image: string
  endDate: string
  volume: number
  liquidity: number
  tags: Array<{ label: string; slug: string }>
  teams: PolyTeam[]
  marketsCount: number
  markets: PolyMarket[]
}

interface LocalCategory {
  id: string
  name: string
}

interface Subtag {
  label: string
  slug: string
  count: number
}

interface BrowseResponse {
  browse: {
    events: PolyEvent[]
    subtags: Subtag[]
  }
}

function fmtVolume(n: number | undefined | null): string {
  if (n == null || Number.isNaN(n)) return "$0"
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

function fmtDate(d: string): string {
  if (!d) return "-"
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
}

function fmtPct(n: number): string {
  if (n === 0) return "0%"
  if (n === 100) return "100%"
  if (n < 1) return "<1%"
  if (n > 99) return ">99%"
  return n % 1 === 0 ? `${n}%` : `${n.toFixed(1)}%`
}

function useDebounce(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

const POLYMARKET_CATEGORIES = [
  { label: "Trending", slug: "" },
  { label: "Politics", slug: "politics" },
  { label: "Sports", slug: "sports" },
  { label: "Crypto", slug: "crypto" },
  { label: "Esports", slug: "esports" },
  { label: "Finance", slug: "finance" },
  { label: "Geopolitics", slug: "geopolitics" },
  { label: "Tech", slug: "tech" },
  { label: "Pop Culture", slug: "pop-culture" },
  { label: "Economy", slug: "economy" },
  { label: "Weather", slug: "weather" },
  { label: "Elections", slug: "elections" },
  { label: "Science", slug: "science" },
  { label: "AI", slug: "ai" },
  { label: "Music", slug: "music" },
]

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const COUNTRY_SLUGS = new Set([
  "united-states", "brazil", "france", "germany", "uk", "india", "hungary",
  "australia", "canada", "japan", "mexico", "israel", "iran", "china",
  "south-korea", "argentina", "colombia", "chile", "venezuela", "turkey",
  "italy", "spain", "poland", "netherlands", "philippines", "indonesia",
  "nigeria", "south-africa", "egypt", "saudi-arabia", "russia", "ukraine",
  "peru", "denmark", "greenland", "sweden", "norway", "finland", "ireland",
  "belgium", "austria", "switzerland", "portugal", "greece", "romania",
  "czech-republic", "thailand", "vietnam", "malaysia", "singapore",
  "new-zealand", "pakistan", "taiwan", "hong-kong", "iraq", "syria",
  "lebanon", "jordan", "qatar", "uae", "cuba",
])

const TOURNAMENT_PATTERNS = [
  "Esports World Cup", "Champions League", "World Cup", "The International",
  "EMEA Masters", "LCK Challengers", "Circuito Desafiante", "Prime League",
  "DreamLeague", "LPL", "LEC", "LCK", "LCS", "LCP", "LES", "LLA",
  "VCT", "EPL", "ESL", "BLAST", "IEM", "PGL", "FACEIT", "MSI",
  "Worlds", "Major", "Playoffs", "Finals", "Qualifier",
  "CBLOL", "VCS", "PCS", "TCL", "NLC", "Superliga",
  "Copa", "La Liga", "Serie A", "Bundesliga", "Ligue 1", "Premier League",
  "NBA", "NFL", "NHL", "MLB", "MLS", "UFC",
  "ATP", "WTA", "Roland Garros", "Wimbledon", "US Open", "Australian Open",
  "Formula 1", "Grand Prix",
]

function OddsBar({ yesPrice, noPrice }: { yesPrice: number; noPrice: number }) {
  const yesW = Math.max(3, Math.min(97, yesPrice))
  return (
    <div className="flex items-center gap-2 text-xs tabular-nums">
      <span className="text-emerald-400 font-semibold w-10 text-right">{fmtPct(yesPrice)}</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${yesW}%` }} />
      </div>
      <span className="text-muted-foreground font-medium w-10">{fmtPct(noPrice)}</span>
    </div>
  )
}

function EventCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="h-40 w-full rounded-none" />
      <CardContent className="pt-4 space-y-3">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <div className="space-y-2">
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-full" />
        </div>
        <div className="flex justify-between items-center pt-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-20 rounded-md" />
        </div>
      </CardContent>
    </Card>
  )
}

function MarketRow({ m, compact }: { m: PolyMarket; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.04] transition-colors">
      {m.image ? (
        <img src={m.image} alt="" className="size-10 rounded-lg object-cover shrink-0 bg-white/[0.06] ring-1 ring-white/[0.06]" />
      ) : (
        <div className="size-10 rounded-lg bg-white/[0.06] shrink-0 flex items-center justify-center text-muted-foreground text-xs font-bold">
          {(m.groupItemTitle || m.question || "?")[0]}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className={`font-medium leading-tight truncate ${compact ? "text-xs" : "text-sm"}`}>
          {m.groupItemTitle || m.question}
        </p>
        {!compact && (
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {m.yesTitle} / {m.noTitle}
            {m.volume > 0 && ` · ${fmtVolume(m.volume)}`}
          </p>
        )}
      </div>
      <div className="shrink-0 flex items-center gap-2 text-xs tabular-nums">
        <span className="text-emerald-400 font-bold">{fmtPct(m.yesPrice)}</span>
        <span className="text-white/20">/</span>
        <span className="text-red-400/80 font-medium">{fmtPct(m.noPrice)}</span>
      </div>
    </div>
  )
}

export function ImportPolymarketPage() {
  const queryClient = useQueryClient()
  const [selectedTag, setSelectedTag] = useState<string>("")
  const [selectedSubtag, setSelectedSubtag] = useState<string>("")
  const [selectedMonth, setSelectedMonth] = useState<string>("")
  const [selectedDay, setSelectedDay] = useState<string>("")
  const [selectedCountry, setSelectedCountry] = useState<string>("")
  const [selectedTournament, setSelectedTournament] = useState<string>("")
  const [esportsMode, setEsportsMode] = useState<"games" | "props">("games")
  const [search, setSearch] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [searchFocused, setSearchFocused] = useState(false)
  const [importTarget, setImportTarget] = useState<PolyEvent | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("")
  const [selectedMarketIds, setSelectedMarketIds] = useState<Set<string>>(new Set())
  const [importing, setImporting] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<PolyEvent | null>(null)
  const [detailTarget, setDetailTarget] = useState<PolyEvent | null>(null)
  const [selectedGameTagId, setSelectedGameTagId] = useState<number | null>(null)
  const [selectedGameCode, setSelectedGameCode] = useState<string>("")

  const { data: gamesResponse } = useQuery({
    queryKey: ["polymarket-games"],
    queryFn: () => httpClient<{ games: Array<{ code: string; name: string; image: string; tagId: number }> }>("/v1/admin/polymarket/games"),
    staleTime: 300_000,
  })

  const games = (gamesResponse as Record<string, unknown>)?.games as Array<{ code: string; name: string; image: string; tagId: number }> ?? []

  const { data: tournamentsResponse } = useQuery({
    queryKey: ["polymarket-tournaments", selectedGameCode],
    queryFn: () => httpClient<{ tournaments: Array<{ name: string; count: number }> }>(`/v1/admin/polymarket/games/${selectedGameCode}/tournaments`),
    enabled: !!selectedGameCode,
    staleTime: 60_000,
  })

  const gameTournaments = (tournamentsResponse as Record<string, unknown>)?.tournaments as Array<{ name: string; count: number }> ?? []

  const { data: gameEventsResponse, isLoading: gameLoading } = useQuery({
    queryKey: ["polymarket-events-game", selectedGameTagId, selectedGameCode],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("tagId", String(selectedGameTagId))
      if (selectedGameCode) params.set("gameCode", selectedGameCode)
      params.set("limit", "200")
      return httpClient<BrowseResponse>(`/v1/admin/polymarket/events?${params}`)
    },
    enabled: !!selectedGameTagId,
    staleTime: 30_000,
  })

  const { data: browseResponse, isLoading: mainLoading } = useQuery({
    queryKey: ["polymarket-events", selectedTag, search],
    queryFn: () => {
      const params = new URLSearchParams()
      if (selectedTag) params.set("tag", selectedTag)
      if (search) params.set("search", search)
      params.set("limit", "50")
      return httpClient<BrowseResponse>(`/v1/admin/polymarket/events?${params}`)
    },
    staleTime: 30_000,
  })

  const { data: subtagResponse, isLoading: subtagLoading } = useQuery({
    queryKey: ["polymarket-events-subtag", selectedSubtag],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("subtag", selectedSubtag)
      params.set("limit", "50")
      return httpClient<BrowseResponse>(`/v1/admin/polymarket/events?${params}`)
    },
    enabled: !!selectedSubtag,
    staleTime: 30_000,
  })

  const countrySlug = selectedCountry

  const { data: countryResponse } = useQuery({
    queryKey: ["polymarket-events-country", countrySlug],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("subtag", countrySlug)
      params.set("limit", "100")
      return httpClient<BrowseResponse>(`/v1/admin/polymarket/events?${params}`)
    },
    enabled: !!countrySlug,
    staleTime: 30_000,
  })

  const countryBrowse = countryResponse?.browse

  const eventsLoading = selectedGameTagId ? gameLoading : selectedSubtag ? subtagLoading : mainLoading
  const gameBrowse = gameEventsResponse?.browse
  const debouncedSearchInput = useDebounce(searchInput, 300)

  const { data: searchSuggestions } = useQuery({
    queryKey: ["polymarket-search", debouncedSearchInput],
    queryFn: () => httpClient<{ results: Array<{ id: string; title: string; image: string; icon: string; volume: number; marketsCount: number; tags: string[] }> }>(`/v1/admin/polymarket/search?q=${encodeURIComponent(debouncedSearchInput)}&limit=20`),
    enabled: debouncedSearchInput.length >= 2 && searchFocused,
    staleTime: 15_000,
  })

  const suggestions = searchSuggestions?.results ?? []

  const { data: categoriesResponse } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => httpClient<{ categories: LocalCategory[] }>("/v1/admin/categories"),
    staleTime: 60_000,
  })

  const mainBrowse = browseResponse?.browse
  const subBrowse = subtagResponse?.browse
  const allEvents = mainBrowse?.events ?? []
  const subtags = mainBrowse?.subtags ?? []
  const localCategories = categoriesResponse?.categories ?? []

  const contextualFilters = useMemo(() => {
    const source = selectedGameTagId && gameBrowse ? gameBrowse.events : selectedSubtag && subBrowse ? subBrowse.events : allEvents
    if (!selectedTag || source.length === 0) return { months: [] as string[], days: [] as string[], countries: [] as Array<{ label: string; slug: string }>, tournaments: [] as string[] }

    const months = new Map<string, number>()
    const days = new Map<string, number>()
    const countries = new Map<string, { label: string; count: number }>()
    const tournaments = new Map<string, number>()

    for (const ev of source) {
      if (ev.endDate) {
        const d = new Date(ev.endDate)
        if (!Number.isNaN(d.getTime())) {
          const m = MONTH_NAMES[d.getMonth()]
          months.set(m, (months.get(m) ?? 0) + 1)
          const dayKey = `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`
          days.set(dayKey, (days.get(dayKey) ?? 0) + 1)
        }
      }
      for (const tag of ev.tags ?? []) {
        if (COUNTRY_SLUGS.has(tag.slug)) {
          const key = tag.slug
          if (!countries.has(key)) countries.set(key, { label: tag.label, count: 0 })
          countries.get(key)!.count++
        }
      }
      const matched = TOURNAMENT_PATTERNS.filter((p) => ev.title.includes(p));
      const best = matched.sort((a, b) => b.length - a.length)[0];
      if (best) tournaments.set(best, (tournaments.get(best) ?? 0) + 1);
    }

    const sortedDays = [...days.entries()].sort((a, b) => {
      const [am, ad] = a[0].split(" ")
      const [bm, bd] = b[0].split(" ")
      return MONTH_NAMES.indexOf(am) * 100 + Number(ad) - (MONTH_NAMES.indexOf(bm) * 100 + Number(bd))
    }).map(([d]) => d)
    const useDays = sortedDays.length >= 2 && months.size <= 2

    return {
      months: useDays ? [] : [...months.entries()].sort((a, b) => MONTH_NAMES.indexOf(a[0]) - MONTH_NAMES.indexOf(b[0])).map(([m]) => m),
      days: useDays ? sortedDays : [],
      countries: [...countries.entries()].sort((a, b) => b[1].count - a[1].count).map(([slug, { label }]) => ({ label, slug })),
      tournaments: [...tournaments.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t),
    }
  }, [allEvents, subBrowse, gameBrowse, selectedTag, selectedSubtag, selectedGameTagId])

  const events = useMemo(() => {
    let filtered = selectedGameTagId && gameBrowse ? gameBrowse.events : selectedSubtag && subBrowse ? subBrowse.events : allEvents
    if (selectedGameTagId && selectedTag === "esports") {
      filtered = filtered.filter((ev) => esportsMode === "games" ? ev.title.includes(" vs ") : !ev.title.includes(" vs "))
    }
    if (selectedMonth) filtered = filtered.filter((ev) => ev.endDate && MONTH_NAMES[new Date(ev.endDate).getMonth()] === selectedMonth)
    if (selectedDay) filtered = filtered.filter((ev) => { const d = new Date(ev.endDate); return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}` === selectedDay })
    if (selectedCountry) {
      const fromMain = filtered.filter((ev) => ev.tags?.some((t) => t.slug === selectedCountry))
      if (countryBrowse && selectedTag) {
        const mainTagSet = new Set([selectedTag, ...(({ elections: ["global elections", "world elections", "politics"], politics: ["geopolitics", "elections", "global elections"] } as Record<string, string[]>)[selectedTag] ?? [])])
        const seen = new Set(fromMain.map((ev) => ev.id))
        const extra = countryBrowse.events.filter((ev) => !seen.has(ev.id) && ev.tags?.some((t) => mainTagSet.has(t.label.toLowerCase()) || mainTagSet.has(t.slug)))
        filtered = [...fromMain, ...extra]
      } else {
        filtered = fromMain
      }
    }
    if (selectedTournament) filtered = filtered.filter((ev) => ev.title.includes(selectedTournament))
    return filtered
  }, [allEvents, subBrowse, gameBrowse, countryBrowse, selectedSubtag, selectedGameTagId, esportsMode, selectedMonth, selectedDay, selectedCountry, selectedTournament])

  const resetFilters = useCallback(() => {
    setSelectedSubtag("")
    setSelectedGameTagId(null)
    setSelectedGameCode("")
    setEsportsMode("games")
    setSelectedMonth("")
    setSelectedDay("")
    setSelectedCountry("")
    setSelectedTournament("")
  }, [])

  const handleSearch = useCallback(() => {
    setSearch(searchInput.trim())
    setSelectedTag("")
    resetFilters()
    setSearchInput("")
  }, [searchInput, resetFilters])

  const handleTagClick = useCallback((tag: string) => {
    setSelectedTag(tag)
    resetFilters()
    setSearch("")
    setSearchInput("")
  }, [resetFilters])

  const openImportDialog = useCallback((ev: PolyEvent) => {
    setImportTarget(ev)
    setSelectedCategoryId("")
    setSelectedMarketIds(new Set(ev.markets.filter((m) => m.active && !m.closed).map((m) => m.id)))
  }, [])

  const toggleMarket = useCallback((marketId: string) => {
    setSelectedMarketIds((prev) => {
      const next = new Set(prev)
      if (next.has(marketId)) next.delete(marketId)
      else next.add(marketId)
      return next
    })
  }, [])

  const handleImportConfirm = async () => {
    if (!confirmTarget || !selectedCategoryId) return
    setImporting(true)
    try {
      const result = await httpClient<{ import: { event: { id: string; title: string }; markets: Array<{ id: string; title: string }> } }>("/v1/admin/polymarket/import", {
        method: "POST",
        body: JSON.stringify({
          polyEventId: confirmTarget.id,
          categoryId: selectedCategoryId,
          selectedMarketIds: [...selectedMarketIds],
        }),
      })
      const imp = (result as Record<string, unknown>).import as { event: { title: string }; markets: unknown[] }
      toast.success(`Importado: ${imp.event.title} com ${imp.markets.length} mercado(s)`)
      setConfirmTarget(null)
      setImportTarget(null)
      queryClient.invalidateQueries({ queryKey: ["admin-events"] })
    } catch (err) {
      toast.error((err as Error)?.message || "Erro ao importar")
    } finally {
      setImporting(false)
    }
  }

  const hasActiveFilters = !!(selectedMonth || selectedDay || selectedCountry || selectedTournament)
  const activeTournaments = selectedGameCode && gameTournaments.length > 0 ? gameTournaments.map((t) => t.name) : contextualFilters.tournaments
  const showFilters = selectedTag && (contextualFilters.days.length > 1 || contextualFilters.months.length > 1 || contextualFilters.countries.length > 1 || activeTournaments.length > 1)

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-104px)]">
      <PageHeader
        title="Importar da Polymarket"
        description="Navegue e importe eventos e mercados da Polymarket"
      />

      <div className="relative max-w-md">
        <div className="relative">
          <SolarIcon icon={SearchIcon} size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar eventos na Polymarket..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { handleSearch(); setSearchFocused(false) } }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            className="pl-10 h-10 rounded-xl bg-white/[0.03] border-white/[0.08] focus:border-emerald-500/50 focus:ring-emerald-500/20"
          />
        </div>
        {searchFocused && suggestions.length > 0 && (
          <div className="absolute z-50 top-full left-0 right-0 mt-1.5 rounded-xl border border-white/[0.1] bg-[#141418] shadow-2xl overflow-hidden backdrop-blur-xl">
            {suggestions.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.06] transition-colors ${i > 0 ? "border-t border-white/[0.04]" : ""}`}
                onMouseDown={(e) => { e.preventDefault(); setSearchInput(s.title); setSearch(s.title); setSelectedTag(""); setSearchFocused(false) }}
              >
                {(s.image || s.icon) ? (
                  <img src={s.image || s.icon} alt="" className="size-9 rounded-lg object-cover shrink-0 ring-1 ring-white/[0.08]" />
                ) : (
                  <div className="size-9 rounded-lg bg-white/[0.06] shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{s.title}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{s.marketsCount} mercados · {fmtVolume(s.volume)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Tabs value={!search ? selectedTag : "__search__"} onValueChange={(v) => handleTagClick(v as string)}>
        <TabsList>
          {POLYMARKET_CATEGORIES.map((cat) => (
            <TabsTrigger key={cat.slug} value={cat.slug}>
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {(showFilters || (selectedTag === "esports" && selectedGameTagId)) && (
        <div className="flex flex-wrap items-center gap-2">
          {selectedTag === "esports" && selectedGameTagId && (
            <Tabs value={esportsMode} onValueChange={(v) => { setEsportsMode(v as "games" | "props"); setSelectedTournament(""); }}>
              <TabsList>
                <TabsTrigger value="games">Games</TabsTrigger>
                <TabsTrigger value="props">Props</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          {contextualFilters.months.length > 1 && (
            <Select value={selectedMonth || "__all__"} onValueChange={(v) => setSelectedMonth(!v || v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-auto gap-2">
                <SolarIcon icon={CalendarIcon} size={16} />
                <SelectValue>{selectedMonth || "Todos os Meses"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Todos os Meses</SelectItem>
                {contextualFilters.months.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {contextualFilters.days.length > 1 && (
            <Select value={selectedDay || "__all__"} onValueChange={(v) => setSelectedDay(!v || v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-auto gap-2">
                <SolarIcon icon={CalendarIcon} size={16} />
                <SelectValue>{selectedDay || "Todos os Dias"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Todos os Dias</SelectItem>
                {contextualFilters.days.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {contextualFilters.countries.length > 1 && (
            <Select value={selectedCountry || "__all__"} onValueChange={(v) => setSelectedCountry(!v || v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-auto">
                <SelectValue>{selectedCountry ? contextualFilters.countries.find((c) => c.slug === selectedCountry)?.label ?? selectedCountry : "Todos os Paises"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Todos os Paises</SelectItem>
                {contextualFilters.countries.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {activeTournaments.length > 1 && (
            <Select value={selectedTournament || "__all__"} onValueChange={(v) => setSelectedTournament(!v || v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-auto">
                <SelectValue>{selectedTournament || "Todos os Torneios"}</SelectValue>
              </SelectTrigger>
              <SelectContent className="min-w-[280px]">
                <SelectItem value="__all__">Todos os Torneios</SelectItem>
                {activeTournaments.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setSelectedMonth(""); setSelectedDay(""); setSelectedCountry(""); setSelectedTournament("") }}>
              Limpar filtros
            </Button>
          )}
        </div>
      )}

      <div className="flex gap-5 flex-1 min-h-0">
        {selectedTag && (selectedTag === "esports" ? games.length > 0 : subtags.length > 0) && (
          <aside className="hidden lg:flex lg:flex-col w-48 shrink-0 rounded-2xl border border-white/[0.08] bg-white/[0.02]">
            <div className="px-3 py-2.5 border-b border-white/[0.06] shrink-0">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {selectedTag === "esports" ? "Games" : "Subcategorias"}
              </p>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              <div className="p-1.5 space-y-0.5">
                {selectedTag === "esports" ? (
                  <>
                    <button type="button" onClick={() => { setSelectedGameTagId(null); setSelectedTournament(""); }}
                      className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-all ${!selectedGameTagId ? "bg-white/[0.08] text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"}`}>
                      <span>Todos</span>
                    </button>
                    {games.map((g) => (
                      <button key={g.code} type="button" onClick={() => { setSelectedGameTagId(g.tagId); setSelectedGameCode(g.code); setSelectedSubtag(""); setSelectedTournament(""); }}
                        className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all ${selectedGameTagId === g.tagId ? "bg-white/[0.08] text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"}`}>
                        <img src={g.image} alt="" className="size-5 rounded object-cover shrink-0" />
                        <span className="truncate">{g.name}</span>
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => { setSelectedSubtag(""); setSelectedTournament(""); }}
                      className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-all ${!selectedSubtag ? "bg-white/[0.08] text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"}`}>
                      <span>Todos</span>
                      <Badge variant="secondary" className="text-[10px] h-5 px-1.5">{allEvents.length}</Badge>
                    </button>
                    {subtags.map((st) => (
                      <button key={st.slug} type="button" onClick={() => { setSelectedSubtag(st.slug); setSelectedTournament(""); }}
                        className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-all ${selectedSubtag === st.slug ? "bg-white/[0.08] text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"}`}>
                        <span className="truncate mr-2">{st.label}</span>
                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5 shrink-0">{st.count}</Badge>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 overflow-y-auto">
          {eventsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <EventCardSkeleton key={i} />)}
            </div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-muted-foreground text-sm">{search || selectedTag ? "Nenhum evento encontrado" : "Selecione uma categoria ou busque um evento"}</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 auto-rows-max">
              {events.map((ev) => (
                <Card key={ev.id}
                  className="p-0 overflow-hidden cursor-pointer transition-colors hover:border-white/[0.15] flex flex-col"
                  onClick={() => setDetailTarget(ev)}>
                  {ev.teams?.length === 2 ? (
                    <div className="relative h-36 overflow-hidden bg-white/[0.03] flex items-center justify-center gap-6">
                      <div className="flex flex-col items-center gap-2">
                        <img src={ev.teams[0].logo} alt={ev.teams[0].name} className="size-14 rounded-lg object-contain bg-white/[0.06] p-1.5" />
                        <span className="text-xs font-semibold" style={{ color: ev.teams[0].color }}>{ev.teams[0].abbreviation.toUpperCase()}</span>
                      </div>
                      <span className="text-xs text-muted-foreground font-medium">vs</span>
                      <div className="flex flex-col items-center gap-2">
                        <img src={ev.teams[1].logo} alt={ev.teams[1].name} className="size-14 rounded-lg object-contain bg-white/[0.06] p-1.5" />
                        <span className="text-xs font-semibold" style={{ color: ev.teams[1].color }}>{ev.teams[1].abbreviation.toUpperCase()}</span>
                      </div>
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between">
                        <div className="flex gap-1">
                          {ev.tags?.slice(0, 2).map((t) => (
                            <Badge key={t.slug} variant="secondary" className="text-[10px] bg-black/50 backdrop-blur-sm">{t.label}</Badge>
                          ))}
                        </div>
                        <span className="text-[10px] text-white/70 font-medium">{fmtVolume(ev.volume)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-36 overflow-hidden bg-white/[0.03]">
                      {ev.image && <img src={ev.image} alt={ev.title} className="h-full w-full object-cover" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141418] via-black/30 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between">
                        <div className="flex gap-1">
                          {ev.tags?.slice(0, 2).map((t) => (
                            <Badge key={t.slug} variant="secondary" className="text-[10px] bg-black/50 backdrop-blur-sm">{t.label}</Badge>
                          ))}
                        </div>
                        <span className="text-[10px] text-white/70 font-medium">{fmtVolume(ev.volume)}</span>
                      </div>
                    </div>
                  )}

                  <div className="px-4 pt-3 pb-4 space-y-3 flex-1 flex flex-col">
                    <h3 className="font-semibold text-sm leading-snug line-clamp-2">{ev.title}</h3>

                    {ev.markets.length > 0 && (
                      <div className="space-y-1">
                        {ev.markets.slice(0, 3).map((m) => (
                          <div key={m.id} className="flex items-center gap-2.5 py-1">
                            {m.image ? (
                              <img src={m.image} alt="" className="size-7 rounded-md object-cover shrink-0 bg-white/[0.04]" />
                            ) : (
                              <div className="size-7 rounded-md bg-white/[0.04] shrink-0" />
                            )}
                            <p className="text-xs text-muted-foreground truncate flex-1 min-w-0">{m.groupItemTitle || m.question}</p>
                            <div className="shrink-0 flex items-center gap-1 text-xs tabular-nums">
                              <span className="text-emerald-400 font-semibold">{fmtPct(m.yesPrice)}</span>
                              <span className="text-white/20">/</span>
                              <span className="text-muted-foreground">{fmtPct(m.noPrice)}</span>
                            </div>
                          </div>
                        ))}
                        {ev.markets.length > 3 && (
                          <p className="text-xs text-muted-foreground text-center pt-0.5">+{ev.markets.length - 3} mercados</p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] mt-auto">
                      <span className="text-xs text-muted-foreground">
                        {ev.marketsCount} mercados · {fmtDate(ev.endDate)}
                      </span>
                      <Button size="sm"
                        onClick={(e) => { e.stopPropagation(); openImportDialog(ev) }}>
                        <SolarIcon icon={ImportIcon} size={14} />
                        Importar
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!importTarget} onOpenChange={(open) => !open && setImportTarget(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar Evento</DialogTitle>
            <DialogDescription>Selecione a categoria e os mercados para importar</DialogDescription>
          </DialogHeader>

          {importTarget && (
            <div className="space-y-5">
              <div className="flex gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                {importTarget.image && (
                  <img src={importTarget.image} alt="" className="size-16 rounded-xl object-cover shrink-0 ring-1 ring-white/[0.08]" />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-sm">{importTarget.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{importTarget.description?.slice(0, 200)}</p>
                  <div className="flex gap-1.5 mt-2">
                    <Badge variant="outline" className="text-[10px]">{fmtVolume(importTarget.volume)} vol.</Badge>
                    <Badge variant="outline" className="text-[10px]">{importTarget.marketsCount} mercados</Badge>
                    <Badge variant="outline" className="text-[10px]">{fmtDate(importTarget.endDate)}</Badge>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Categoria</label>
                <Select value={selectedCategoryId} onValueChange={(v) => setSelectedCategoryId(v ?? "")}>
                  <SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione uma categoria" /></SelectTrigger>
                  <SelectContent>
                    {localCategories.map((cat) => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Mercados ({selectedMarketIds.size}/{importTarget.markets.length})</label>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" className="h-6 text-[10px] rounded-md"
                      onClick={() => setSelectedMarketIds(new Set(importTarget.markets.map((m) => m.id)))}>Todos</Button>
                    <Button size="sm" variant="outline" className="h-6 text-[10px] rounded-md"
                      onClick={() => setSelectedMarketIds(new Set())}>Nenhum</Button>
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.08] overflow-hidden">
                  <ScrollArea className="max-h-64">
                    <div className="p-2 space-y-0.5">
                      {importTarget.markets.map((m) => (
                        <label key={m.id} className="flex items-start gap-3 rounded-lg p-2.5 cursor-pointer transition-colors hover:bg-white/[0.04]">
                          <Checkbox checked={selectedMarketIds.has(m.id)} onCheckedChange={() => toggleMarket(m.id)} className="mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium leading-tight">{m.groupItemTitle || m.question}</p>
                            <div className="mt-1.5"><OddsBar yesPrice={m.yesPrice} noPrice={m.noPrice} /></div>
                            <p className="text-[10px] text-muted-foreground mt-1">{m.yesTitle} / {m.noTitle} · {fmtVolume(m.volume)}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportTarget(null)}>Cancelar</Button>
            <Button disabled={!selectedCategoryId || selectedMarketIds.size === 0}
              className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1"
              onClick={() => { setConfirmTarget(importTarget); setImportTarget(null) }}>
              <SolarIcon icon={ImportIcon} size={14} />
              Importar {selectedMarketIds.size} mercados
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmTarget} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Importacao</AlertDialogTitle>
            <AlertDialogDescription>
              Importar <strong>{confirmTarget?.title}</strong> com {selectedMarketIds.size} mercado(s)?
              As odds serao sincronizadas automaticamente com a Polymarket a cada 30 segundos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={importing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleImportConfirm} disabled={importing} className="bg-emerald-600 hover:bg-emerald-500">
              {importing ? "Importando..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DetailDialog event={detailTarget} onClose={() => setDetailTarget(null)} onImport={(ev) => { openImportDialog(ev); setDetailTarget(null) }} />
    </div>
  )
}

function DetailDialog({ event, onClose, onImport }: { event: PolyEvent | null; onClose: () => void; onImport: (ev: PolyEvent) => void }) {
  const { data: freshResponse, isLoading } = useQuery({
    queryKey: ["polymarket-event-detail", event?.id],
    queryFn: () => httpClient<{ event: PolyEvent }>(`/v1/admin/polymarket/events/${event!.id}`),
    enabled: !!event,
    staleTime: 10_000,
  })

  const detail = (freshResponse as Record<string, unknown>)?.event as PolyEvent | undefined
  const ev = detail || event
  const activeCount = ev?.markets.filter((m) => m.active && !m.closed).length ?? 0

  return (
    <Dialog open={!!event} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl w-[95vw] p-0 overflow-hidden">
        {ev && (
          <div className="flex flex-col max-h-[85vh] overflow-hidden">
            {ev.teams?.length === 2 ? (
              <div className="relative h-32 overflow-hidden bg-white/[0.03] flex items-center justify-center gap-8">
                <div className="flex flex-col items-center gap-2">
                  <img src={ev.teams[0].logo} alt={ev.teams[0].name} className="size-16 rounded-lg object-contain bg-white/[0.06] p-1.5" />
                  <span className="text-sm font-bold" style={{ color: ev.teams[0].color }}>{ev.teams[0].name}</span>
                </div>
                <span className="text-sm text-muted-foreground font-medium">vs</span>
                <div className="flex flex-col items-center gap-2">
                  <img src={ev.teams[1].logo} alt={ev.teams[1].name} className="size-16 rounded-lg object-contain bg-white/[0.06] p-1.5" />
                  <span className="text-sm font-bold" style={{ color: ev.teams[1].color }}>{ev.teams[1].name}</span>
                </div>
              </div>
            ) : (
              <div className="relative h-32 overflow-hidden bg-white/[0.03]">
                {ev.image ? (
                  <img src={ev.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-white/[0.03]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141418] via-[#141418]/60 to-transparent" />
              </div>
            )}
            <div className="px-5 pt-2">
              <DialogHeader className="space-y-0">
                <DialogTitle className="text-base leading-tight">{ev.title}</DialogTitle>
              </DialogHeader>
            </div>

            <div className="px-5 pt-3 pb-2 flex flex-wrap items-center gap-1.5">
              {ev.tags?.slice(0, 5).map((t) => <Badge key={t.slug} variant="outline" className="text-[10px]">{t.label}</Badge>)}
              <Badge variant="secondary" className="text-[10px]">{fmtVolume(ev.volume)} vol.</Badge>
              {ev.endDate && <Badge variant="secondary" className="text-[10px]">{fmtDate(ev.endDate)}</Badge>}
            </div>

            {ev.description && (
              <p className="px-5 text-xs text-muted-foreground line-clamp-2 mb-1">{ev.description.slice(0, 300)}</p>
            )}

            <Separator className="mx-5 mt-2 opacity-50" />

            <div className="px-5 pt-2 pb-1">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Mercados ({ev.markets.length})</h4>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              <div className="px-3 pb-3 space-y-0.5">
                {isLoading && !detail ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                      <Skeleton className="size-10 rounded-lg" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-2.5 w-1/2" />
                      </div>
                      <Skeleton className="h-3.5 w-20" />
                    </div>
                  ))
                ) : (
                  ev.markets.map((m) => <MarketRow key={m.id} m={m} />)
                )}
              </div>
            </div>

            <div className="shrink-0 p-4 pt-3 border-t border-white/[0.08] flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>Fechar</Button>
              <Button size="sm" className="whitespace-nowrap" onClick={() => onImport(ev)}>
                <SolarIcon icon={ImportIcon} size={14} />
                Importar ({activeCount})
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
