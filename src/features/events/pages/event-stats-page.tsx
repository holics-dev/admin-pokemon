import { type ReactNode, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { httpClient } from "@/lib/http-client"
import { PageHeader } from "@/components/page-header"
import { EventEntriesToggleButton } from "@/features/events/components/event-entries-toggle-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

function brl(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((cents || 0) / 100)
}
function num(n: number) {
  return new Intl.NumberFormat("pt-BR").format(n || 0)
}

interface MarketStat {
  marketId: string
  title: string
  result: string | null
  isActive: boolean
  yesVolume: number
  noVolume: number
  totalVolume: number
  yesBettors: number
  noBettors: number
  houseNetIfYes: number
  houseNetIfNo: number
}
interface Bettor {
  userId: string
  marketId: string
  name: string
  email: string | null
  side: string
  value: number
  profit: number
  settled: boolean
}
interface StatsResp {
  stats: { eventId: string; title: string; markets: MarketStat[] }
}
interface BettorsResp {
  bettors: Bettor[]
  meta: { total: number; page: number; perPage: number; pages: number }
}

const moneyClass = (n: number) => (n >= 0 ? "text-emerald-500" : "text-red-500")

function resultBadge(result: string | null): ReactNode {
  if (result === "yes") return <Badge variant="default">Sim venceu</Badge>
  if (result === "no") return <Badge variant="secondary">Não venceu</Badge>
  if (result === "void") return <Badge variant="secondary">Anulado</Badge>
  return <span className="text-xs text-muted-foreground">Em aberto</span>
}

function StatBox({
  label,
  value,
  sub,
  valueClassName,
}: {
  label: string
  value: ReactNode
  sub?: string
  valueClassName?: string
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className={`mt-1 text-xl font-bold tabular-nums ${valueClassName ?? ""}`}>{value}</div>
        {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  )
}

export function EventStatsPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")

  const { data: statsRes } = useQuery({
    queryKey: ["event-stats", eventId],
    queryFn: () => httpClient<StatsResp>(`/v1/admin/events/${eventId}/resolution-stats`),
    enabled: !!eventId,
  })
  const { data: bettorsRes, isLoading } = useQuery({
    queryKey: ["event-bettors", eventId, page, limit, search],
    queryFn: () =>
      httpClient<BettorsResp>(
        `/v1/admin/events/${eventId}/bettors?page=${page}&perPage=${limit}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
      ),
    enabled: !!eventId,
  })
  const { data: eventDetailRes } = useQuery({
    queryKey: ["admin-event-detail", eventId],
    queryFn: () => httpClient<{ event: { entriesDisabledAt?: string | null } }>(`/v1/admin/events/${eventId}`),
    enabled: !!eventId,
  })
  const entriesDisabled =
    (eventDetailRes as { event?: { entriesDisabledAt?: string | null } } | undefined)?.event?.entriesDisabledAt != null

  const ms = statsRes?.stats.markets ?? []
  const isMulti = ms.length > 1

  const marketTitle = useMemo(() => {
    const m = new Map<string, string>()
    for (const x of ms) m.set(x.marketId, x.title)
    return m
  }, [ms])
  const marketsByVolume = useMemo(() => [...ms].sort((a, b) => b.totalVolume - a.totalVolume), [ms])

  const sum = (f: (m: MarketStat) => number) => ms.reduce((a, m) => a + f(m), 0)
  const totalVolume = sum((m) => m.totalVolume)
  const yesVolume = sum((m) => m.yesVolume)
  const noVolume = sum((m) => m.noVolume)
  const yesBettors = sum((m) => m.yesBettors)
  const noBettors = sum((m) => m.noBettors)
  const houseNetIfYes = sum((m) => m.houseNetIfYes)
  const houseNetIfNo = sum((m) => m.houseNetIfNo)
  const resolved = ms.length > 0 && ms.every((m) => m.result === "yes" || m.result === "no" || m.result === "void")
  const realizedNet = ms.reduce(
    (a, m) => (m.result === "yes" ? a + m.houseNetIfYes : m.result === "no" ? a + m.houseNetIfNo : a),
    0,
  )

  const bettors = bettorsRes?.bettors ?? []
  const total = bettorsRes?.meta.total ?? 0

  const columns: Column<Bettor>[] = [
    ...(isMulti
      ? [
          {
            key: "market",
            header: "Mercado",
            cell: (r: Bettor) => <span className="font-medium">{marketTitle.get(r.marketId) ?? "—"}</span>,
          } as Column<Bettor>,
        ]
      : []),
    {
      key: "user",
      header: "Usuário",
      cell: (r) => (
        <div>
          <div className="font-medium">
            <Sensitive>{r.name}</Sensitive>
          </div>
          <div className="text-xs text-muted-foreground">
            <Sensitive type="email">{r.email ?? "-"}</Sensitive>
          </div>
        </div>
      ),
    },
    {
      key: "side",
      header: "Lado",
      cell: (r) => (
        <Badge variant={r.side === "yes" ? "default" : "destructive"}>{r.side === "yes" ? "Sim" : "Não"}</Badge>
      ),
    },
    { key: "value", header: "Valor", className: "tabular-nums", cell: (r) => brl(r.value) },
    {
      key: "profit",
      header: resolved ? "Lucro" : "Lucro se ganhar",
      className: "tabular-nums",
      cell: (r) => (
        <span className={moneyClass(r.profit)}>
          {r.profit >= 0 ? "+" : ""}
          {brl(r.profit)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <PageHeader title={statsRes?.stats.title ?? "Estatísticas do mercado"} />
        <div className="flex items-center gap-2">
          {eventId && !resolved && (
            <EventEntriesToggleButton
              eventId={eventId}
              title={statsRes?.stats.title ?? "este evento"}
              entriesDisabled={entriesDisabled}
            />
          )}
          <Button variant="outline" onClick={() => navigate("/events")}>
            Voltar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {resolved && (
          <StatBox
            label="Resultado da casa (realizado)"
            value={brl(realizedNet)}
            valueClassName={moneyClass(realizedNet)}
            sub={realizedNet >= 0 ? "lucro" : "prejuízo"}
          />
        )}
        {!resolved && !isMulti && (
          <>
            <StatBox
              label="Casa se SIM ganhar"
              value={brl(houseNetIfYes)}
              valueClassName={moneyClass(houseNetIfYes)}
              sub={houseNetIfYes >= 0 ? "lucro" : "prejuízo"}
            />
            <StatBox
              label="Casa se NÃO ganhar"
              value={brl(houseNetIfNo)}
              valueClassName={moneyClass(houseNetIfNo)}
              sub={houseNetIfNo >= 0 ? "lucro" : "prejuízo"}
            />
          </>
        )}
        <StatBox label="Volume total" value={brl(totalVolume)} />
        {isMulti ? (
          <>
            <StatBox label="Mercados" value={num(ms.length)} />
            <StatBox label="Entradas" value={num(total)} />
          </>
        ) : (
          <>
            <StatBox label="Entradas Sim" value={num(yesBettors)} sub={brl(yesVolume)} />
            <StatBox label="Entradas Não" value={num(noBettors)} sub={brl(noVolume)} />
          </>
        )}
      </div>

      {isMulti && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Mercados ({num(ms.length)})
          </h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mercado</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead className="text-right">Entradas Sim</TableHead>
                  <TableHead className="text-right">Entradas Não</TableHead>
                  <TableHead className="text-right">Casa se Sim</TableHead>
                  <TableHead className="text-right">Casa se Não</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {marketsByVolume.map((m) => (
                  <TableRow key={m.marketId}>
                    <TableCell className="font-medium">{m.title}</TableCell>
                    <TableCell>{resultBadge(m.result)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <div>{num(m.yesBettors)}</div>
                      <div className="text-xs text-muted-foreground">{brl(m.yesVolume)}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <div>{num(m.noBettors)}</div>
                      <div className="text-xs text-muted-foreground">{brl(m.noVolume)}</div>
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${moneyClass(m.houseNetIfYes)}`}>
                      {brl(m.houseNetIfYes)}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${moneyClass(m.houseNetIfNo)}`}>
                      {brl(m.houseNetIfNo)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Entradas ({num(total)})</h3>
        <DataTable
          columns={columns}
          data={bettors}
          total={total}
          page={page}
          limit={limit}
          isLoading={isLoading}
          searchPlaceholder="Buscar usuário..."
          onSearch={(v) => {
            setSearch(v)
            setPage(1)
          }}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l)
            setPage(1)
          }}
        />
      </div>
    </div>
  )
}
