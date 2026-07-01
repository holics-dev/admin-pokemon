import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(n / 100)
}

export function RevenueChart({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) return null

  const chartData = data.map((d) => ({
    date: (d.date as string)?.slice(5),
    revenue: (d.revenue as number) ?? 0,
    fees: (d.fees as number) ?? 0,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Receita</CardTitle>
        <CardDescription>Receita e taxas - ultimos 30 dias</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => fmtCurrency(v)} className="text-muted-foreground" />
            <Tooltip
              formatter={(value: unknown, name: unknown) => [fmtCurrency(Number(value ?? 0)), String(name) === "revenue" ? "Receita" : "Taxas"]}
              labelFormatter={(label) => `Data: ${label}`}
              contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
            />
            <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
            <Area type="monotone" dataKey="fees" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.25} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
