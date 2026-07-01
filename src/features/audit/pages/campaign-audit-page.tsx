import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { DateRangeFilter } from "@/components/date-range-filter"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useGetAuditCampaigns, useGetAuditCampaignStats } from "@/api/generated/endpoints/audit/audit"
import type { CampaignAuditItem } from "@/api/generated/models"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
}

function fmtPercent(numerator: number | undefined, denominator: number | undefined) {
  if (!denominator) return "0%"
  return `${((numerator ?? 0) / denominator * 100).toFixed(1)}%`
}

function fmtDate(d: string | undefined | null) {
  return d ? format(new Date(d), "dd/MM/yyyy HH:mm") : "-"
}

function StatBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="mt-1 text-xl font-bold"><Sensitive>{value}</Sensitive></div>
        {sub && <div className="mt-0.5 text-xs text-muted-foreground"><Sensitive>{sub}</Sensitive></div>}
      </CardContent>
    </Card>
  )
}

export function CampaignAuditPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [source, setSource] = useState<string>("all")
  const [ftdFilter, setFtdFilter] = useState<string>("all")
  const [btag, setBtag] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const navigate = useNavigate()

  const { data: response, isLoading } = useGetAuditCampaigns({
    page: String(page),
    limit: String(limit),
    source: source === "all" ? undefined : source,
    btag: btag || undefined,
    hasDeposit: ftdFilter === "all" ? undefined : ftdFilter as "true",
    startDate: dateFrom || undefined,
    endDate: dateTo ? `${dateTo}T23:59:59` : undefined,
  })

  const { data: statsResponse } = useGetAuditCampaignStats()
  const stats = statsResponse?.data?.stats

  const campaigns = response?.data?.campaigns ?? []
  const meta = response?.data?.meta

  const columns: Column<CampaignAuditItem>[] = [
    {
      key: "user",
      header: "Usuario",
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:opacity-80"
          onClick={() => navigate(`/audit/users/${row.id}`)}
        >
          <div className="font-medium">
            <Sensitive>{[row.firstName, row.lastName].filter(Boolean).join(" ") || "-"}</Sensitive>
          </div>
          <div className="text-xs text-muted-foreground"><Sensitive type="email">{row.email}</Sensitive></div>
        </button>
      ),
      className: "min-w-[180px]",
    },
    {
      key: "utmSource",
      header: "Fonte",
      cell: (row) =>
        row.utmSource ? (
          <Badge variant="secondary">{row.utmSource}</Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: "utmMedium",
      header: "Midia",
      cell: (row) =>
        row.utmMedium ? (
          <Badge variant="outline">{row.utmMedium}</Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: "btag",
      header: "btag",
      cell: (row) =>
        row.btag ? (
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs"><Sensitive>{row.btag}</Sensitive></code>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: "hasFTD",
      header: "FTD",
      cell: (row) =>
        row.hasFTD ? (
          <Badge className="bg-emerald-500/10 text-emerald-600">Sim</Badge>
        ) : (
          <Badge variant="destructive">Nao</Badge>
        ),
    },
    {
      key: "depositCount",
      header: "Depositos",
      cell: (row) => fmtNumber(row.depositCount),
    },
    {
      key: "totalDepositedAmount",
      header: "Depositado",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.totalDepositedAmount)}</Sensitive></span>,
    },
    {
      key: "balance",
      header: "Saldo",
      cell: (row) => <Sensitive type="money">{fmtCurrency(row.balance)}</Sensitive>,
    },
    {
      key: "tradeCount",
      header: "Operacoes",
      cell: (row) => fmtNumber(row.tradeCount),
    },
    {
      key: "createdAt",
      header: "Cadastrado em",
      cell: (row) => <span className="whitespace-nowrap text-xs">{fmtDate(row.createdAt)}</span>,
    },
    {
      key: "lastLoginDate",
      header: "Ultimo Login",
      cell: (row) => <span className="whitespace-nowrap text-xs">{fmtDate(row.lastLoginDate)}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria de Campanhas"
        description="Acompanhe fontes de aquisicao, parametros UTM e desempenho de campanhas"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox label="Total Rastreados" value={fmtNumber(stats?.totalTracked)} />
        <StatBox label="Usuarios Facebook" value={fmtNumber(stats?.facebookUsers)} />
        <StatBox label="Usuarios Pagos" value={fmtNumber(stats?.paidUsers)} />
        <StatBox
          label="Usuarios FTD"
          value={fmtNumber(stats?.usersWithFTD)}
          sub={`${fmtCurrency(stats?.totalFTDAmount)} total`}
        />
        <StatBox
          label="Conversao FTD"
          value={fmtPercent(stats?.usersWithFTD, stats?.totalTracked)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox label="Total FTD Valor" value={<Sensitive type="money">{fmtCurrency(stats?.totalFTDAmount)}</Sensitive>} />
        <StatBox label="Ativos Hoje" value={fmtNumber(stats?.activeToday)} />
        <StatBox label="Ativos Semana" value={fmtNumber(stats?.activeWeek)} />
        <StatBox label="Ativos Mes" value={fmtNumber(stats?.activeMonth)} />
        <StatBox label="Campanhas Unicas" value={fmtNumber(stats?.uniqueCampaigns)} />
      </div>

      <DataTable
        columns={columns}
        data={campaigns}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar campanhas..."
        onPageChange={setPage}
        onLimitChange={setLimit}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeFilter
              from={dateFrom}
              to={dateTo}
              onFromChange={(v) => { setDateFrom(v); setPage(1) }}
              onToChange={(v) => { setDateTo(v); setPage(1) }}
            />
            <Select value={source} onValueChange={(v) => { if (v) { setSource(v); setPage(1) } }}>
              <SelectTrigger className="w-auto">
                <SelectValue>{{ all: "Todas as Fontes", facebook: "Facebook", google: "Google", organic: "Organic" }[source] ?? source}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Fontes</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="google">Google</SelectItem>
                <SelectItem value="organic">Organic</SelectItem>
              </SelectContent>
            </Select>

            <Select value={ftdFilter} onValueChange={(v) => { if (v) { setFtdFilter(v); setPage(1) } }}>
              <SelectTrigger className="w-auto">
                <SelectValue>{{ all: "Todos FTD", true: "Sim", false: "Nao" }[ftdFilter] ?? ftdFilter}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos FTD</SelectItem>
                <SelectItem value="true">Sim</SelectItem>
                <SelectItem value="false">Nao</SelectItem>
              </SelectContent>
            </Select>

            <Input
              placeholder="Filtrar por btag..."
              value={btag}
              onChange={(e) => { setBtag(e.target.value); setPage(1) }}
              className="w-[160px]"
            />
          </div>
        }
      />
    </div>
  )
}
