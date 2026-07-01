import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Sensitive } from "@/components/sensitive"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

export function FlaggedUsersTable({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Usuarios Flagados (WR &gt; 65%, 10+ apostas)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Nenhum usuario flagado no momento.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Usuarios Flagados (WR &gt; 65%, 10+ apostas)</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Apostas</TableHead>
              <TableHead className="text-right">Win Rate</TableHead>
              <TableHead className="text-right">P&L</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const wr = row.winRate as number
              return (
                <TableRow key={row.email as string}>
                  <TableCell className="max-w-[200px] truncate font-medium"><Sensitive type="email">{row.email as string}</Sensitive></TableCell>
                  <TableCell className="text-right">{row.bets as number}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={wr >= 75 ? "destructive" : "secondary"}>
                      {wr?.toFixed(1)}%
                    </Badge>
                  </TableCell>
                  <TableCell className={`text-right font-semibold ${(row.pnl as number) >= 0 ? "text-green-600" : "text-red-600"}`}>
                    <Sensitive type="money">{fmtCurrency(row.pnl as number)}</Sensitive>
                  </TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.balance as number)}</Sensitive></TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
