import { useQuery } from "@tanstack/react-query"
import { httpClient } from "@/lib/http-client"
import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

const RESULT_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  yes: { label: "Acima", variant: "default" },
  no: { label: "Abaixo", variant: "destructive" },
  push: { label: "Empate", variant: "secondary" },
}

export function LiveCryptoCard() {
  const { data: response } = useQuery({
    queryKey: ["live-crypto"],
    queryFn: () => httpClient("/v1/admin/dashboard/live/crypto"),
    refetchInterval: 2000,
  })

  const crypto = (response as Record<string, unknown>)?.crypto as Record<string, unknown> | undefined
  if (!crypto) return null

  const activeMarkets = crypto.activeMarkets as Array<Record<string, unknown>>
  const history = crypto.history as Array<Record<string, unknown>>

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Crypto ao Vivo</CardTitle>
          <Badge variant="outline" className="text-green-500">
            {activeMarkets?.length ?? 0} mercados ativos
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {activeMarkets && activeMarkets.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ativo</TableHead>
                <TableHead className="text-center">Odds</TableHead>
                <TableHead className="text-right">Acima</TableHead>
                <TableHead className="text-right">Abaixo</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeMarkets.map((m) => (
                <TableRow key={m.id as string}>
                  <TableCell className="font-medium text-xs">
                    {m.asset as string}
                    <span className="text-muted-foreground ml-1 text-[10px]">
                      {(100 / Math.max(1, (m.yes_ask as number) ?? 50)).toFixed(2)}x / {(100 / Math.max(1, (m.no_ask as number) ?? 50)).toFixed(2)}x
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-xs">{m.current_price as number}%</TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs text-green-500">{m.yesBets as number} (<Sensitive type="money">{fmtCurrency((m.yesVolume as number) ?? 0)}</Sensitive>)</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs text-red-500">{m.noBets as number} (<Sensitive type="money">{fmtCurrency((m.noVolume as number) ?? 0)}</Sensitive>)</span>
                  </TableCell>
                  <TableCell className="text-right text-xs font-semibold"><Sensitive type="money">{fmtCurrency((m.volume as number) ?? 0)}</Sensitive></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">Nenhum mercado crypto ativo</p>
        )}

        {history && history.length > 0 && (
          <>
            <p className="text-xs font-medium text-muted-foreground pt-2">Ultimos Resultados</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mercado</TableHead>
                  <TableHead className="text-center">Resultado</TableHead>
                  <TableHead className="text-right">Apostas</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Lucro Casa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => {
                  const r = RESULT_BADGES[h.result as string]
                  return (
                    <TableRow key={h.id as string}>
                      <TableCell className="text-xs">{h.title as string}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={r?.variant ?? "secondary"} className="text-xs">{r?.label ?? h.result}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs">{h.bets as number}</TableCell>
                      <TableCell className="text-right text-xs"><Sensitive type="money">{fmtCurrency(h.volume as number)}</Sensitive></TableCell>
                      <TableCell className={`text-right text-xs font-semibold ${(h.houseProfit as number) >= 0 ? "text-green-500" : "text-red-500"}`}>
                        <Sensitive type="money">{fmtCurrency(h.houseProfit as number)}</Sensitive>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  )
}
