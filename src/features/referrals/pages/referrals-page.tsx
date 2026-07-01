import { format } from "date-fns"
import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Sensitive } from "@/components/sensitive"
import { type Column, DataTable } from "@/components/data-table"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { httpClient } from "@/lib/http-client"

interface Referral {
  id: string
  referrerEmail: string
  referredEmail: string
  status: string
  bonusAmount: number
  referredDepositAmount: number
  createdAt: string
}

interface ReferralStats {
  totalReferrals: number
  bonusPaidCount: number
  awaitingDepositCount: number
  totalBonusPaid: number
  totalDepositedByReferred: number
}

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((n ?? 0) / 100)
}

function fmtNumber(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR").format(n ?? 0)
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

export function ReferralsPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<string>("all")

  const { data: response, isLoading } = useQuery({
    queryKey: ["admin-referrals", page, limit, search, status],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("page", String(page))
      params.set("limit", String(limit))
      if (search) params.set("search", search)
      if (status !== "all") params.set("status", status)
      return httpClient(`/v1/admin/referrals?${params.toString()}`)
    },
  })

  const { data: statsResponse } = useQuery({
    queryKey: ["admin-referral-stats"],
    queryFn: () => httpClient("/v1/admin/referrals/stats"),
  })

  const stats = (statsResponse as Record<string, unknown>)?.stats as ReferralStats | undefined
  const referralsData = (response as Record<string, unknown>)?.referrals as Referral[] | undefined
  const meta = (response as Record<string, unknown>)?.meta as Record<string, number> | undefined
  const referrals = referralsData ?? []

  const columns: Column<Referral>[] = [
    {
      key: "referrerEmail",
      header: "Quem Indicou",
      cell: (row) => <span className="font-medium"><Sensitive type="email">{row.referrerEmail}</Sensitive></span>,
    },
    {
      key: "referredEmail",
      header: "Indicado",
      cell: (row) => <span className="font-medium"><Sensitive type="email">{row.referredEmail}</Sensitive></span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "bonusAmount",
      header: "Bonus (R$)",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.bonusAmount)}</Sensitive></span>,
    },
    {
      key: "referredDepositAmount",
      header: "Deposito Indicado (R$)",
      cell: (row) => <span className="font-medium"><Sensitive type="money">{fmtCurrency(row.referredDepositAmount)}</Sensitive></span>,
    },
    {
      key: "createdAt",
      header: "Data",
      cell: (row) => (row.createdAt ? format(new Date(row.createdAt), "dd/MM/yyyy HH:mm") : "-"),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Indicacoes" description="Gerenciar indicacoes e bonus de referral" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatBox label="Total Indicacoes" value={fmtNumber(stats?.totalReferrals)} />
        <StatBox label="Bonus Pagos" value={fmtNumber(stats?.bonusPaidCount)} />
        <StatBox label="Aguardando Deposito" value={fmtNumber(stats?.awaitingDepositCount)} />
        <StatBox label="Total Bonus Pago (R$)" value={<Sensitive type="money">{fmtCurrency(stats?.totalBonusPaid)}</Sensitive>} />
        <StatBox label="Total Depositado por Indicados (R$)" value={<Sensitive type="money">{fmtCurrency(stats?.totalDepositedByReferred)}</Sensitive>} />
      </div>

      <DataTable
        columns={columns}
        data={referrals}
        total={meta?.total ?? 0}
        page={meta?.page ?? page}
        limit={meta?.perPage ?? limit}
        isLoading={isLoading}
        searchPlaceholder="Buscar por email..."
        onPageChange={setPage}
        onLimitChange={setLimit}
        onSearch={setSearch}
        actions={
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="w-auto">
              <SelectValue placeholder="Status">
                {{ all: "Todos", registered: "Registrado", bonus_paid: "Bonus Pago" }[status] ?? status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="registered">Registrado</SelectItem>
              <SelectItem value="bonus_paid">Bonus Pago</SelectItem>
            </SelectContent>
          </Select>
        }
      />
    </div>
  )
}
