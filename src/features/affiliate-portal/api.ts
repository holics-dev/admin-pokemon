// API client for /v1/admin/affiliate-portal/*.
// Uses the shared httpClient so it inherits credentials + admin refresh.

import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/http-client"

// ============================================================
// Types
// ============================================================

export type AccountStatus = "pending" | "approved" | "rejected" | "suspended"
export type PayoutStatus = "requested" | "approved" | "paid" | "rejected" | "cancelled"

export interface AccountAdminRow {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  cpf: string | null
  phone: string | null
  marketingChannels: string | null
  authProvider: string
  status: AccountStatus
  isOnboardingComplete: boolean
  onboardingCompletedAt: string | null
  linkedUserId: string | null
  linkedUserEmail: string | null
  dealId: string | null
  dealName: string | null
  approvedAt: string | null
  approvedBy: string | null
  rejectedAt: string | null
  rejectionReason: string | null
  suspendedAt: string | null
  suspensionReason: string | null
  lastLoginAt: string | null
  createdAt: string
  totals?: {
    clicks: number
    signups: number
    qualifiedFtds: number
    cpaEarnedCents: number
    paidOutCents: number
    availableCents: number
  }
}

export interface PayoutAdminRow {
  id: string
  affiliateId: string
  affiliateEmail: string
  affiliateName: string | null
  amountCents: number
  pixKey: string
  pixKeyType: string
  status: PayoutStatus
  note: string | null
  rejectionReason: string | null
  externalPayoutId: string | null
  approvedAt: string | null
  approvedBy: string | null
  paidAt: string | null
  rejectedAt: string | null
  createdAt: string
}

export interface CommissionPlanRow {
  id: string
  name: string
  description: string | null
  cpaAmountCents: number
  minDepositForFtdCents: number
  isActive: boolean
  isDefault: boolean
  createdAt: string
}

interface PaginatedEnvelope<T> {
  [key: string]: T[] | { total: number; page: number; perPage: number; pages: number } | number
  meta: { total: number; page: number; perPage: number; pages: number }
  ts: number
}

interface OkEnvelope<T> {
  [key: string]: T | number
  ts: number
}

// ============================================================
// Accounts
// ============================================================

export async function listAccounts(params: {
  page?: number
  limit?: number
  status?: AccountStatus | ""
  onboarding?: "complete" | "pending" | ""
  search?: string
}): Promise<{ accounts: AccountAdminRow[]; meta: { total: number; page: number; perPage: number; pages: number } }> {
  const res = await apiGet<PaginatedEnvelope<AccountAdminRow>>(
    "/v1/admin/affiliate-portal/accounts",
    {
      page: params.page,
      limit: params.limit,
      status: params.status || undefined,
      onboarding: params.onboarding || undefined,
      search: params.search || undefined,
    },
  )
  return {
    accounts: (res["accounts"] as AccountAdminRow[]) ?? [],
    meta: res.meta,
  }
}

export async function getAccount(id: string): Promise<AccountAdminRow> {
  const res = await apiGet<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}`,
  )
  return res["account"] as AccountAdminRow
}

export async function approveAccount(id: string, dealId?: string): Promise<AccountAdminRow> {
  const res = await apiPost<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}/approve`,
    dealId ? { dealId } : {},
  )
  return res["account"] as AccountAdminRow
}

export async function rejectAccount(id: string, reason: string): Promise<AccountAdminRow> {
  const res = await apiPost<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}/reject`,
    { reason },
  )
  return res["account"] as AccountAdminRow
}

export async function suspendAccount(id: string, reason: string): Promise<AccountAdminRow> {
  const res = await apiPost<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}/suspend`,
    { reason },
  )
  return res["account"] as AccountAdminRow
}

