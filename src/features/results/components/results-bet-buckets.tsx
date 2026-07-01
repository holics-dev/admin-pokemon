import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface BucketRow {
  bucket: string
  betsCount: number
  usersCount: number
  stakedCents: number
  profitCents: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(cents / 100)
}

function fmtNum(n = 0) {
  return new Intl.NumberFormat("pt-BR").format(n)
}

export function ResultsBetBucketsTable({ data }: { data?: BucketRow[] }) {
  const rows = data ?? []
  const totalBets = rows.reduce((acc, r) => acc + r.betsCount, 0)
  const totalStaked = rows.reduce((acc, r) => acc + r.stakedCents, 0)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribuicao por Faixa de Aposta</CardTitle>
        <CardDescription>
          Quem aposta quanto — perfil dos jogadores por valor de aposta
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-2 pr-4">Faixa</th>
                <th className="py-2 pr-4 text-right">Apostas</th>
                <th className="py-2 pr-4 text-right">% Apostas</th>
                <th className="py-2 pr-4 text-right">Jogadores</th>
                <th className="py-2 pr-4 text-right">Apostado</th>
                <th className="py-2 pr-4 text-right">% Volume</th>
                <th className="py-2 pr-4 text-right">Lucro Casa</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">Sem apostas no periodo</td></tr>
              ) : (
                rows.map((r) => {
                  const pctBets = totalBets > 0 ? (r.betsCount / totalBets) * 100 : 0
                  const pctStaked = totalStaked > 0 ? (r.stakedCents / totalStaked) * 100 : 0
                  const profitColor = r.profitCents >= 0 ? "text-emerald-500" : "text-rose-500"
                  return (
                    <tr key={r.bucket} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 font-medium">{r.bucket}</td>
                      <td className="py-2 pr-4 text-right">{fmtNum(r.betsCount)}</td>
                      <td className="py-2 pr-4 text-right text-muted-foreground">{pctBets.toFixed(1)}%</td>
                      <td className="py-2 pr-4 text-right">{fmtNum(r.usersCount)}</td>
                      <td className="py-2 pr-4 text-right">{fmtBRL(r.stakedCents)}</td>
                      <td className="py-2 pr-4 text-right text-muted-foreground">{pctStaked.toFixed(1)}%</td>
                      <td className={`py-2 pr-4 text-right font-medium ${profitColor}`}>{fmtBRL(r.profitCents)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
