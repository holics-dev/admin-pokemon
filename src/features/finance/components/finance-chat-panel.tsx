import { useEffect, useMemo, useRef, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  useChatConversation,
  useConfirmPending,
  useDailyUsage,
  useRejectPending,
  useSendChatMessage,
  type ChatMessage,
  type PendingAction,
} from "../hooks/use-finance"

function fmtBRL(cents = 0) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100)
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
}

function PendingCard({ action }: { action: PendingAction }) {
  const confirm = useConfirmPending()
  const reject = useRejectPending()
  const p = action.payload as Record<string, unknown>
  const isExpense = action.action === "add_expense"
  const title = isExpense ? "Nova despesa" : "Nova retirada de sócio"

  return (
    <Card className="border-amber-500/40 bg-amber-500/5 p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="border-amber-500 text-amber-500">
          Requer confirmação
        </Badge>
        <span className="text-sm font-semibold">{title}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        {isExpense ? (
          <>
            <div>
              <div className="text-muted-foreground">Data</div>
              <div className="font-medium">{String(p.entry_date ?? "-")}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Valor</div>
              <div className="font-medium">{fmtBRL(Number(p.amount_cents))}</div>
            </div>
            <div className="col-span-2">
              <div className="text-muted-foreground">Descrição</div>
              <div className="font-medium">{String(p.description ?? "-")}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Categoria</div>
              <div className="font-medium">{String(p.category ?? "-")}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Pagamento</div>
              <div className="font-medium">
                {String(p.payment_method ?? "-")} · {String(p.funding_source ?? "-")}
              </div>
            </div>
            {p.notes ? (
              <div className="col-span-2">
                <div className="text-muted-foreground">Obs</div>
                <div>{String(p.notes)}</div>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div>
              <div className="text-muted-foreground">Data</div>
              <div className="font-medium">{String(p.entry_date ?? "-")}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Valor</div>
              <div className="font-medium">{fmtBRL(Number(p.amount_cents))}</div>
            </div>
            <div className="col-span-2">
              <div className="text-muted-foreground">Sócio</div>
              <div className="font-medium">
                {String(p.partner_name ?? "-")}
                {p.partner_role ? ` (${String(p.partner_role)})` : ""}
              </div>
            </div>
            {p.notes ? (
              <div className="col-span-2">
                <div className="text-muted-foreground">Obs</div>
                <div>{String(p.notes)}</div>
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="text-[10px] text-muted-foreground">
        Expira em {new Date(action.expiresAt).toLocaleTimeString("pt-BR")}
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-500"
          disabled={confirm.isPending || reject.isPending}
          onClick={() => confirm.mutate(action.id)}
        >
          {confirm.isPending ? "Gravando..." : "Confirmar e gravar"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={confirm.isPending || reject.isPending}
          onClick={() => reject.mutate(action.id)}
        >
          Rejeitar
        </Button>
      </div>
    </Card>
  )
}

function MessageBubble({ m }: { m: ChatMessage }) {
  if (m.role === "tool") {
    let preview = ""
    try {
      const parsed = JSON.parse(m.content ?? "{}")
      preview = JSON.stringify(parsed, null, 2)
    } catch {
      preview = m.content ?? ""
    }
    return (
      <details className="rounded border border-muted-foreground/20 bg-muted/30 p-2 text-xs">
        <summary className="cursor-pointer text-muted-foreground">
          🔧 Resultado da consulta ({preview.length} chars)
        </summary>
        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-[10px]">
          {preview.slice(0, 4000)}
          {preview.length > 4000 ? "\n... (truncado)" : ""}
        </pre>
      </details>
    )
  }
  if (m.role === "assistant" && m.toolCalls) {
    const calls = m.toolCalls as Array<{ function: { name: string; arguments: string } }>
    return (
      <div className="text-xs text-muted-foreground italic">
        Chamando ferramenta{calls.length > 1 ? "s" : ""}:{" "}
        {calls.map((c) => c.function.name).join(", ")}
      </div>
    )
  }
  const isUser = m.role === "user"
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[90%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
          isUser ? "bg-emerald-600 text-white" : "bg-muted text-foreground"
        }`}
      >
        {m.content}
      </div>
    </div>
  )
}

export function FinanceChatPanel({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const conversation = useChatConversation(sessionId)
  const send = useSendChatMessage()
  const usage = useDailyUsage()
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!scrollRef.current) return
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [conversation.data?.conversation.messages.length, send.isPending])

  const messages = conversation.data?.conversation.messages ?? []
  const pendingActions = conversation.data?.conversation.pendingActions ?? []
  const usageData = usage.data?.usage
  const capPct = usageData
    ? Math.min(100, Math.round((usageData.costUsdCents / Math.max(1, usageData.capCostUsdCents)) * 100))
    : 0

  const hint = useMemo(
    () =>
      messages.length === 0
        ? [
            'Perguntas rápidas:',
            '• "Quanto gastei em marketing esse mês?"',
            '• "Compara despesa vs receita nos últimos 7 dias"',
            '• "Adiciona uma despesa: Meta Ads dia 30/06, R$ 15.000, cartão do investidor"',
            '• "Quanto o Guilherme já retirou esse ano?"',
          ].join("\n")
        : null,
    [messages.length],
  )

  async function handleSend() {
    const trimmed = input.trim()
    if (!trimmed || send.isPending) return
    setInput("")
    const res = await send.mutateAsync({ content: trimmed, sessionId: sessionId ?? undefined })
    if (!sessionId) setSessionId(res.reply.sessionId)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-xl sm:max-w-2xl p-0 flex flex-col">
        <SheetHeader className="border-b p-4">
          <SheetTitle className="flex items-center justify-between gap-2">
            <span>Assistente Financeiro</span>
            {sessionId ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSessionId(null)
                }}
              >
                Nova conversa
              </Button>
            ) : null}
          </SheetTitle>
          {usageData ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="flex-1">
                Uso hoje: <b>{usageData.messagesCount}</b>/{usageData.capMessages} msgs ·{" "}
                <b>US$ {(usageData.costUsdCents / 100).toFixed(2)}</b>/US${" "}
                {(usageData.capCostUsdCents / 100).toFixed(2)}
              </div>
              <div className="h-1.5 w-20 rounded bg-muted overflow-hidden">
                <div
                  className={`h-full ${capPct >= 80 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${capPct}%` }}
                />
              </div>
            </div>
          ) : null}
        </SheetHeader>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {hint ? (
            <Card className="bg-muted/30 p-3 text-xs text-muted-foreground whitespace-pre-wrap">
              {hint}
            </Card>
          ) : null}
          {messages.map((m) => (
            <div key={m.id}>
              <MessageBubble m={m} />
              <div className="text-[10px] text-muted-foreground text-right mt-0.5">
                {fmtDate(m.createdAt)}
              </div>
            </div>
          ))}
          {send.isPending ? (
            <div className="text-xs text-muted-foreground italic">Assistente digitando…</div>
          ) : null}
          {send.error ? (
            <Card className="border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-700">
              Erro: {(send.error as Error).message}
            </Card>
          ) : null}
          {pendingActions.length > 0 ? (
            <div className="space-y-2 pt-2">
              <Separator />
              <div className="text-xs font-semibold text-muted-foreground">Ações pendentes</div>
              {pendingActions.map((a) => (
                <PendingCard key={a.id} action={a} />
              ))}
            </div>
          ) : null}
        </div>

        <div className="border-t p-3 space-y-2">
          <textarea
            className="w-full min-h-16 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
            placeholder="Pergunta, resumo, ou peça pra adicionar uma despesa..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                void handleSend()
              }
            }}
          />
          <div className="flex items-center justify-between">
            <div className="text-[10px] text-muted-foreground">
              Enter envia · Shift+Enter quebra linha · Ações de escrita exigem confirmação
            </div>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-500"
              onClick={handleSend}
              disabled={send.isPending || !input.trim()}
            >
              {send.isPending ? "Enviando..." : "Enviar"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
