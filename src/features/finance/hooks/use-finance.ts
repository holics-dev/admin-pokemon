import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { httpClient, apiGet } from "@/lib/http-client"

export interface Expense {
  id: string
  entryDate: string
  description: string
  category: string
  paymentMethod: string
  amountCents: number
  taxCents: number
  fundingSource: string
  receiptUrl: string | null
  notes: string | null
  createdByAdminId: string | null
  createdBySource: string
  createdAt: string
  updatedAt: string
}

export interface ExpenseSummary {
  range: { startDate: string; endDate: string }
  total: { amountCents: number; taxCents: number; count: number }
  byCategory: Array<{ key: string; totalCents: number; count: number }>
  byFundingSource: Array<{ key: string; totalCents: number; count: number }>
  byPaymentMethod: Array<{ key: string; totalCents: number; count: number }>
  daily: Array<{ day: string; totalCents: number; count: number }>
}

export interface PartnerWithdrawal {
  id: string
  partnerName: string
  partnerRole: string | null
  amountCents: number
  entryDate: string
  notes: string | null
  createdByAdminId: string | null
  createdBySource: string
  createdAt: string
  updatedAt: string
}

export interface ChatMessage {
  id: string
  sessionId: string
  role: "user" | "assistant" | "system" | "tool"
  content: string | null
  toolCalls: unknown
  toolCallId: string | null
  inputTokens: number | null
  outputTokens: number | null
  createdAt: string
}

export interface PendingAction {
  id: string
  sessionId: string
  messageId: string
  action: string
  payload: Record<string, unknown>
  status: string
  expiresAt: string
  createdAt: string
}

export interface ChatSession {
  id: string
  adminId: string
  title: string | null
  model: string
  totalInputTokens: number
  totalOutputTokens: number
  totalCostUsdCents: number
  createdAt: string
  updatedAt: string
}

export interface DailyUsage {
  bucketDate: string
  messagesCount: number
  inputTokens: number
  outputTokens: number
  costUsdCents: number
  capCostUsdCents: number
  capMessages: number
}

export function useExpenses(params: {
  startDate?: string
  endDate?: string
  category?: string
  fundingSource?: string
  paymentMethod?: string
  search?: string
  page?: number
  limit?: number
}) {
  return useQuery({
    queryKey: ["finance-expenses", params],
    queryFn: () =>
      apiGet<{ expenses: Expense[]; meta: { total: number; page: number; perPage: number; pages: number } }>(
        "/v1/admin/finance/expenses",
        params,
      ),
  })
}

export function useExpensesSummary(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["finance-expenses-summary", startDate, endDate],
    queryFn: () =>
      apiGet<{ summary: ExpenseSummary }>("/v1/admin/finance/expenses/summary", { startDate, endDate }),
    enabled: Boolean(startDate && endDate),
  })
}

export function usePartnerWithdrawals(params: {
  startDate?: string
  endDate?: string
  partnerName?: string
  page?: number
  limit?: number
}) {
  return useQuery({
    queryKey: ["finance-partner-withdrawals", params],
    queryFn: () =>
      apiGet<{
        withdrawals: {
          data: PartnerWithdrawal[]
          total: number
          byPartner: Array<{ partnerName: string; totalCents: number; count: number }>
        }
      }>("/v1/admin/finance/partner-withdrawals", params),
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      entryDate: string
      description: string
      category: string
      paymentMethod: string
      amountCents: number
      taxCents?: number
      fundingSource: string
      receiptUrl?: string
      notes?: string
    }) =>
      httpClient<{ expense: Expense }>("/v1/admin/finance/expenses", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["finance-expenses"] })
      qc.invalidateQueries({ queryKey: ["finance-expenses-summary"] })
    },
  })
}

export function useUpdateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Partial<Expense>) =>
      httpClient<{ expense: Expense }>(`/v1/admin/finance/expenses/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["finance-expenses"] })
      qc.invalidateQueries({ queryKey: ["finance-expenses-summary"] })
    },
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      httpClient(`/v1/admin/finance/expenses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["finance-expenses"] })
      qc.invalidateQueries({ queryKey: ["finance-expenses-summary"] })
    },
  })
}

export function useCreatePartnerWithdrawal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      entryDate: string
      partnerName: string
      partnerRole?: string
      amountCents: number
      notes?: string
    }) =>
      httpClient<{ withdrawal: PartnerWithdrawal }>("/v1/admin/finance/partner-withdrawals", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance-partner-withdrawals"] }),
  })
}

export function useDeletePartnerWithdrawal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      httpClient(`/v1/admin/finance/partner-withdrawals/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance-partner-withdrawals"] }),
  })
}

export function useChatSessions() {
  return useQuery({
    queryKey: ["finance-chat-sessions"],
    queryFn: () => apiGet<{ sessions: ChatSession[] }>("/v1/admin/finance/chat/sessions"),
  })
}

export function useChatConversation(sessionId: string | null) {
  return useQuery({
    queryKey: ["finance-chat-conversation", sessionId],
    queryFn: () =>
      apiGet<{
        conversation: {
          session: ChatSession
          messages: ChatMessage[]
          pendingActions: PendingAction[]
        }
      }>(`/v1/admin/finance/chat/sessions/${sessionId}`),
    enabled: Boolean(sessionId),
  })
}

export function useSendChatMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { content: string; sessionId?: string }) =>
      httpClient<{
        reply: {
          sessionId: string
          assistantMessageId: string | null
          assistantContent: string
          messages: ChatMessage[]
          pendingActions: PendingAction[]
          tokens: { input: number; output: number }
          costUsdMicros: string
        }
      }>("/v1/admin/finance/chat/messages", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["finance-chat-conversation", data.reply.sessionId] })
      qc.invalidateQueries({ queryKey: ["finance-chat-sessions"] })
      qc.invalidateQueries({ queryKey: ["finance-chat-usage"] })
    },
  })
}

export function useConfirmPending() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      httpClient(`/v1/admin/finance/chat/pending/${id}/confirm`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["finance-chat-conversation"] })
      qc.invalidateQueries({ queryKey: ["finance-expenses"] })
      qc.invalidateQueries({ queryKey: ["finance-partner-withdrawals"] })
      qc.invalidateQueries({ queryKey: ["finance-expenses-summary"] })
    },
  })
}

export function useRejectPending() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      httpClient(`/v1/admin/finance/chat/pending/${id}/reject`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finance-chat-conversation"] }),
  })
}

export function useDailyUsage() {
  return useQuery({
    queryKey: ["finance-chat-usage"],
    queryFn: () => apiGet<{ usage: DailyUsage }>("/v1/admin/finance/chat/usage"),
  })
}
