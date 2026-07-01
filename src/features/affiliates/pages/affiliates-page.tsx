import { toast } from "sonner"
import { Sensitive } from "@/components/sensitive"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  useGetAffiliates,
  useApproveAffiliate,
  useRejectAffiliate,
  useSuspendAffiliate,
  getGetAffiliatesQueryKey,
} from "@/api/generated/endpoints/affiliates/affiliates"
import { useQueryClient } from "@tanstack/react-query"

export function AffiliatesPage() {
  const queryClient = useQueryClient()
  const { data: response, isLoading } = useGetAffiliates()

  const affiliates = (response?.data?.affiliates ?? []) as Record<string, unknown>[]

  const approveMutation = useApproveAffiliate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAffiliatesQueryKey() })
        toast.success("Afiliado aprovado com sucesso")
      },
      onError: () => toast.error("Falha ao aprovar afiliado"),
    },
  })

  const rejectMutation = useRejectAffiliate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAffiliatesQueryKey() })
        toast.success("Afiliado rejeitado com sucesso")
      },
      onError: () => toast.error("Falha ao rejeitar afiliado"),
    },
  })

  const suspendMutation = useSuspendAffiliate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAffiliatesQueryKey() })
        toast.success("Afiliado suspenso com sucesso")
      },
      onError: () => toast.error("Falha ao suspender afiliado"),
    },
  })

  const isPending =
    approveMutation.isPending || rejectMutation.isPending || suspendMutation.isPending

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Afiliados" description="Gerenciar aplicacoes e desempenho de afiliados" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[180px] animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Afiliados" description="Gerenciar aplicacoes e desempenho de afiliados" />
      {affiliates.length === 0 ? (
        <Card>
          <CardContent className="flex h-[200px] items-center justify-center">
            <p className="text-muted-foreground">Nenhum afiliado encontrado</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {affiliates.map((affiliate, index) => {
            const id = String(affiliate.id ?? index)
            const status = String(affiliate.status ?? "unknown")
            return (
              <Card key={id}>
                <CardHeader>
                  <CardTitle className="text-base">
                    {String(affiliate.userName ?? affiliate.name ?? `Affiliate #${id}`)}
                  </CardTitle>
                  {affiliate.email ? (
                    <p className="text-sm text-muted-foreground"><Sensitive type="email">{String(affiliate.email)}</Sensitive></p>
                  ) : null}
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Status:</span>
                    <span className="font-medium capitalize">{status}</span>
                  </div>
                  {affiliate.code ? (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Codigo:</span>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                        {String(affiliate.code)}
                      </code>
                    </div>
                  ) : null}
                  <div className="flex items-center gap-2 pt-2">
                    {status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-emerald-500"
                          onClick={() => approveMutation.mutate({ id })}
                          disabled={isPending}
                        >
                          Aprovar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-500"
                          onClick={() => rejectMutation.mutate({ id })}
                          disabled={isPending}
                        >
                          Rejeitar
                        </Button>
                      </>
                    )}
                    {status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-orange-500"
                        onClick={() => suspendMutation.mutate({ id })}
                        disabled={isPending}
                      >
                        Suspender
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
