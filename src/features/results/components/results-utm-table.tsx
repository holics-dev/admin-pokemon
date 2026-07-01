import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface UtmRow {
  source: string
  registrations: number
  ftd: number
  depositedCents: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(cents / 100)
}

function fmtNum(n = 0) {
  return new Intl.NumberFormat("pt-BR").format(n)
}

export function ResultsUtmTable({ data }: { data?: UtmRow[] }) {
  const rows = data ?? []
  return (
    <Card>
      <CardHeader>
        <CardTitle>Origem dos Cadastros</CardTitle>
        <CardDescription>De onde vem os jogadores (UTM source ou direto)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-2 pr-4">Origem</th>
                <th className="py-2 pr-4 text-right">Cadastros</th>
                <th className="py-2 pr-4 text-right">FTD</th>
                <th className="py-2 pr-4 text-right">Conversao</th>
                <th className="py-2 pr-4 text-right">Depositado</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Sem dados no periodo</td></tr>
              ) : (
                rows.map((r) => {
                  const conv = r.registrations > 0 ? (r.ftd / r.registrations) * 100 : 0
                  return (
                    <tr key={r.source} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 font-medium">{r.source}</td>
                      <td className="py-2 pr-4 text-right">{fmtNum(r.registrations)}</td>
                      <td className="py-2 pr-4 text-right">{fmtNum(r.ftd)}</td>
                      <td className="py-2 pr-4 text-right">{conv.toFixed(1)}%</td>
                      <td className="py-2 pr-4 text-right">{fmtBRL(r.depositedCents)}</td>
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

interface AffiliateRow {
  code: string
  affiliateUserId: string
  referralsInPeriod: number
  depositedCents: number
}

export function ResultsAffiliatesTable({ data }: { data?: AffiliateRow[] }) {
  const rows = data ?? []
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top 10 Afiliados</CardTitle>
        <CardDescription>Quem trouxe mais valor depositado no periodo</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-2 pr-4">Codigo</th>
                <th className="py-2 pr-4 text-right">Referidos</th>
                <th className="py-2 pr-4 text-right">Depositado</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">Sem afiliados no periodo</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.code} className="border-b last:border-b-0">
                    <td className="py-2 pr-4 font-mono">{r.code}</td>
                    <td className="py-2 pr-4 text-right">{fmtNum(r.referralsInPeriod)}</td>
                    <td className="py-2 pr-4 text-right">{fmtBRL(r.depositedCents)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
