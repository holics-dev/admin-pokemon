import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function GeneralSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Configuracoes Gerais" description="Configurar opcoes gerais da plataforma" />
      <div className="grid gap-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Informacoes do Site</CardTitle>
            <CardDescription>Informacoes basicas sobre a plataforma</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-lg font-medium text-muted-foreground">Em Breve</p>
              <p className="mt-1 text-sm text-muted-foreground">
                As configuracoes gerais estarao disponiveis quando o endpoint do backend for implementado.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
