import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Sensitive } from "@/components/sensitive"

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(n / 100)
}

function fmtDate(d: string) {
  return new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
}

export function PendingWithdrawalsCard({ data }: { data?: Array<Record<string, unknown>> }) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Saques Pendentes</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Nenhum saque pendente.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Saques Pendentes
          <Badge variant="destructive" className="ml-2">{data.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>PIX</TableHead>
              <TableHead>Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.id as string}>
                <TableCell className="max-w-[180px] truncate font-medium"><Sensitive type="email">{row.email as string}</Sensitive></TableCell>
                <TableCell className="text-right font-semibold"><Sensitive type="money">{fmtCurrency(row.amount as number)}</Sensitive></TableCell>
                <TableCell className="max-w-[120px] truncate text-xs"><Sensitive type="cpf">{row.pixKey as string}</Sensitive></TableCell>
                <TableCell className="text-xs">{fmtDate(row.createdAt as string)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
