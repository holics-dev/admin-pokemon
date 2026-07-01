import { useEffect, useState } from "react"
import { toast } from "sonner"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { PlusSignIcon } from "@/lib/icons"
import { SolarIcon } from "@/lib/icons"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { FloatingInput } from "@/components/ui/floating-input"
import {
  useGetCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/api/generated/endpoints/categories/categories"
import {
  useGetSubcategories,
  useCreateSubcategory,
  useUpdateSubcategory,
  useDeleteSubcategory,
} from "@/api/generated/endpoints/subcategories/subcategories"
import type { Category } from "@/api/generated/models/category"
import type { Subcategory } from "@/api/generated/models/subcategory"
import { useAuthStore } from "@/stores/auth-store"
import { customFetch } from "@/lib/orval-fetch"

type AdminCategory = Category & { isSystem?: boolean }
const isSystemCategory = (cat: Category): boolean => (cat as AdminCategory).isSystem === true

async function reorderCategoriesApi(orderedIds: string[]) {
  return customFetch<{ data: { result: { success: boolean; count: number } } }>(
    "/v1/admin/categories/reorder",
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    },
  )
}

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const { data: catResponse, isLoading } = useGetCategories()
  const { data: subResponse } = useGetSubcategories()

  const categories = catResponse?.data?.categories ?? []
  const subcategories = subResponse?.data?.subcategories ?? []

  const hasPermission = useAuthStore((s) => s.hasPermission)
  const roleLevel = useAuthStore((s) => s.user?.roleLevel)
  const isSuperAdmin = roleLevel === 1
  const canCreate = isSuperAdmin || hasPermission("Categories", "C")
  const canUpdate = isSuperAdmin || hasPermission("Categories", "U")

  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [catEditing, setCatEditing] = useState<Category | null>(null)
  const [catName, setCatName] = useState("")
  const [catDeleteTarget, setCatDeleteTarget] = useState<Category | null>(null)

  const [subDialogOpen, setSubDialogOpen] = useState(false)
  const [subEditing, setSubEditing] = useState<Subcategory | null>(null)
  const [subName, setSubName] = useState("")
  const [subCategoryId, setSubCategoryId] = useState("")
  const [subDeleteTarget, setSubDeleteTarget] = useState<Subcategory | null>(null)

  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()
  const deleteCategory = useDeleteCategory()
  const createSubcategory = useCreateSubcategory()
  const updateSubcategory = useUpdateSubcategory()
  const deleteSubcategory = useDeleteSubcategory()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/v1/admin/categories"] })
    queryClient.invalidateQueries({ queryKey: ["/v1/admin/subcategories"] })
  }

  // Drag-and-drop reordering (HTML5 native). Optimistic local state mirrors
  // server response; reset whenever the query returns fresh data.
  const [orderedCats, setOrderedCats] = useState<Category[]>(categories)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  useEffect(() => {
    setOrderedCats(categories)
  }, [categories])

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) => reorderCategoriesApi(orderedIds),
    onSuccess: () => {
      toast.success("Ordem salva")
      invalidate()
    },
    onError: (e) => {
      toast.error((e as Error)?.message || "Erro ao salvar ordem")
      setOrderedCats(categories)
    },
  })

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    if (!canUpdate) return
    setDragIndex(idx)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    if (idx !== dragOverIndex) setDragOverIndex(idx)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const handleDrop = (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === dropIdx) {
      handleDragEnd()
      return
    }
    const next = [...orderedCats]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(dropIdx, 0, moved)
    setOrderedCats(next)
    const ids = next.map((c) => c.id).filter((id): id is string => typeof id === "string")
    reorderMutation.mutate(ids)
    handleDragEnd()
  }

  const openCreateCategory = () => {
    setCatEditing(null)
    setCatName("")
    setCatDialogOpen(true)
  }

  const openEditCategory = (cat: Category) => {
    setCatEditing(cat)
    setCatName(cat.name ?? "")
    setCatDialogOpen(true)
  }

  const handleCategorySubmit = () => {
    const name = catName.trim()
    if (!name) { toast.error("Nome e obrigatorio"); return }
    if (catEditing?.id) {
      updateCategory.mutate(
        { categoryId: catEditing.id, data: { name } },
        {
          onSuccess: () => {
            toast.success("Categoria atualizada")
            setCatDialogOpen(false)
            invalidate()
          },
          onError: (e) => toast.error((e as Error)?.message || "Erro ao atualizar categoria"),
        },
      )
    } else {
      createCategory.mutate(
        { data: { name } },
        {
          onSuccess: () => {
            toast.success("Categoria criada")
            setCatDialogOpen(false)
            invalidate()
          },
          onError: (e) => toast.error((e as Error)?.message || "Erro ao criar categoria"),
        },
      )
    }
  }

  const handleToggleActive = (cat: Category) => {
    if (!cat.id) return
    const nextActive = !cat.isActive
    updateCategory.mutate(
      { categoryId: cat.id, data: { isActive: nextActive } },
      {
        onSuccess: () => {
          toast.success(nextActive ? "Categoria ativada" : "Categoria desativada")
          invalidate()
        },
        onError: (e) => toast.error((e as Error)?.message || "Erro ao alterar status"),
      },
    )
  }

  const handleCategoryDelete = () => {
    if (!catDeleteTarget?.id) return
    deleteCategory.mutate(
      { categoryId: catDeleteTarget.id },
      {
        onSuccess: () => {
          toast.success("Categoria removida")
          setCatDeleteTarget(null)
          invalidate()
        },
        onError: (e) => toast.error((e as Error)?.message || "Erro ao remover categoria"),
      },
    )
  }

  const openCreateSubcategory = (categoryId: string) => {
    setSubEditing(null)
    setSubName("")
    setSubCategoryId(categoryId)
    setSubDialogOpen(true)
  }

  const openEditSubcategory = (sub: Subcategory) => {
    setSubEditing(sub)
    setSubName(sub.name ?? "")
    setSubCategoryId(sub.categoryId ?? "")
    setSubDialogOpen(true)
  }

  const handleSubcategorySubmit = () => {
    const name = subName.trim()
    if (!name) { toast.error("Nome e obrigatorio"); return }
    if (!subCategoryId) { toast.error("Categoria pai e obrigatoria"); return }

    if (subEditing?.id) {
      updateSubcategory.mutate(
        {
          subcategoryId: subEditing.id,
          data: { name, categoryId: subCategoryId },
        },
        {
          onSuccess: () => {
            toast.success("Subcategoria atualizada")
            setSubDialogOpen(false)
            invalidate()
          },
          onError: (e) => toast.error((e as Error)?.message || "Erro ao atualizar subcategoria"),
        },
      )
    } else {
      createSubcategory.mutate(
        { data: { name, categoryId: subCategoryId } },
        {
          onSuccess: () => {
            toast.success("Subcategoria criada")
            setSubDialogOpen(false)
            invalidate()
          },
          onError: (e) => toast.error((e as Error)?.message || "Erro ao criar subcategoria"),
        },
      )
    }
  }

  const handleSubcategoryDelete = () => {
    if (!subDeleteTarget?.id) return
    deleteSubcategory.mutate(
      { subcategoryId: subDeleteTarget.id },
      {
        onSuccess: () => {
          toast.success("Subcategoria removida")
          setSubDeleteTarget(null)
          invalidate()
        },
        onError: (e) => toast.error((e as Error)?.message || "Erro ao remover subcategoria"),
      },
    )
  }

  const catSubmitPending = createCategory.isPending || updateCategory.isPending
  const subSubmitPending = createSubcategory.isPending || updateSubcategory.isPending

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categorias"
        description="Gerenciar categorias e subcategorias de eventos"
        actions={
          canCreate ? (
            <Button onClick={openCreateCategory}>
              <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
              Adicionar Categoria
            </Button>
          ) : null
        }
      />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[180px] animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : orderedCats.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nenhuma categoria cadastrada.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orderedCats.map((cat: Category, idx: number) => {
            const subs = subcategories.filter((s: Subcategory) => s.categoryId === cat.id)
            const system = isSystemCategory(cat)
            const togglePending = updateCategory.isPending
            const isDragging = dragIndex === idx
            const isDropTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx
            return (
              <Card
                key={cat.id}
                draggable={canUpdate}
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDrop={(e) => handleDrop(e, idx)}
                onDragEnd={handleDragEnd}
                className={`transition-all ${canUpdate ? "cursor-grab active:cursor-grabbing" : ""} ${isDragging ? "opacity-40 scale-[0.98]" : ""} ${isDropTarget ? "ring-2 ring-emerald-500/60 border-emerald-500/40" : ""}`}
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">{cat.name}</CardTitle>
                    {system && (
                      <Badge variant="outline" className="border-amber-500/40 text-[10px] text-amber-400">
                        Sistema
                      </Badge>
                    )}
                  </div>
                  <StatusBadge status={cat.isActive ? "active" : "inactive"} />
                </CardHeader>
                <CardContent>
                  <div className="mb-3 text-sm text-muted-foreground">
                    {cat.eventCount ?? 0} eventos
                  </div>
                  {subs.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {subs.map((sub) => (
                        <div
                          key={sub.id}
                          className="group inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs hover:bg-accent"
                        >
                          <span
                            className={canUpdate ? "cursor-pointer" : ""}
                            onClick={canUpdate ? () => openEditSubcategory(sub) : undefined}
                            title={canUpdate ? "Editar subcategoria" : undefined}
                          >
                            {sub.name}
                          </span>
                          {canUpdate && (
                            <button
                              type="button"
                              className="ml-1 text-muted-foreground opacity-60 hover:text-red-500 hover:opacity-100"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSubDeleteTarget(sub)
                              }}
                              title="Remover subcategoria"
                              aria-label="Remover subcategoria"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canUpdate && (
                      <Button size="sm" variant="outline" onClick={() => openEditCategory(cat)}>
                        Editar
                      </Button>
                    )}
                    {canCreate && cat.id && (
                      <Button size="sm" variant="outline" onClick={() => openCreateSubcategory(cat.id!)}>
                        Adicionar Sub
                      </Button>
                    )}
                    {canUpdate && (
                      <Button
                        size="sm"
                        variant="outline"
                        className={cat.isActive ? "text-amber-500 hover:bg-amber-500/10" : "text-emerald-500 hover:bg-emerald-500/10"}
                        onClick={() => handleToggleActive(cat)}
                        disabled={togglePending}
                      >
                        {cat.isActive ? "Desativar" : "Ativar"}
                      </Button>
                    )}
                    {canUpdate && cat.isActive && !system && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-500 hover:bg-red-500/10"
                        onClick={() => setCatDeleteTarget(cat)}
                      >
                        Remover
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{catEditing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
            <DialogDescription>
              {catEditing
                ? "Atualize o nome da categoria."
                : "Crie uma nova categoria de eventos."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <FloatingInput
              label="Nome *"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              maxLength={120}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialogOpen(false)} disabled={catSubmitPending}>
              Cancelar
            </Button>
            <Button onClick={handleCategorySubmit} disabled={catSubmitPending || !catName.trim()}>
              {catSubmitPending ? "Salvando..." : catEditing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={subDialogOpen} onOpenChange={setSubDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{subEditing ? "Editar Subcategoria" : "Nova Subcategoria"}</DialogTitle>
            <DialogDescription>
              {(() => {
                const parent = categories.find((c) => c.id === subCategoryId)
                return parent ? <>Categoria pai: <strong>{parent.name}</strong></> : null
              })()}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <FloatingInput
              label="Nome *"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              maxLength={120}
            />
            {subEditing && canUpdate && subEditing.id && (
              <Button
                variant="outline"
                size="sm"
                className="text-red-500 hover:bg-red-500/10"
                onClick={() => {
                  setSubDeleteTarget(subEditing)
                  setSubDialogOpen(false)
                }}
              >
                Remover subcategoria
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubDialogOpen(false)} disabled={subSubmitPending}>
              Cancelar
            </Button>
            <Button onClick={handleSubcategorySubmit} disabled={subSubmitPending || !subName.trim()}>
              {subSubmitPending ? "Salvando..." : subEditing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!catDeleteTarget} onOpenChange={(open) => !open && setCatDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover categoria</AlertDialogTitle>
            <AlertDialogDescription>
              Desativar <strong>{catDeleteTarget?.name}</strong>? Ela nao sera mais exibida no app mas os eventos existentes permanecem.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCategory.isPending}>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={handleCategoryDelete} disabled={deleteCategory.isPending}>
              {deleteCategory.isPending ? "Removendo..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!subDeleteTarget} onOpenChange={(open) => !open && setSubDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover subcategoria</AlertDialogTitle>
            <AlertDialogDescription>
              Desativar <strong>{subDeleteTarget?.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteSubcategory.isPending}>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubcategoryDelete} disabled={deleteSubcategory.isPending}>
              {deleteSubcategory.isPending ? "Removendo..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
