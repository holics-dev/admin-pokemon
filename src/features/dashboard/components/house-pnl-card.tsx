import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function fmtCurrency(n: number | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format((n ?? 0) / 100)
}

export function HousePnlCard({ data }: { data?: Record<string, unknown> }) {
  if (!data) return null

  const profit = (data.profit as number) ?? 0
  const margin = (data.marginPercent as number) ?? 0
  const totalBets = (data.totalBets as number) ?? 0
  const wagered = (data.wagered as number) ?? 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">P&L da Casa (Periodo)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Lucro</p>
            <p className={`text-2xl font-bold ${profit >= 0 ? "text-green-600" : "text-red-600"}`}>
              <Sensitive type="money">{fmtCurrency(profit)}</Sensitive>
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Margem</p>
            <p className={`text-2xl font-bold ${margin >= 0 ? "text-green-600" : "text-red-600"}`}>
              {margin?.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Apostas</p>
            <p className="text-lg font-semibold">{totalBets}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Volume Apostado</p>
            <p className="text-lg font-semibold"><Sensitive type="money">{fmtCurrency(wagered)}</Sensitive></p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
