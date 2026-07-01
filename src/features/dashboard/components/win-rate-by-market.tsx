import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

export function WinRateByMarketCard({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Win Rate por Mercado (Periodo)</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Apostas</TableHead>
              <TableHead className="text-right">Apostadores</TableHead>
              <TableHead className="text-right">WR Medio</TableHead>
              <TableHead className="text-right">Lucro Casa</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.category as string}>
                <TableCell className="font-medium">{row.category as string}</TableCell>
                <TableCell className="text-right">{row.bets as number}</TableCell>
                <TableCell className="text-right">{row.bettors as number}</TableCell>
                <TableCell className="text-right">{(row.avgWinRate as number)?.toFixed(1)}%</TableCell>
                <TableCell className={`text-right font-semibold ${(row.houseProfit as number) >= 0 ? "text-green-600" : "text-red-600"}`}>
                  <Sensitive type="money">{fmtCurrency(row.houseProfit as number)}</Sensitive>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
