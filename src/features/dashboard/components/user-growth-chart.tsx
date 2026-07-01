import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const chartConfig = {
  count: {
    label: "Novos Usuarios",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

export function UserGrowthChart({ metrics }: { metrics?: Record<string, unknown> }) {
  const data = (metrics?.userGrowthLast30Days as Array<{ date: string; count: number }>) ?? []

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Crescimento de Usuarios</CardTitle>
          <CardDescription>Novos registros - ultimos 30 dias</CardDescription>
        </CardHeader>
        <CardContent className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
          Sem dados disponiveis
        </CardContent>
      </Card>
    )
  }

  const chartData = data.map((item) => ({
    date: item.date?.slice(5) ?? "",
    count: item.count ?? 0,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crescimento de Usuarios</CardTitle>
        <CardDescription>Novos registros - ultimos 30 dias</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart data={chartData} margin={{ left: 0, right: 12 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
            <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
