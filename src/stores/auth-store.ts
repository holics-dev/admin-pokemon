import { create } from "zustand"
import { persist } from "zustand/middleware"

interface User {
  id: string
  name: string
  email: string
  role: string
  roleLevel: number
  permissions: Record<string, string[]>
  avatar?: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  login: (user: User) => void
  logout: () => void
  updateUser: (user: Partial<User>) => void
  hasPermission: (module: string, action: string) => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      login: (user) => {
        set({ user, isAuthenticated: true })
      },
      logout: () => {
        localStorage.removeItem("access_token")
        set({ user: null, isAuthenticated: false })
      },
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      hasPermission: (module: string, action: string) => {
        const user = get().user
        if (!user) return false
        if (user.roleLevel === 1 || user.roleLevel === undefined) return true
        const perms = user.permissions
        if (!perms) return true
        if (perms['ALL']) return true
        return perms[module]?.includes(action) ?? false
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
