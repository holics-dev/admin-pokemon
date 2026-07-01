import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface Summary {
  netResultCents?: number
  grossProfitCents?: number
  bonusDistributedCents?: number
}

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100)
}

function fmtBRLSigned(cents = 0) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    signDisplay: "always",
  }).format(cents / 100)
}

interface RowProps {
  label: string
  value: number
  hint?: string
  tone?: "positive" | "negative" | "neutral" | "muted"
  signed?: boolean
}

function Row({ label, value, hint, tone = "neutral", signed = false }: RowProps) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-500"
      : tone === "negative"
        ? "text-rose-500"
        : tone === "muted"
          ? "text-muted-foreground"
          : "text-foreground"
  return (
    <div className="flex items-baseline justify-between border-b border-border/40 py-3 last:border-b-0">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint ? <div className="text-xs text-muted-foreground mt-0.5">{hint}</div> : null}
      </div>
      <div className={`text-lg font-semibold tabular-nums ${toneClass}`}>
        {signed ? fmtBRLSigned(value) : fmtBRL(value)}
      </div>
    </div>
  )
}

export function ResultsReconciliationCard({ data }: { data?: Summary }) {
  const d = data ?? {}
  const grossProfit = d.grossProfitCents ?? 0
  const bonus = d.bonusDistributedCents ?? 0
  const netCash = d.netResultCents ?? 0
  const balanceVariation = netCash - grossProfit + bonus

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reconciliacao: Margem de Jogo vs Caixa</CardTitle>
        <CardDescription>
          Como a margem estatistica do jogo se traduz em caixa real movimentado no periodo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Row
          label="Margem de Jogo (estatistica)"
          value={grossProfit}
          hint="O que a casa ganhou nas apostas — apostado menos pago aos vencedores"
          tone="positive"
        />
        <Row
          label="(-) Bonus distribuido"
          value={-bonus}
          hint="Bonus dado aos jogadores (custo de aquisicao)"
          tone="negative"
        />
        <Row
          label="(+) Variacao de saldo dos jogadores"
          value={balanceVariation}
          hint="Quanto o saldo agregado dos jogadores subiu ou desceu no periodo (calculado por diferenca)"
          tone="muted"
          signed
        />
        <div className="mt-3 border-t-2 border-foreground/20 pt-3">
          <Row
            label="= Caixa Liquido (PIX)"
            value={netCash}
            hint="Diferenca real entre depositos e saques no periodo"
            tone={netCash >= 0 ? "positive" : "negative"}
          />
        </div>
      </CardContent>
    </Card>
  )
}
