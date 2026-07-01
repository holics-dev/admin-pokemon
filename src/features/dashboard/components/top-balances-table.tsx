import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Sensitive } from "@/components/sensitive"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

export function TopBalancesTable({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Top 10 Saldos</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead className="text-right">Depositou</TableHead>
              <TableHead className="text-right">Bonus</TableHead>
              <TableHead className="text-center w-[180px]">Rollover</TableHead>
              <TableHead className="text-right">Apostas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const depTarget = (row.rolloverTarget as number) ?? 0
              const depProgress = (row.rolloverProgress as number) ?? 0
              const bonusTarget = (row.bonusRolloverTarget as number) ?? 0
              const bonusProgress = (row.bonusRolloverProgress as number) ?? 0
              const hasDepRollover = depTarget > 0
              const hasBonusRollover = bonusTarget > 0
              const hasAnyRollover = hasDepRollover || hasBonusRollover
              const depComplete = hasDepRollover ? depProgress >= depTarget : true
              const bonusComplete = hasBonusRollover ? bonusProgress >= bonusTarget : true
              const allComplete = depComplete && bonusComplete
              const totalTarget = depTarget + bonusTarget
              const totalProgress = depProgress + bonusProgress
              const pct = totalTarget > 0 ? Math.min(100, Math.round((totalProgress / totalTarget) * 100)) : 0

              return (
                <TableRow key={row.email as string}>
                  <TableCell className="max-w-[200px] truncate font-medium"><Sensitive type="email">{row.email as string}</Sensitive></TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.balance as number)}</Sensitive></TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.totalDeposited as number)}</Sensitive></TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.bonusBalance as number)}</Sensitive></TableCell>
                  <TableCell className="text-center">
                    {hasAnyRollover ? (
                      <div className="flex items-center gap-2">
                        <Progress value={pct} className="h-2 flex-1" />
                        <span className={`text-xs font-medium tabular-nums w-[40px] text-right ${allComplete ? "text-green-500" : "text-muted-foreground"}`}>
                          {allComplete ? "OK" : `${pct}%`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-green-500">Livre</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{row.bets as number}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
