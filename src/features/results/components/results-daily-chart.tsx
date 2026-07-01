import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

interface DailyPoint {
  date: string
  depositsCents: number
  withdrawalsCents: number
  netCents: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(cents / 100)
}

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
}

export function ResultsDailyNetChart({ data }: { data?: DailyPoint[] }) {
  const chartData = (data ?? []).map((d) => ({
    date: d.date.slice(5),
    net: d.netCents,
  }))
  return (
    <Card>
      <CardHeader>
        <CardTitle>Resultado Diario</CardTitle>
        <CardDescription>
          Depositos menos saques por dia (caixa liquido). Acima da linha = entrou mais do que saiu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => fmtBRL(v)} className="text-muted-foreground" />
            <Tooltip
              formatter={(value: unknown) => [fmtBRL(Number(value ?? 0)), "Resultado"]}
              labelFormatter={(label) => `Dia: ${label}`}
              contentStyle={TOOLTIP_STYLE}
            />
            <Area type="monotone" dataKey="net" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function ResultsDailyFlowChart({ data }: { data?: DailyPoint[] }) {
  const chartData = (data ?? []).map((d) => ({
    date: d.date.slice(5),
    Depositos: d.depositsCents,
    Saques: d.withdrawalsCents,
  }))
  return (
    <Card>
      <CardHeader>
        <CardTitle>Entradas vs Saidas</CardTitle>
        <CardDescription>Depositos (verde) e saques pagos (vermelho) por dia.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => fmtBRL(v)} className="text-muted-foreground" />
            <Tooltip
              formatter={(value: unknown, name: unknown) => [fmtBRL(Number(value ?? 0)), String(name)]}
              labelFormatter={(label) => `Dia: ${label}`}
              contentStyle={TOOLTIP_STYLE}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Depositos" fill="#10b981" />
            <Bar dataKey="Saques" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
