import { useState, useEffect } from "react"
import { QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "react-router"
import { Toaster } from "sonner"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { queryClient } from "@/lib/query-client"
import { router } from "@/router"
import { ReOtpModal } from "@/components/re-otp-modal"
import { PrivacyProvider } from "@/contexts/privacy-context"

export default function App() {
  const [reOtpAdminId, setReOtpAdminId] = useState<string | null>(null)

  useEffect(() => {
    const existing = localStorage.getItem("re_otp_admin_id")
    if (existing) setReOtpAdminId(existing)

    const handler = (e: Event) => {
      const adminId = (e as CustomEvent).detail?.adminId
      if (adminId) setReOtpAdminId(adminId)
    }
    window.addEventListener("requireReOtp", handler)
    return () => window.removeEventListener("requireReOtp", handler)
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark">
        <PrivacyProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
          <Toaster
            position="bottom-center"
            toastOptions={{
              className: "!bg-[#1c1c21] !border !border-white/[0.08] !rounded-xl !text-foreground !shadow-xl",
              descriptionClassName: "!text-muted-foreground",
            }}
            closeButton
          />
          {reOtpAdminId && (
            <ReOtpModal
              adminId={reOtpAdminId}
              onSuccess={() => {
                setReOtpAdminId(null)
                window.location.reload()
              }}
            />
          )}
        </TooltipProvider>
        </PrivacyProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
