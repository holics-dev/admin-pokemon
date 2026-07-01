import { Outlet } from "react-router"
import { WebGLBackground } from "@/components/webgl-background"

export function AuthLayout() {
  return (
    <div className="relative flex min-h-svh items-center justify-center p-6 md:p-10">
      <WebGLBackground />
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </div>
  )
}
