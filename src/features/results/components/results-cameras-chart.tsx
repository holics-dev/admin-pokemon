import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

interface CameraRow {
  camera: string
  stakedCents: number
  payoutCents: number
  profitCents: number
  nTrades: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(cents / 100)
}

export function ResultsCamerasChart({ data }: { data?: CameraRow[] }) {
  const rows = data ?? []
  const chart = rows.map((r) => ({
    camera: r.camera,
    Lucro: r.profitCents,
    Pago: r.payoutCents,
  }))
  return (
    <Card>
      <CardHeader>
        <CardTitle>Receita por Camera</CardTitle>
        <CardDescription>
          Quanto cada mercado gerou de lucro liquido pra casa (apostado - pago).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chart} layout="vertical" margin={{ left: 80 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              type="number"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => fmtBRL(v)}
              className="text-muted-foreground"
            />
            <YAxis
              type="category"
              dataKey="camera"
              tick={{ fontSize: 11 }}
              width={180}
              className="text-muted-foreground"
            />
            <Tooltip
              formatter={(value: unknown, name: unknown) => [fmtBRL(Number(value ?? 0)), String(name)]}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
              }}
            />
            <Bar dataKey="Lucro" fill="#10b981" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
