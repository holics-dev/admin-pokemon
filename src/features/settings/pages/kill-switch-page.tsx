import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function KillSwitchPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Chave de Emergencia" description="Controles de emergencia da plataforma" />
      <div className="grid gap-6 max-w-2xl">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Chave de Emergencia</CardTitle>
            <CardDescription>
              Interromper imediatamente toda atividade de negociacao na plataforma. Use apenas em emergencias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-lg font-medium text-muted-foreground">Em Breve</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Os controles de emergencia estarao disponiveis quando o endpoint do backend for implementado.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
