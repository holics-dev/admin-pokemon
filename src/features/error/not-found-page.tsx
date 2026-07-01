import { Link } from "react-router"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <div className="text-center">
        <h1 className="text-7xl font-bold text-muted-foreground">404</h1>
        <p className="mt-2 text-xl font-medium">Pagina nao encontrada</p>
        <p className="mt-1 text-muted-foreground">
          A pagina que voce procura nao existe.
        </p>
      </div>
      <Button render={<Link to="/dashboard" />}>Voltar ao Painel</Button>
    </div>
  )
}
