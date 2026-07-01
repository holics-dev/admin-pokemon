import { useLocation } from "react-router"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent } from "@/components/ui/card"

export function PlaceholderPage() {
  const location = useLocation()
  const title =
    location.pathname
      .split("/")
      .filter(Boolean)
      .pop()
      ?.split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") ?? "Page"

  return (
    <div className="space-y-6">
      <PageHeader title={title} description="Esta pagina esta em desenvolvimento" />
      <Card>
        <CardContent className="flex h-[400px] items-center justify-center">
          <div className="text-center">
            <p className="text-lg font-medium text-muted-foreground">Em Breve</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Esta funcionalidade esta sendo desenvolvida.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
