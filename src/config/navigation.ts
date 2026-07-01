import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Audit01Icon,
  AuditBonusIcon,
  AuditCampaignIcon,
  ChartLineData02Icon,
  DashboardSquare01Icon,
  GridViewIcon,
  AffiliateIcon,
  InfluencerIcon,
  ReferralIcon,
  PercentCircleIcon,
  SecurityCheckIcon,
  Settings05Icon,
  Store02Icon,
  GiftIcon,
  DollarIcon,
  UserAccountIcon,
  UserGroupIcon,
  LayoutIcon,
} from "@/lib/icons"
import type { NavItem } from "@/components/nav-main"

export interface PermissionedNavItem extends NavItem {
  permission?: { module: string; action: string }
  superAdminOnly?: boolean
}

export const overviewNavItems: PermissionedNavItem[] = [
  {
    title: "Painel de Marketing",
    url: "/dashboard",
    icon: DashboardSquare01Icon,
    permission: { module: "Dashboard", action: "R" },
  },
  {
    title: "Resultados",
    url: "/dashboard/results",
    icon: ChartLineData02Icon,
    permission: { module: "Dashboard", action: "R" },
  },
]

export const operationsNavItems: PermissionedNavItem[] = [
  {
    title: "Eventos",
    url: "/events",
    icon: GridViewIcon,
    permission: { module: "Events", action: "R" },
    items: [
      { title: "Todos os Eventos", url: "/events" },
      { title: "Importar Polymarket", url: "/events/import-polymarket" },
      { title: "Categorias", url: "/events/categories" },
      { title: "Subcategorias", url: "/events/subcategories" },
    ],
  },
  {
    title: "Mercados",
    url: "/markets",
    icon: Store02Icon,
    permission: { module: "Markets", action: "R" },
    items: [
      { title: "Todos os Mercados", url: "/markets" },
      { title: "Criar Mercado", url: "/markets/create" },
      { title: "Resolucao", url: "/markets/resolution" },
    ],
  },
]

export const usersNavItems: PermissionedNavItem[] = [
  {
    title: "Usuarios",
    url: "/users",
    icon: UserAccountIcon,
    permission: { module: "Users", action: "R" },
  },
  {
    title: "Afiliados (Legacy)",
    url: "/affiliates",
    icon: AffiliateIcon,
    permission: { module: "Affiliates", action: "R" },
  },
  {
    title: "Portal de Afiliados",
    url: "/affiliate-portal/accounts",
    icon: AffiliateIcon,
    permission: { module: "AffiliatePortal", action: "R" },
    items: [
      { title: "Afiliados", url: "/affiliate-portal/accounts" },
      { title: "Saques", url: "/affiliate-portal/payouts" },
      { title: "Planos de Comissao", url: "/affiliate-portal/plans" },
    ],
  },
  {
    title: "Influenciadores",
    url: "/influencers",
    icon: InfluencerIcon,
    permission: { module: "Influencers", action: "R" },
  },
  {
    title: "Indicacoes",
    url: "/referrals",
    icon: ReferralIcon,
    permission: { module: "Referrals", action: "R" },
  },
]

export const financeNavItems: PermissionedNavItem[] = [
  {
    title: "Financas do negocio",
    url: "/finance",
    icon: DollarIcon,
    superAdminOnly: true,
  },
  {
    title: "Depositos",
    url: "/deposits",
    icon: ArrowDown01Icon,
    permission: { module: "Deposits", action: "R" },
  },
  {
    title: "Saques",
    url: "/withdrawals",
    icon: ArrowUp01Icon,
    permission: { module: "Withdrawals", action: "R" },
  },
  {
    title: "Cupons de Bonus",
    url: "/bonus-coupons",
    icon: GiftIcon,
    permission: { module: "Bonuses", action: "R" },
  },
  {
    title: "Regras de Taxa",
    url: "/fee-rules",
    icon: PercentCircleIcon,
    permission: { module: "FeeRules", action: "R" },
  },
]

export const auditNavItems: PermissionedNavItem[] = [
  {
    title: "Auditoria de Usuarios",
    url: "/audit/users",
    icon: Audit01Icon,
    permission: { module: "AuditUsers", action: "R" },
  },
  {
    title: "Auditoria de Bonus",
    url: "/audit/bonuses",
    icon: AuditBonusIcon,
    permission: { module: "AuditBonuses", action: "R" },
  },
  {
    title: "Auditoria de Campanhas",
    url: "/audit/campaigns",
    icon: AuditCampaignIcon,
    permission: { module: "AuditCampaigns", action: "R" },
  },
  {
    title: "Auditoria de Mercados",
    url: "/audit/markets",
    icon: ChartLineData02Icon,
    permission: { module: "AuditMarkets", action: "R" },
  },
]

export const systemNavItems: PermissionedNavItem[] = [
  {
    title: "Equipe",
    url: "/staff",
    icon: UserGroupIcon,
    permission: { module: "Staff", action: "R" },
    items: [
      { title: "Administradores", url: "/staff" },
      { title: "Cargos e Permissoes", url: "/staff/roles" },
      { title: "Logs de Atividade", url: "/staff/logs" },
    ],
  },
  {
    title: "Banners",
    url: "/feature-cards",
    icon: LayoutIcon,
    permission: { module: "Banners", action: "R" },
  },
  {
    title: "Bonus de Registro",
    url: "/system/registration-bonus",
    icon: GiftIcon,
    permission: { module: "RegistrationBonus", action: "R" },
  },
  {
    title: "Chave de Emergencia",
    url: "/system/kill-switch",
    icon: SecurityCheckIcon,
    permission: { module: "Settings", action: "R" },
  },
  {
    title: "Configuracoes",
    url: "/settings",
    icon: Settings05Icon,
    permission: { module: "Settings", action: "R" },
  },
]
