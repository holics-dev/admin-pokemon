import { createBrowserRouter, Navigate } from "react-router"
import { AuthGuard, GuestGuard } from "@/components/auth-guard"
import { AuthLayout } from "@/layouts/auth-layout"
import { DashboardLayout } from "@/layouts/dashboard-layout"
import { LoginPage } from "@/features/auth/pages/login-page"
import { ForgotPasswordPage } from "@/features/auth/pages/forgot-password-page"
import { ReOtpPage } from "@/features/auth/pages/re-otp-page"
import { AcceptInvitePage } from "@/features/auth/pages/accept-invite-page"
import { ResetPasswordPage } from "@/features/auth/pages/reset-password-page"
import { ActivityLogsPage } from "@/features/staff/pages/activity-logs-page"
import { InfluencersPage } from "@/features/influencers/pages/influencers-page"
import { InfluencerDetailPage } from "@/features/influencers/pages/influencer-detail-page"
import { DashboardPage } from "@/features/dashboard/pages/dashboard-page"
import { ResultsPage } from "@/features/results/pages/results-page"
import { FinancePage } from "@/features/finance/pages/finance-page"
import { TradersPage } from "@/features/traders/pages/traders-page"
import { UserDetailPage } from "@/features/traders/pages/user-detail-page"
import { MarketsPage } from "@/features/markets/pages/markets-page"
import { MarketFactoryPage } from "@/features/markets/pages/market-factory-page"
import { MarketResolutionPage } from "@/features/markets/pages/market-resolution-page"
import { EventsPage } from "@/features/events/pages/events-page"
import { EventCreatePage } from "@/features/events/pages/event-create-page"
import { EventStatsPage } from "@/features/events/pages/event-stats-page"
import { ArchivedEventsPage } from "@/features/events/pages/archived-events-page"
import { ResolvedEventsPage } from "@/features/events/pages/resolved-events-page"
import { CategoriesPage } from "@/features/events/pages/categories-page"
import { WithdrawalsPage } from "@/features/withdrawals/pages/withdrawals-page"
import { DepositsPage } from "@/features/deposits/pages/deposits-page"
import { CouponsPage } from "@/features/bonuses/pages/coupons-page"
import { FeeEnginePage } from "@/features/fee-engine/pages/fee-engine-page"
import { RegistrationBonusPage } from "@/features/bonuses/pages/registration-bonus-page"
import { AffiliatesPage } from "@/features/affiliates/pages/affiliates-page"
import { AffiliatePortalAccountsPage } from "@/features/affiliate-portal/pages/accounts-page"
import { AffiliatePortalPayoutsPage } from "@/features/affiliate-portal/pages/payouts-page"
import { AffiliatePortalPlansPage } from "@/features/affiliate-portal/pages/plans-page"
import { ReferralsPage } from "@/features/referrals/pages/referrals-page"
import { StaffPage } from "@/features/staff/pages/staff-page"
import { RolesPage } from "@/features/staff/pages/roles-page"
import { GeneralSettingsPage } from "@/features/settings/pages/general-settings-page"
import { KillSwitchPage } from "@/features/settings/pages/kill-switch-page"
import { PlaceholderPage } from "@/features/placeholder-page"
import { UserAuditPage } from "@/features/audit/pages/user-audit-page"
import { UserAuditDetailPage } from "@/features/audit/pages/user-audit-detail-page"
import { BonusAuditPage } from "@/features/audit/pages/bonus-audit-page"
import { CampaignAuditPage } from "@/features/audit/pages/campaign-audit-page"
import { ImportPolymarketPage } from "@/features/events/pages/import-polymarket-page"
import { NotFoundPage } from "@/features/error/not-found-page"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />,
  },

  {
    element: <GuestGuard />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/auth/login", element: <LoginPage /> },
          { path: "/auth/re-otp", element: <ReOtpPage /> },
          { path: "/auth/accept-invite", element: <AcceptInvitePage /> },
          { path: "/auth/reset-password", element: <ResetPasswordPage /> },
          { path: "/auth/forgot-password", element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },

  {
    element: <AuthGuard />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          { path: "/dashboard/results", element: <ResultsPage /> },
          { path: "/finance", element: <FinancePage /> },

          { path: "/events", element: <EventsPage /> },
          { path: "/events/create", element: <EventCreatePage /> },
          { path: "/events/:eventId/edit", element: <EventCreatePage /> },
          { path: "/events/:eventId/stats", element: <EventStatsPage /> },
          { path: "/events/archived", element: <ArchivedEventsPage /> },
          { path: "/events/resolved", element: <ResolvedEventsPage /> },
          { path: "/events/categories", element: <CategoriesPage /> },
          { path: "/events/subcategories", element: <PlaceholderPage /> },
          { path: "/events/import-polymarket", element: <ImportPolymarketPage /> },

          { path: "/markets", element: <MarketsPage /> },
          { path: "/markets/create", element: <MarketFactoryPage /> },
          { path: "/markets/resolution", element: <MarketResolutionPage /> },

          {
            path: "/users",
            children: [
              { index: true, element: <TradersPage /> },
              { path: ":userId", element: <UserDetailPage /> },
            ],
          },
          { path: "/affiliates", element: <AffiliatesPage /> },
          { path: "/affiliate-portal/accounts", element: <AffiliatePortalAccountsPage /> },
          { path: "/affiliate-portal/payouts", element: <AffiliatePortalPayoutsPage /> },
          { path: "/affiliate-portal/plans", element: <AffiliatePortalPlansPage /> },
          { path: "/influencers", element: <InfluencersPage /> },
          { path: "/influencers/:influencerId", element: <InfluencerDetailPage /> },
          { path: "/referrals", element: <ReferralsPage /> },

          { path: "/deposits", element: <DepositsPage /> },
          { path: "/withdrawals", element: <WithdrawalsPage /> },
          { path: "/bonus-coupons", element: <CouponsPage /> },
          { path: "/fee-rules", element: <FeeEnginePage /> },

          {
            path: "/audit/users",
            children: [
              { index: true, element: <UserAuditPage /> },
              { path: ":userId", element: <UserAuditDetailPage /> },
            ],
          },
          { path: "/audit/bonuses", element: <BonusAuditPage /> },
          { path: "/audit/campaigns", element: <CampaignAuditPage /> },
          { path: "/audit/markets", element: <PlaceholderPage /> },

          { path: "/staff", element: <StaffPage /> },
          { path: "/staff/roles", element: <RolesPage /> },
          { path: "/staff/logs", element: <ActivityLogsPage /> },
          { path: "/feature-cards", element: <PlaceholderPage /> },
          { path: "/system/registration-bonus", element: <RegistrationBonusPage /> },
          { path: "/system/kill-switch", element: <KillSwitchPage /> },
          { path: "/settings", element: <GeneralSettingsPage /> },
        ],
      },
    ],
  },

  { path: "*", element: <NotFoundPage /> },
])
