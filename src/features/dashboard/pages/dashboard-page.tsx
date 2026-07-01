import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { httpClient } from "@/lib/http-client"
import { StatsCards } from "../components/stats-cards"
import { UserGrowthChart } from "../components/user-growth-chart"
import { RevenueChart } from "../components/revenue-chart"
import { OverviewCards } from "../components/overview-cards"
import { TopBalancesTable } from "../components/top-balances-table"
import { FlaggedUsersTable } from "../components/flagged-users-table"
import { BusinessMetricsCard } from "../components/business-metrics-card"
import { WinRateByMarketCard } from "../components/win-rate-by-market"
import { RecentActivityCard } from "../components/recent-activity"
import { CampaignMetricsCard } from "../components/campaign-metrics"
import { LiveTrafficCard } from "../components/live-traffic-card"
import { LivePedestriansCard } from "../components/live-pedestrians-card"
import { LiveCryptoCard } from "../components/live-crypto-card"
import { OverviewExtended, UsersExtended, MarketsExtended, FinancialExtended } from "../components/extended-metrics"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DateRangeFilter } from "@/components/date-range-filter"

function getDateRangeFromStrings(from: string, to: string) {
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const fromDate = from ? new Date(from + "T00:00:00") : todayStart
  const toBase = to ? new Date(to + "T00:00:00") : todayStart
  const toDate = new Date(toBase.getTime() + 86400000)
  return { start: fromDate, end: toDate }
}

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function DashboardPage() {
  const initial = todayStr()
  const [dateFrom, setDateFrom] = useState(initial)
  const [dateTo, setDateTo] = useState(initial)
  const range = getDateRangeFromStrings(dateFrom, dateTo)

  const { data: response, isLoading } = useQuery({
    queryKey: ["dashboard-metrics", range.start.toISOString(), range.end.toISOString()],
    queryFn: () =>
      httpClient(`/v1/admin/dashboard/metrics?startDate=${range.start.toISOString()}&endDate=${range.end.toISOString()}`),
  })

  const metrics = (response as Record<string, unknown>)?.metrics as Record<string, unknown> | undefined

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Painel de Marketing</h1>
          <p className="text-muted-foreground text-sm">Visao geral do desempenho da plataforma</p>
        </div>
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
          className="w-[220px]"
        />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Visao Geral</TabsTrigger>
          <TabsTrigger value="users">Usuarios</TabsTrigger>
          <TabsTrigger value="markets">Mercados</TabsTrigger>
          <TabsTrigger value="financial">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-5">
          {isLoading ? (
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-[100px] animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : (
            <StatsCards metrics={metrics} mode="overview" />
          )}

          <OverviewExtended data={metrics?.extended as Record<string, unknown>} />

          <BusinessMetricsCard data={metrics?.businessMetrics as Record<string, unknown>} housePnl={metrics?.housePnl as Record<string, unknown>} />
        </TabsContent>

        <TabsContent value="users" className="mt-4 space-y-5">
          <UsersExtended data={metrics?.extended as Record<string, unknown>} />

          <div className="grid gap-5 lg:grid-cols-2">
            <TopBalancesTable data={metrics?.topBalances as Array<Record<string, unknown>>} />
            <FlaggedUsersTable data={metrics?.flaggedUsers as Array<Record<string, unknown>>} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <UserGrowthChart metrics={metrics} />
            <CampaignMetricsCard data={metrics?.campaignMetrics as Array<Record<string, unknown>>} />
          </div>
        </TabsContent>

        <TabsContent value="markets" className="mt-4 space-y-5">
          <MarketsExtended data={metrics?.extended as Record<string, unknown>} />

          <WinRateByMarketCard data={metrics?.winRateByMarket as Array<Record<string, unknown>>} />

          <div className="grid gap-5 lg:grid-cols-2">
            <RecentActivityCard data={metrics?.recentActivity as Array<Record<string, unknown>>} />
            <OverviewCards metrics={metrics} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <LiveTrafficCard />
            <LivePedestriansCard />
            <LiveCryptoCard />
          </div>
        </TabsContent>

        <TabsContent value="financial" className="mt-4 space-y-5">
          {!isLoading && <StatsCards metrics={metrics} mode="financial" />}

          <FinancialExtended data={metrics?.extended as Record<string, unknown>} />

          <RevenueChart data={metrics?.revenueChart as Array<Record<string, unknown>>} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