export async function unsuspendAccount(id: string): Promise<AccountAdminRow> {
  const res = await apiPost<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}/unsuspend`,
    {},
  )
  return res["account"] as AccountAdminRow
}

export async function assignPlan(id: string, dealId: string): Promise<AccountAdminRow> {
  const res = await apiPatch<OkEnvelope<AccountAdminRow>>(
    `/v1/admin/affiliate-portal/accounts/${id}/plan`,
    { dealId },
  )
  return res["account"] as AccountAdminRow
}

// ============================================================
// Payouts
// ============================================================

export async function listPayouts(params: {
  page?: number
  limit?: number
  status?: PayoutStatus | ""
  search?: string
}): Promise<{ payouts: PayoutAdminRow[]; meta: { total: number; page: number; perPage: number; pages: number } }> {
  const res = await apiGet<PaginatedEnvelope<PayoutAdminRow>>(
    "/v1/admin/affiliate-portal/payouts",
    {
      page: params.page,
      limit: params.limit,
      status: params.status || undefined,
      search: params.search || undefined,
    },
  )
  return {
    payouts: (res["payouts"] as PayoutAdminRow[]) ?? [],
    meta: res.meta,
  }
}

export async function approvePayout(id: string): Promise<PayoutAdminRow> {
  const res = await apiPost<OkEnvelope<PayoutAdminRow>>(
    `/v1/admin/affiliate-portal/payouts/${id}/approve`,
    {},
  )
  return res["payout"] as PayoutAdminRow
}

export async function rejectPayout(id: string, reason: string): Promise<PayoutAdminRow> {
  const res = await apiPost<OkEnvelope<PayoutAdminRow>>(
    `/v1/admin/affiliate-portal/payouts/${id}/reject`,
    { reason },
  )
  return res["payout"] as PayoutAdminRow
}

export async function markPayoutPaid(
  id: string,
  externalPayoutId?: string,
): Promise<PayoutAdminRow> {
  const res = await apiPost<OkEnvelope<PayoutAdminRow>>(
    `/v1/admin/affiliate-portal/payouts/${id}/mark-paid`,
    externalPayoutId ? { externalPayoutId } : {},
  )
  return res["payout"] as PayoutAdminRow
}

// ============================================================
// Commission plans
// ============================================================

export async function listCommissionPlans(): Promise<CommissionPlanRow[]> {
  const res = await apiGet<OkEnvelope<CommissionPlanRow[]>>(
    "/v1/admin/affiliate-portal/commission-plans",
  )
  return (res["plans"] as CommissionPlanRow[]) ?? []
}

export async function createCommissionPlan(input: {
  name: string
  description?: string | null
  cpaAmountCents: number
  minDepositForFtdCents: number
  isActive?: boolean
  isDefault?: boolean
}): Promise<CommissionPlanRow> {
  const res = await apiPost<OkEnvelope<CommissionPlanRow>>(
    "/v1/admin/affiliate-portal/commission-plans",
    input,
  )
  return res["plan"] as CommissionPlanRow
}

export async function updateCommissionPlan(
  id: string,
  input: Partial<{
    name: string
    description: string | null
    cpaAmountCents: number
    minDepositForFtdCents: number
    isActive: boolean
    isDefault: boolean
  }>,
): Promise<CommissionPlanRow> {
  const res = await apiPatch<OkEnvelope<CommissionPlanRow>>(
    `/v1/admin/affiliate-portal/commission-plans/${id}`,
    input,
  )
  return res["plan"] as CommissionPlanRow
}

export async function deactivateCommissionPlan(id: string): Promise<CommissionPlanRow> {
  const res = await apiDelete<OkEnvelope<CommissionPlanRow>>(
    `/v1/admin/affiliate-portal/commission-plans/${id}`,
  )
  return res["plan"] as CommissionPlanRow
}

// ============================================================
// React Query keys
// ============================================================

export const qk = {
  accounts: (filters: object) => ["affiliate-portal", "accounts", filters] as const,
  account: (id: string) => ["affiliate-portal", "account", id] as const,
  payouts: (filters: object) => ["affiliate-portal", "payouts", filters] as const,
  plans: () => ["affiliate-portal", "plans"] as const,
}
