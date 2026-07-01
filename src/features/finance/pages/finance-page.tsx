import { useMemo, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DateRangeFilter } from "@/components/date-range-filter"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PlusSignIcon, Cancel01Icon, DollarIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import {
  useCreateExpense,
  useCreatePartnerWithdrawal,
  useDeleteExpense,
  useDeletePartnerWithdrawal,
  useExpenses,
  useExpensesSummary,
  usePartnerWithdrawals,
} from "../hooks/use-finance"
import { FinanceChatPanel } from "../components/finance-chat-panel"

const CATEGORIES = [
  { value: "marketing", label: "Marketing/Anúncios" },
  { value: "juridico", label: "Jurídico" },
  { value: "tecnologia", label: "Tecnologia/Infra" },
  { value: "time", label: "Time/Retiradas" },
  { value: "crm", label: "CRM/Disparos" },
  { value: "operacional", label: "Operacional" },
  { value: "outros", label: "Outros" },
]
const PAYMENT_METHODS = [
  { value: "pix", label: "PIX" },
  { value: "cartao", label: "Cartão" },
  { value: "boleto", label: "Boleto" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "transferencia", label: "Transferência" },
]
const FUNDING_SOURCES = [
  { value: "gabriel", label: "Gabriel (sócio)" },
  { value: "investidor", label: "Investidor" },
  { value: "caixa", label: "Caixa Empresa" },
]

const CATEGORY_LABEL = new Map(CATEGORIES.map((c) => [c.value, c.label]))
const PAYMENT_LABEL = new Map(PAYMENT_METHODS.map((c) => [c.value, c.label]))
const FUNDING_LABEL = new Map(FUNDING_SOURCES.map((c) => [c.value, c.label]))

function pad(n: number) {
  return String(n).padStart(2, "0")
}
function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function firstDayOfMonth() {
  const d = new Date()
  return isoDate(new Date(d.getFullYear(), d.getMonth(), 1))
}
function today() {
  return isoDate(new Date())
}
function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100)
}
function fmtBRLShort(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(cents / 100)
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR")
}

function parseBRLToCents(input: string): number {
  const cleaned = input.trim().replace(/[R$\s]/g, "").replace(/\./g, "").replace(",", ".")
  const n = parseFloat(cleaned)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.round(n * 100)
}

