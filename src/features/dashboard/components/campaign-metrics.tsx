import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

export function CampaignMetricsCard({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) return null

  const totalRegs = data.reduce((s, r) => s + ((r.registros as number) ?? 0), 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Conversao por Campanha (Periodo)</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Campanha</TableHead>
              <TableHead className="text-right">Cadastros</TableHead>
              <TableHead className="text-right">FTD</TableHead>
              <TableHead className="text-center w-[120px]">Conversao</TableHead>
              <TableHead className="text-right">Depositado</TableHead>
              <TableHead className="text-right">Ticket Medio</TableHead>
              <TableHead className="text-right">Apostadores</TableHead>
              <TableHead className="text-right">Volume</TableHead>
              <TableHead className="text-right">Lucro Casa</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const regs = (row.registros as number) ?? 0
              const ftd = (row.ftd as number) ?? 0
              const conv = (row.convPct as number) ?? 0
              const share = totalRegs > 0 ? Math.round((regs / totalRegs) * 100) : 0

              return (
                <TableRow key={row.campaign as string}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Badge variant={row.campaign === "Organico" ? "secondary" : "default"} className="text-xs">
                        {row.campaign as string}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{share}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{regs}</TableCell>
                  <TableCell className="text-right">{ftd}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center gap-2">
                      <Progress value={conv} className="h-2 flex-1" />
                      <span className={`text-xs font-medium tabular-nums w-[38px] text-right ${conv >= 20 ? "text-green-500" : conv >= 10 ? "text-yellow-500" : "text-red-500"}`}>
                        {conv}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.totalDeposited as number)}</Sensitive></TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.avgDepPerFTD as number)}</Sensitive></TableCell>
                  <TableCell className="text-right">{row.apostadores as number}</TableCell>
                  <TableCell className="text-right"><Sensitive type="money">{fmtCurrency(row.totalWagered as number)}</Sensitive></TableCell>
                  <TableCell className={`text-right font-semibold ${(row.houseProfitFromCampaign as number) >= 0 ? "text-green-500" : "text-red-500"}`}>
                    <Sensitive type="money">{fmtCurrency(row.houseProfitFromCampaign as number)}</Sensitive>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
