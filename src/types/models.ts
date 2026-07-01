export interface User {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  status: "active" | "blocked" | "suspended"
  balance: number
  createdAt: string
  lastLogin?: string
}

export interface Market {
  id: string
  title: string
  description: string
  category: string
  subcategory?: string
  status: "draft" | "active" | "suspended" | "resolved" | "cancelled"
  yesPrice: number
  noPrice: number
  volume: number
  tradersCount: number
  resolution?: "yes" | "no" | null
  expiresAt: string
  createdAt: string
}

export interface Category {
  id: string
  name: string
  slug: string
  icon?: string
  subcategories: Subcategory[]
  marketsCount: number
  status: "active" | "inactive"
}

export interface Subcategory {
  id: string
  name: string
  slug: string
  categoryId: string
  marketsCount: number
}

export interface Event {
  id: string
  title: string
  description: string
  categoryId: string
  subcategoryId?: string
  imageUrl?: string
  status: "draft" | "active" | "completed"
  marketsCount: number
  createdAt: string
}

export interface Transaction {
  id: string
  userId: string
  userName: string
  type: "deposit" | "withdrawal" | "bonus" | "trade" | "fee"
  amount: number
  status: "pending" | "approved" | "rejected" | "completed" | "failed"
  method?: string
  reference?: string
  createdAt: string
  processedAt?: string
}

export interface Withdrawal extends Transaction {
  type: "withdrawal"
  bankDetails?: {
    bankName: string
    accountNumber: string
    routingNumber: string
  }
  rejectionReason?: string
}

export interface Deposit extends Transaction {
  type: "deposit"
  confirmations?: number
}

export interface Affiliate {
  id: string
  userId: string
  userName: string
  email: string
  code: string
  status: "pending" | "approved" | "rejected" | "suspended"
  totalReferrals: number
  totalEarnings: number
  conversionRate: number
  createdAt: string
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: AdminRole
  status: "active" | "inactive"
  lastLogin?: string
  createdAt: string
}

export interface AdminRole {
  id: string
  name: string
  permissions: string[]
  usersCount: number
}

export interface Ticket {
  id: string
  userId: string
  userName: string
  subject: string
  status: "open" | "in_progress" | "resolved" | "closed"
  priority: "low" | "medium" | "high" | "urgent"
  category: string
  messages: TicketMessage[]
  createdAt: string
  updatedAt: string
}

export interface TicketMessage {
  id: string
  senderId: string
  senderName: string
  senderType: "user" | "admin"
  content: string
  createdAt: string
}

export interface DashboardMetrics {
  totalUsers: number
  activeUsers: number
  newUsersToday: number
  totalMarkets: number
  activeMarkets: number
  totalVolume: number
  revenue: number
  pendingWithdrawals: number
  pendingDeposits: number
  openTickets: number
  userGrowth: { date: string; count: number }[]
  revenueChart: { date: string; revenue: number; fees: number }[]
  volumeByCategory: { category: string; volume: number }[]
  recentActivity: ActivityItem[]
}

export interface ActivityItem {
  id: string
  type:
    | "user_registered"
    | "market_created"
    | "trade_executed"
    | "withdrawal_requested"
    | "deposit_confirmed"
  description: string
  timestamp: string
  metadata?: Record<string, unknown>
}

export interface FeeRule {
  id: string
  name: string
  type: "percentage" | "fixed"
  value: number
  appliesTo: "trade" | "withdrawal" | "deposit"
  minAmount?: number
  maxAmount?: number
  status: "active" | "inactive"
}

export interface BonusCoupon {
  id: string
  code: string
  type: "percentage" | "fixed"
  value: number
  maxUses: number
  usedCount: number
  expiresAt: string
  status: "active" | "expired" | "disabled"
}

export interface SiteSettings {
  siteName: string
  siteDescription: string
  logoUrl?: string
  faviconUrl?: string
  socialLinks: {
    twitter?: string
    discord?: string
    telegram?: string
  }
  killSwitch: boolean
  maintenanceMode: boolean
  withdrawalLimits: {
    minAmount: number
    maxAmount: number
    dailyLimit: number
  }
}