function ExpenseFormDialog({
  trigger,
  onCreated,
}: {
  trigger: React.ReactNode
  onCreated?: () => void
}) {
  const [open, setOpen] = useState(false)
  const create = useCreateExpense()
  const [entryDate, setEntryDate] = useState(today())
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("marketing")
  const [paymentMethod, setPaymentMethod] = useState("cartao")
  const [amountBRL, setAmountBRL] = useState("")
  const [taxBRL, setTaxBRL] = useState("")
  const [fundingSource, setFundingSource] = useState<string>("investidor")
  const [notes, setNotes] = useState("")

  function reset() {
    setEntryDate(today())
    setDescription("")
    setCategory("marketing")
    setPaymentMethod("cartao")
    setAmountBRL("")
    setTaxBRL("")
    setFundingSource("investidor")
    setNotes("")
  }

  async function handleSubmit() {
    if (!description.trim() || !amountBRL.trim()) return
    await create.mutateAsync({
      entryDate,
      description: description.trim(),
      category,
      paymentMethod,
      amountCents: parseBRLToCents(amountBRL),
      taxCents: taxBRL ? parseBRLToCents(taxBRL) : undefined,
      fundingSource,
      notes: notes.trim() || undefined,
    })
    reset()
    setOpen(false)
    onCreated?.()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
      <DialogTrigger render={<span>{trigger}</span>} />
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova despesa</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="mb-1 block">Descrição</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Meta Ads - Campanha X" />
          </div>
          <div>
            <Label className="mb-1 block">Data</Label>
            <Input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </div>
          <div>
            <Label className="mb-1 block">Categoria</Label>
            <Select value={category} onValueChange={(v) => setCategory(v ?? "marketing")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block">Forma de pagamento</Label>
            <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v ?? "cartao")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block">Quem pagou</Label>
            <Select value={fundingSource} onValueChange={(v) => setFundingSource(v ?? "investidor")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {FUNDING_SOURCES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block">Valor (R$)</Label>
            <Input inputMode="decimal" value={amountBRL} onChange={(e) => setAmountBRL(e.target.value)} placeholder="1234,56" />
          </div>
          <div>
            <Label className="mb-1 block">Imposto (R$) — opcional</Label>
            <Input inputMode="decimal" value={taxBRL} onChange={(e) => setTaxBRL(e.target.value)} placeholder="150,00" />
          </div>
          <div className="col-span-2">
            <Label className="mb-1 block">Observações</Label>
            <textarea
              className="w-full min-h-16 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Líquido R$ X + imposto Y%"
            />
          </div>
        </div>
        {create.error ? (
          <div className="text-xs text-rose-500">{(create.error as Error).message}</div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-500"
            onClick={handleSubmit}
            disabled={create.isPending || !description.trim() || !amountBRL.trim()}
          >
            {create.isPending ? "Salvando..." : "Salvar despesa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PartnerWithdrawalFormDialog({ trigger }: { trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const create = useCreatePartnerWithdrawal()
  const [entryDate, setEntryDate] = useState(today())
  const [partnerName, setPartnerName] = useState("")
  const [partnerRole, setPartnerRole] = useState("")
  const [amountBRL, setAmountBRL] = useState("")
  const [notes, setNotes] = useState("")

  function reset() {
    setEntryDate(today())
    setPartnerName("")
    setPartnerRole("")
    setAmountBRL("")
    setNotes("")
  }

  async function handleSubmit() {
    if (!partnerName.trim() || !amountBRL.trim()) return
    await create.mutateAsync({
      entryDate,
      partnerName: partnerName.trim(),
      partnerRole: partnerRole.trim() || undefined,
      amountCents: parseBRLToCents(amountBRL),
      notes: notes.trim() || undefined,
    })
    reset()
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
      <DialogTrigger render={<span>{trigger}</span>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova retirada de sócio</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1 block">Sócio</Label>
            <Input value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="Hala / Vitor / Gabriel / Guilherme" />
          </div>
          <div>
            <Label className="mb-1 block">Papel (opcional)</Label>
            <Input value={partnerRole} onChange={(e) => setPartnerRole(e.target.value)} placeholder="Investidor, Sócio operacional…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1 block">Data</Label>
              <Input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1 block">Valor (R$)</Label>
              <Input inputMode="decimal" value={amountBRL} onChange={(e) => setAmountBRL(e.target.value)} placeholder="5000,00" />
            </div>
          </div>
          <div>
            <Label className="mb-1 block">Observações</Label>
            <textarea
              className="w-full min-h-14 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          {create.error ? <div className="text-xs text-rose-500">{(create.error as Error).message}</div> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-500"
            onClick={handleSubmit}
            disabled={create.isPending || !partnerName.trim() || !amountBRL.trim()}
          >
            {create.isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SummaryCards({ startDate, endDate }: { startDate: string; endDate: string }) {
  const q = useExpensesSummary(startDate, endDate)
  const s = q.data?.summary
  const total = s?.total.amountCents ?? 0
  const count = s?.total.count ?? 0
  const tax = s?.total.taxCents ?? 0
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total do período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight text-rose-500">{fmtBRL(total)}</div>
          <CardDescription className="mt-1 text-xs">{count} lançamentos</CardDescription>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Imposto embutido</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight">{fmtBRL(tax)}</div>
          <CardDescription className="mt-1 text-xs">Parte do total acima</CardDescription>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Por categoria (top 3)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-xs">
          {(s?.byCategory ?? [])
            .sort((a, b) => b.totalCents - a.totalCents)
            .slice(0, 3)
            .map((r) => (
              <div key={r.key} className="flex items-center justify-between">
                <span>{CATEGORY_LABEL.get(r.key) ?? r.key}</span>
                <span className="font-semibold">{fmtBRLShort(r.totalCents)}</span>
              </div>
            ))}
          {(!s?.byCategory || s.byCategory.length === 0) && (
            <div className="text-muted-foreground">Sem dados no período</div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Por origem</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-xs">
          {(s?.byFundingSource ?? []).map((r) => (
            <div key={r.key} className="flex items-center justify-between">
              <span>{FUNDING_LABEL.get(r.key) ?? r.key}</span>
              <span className="font-semibold">{fmtBRLShort(r.totalCents)}</span>
            </div>
          ))}
          {(!s?.byFundingSource || s.byFundingSource.length === 0) && (
            <div className="text-muted-foreground">Sem dados no período</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ExpensesTable({
  startDate,
  endDate,
  category,
  fundingSource,
}: {
  startDate: string
  endDate: string
  category: string
  fundingSource: string
}) {
  const [page, setPage] = useState(1)
  const q = useExpenses({
    startDate,
    endDate,
    category: category || undefined,
    fundingSource: fundingSource || undefined,
    page,
    limit: 50,
  })
  const del = useDeleteExpense()
  const rows = q.data?.expenses ?? []
  const meta = q.data?.meta
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Lançamentos ({meta?.total ?? 0})</CardTitle>
        <CardDescription>Ordenado por data mais recente</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[92px]">Data</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Forma</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && !q.isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-6">
                  Nenhuma despesa nesse período.
                </TableCell>
              </TableRow>
            ) : null}
            {rows.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs">{fmtDate(e.entryDate)}</TableCell>
                <TableCell>
                  <div className="font-medium text-sm">{e.description}</div>
                  {e.notes ? <div className="text-[10px] text-muted-foreground">{e.notes}</div> : null}
                </TableCell>
                <TableCell><Badge variant="outline">{CATEGORY_LABEL.get(e.category) ?? e.category}</Badge></TableCell>
                <TableCell className="text-xs">{FUNDING_LABEL.get(e.fundingSource) ?? e.fundingSource}</TableCell>
                <TableCell className="text-xs">{PAYMENT_LABEL.get(e.paymentMethod) ?? e.paymentMethod}</TableCell>
                <TableCell className="text-right font-semibold">{fmtBRL(e.amountCents)}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm(`Apagar "${e.description}"?`)) del.mutate(e.id)
                    }}
                  >
                    <SolarIcon icon={Cancel01Icon} size={14} className="text-rose-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {meta && meta.pages > 1 ? (
          <div className="flex items-center justify-between pt-3 text-xs">
            <span className="text-muted-foreground">Página {page} de {meta.pages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setPage(page - 1)} disabled={page <= 1}>
                Anterior
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPage(page + 1)} disabled={page >= meta.pages}>
                Próxima
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function PartnerWithdrawalsSection({ startDate, endDate }: { startDate: string; endDate: string }) {
  const q = usePartnerWithdrawals({ startDate, endDate, page: 1, limit: 100 })
  const del = useDeletePartnerWithdrawal()
  const data = q.data?.withdrawals
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Retiradas de sócios</h2>
          <p className="text-xs text-muted-foreground">Guilherme, Vitor, Investidor, Estrela, Hala…</p>
        </div>
        <PartnerWithdrawalFormDialog
          trigger={
            <Button className="bg-emerald-600 hover:bg-emerald-500">
              <SolarIcon icon={PlusSignIcon} size={14} className="mr-1" /> Nova retirada
            </Button>
          }
        />
      </div>

      {data?.byPartner && data.byPartner.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Totais por sócio no período</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {data.byPartner
                .sort((a, b) => b.totalCents - a.totalCents)
                .map((p) => (
                  <div key={p.partnerName} className="rounded-md border p-3">
                    <div className="text-xs text-muted-foreground">{p.partnerName}</div>
                    <div className="text-lg font-bold">{fmtBRL(p.totalCents)}</div>
                    <div className="text-[10px] text-muted-foreground">{p.count} retiradas</div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[92px]">Data</TableHead>
                <TableHead>Sócio</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(!data || data.data.length === 0) && !q.isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                    Nenhuma retirada nesse período.
                  </TableCell>
                </TableRow>
              ) : null}
              {data?.data.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="text-xs">{fmtDate(w.entryDate)}</TableCell>
                  <TableCell className="font-medium">{w.partnerName}</TableCell>
                  <TableCell className="text-xs">{w.partnerRole ?? "-"}</TableCell>
                  <TableCell className="text-right font-semibold">{fmtBRL(w.amountCents)}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Apagar retirada de ${w.partnerName}?`)) del.mutate(w.id)
                      }}
                    >
                      <SolarIcon icon={Cancel01Icon} size={14} className="text-rose-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function FinancePage() {
  const [dateFrom, setDateFrom] = useState(firstDayOfMonth())
  const [dateTo, setDateTo] = useState(today())
  const [tab, setTab] = useState<"expenses" | "partners">("expenses")
  const [category, setCategory] = useState("")
  const [fundingSource, setFundingSource] = useState("")
  const [chatOpen, setChatOpen] = useState(false)

  const range = useMemo(() => {
    const start = new Date(`${dateFrom}T00:00:00`)
    const endBase = new Date(`${dateTo}T00:00:00`)
    const end = new Date(endBase.getTime() + 86400000)
    return { start: start.toISOString(), end: end.toISOString() }
  }, [dateFrom, dateTo])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Finanças</h1>
          <p className="text-muted-foreground text-sm">
            Despesas do negócio, retiradas de sócios e assistente financeiro
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter
            from={dateFrom}
            to={dateTo}
            onFromChange={setDateFrom}
            onToChange={setDateTo}
            className="w-[220px]"
          />
          <ExpenseFormDialog
            trigger={
              <Button className="bg-emerald-600 hover:bg-emerald-500">
                <SolarIcon icon={PlusSignIcon} size={14} className="mr-1" />
                Nova despesa
              </Button>
            }
          />
          <Button variant="outline" onClick={() => setChatOpen(true)}>
            <SolarIcon icon={DollarIcon} size={14} className="mr-1" />
            Assistente
          </Button>
        </div>
      </div>

      <SummaryCards startDate={range.start} endDate={range.end} />

      <div className="flex gap-2">
        <Button
          variant={tab === "expenses" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("expenses")}
        >
          Despesas
        </Button>
        <Button
          variant={tab === "partners" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("partners")}
        >
          Retiradas de sócios
        </Button>
      </div>

      {tab === "expenses" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div>
              <Label className="text-xs mb-1 block">Categoria</Label>
              <Select value={category || "all"} onValueChange={(v) => setCategory(!v || v === "all" ? "" : v)}>
                <SelectTrigger className="w-[200px]"><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs mb-1 block">Origem</Label>
              <Select value={fundingSource || "all"} onValueChange={(v) => setFundingSource(!v || v === "all" ? "" : v)}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {FUNDING_SOURCES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <ExpensesTable
            startDate={range.start}
            endDate={range.end}
            category={category}
            fundingSource={fundingSource}
          />
        </>
      ) : (
        <PartnerWithdrawalsSection startDate={range.start} endDate={range.end} />
      )}

      <FinanceChatPanel open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  )
}
