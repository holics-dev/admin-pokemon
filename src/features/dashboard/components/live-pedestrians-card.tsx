import { useQuery } from "@tanstack/react-query"
import { httpClient } from "@/lib/http-client"
import { Sensitive } from "@/components/sensitive"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

const PHASE_LABELS: Record<string, { label: string; color: string }> = {
  idle: { label: "Idle", color: "text-muted-foreground" },
  calibrating: { label: "Calibrando", color: "text-yellow-500" },
  waiting_for_window: { label: "Aguardando", color: "text-yellow-500" },
  market_open: { label: "Mercado Aberto", color: "text-blue-500" },
  betting_open: { label: "Apostas Abertas", color: "text-green-500" },
  counting: { label: "Contando", color: "text-orange-500" },
  resolving: { label: "Resolvendo", color: "text-purple-500" },
}

const RESULT_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  yes: { label: "Acima", variant: "default" },
  no: { label: "Abaixo", variant: "destructive" },
  push: { label: "Empate", variant: "secondary" },
}

export function LivePedestriansCard() {
  const { data: response } = useQuery({
    queryKey: ["live-pedestrians"],
    queryFn: () => httpClient("/v1/admin/dashboard/live/pedestrians"),
    refetchInterval: 2000,
  })

  const pedestrians = (response as Record<string, unknown>)?.pedestrians as Record<string, unknown> | undefined
  if (!pedestrians) return null

  const market = pedestrians.currentMarket as Record<string, unknown> | null
  const predicted = pedestrians.predictedResult as string | null
  const bets = pedestrians.bets as Record<string, unknown>
  const betDetails = (pedestrians.betDetails as Array<Record<string, unknown>>) ?? []
  const history = pedestrians.history as Array<Record<string, unknown>>

  const fsmPhase = pedestrians.fsmPhase as string
  const phase = PHASE_LABELS[fsmPhase] ?? PHASE_LABELS.idle

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Pedestres ao Vivo</CardTitle>
          <Badge variant="outline" className={phase.color}>{phase.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {market ? (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs text-muted-foreground">Mercado</p>
                <p className="text-sm font-semibold">{market.title as string}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Strike</p>
                <p className="text-sm font-semibold">{market.strike as number}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Resultado Previsto</p>
                {predicted ? (
                  <Badge variant={RESULT_BADGES[predicted]?.variant ?? "secondary"} className="mt-0.5">
                    {RESULT_BADGES[predicted]?.label ?? predicted}
                  </Badge>
                ) : (
                  <p className="text-sm text-muted-foreground">—</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-green-500/10 p-3">
                <div className="text-center">
                  <p className="text-xs text-green-500">Acima</p>
                  <p className="text-lg font-bold text-green-500">{bets?.yesBets as number ?? 0} apostas</p>
                  <p className="text-xs text-muted-foreground"><Sensitive type="money">{fmtCurrency((bets?.yesVolume as number) ?? 0)}</Sensitive></p>
                </div>
                {betDetails.filter(b => b.side === 'yes').length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-green-500/20 pt-2">
                    {betDetails.filter(b => b.side === 'yes').map((b, i) => (
                      <div key={i} className="flex justify-between text-[10px]">
                        <span className="truncate max-w-[120px] text-muted-foreground"><Sensitive type="email">{(b.email as string).split('@')[0]}</Sensitive></span>
                        <span className="text-green-400 font-medium"><Sensitive type="money">{fmtCurrency(b.amount as number)}</Sensitive></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="rounded-lg bg-red-500/10 p-3">
                <div className="text-center">
                  <p className="text-xs text-red-500">Abaixo</p>
                  <p className="text-lg font-bold text-red-500">{bets?.noBets as number ?? 0} apostas</p>
                  <p className="text-xs text-muted-foreground"><Sensitive type="money">{fmtCurrency((bets?.noVolume as number) ?? 0)}</Sensitive></p>
                </div>
                {betDetails.filter(b => b.side === 'no').length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-red-500/20 pt-2">
                    {betDetails.filter(b => b.side === 'no').map((b, i) => (
                      <div key={i} className="flex justify-between text-[10px]">
                        <span className="truncate max-w-[120px] text-muted-foreground"><Sensitive type="email">{(b.email as string).split('@')[0]}</Sensitive></span>
                        <span className="text-red-400 font-medium"><Sensitive type="money">{fmtCurrency(b.amount as number)}</Sensitive></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">Nenhum mercado ativo</p>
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
