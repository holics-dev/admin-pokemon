import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { httpClient } from "@/lib/http-client"
import { DateRangeFilter } from "@/components/date-range-filter"
import {
  ResultsHeadlineCards,
  ResultsAcquisitionCards,
  ResultsEngagementCards,
  ResultsPerformanceCards,
} from "../components/results-summary-cards"
import {
  ResultsGrowthCards,
  ResultsLiquidityCards,
  ResultsEconomicsCards,
} from "../components/results-extra-cards"
import { ResultsReconciliationCard } from "../components/results-reconciliation"
import { ResultsUtmTable } from "../components/results-utm-table"
import { ResultsBetBucketsTable } from "../components/results-bet-buckets"
import {
  ResultsRetentionCard,
  ResultsOperationsCard,
} from "../components/results-retention-card"
import {
  ResultsDailyNetChart,
  ResultsDailyFlowChart,
} from "../components/results-daily-chart"
import { ResultsCamerasChart } from "../components/results-cameras-chart"

function pad(n: number) {
  return String(n).padStart(2, "0")
}

function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function today() {
  return isoDate(new Date())
}

function getRange(from: string, to: string) {
  const start = new Date(from + "T00:00:00")
  const endBase = new Date(to + "T00:00:00")
  const end = new Date(endBase.getTime() + 86400000)
  return { start, end }
}

export function ResultsPage() {
  const initial = today()
  const [dateFrom, setDateFrom] = useState(initial)
  const [dateTo, setDateTo] = useState(initial)
  const { start, end } = getRange(dateFrom, dateTo)
  const qs = `?startDate=${start.toISOString()}&endDate=${end.toISOString()}`

  const summary = useQuery({
    queryKey: ["results-summary", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ summary: Record<string, unknown> }>(`/v1/admin/dashboard/results/summary${qs}`),
  })

  const daily = useQuery({
    queryKey: ["results-daily", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ daily: Array<Record<string, unknown>> }>(`/v1/admin/dashboard/results/daily${qs}`),
  })

  const cameras = useQuery({
    queryKey: ["results-cameras", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ cameras: Array<Record<string, unknown>> }>(`/v1/admin/dashboard/results/cameras${qs}`),
  })

  const utm = useQuery({
    queryKey: ["results-utm", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ utm: Array<Record<string, unknown>> }>(`/v1/admin/dashboard/results/utm${qs}`),
  })

  const betBuckets = useQuery({
    queryKey: ["results-bet-buckets", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ betBuckets: Array<Record<string, unknown>> }>(`/v1/admin/dashboard/results/bet-buckets${qs}`),
  })

  const retention = useQuery({
    queryKey: ["results-retention", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ retention: Record<string, unknown> }>(`/v1/admin/dashboard/results/retention${qs}`),
  })

  const operations = useQuery({
    queryKey: ["results-operations", start.toISOString(), end.toISOString()],
    queryFn: () =>
      httpClient<{ operations: Record<string, unknown> }>(`/v1/admin/dashboard/results/operations${qs}`),
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resultados</h1>
          <p className="text-muted-foreground text-sm">
            Visao financeira consolidada do periodo
          </p>
        </div>
        <DateRangeFilter
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
          className="w-[220px]"
        />
      </div>

      <ResultsHeadlineCards data={summary.data?.summary as never} />
      <ResultsReconciliationCard data={summary.data?.summary as never} />
      <ResultsGrowthCards data={summary.data?.summary as never} />
      <ResultsLiquidityCards data={summary.data?.summary as never} />
      <ResultsAcquisitionCards data={summary.data?.summary as never} />
      <ResultsEngagementCards data={summary.data?.summary as never} />
      <ResultsPerformanceCards data={summary.data?.summary as never} />
      <ResultsEconomicsCards data={summary.data?.summary as never} />

      <ResultsRetentionCard data={retention.data?.retention as never} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ResultsUtmTable data={utm.data?.utm as never} />
        <ResultsBetBucketsTable data={betBuckets.data?.betBuckets as never} />
      </div>

      <ResultsOperationsCard data={operations.data?.operations as never} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ResultsDailyNetChart data={daily.data?.daily as never} />
        <ResultsDailyFlowChart data={daily.data?.daily as never} />
      </div>

      <ResultsCamerasChart data={cameras.data?.cameras as never} />

      {(summary.isLoading || daily.isLoading || cameras.isLoading) && (
        <p className="text-center text-sm text-muted-foreground">Carregando...</p>
      )}
    </div>
  )
}
