import React from "react"

export function SolarIcon({ icon: Icon, size = 16, strokeWidth: _sw, className, ...props }: {
  icon: React.ComponentType<{ size?: number; className?: string }>
  size?: number
  strokeWidth?: number
  className?: string
  [key: string]: unknown
}) {
  return React.createElement(Icon, { size, className, ...props })
}

export {
  // Arrows
  AltArrowDown as ArrowDown01Icon,
  AltArrowLeft as ArrowLeft01Icon,
  AltArrowRight as ArrowRight01Icon,
  AltArrowUp as ArrowUp01Icon,

  // Navigation
  Widget as DashboardSquare01Icon,
  CalendarMark as GridViewIcon,
  Shop2 as Store02Icon,
  Magnifier as SearchIcon,
  Magnifier as Search01Icon,
  SidebarMinimalistic as SidebarLeftIcon,
  Sidebar as SidebarRightIcon,
  MenuDots as MoreHorizontalCircle01Icon,
  SortVertical as UnfoldMoreIcon,

  // Users
  User as UserAccountIcon,
  UserPlus as UserAdd01Icon,
  UserCheck as UserCheck01Icon,
  UsersGroupRounded as UserGroupIcon,
  Crown as InfluencerIcon,
  HandShake as AffiliateIcon,
  LinkRound as ReferralIcon,

  // Finance
  MoneyBag as MoneyBag01Icon,
  Wallet as Wallet03Icon,
  Dollar as DollarIcon,
  Ticket as Ticket02Icon,
  Tag as Tag02Icon,
  Gift as GiftIcon,

  // Actions
  AddCircle as PlusSignIcon,
  CloseCircle as Cancel01Icon,
  CheckCircle as Tick02Icon,
  VerifiedCheck as CheckmarkBadgeIcon,
  Logout2 as LogoutIcon,
  Filters as FilterIcon,

  // Audit
  ClipboardCheck as Audit01Icon,
  History as AuditBonusIcon,
  PieChart as AuditCampaignIcon,
  GraphUp as ChartLineData02Icon,

  // System
  Gallery as LayoutIcon,
  Shield as SecurityCheckIcon,
  Settings as Settings05Icon,
  Bell as NotificationIcon,

  // Theme
  Moon as Moon02Icon,
  Sun2 as Sun03Icon,

  // Privacy
  Eye as EyeIcon,
  EyeClosed as EyeClosedIcon,

  // Import / Globe
  Import as ImportIcon,
  Planet as GlobeIcon,

  // Other
  Calendar as CalendarIcon,
  ClockCircle as ClockIcon,
  CircleBottomUp as PercentCircleIcon,
  CircleBottomUp as PercentIcon,
} from "@solar-icons/react"
