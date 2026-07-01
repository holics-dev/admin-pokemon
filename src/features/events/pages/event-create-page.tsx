import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { PlusSignIcon, SolarIcon } from "@/lib/icons"
import { PageHeader } from "@/components/page-header"
import { EventEntriesToggleButton } from "@/features/events/components/event-entries-toggle-button"
import { DatePicker } from "@/components/date-picker"
import { TimePicker } from "@/components/time-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { httpClient } from "@/lib/http-client"
import { getGetEventsQueryKey } from "@/api/generated/endpoints/events/events"

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

interface LocalCategory {
  id: string
  name: string
}

interface EventDetail {
  title?: string
  subtitle?: string | null
  ticker?: string
  categoryId?: string
  imageUrl?: string | null
  rulesSummary?: string | null
  isTrending?: boolean
  isNew?: boolean
  showOnTop?: boolean
  closeAt?: string | null
  entriesCloseAt?: string | null
  maxOrderAmount?: number | null
  singleSide?: "yes" | "no" | null
  marketsCount?: number
  metaData?: Record<string, unknown> | null
}

interface MarketDraft {
  key: string
  title: string
  imageUrl: string
  useEventImage: boolean
  uploading: boolean
  manualYes: string
  manualNo: string
}

const TICKER_SUFFIX_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const TICKER_RE = /^MKT-[A-Z0-9-]+-[A-Z0-9]{8}$/
const TICKER_MAX_LEN = 100
const TICKER_SLUG_MAX_LEN = TICKER_MAX_LEN - 4 - 1 - 8

function normalizeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

function randomTickerSuffix(): string {
  let suffix = ""
  for (let i = 0; i < 8; i++) {
    suffix += TICKER_SUFFIX_ALPHABET[Math.floor(Math.random() * TICKER_SUFFIX_ALPHABET.length)]
  }
  return suffix
}

function buildFullTicker(title: string): string {
  let slug = normalizeSlug(title)
  if (slug.length > TICKER_SLUG_MAX_LEN) {
    slug = slug.slice(0, TICKER_SLUG_MAX_LEN).replace(/-+$/, "")
  }
  return slug ? `MKT-${slug}-${randomTickerSuffix()}` : ""
}

function isoToBrtParts(iso: string): { date: string; time: string } {
  const shifted = new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000)
  const s = shifted.toISOString()
  return { date: s.slice(0, 10), time: s.slice(11, 16) }
}

async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append("file", file)
  const response = await fetch(`${API_BASE_URL}/v1/admin/events/upload-image`, {
    method: "POST",
    credentials: "include",
    body: formData,
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(body?.error?.message ?? "Falha no upload da imagem")
  }
  const json = (await response.json()) as { upload: { url: string } }
  return json.upload.url
}

function newMarketDraft(): MarketDraft {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: "",
    imageUrl: "",
    useEventImage: true,
    uploading: false,
    manualYes: "",
    manualNo: "",
  }
}

const MANUAL_ASK_MIN = 8
const MANUAL_ASK_MAX = 99
const MANUAL_SUM_MIN = 108
const MANUAL_SUM_MAX = 125
const MAX_ORDER_LIMIT_REAIS = 100

function errMsg(e: unknown, fallback: string): string {
  const data = (e as { data?: { error?: { message?: string } } })?.data
  return data?.error?.message ?? (e as Error)?.message ?? fallback
}

type ManualOddsResult =
  | { ok: true; yesAsk: number; noAsk: number; rtp: number }
  | { ok: false; error: string | null }

function multToAsk(value: string): number | null {
  const m = Number(value.replace(",", "."))
  if (!Number.isFinite(m) || m <= 1) return null
  return Math.round(100 / m)
}

function computeManualOdds(yesMult: string, noMult: string, bypassRtp = false): ManualOddsResult {
  if (!yesMult.trim() && !noMult.trim()) return { ok: false, error: null }
  const yesAsk = multToAsk(yesMult)
  const noAsk = multToAsk(noMult)
  if (yesAsk == null || noAsk == null) return { ok: false, error: "Informe as duas odds (payout > 1.00)." }
  if (yesAsk < MANUAL_ASK_MIN || yesAsk > MANUAL_ASK_MAX || noAsk < MANUAL_ASK_MIN || noAsk > MANUAL_ASK_MAX) {
    return { ok: false, error: `Payout deve ficar entre ${(100 / MANUAL_ASK_MAX).toFixed(2)}x e ${(100 / MANUAL_ASK_MIN).toFixed(2)}x.` }
  }
  const sum = yesAsk + noAsk
  const rtp = (100 / sum) * 100
  if (!bypassRtp && (sum < MANUAL_SUM_MIN || sum > MANUAL_SUM_MAX)) {
    return { ok: false, error: `RTP ${rtp.toFixed(1)}% fora da faixa segura (${((100 / MANUAL_SUM_MAX) * 100).toFixed(0)}%–${((100 / MANUAL_SUM_MIN) * 100).toFixed(0)}%). Ajuste as odds.` }
  }
  return { ok: true, yesAsk, noAsk, rtp }
}

function ManualOddsFields({
  yes,
  no,
  onYes,
  onNo,
  bypassRtp = false,
}: {
  yes: string
  no: string
  onYes: (v: string) => void
  onNo: (v: string) => void
  bypassRtp?: boolean
}) {
  const r = computeManualOdds(yes, no, bypassRtp)
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium mb-1 block">Odd Sim (payout)</label>
          <Input value={yes} onChange={(e) => onYes(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="ex: 1.80" inputMode="decimal" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block">Odd Não (payout)</label>
          <Input value={no} onChange={(e) => onNo(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="ex: 1.75" inputMode="decimal" />
        </div>
      </div>
      {r.ok ? (
        <p className="text-xs text-emerald-500">
          RTP da casa: {r.rtp.toFixed(1)}% — Sim {(100 / r.yesAsk).toFixed(2)}x / Não {(100 / r.noAsk).toFixed(2)}x
        </p>
      ) : r.error ? (
        <p className="text-xs text-red-500">{r.error}</p>
      ) : null}
    </div>
  )
}

function ImageField({
  url,
  uploading,
  onUpload,
  onRemove,
  label,
  size = "lg",
}: {
  url: string
  uploading: boolean
  onUpload: (file: File) => void
  onRemove: () => void
  label: string
  size?: "lg" | "sm"
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dim = size === "lg" ? "size-24" : "size-16"

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onUpload(file)
          e.target.value = ""
        }}
      />
      {url ? (
        <div className="flex items-center gap-3">
          <img src={url} alt="" className={`${dim} rounded-lg object-cover border border-white/[0.08]`} />
          <div className="flex flex-col items-start gap-1">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? "Enviando..." : "Trocar imagem"}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-red-500" onClick={onRemove} disabled={uploading}>
              Remover
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`${dim} rounded-lg border border-dashed border-white/[0.12] flex items-center justify-center bg-white/[0.02] hover:bg-white/[0.04] transition-colors text-xs text-muted-foreground px-2 text-center`}
        >
          {uploading ? "Enviando..." : label}
        </button>
      )}
    </div>
  )
}

export function EventCreatePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { eventId } = useParams()
  const isEdit = !!eventId

  const [title, setTitle] = useState("")
  const [ticker, setTicker] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [subtitle, setSubtitle] = useState("")
  const [rules, setRules] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [imageUploading, setImageUploading] = useState(false)
  const [closeDate, setCloseDate] = useState("")
  const [closeTime, setCloseTime] = useState("23:59")
  const [entriesCloseDate, setEntriesCloseDate] = useState("")
  const [entriesCloseTime, setEntriesCloseTime] = useState("23:59")
  const [maxOrderAmount, setMaxOrderAmount] = useState("")

  const [isTrending, setIsTrending] = useState(false)
  const [isNew, setIsNew] = useState(true)
  const [showOnTop, setShowOnTop] = useState(false)

  const [singleQuestion, setSingleQuestion] = useState(true)
  const [markets, setMarkets] = useState<MarketDraft[]>([])

  const [variationDisabled, setVariationDisabled] = useState(false)
  const [manualOdds, setManualOdds] = useState(false)
  const [bypassRtp, setBypassRtp] = useState(false)
  const [manualYes, setManualYes] = useState("")
  const [manualNo, setManualNo] = useState("")
  const [singleSide, setSingleSide] = useState<"" | "yes" | "no">("")
  const [singleSideOdd, setSingleSideOdd] = useState("")
  const [limitOrder, setLimitOrder] = useState(false)
  const [singleOrderValue, setSingleOrderValue] = useState("")
  const [marketCount, setMarketCount] = useState(0)

  const [submitting, setSubmitting] = useState(false)

  const { data: categoriesResponse } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => httpClient<{ categories: LocalCategory[] }>("/v1/admin/categories"),
    staleTime: 60_000,
  })
  const localCategories = (categoriesResponse as Record<string, unknown>)?.categories as LocalCategory[] ?? []

  const { data: eventDetailResponse } = useQuery({
    queryKey: ["admin-event-detail", eventId],
    queryFn: () => httpClient<{ event: EventDetail }>(`/v1/admin/events/${eventId}`),
    enabled: isEdit,
  })

  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    const ev = (eventDetailResponse as { event?: EventDetail } | undefined)?.event
    if (!isEdit || !ev || hydrated) return
    setTitle(ev.title ?? "")
    setTicker(ev.ticker ?? "")
    setCategoryId(ev.categoryId ?? "")
    setSubtitle(ev.subtitle ?? "")
    setRules(ev.rulesSummary ?? "")
    setImageUrl(ev.imageUrl ?? "")
    setIsTrending(ev.isTrending ?? false)
    setIsNew(ev.isNew ?? false)
    setShowOnTop(ev.showOnTop ?? false)
    if (ev.closeAt) {
      const { date, time } = isoToBrtParts(ev.closeAt)
      setCloseDate(date)
      setCloseTime(time)
    }
    if (ev.entriesCloseAt) {
      const ep = isoToBrtParts(ev.entriesCloseAt)
      setEntriesCloseDate(ep.date)
      setEntriesCloseTime(ep.time)
    }
    setMaxOrderAmount(ev.maxOrderAmount != null ? String(ev.maxOrderAmount / 100).replace(".", ",") : "")
    const meta = (ev.metaData ?? {}) as Record<string, unknown>
    setVariationDisabled(meta["variation_disabled"] === true)
    setSingleSide(ev.singleSide === "yes" || ev.singleSide === "no" ? ev.singleSide : "")
    setMarketCount(typeof ev.marketsCount === "number" ? ev.marketsCount : 0)
    const soa = meta["single_order_amount"]
    if (typeof soa === "number") {
      setLimitOrder(true)
      setSingleOrderValue(String(soa / 100).replace(".", ","))
    }
    setHydrated(true)
  }, [isEdit, eventDetailResponse, hydrated])

  const maxOrderReais = maxOrderAmount.trim() === "" ? null : Number(maxOrderAmount.replace(",", "."))
  const maxOrderValid =
    maxOrderReais === null ||
    (Number.isFinite(maxOrderReais) && maxOrderReais > 0 && maxOrderReais <= MAX_ORDER_LIMIT_REAIS)
  const singleAsk = multToAsk(singleSideOdd)
  const singleAskInRange = singleAsk != null && singleAsk >= MANUAL_ASK_MIN && singleAsk <= MANUAL_ASK_MAX
  const singleSideSum =
    singleAsk != null ? singleAsk + Math.min(MANUAL_ASK_MAX, Math.max(MANUAL_ASK_MIN, 114 - singleAsk)) : null
  const singleSideOddValid =
    singleAskInRange &&
    (bypassRtp || (singleSideSum != null && singleSideSum >= MANUAL_SUM_MIN && singleSideSum <= MANUAL_SUM_MAX))
  const manualOddsValid =
    isEdit || !manualOdds
      ? true
      : singleSide !== ""
        ? singleSideOddValid
        : singleQuestion
          ? computeManualOdds(manualYes, manualNo, bypassRtp).ok
          : markets
              .filter((m) => m.title.trim().length > 0)
              .every((m) => computeManualOdds(m.manualYes, m.manualNo, bypassRtp).ok)
  const singleOrderReais = singleOrderValue.trim() === "" ? null : Number(singleOrderValue.replace(",", "."))
  const singleOrderValid =
    !limitOrder
      ? true
      : maxOrderAmount.trim() !== ""
        ? true
        : singleOrderReais !== null &&
          Number.isFinite(singleOrderReais) &&
          singleOrderReais > 0 &&
          singleOrderReais <= MAX_ORDER_LIMIT_REAIS
  const entriesCloseValid =
    !entriesCloseDate ||
    !closeDate ||
    new Date(`${entriesCloseDate}T${entriesCloseTime || "23:59"}:00-03:00`).getTime() <=
      new Date(`${closeDate}T${closeTime || "23:59"}:00-03:00`).getTime()
  const canSubmit =
    title.trim().length > 0 &&
    entriesCloseValid &&
    (isEdit ? ticker.trim().length > 0 : TICKER_RE.test(ticker) && ticker.length <= TICKER_MAX_LEN) &&
    categoryId.length > 0 &&
    !imageUploading &&
    maxOrderValid &&
    manualOddsValid &&
    singleOrderValid &&
    !markets.some((m) => m.uploading)

  function getMaxOrderCents(): number | null {
    const trimmed = maxOrderAmount.trim()
    if (trimmed === "") return null
    const reais = Number(trimmed.replace(",", "."))
    if (!Number.isFinite(reais) || reais <= 0) return null
    return Math.round(reais * 100)
  }

  function getSingleOrderCents(): number | null {
    const trimmed = singleOrderValue.trim()
    if (trimmed === "") return null
    const reais = Number(trimmed.replace(",", "."))
    if (!Number.isFinite(reais) || reais <= 0) return null
    return Math.round(reais * 100)
  }

  function singleSideManualOdds(): { yesAsk: number; noAsk: number } | null {
    if (singleSide === "" || !manualOdds || singleAsk == null) return null
    const other = Math.min(MANUAL_ASK_MAX, Math.max(MANUAL_ASK_MIN, 114 - singleAsk))
    return singleSide === "yes" ? { yesAsk: singleAsk, noAsk: other } : { yesAsk: other, noAsk: singleAsk }
  }

  async function handleEventImage(file: File) {
    setImageUploading(true)
    try {
      const url = await uploadImage(file)
      setImageUrl(url)
    } catch (e) {
      toast.error(errMsg(e, "Erro no upload"))
    } finally {
      setImageUploading(false)
    }
  }

  function updateMarket(key: string, patch: Partial<MarketDraft>) {
    setMarkets((prev) => prev.map((m) => (m.key === key ? { ...m, ...patch } : m)))
  }

  async function handleMarketImage(key: string, file: File) {
    updateMarket(key, { uploading: true })
    try {
      const url = await uploadImage(file)
      updateMarket(key, { imageUrl: url, uploading: false })
    } catch (e) {
      updateMarket(key, { uploading: false })
      toast.error(errMsg(e, "Erro no upload"))
    }
  }

  async function handleSubmit() {
    if (!canSubmit) return

    if (isEdit) {
      setSubmitting(true)
      try {
        await httpClient(`/v1/admin/events/${eventId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: title.trim(),
            subtitle: subtitle.trim() || null,
            ticker,
            categoryId,
            rulesSummary: rules.trim() || null,
            imageUrl: imageUrl || null,
            isTrending,
            isNew,
            showOnTop,
            closeAt: closeDate ? `${closeDate}T${closeTime || "23:59"}:00-03:00` : null,
            entriesCloseAt: entriesCloseDate ? `${entriesCloseDate}T${entriesCloseTime || "23:59"}:00-03:00` : null,
            maxOrderAmount: getMaxOrderCents(),
            variationDisabled,
            singleSide: singleSide || null,
            singleOrderAmount: limitOrder ? (getMaxOrderCents() ?? getSingleOrderCents()) : null,
          }),
        })
        toast.success("Evento atualizado com sucesso")
        queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
        navigate("/events")
      } catch (e) {
        toast.error(errMsg(e, "Erro ao atualizar evento"))
      } finally {
        setSubmitting(false)
      }
      return
    }

    const payloadMarkets = (singleQuestion || singleSide !== "")
      ? []
      : markets
          .filter((m) => m.title.trim().length > 0)
          .map((m) => {
            const odds = manualOdds ? computeManualOdds(m.manualYes, m.manualNo, bypassRtp) : null
            return {
              title: m.title.trim(),
              imageUrl: m.useEventImage ? undefined : m.imageUrl || undefined,
              manualOdds: odds && odds.ok ? { yesAsk: odds.yesAsk, noAsk: odds.noAsk } : undefined,
            }
          })

    if (!singleQuestion && payloadMarkets.length === 0) {
      toast.error("Adicione ao menos um mercado, ou ative “Pergunta única”")
      return
    }

    const eventManualOdds =
      singleSide !== ""
        ? singleSideManualOdds()
        : singleQuestion && manualOdds
          ? (() => {
              const r = computeManualOdds(manualYes, manualNo, bypassRtp)
              return r.ok ? { yesAsk: r.yesAsk, noAsk: r.noAsk } : null
            })()
          : null

    setSubmitting(true)
    try {
      await httpClient("/v1/admin/events/create-with-markets", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          ticker,
          categoryId,
          rulesSummary: rules.trim() || undefined,
          imageUrl: imageUrl || undefined,
          isTrending,
          isNew,
          showOnTop,
          closeAt: closeDate ? `${closeDate}T${closeTime || "23:59"}:00-03:00` : undefined,
          entriesCloseAt: entriesCloseDate ? `${entriesCloseDate}T${entriesCloseTime || "23:59"}:00-03:00` : undefined,
          maxOrderAmount: getMaxOrderCents(),
          variationDisabled,
          bypassRtp,
          manualOdds: eventManualOdds ?? undefined,
          singleSide: singleSide || undefined,
          singleOrderAmount: limitOrder ? (getMaxOrderCents() ?? getSingleOrderCents()) : undefined,
          markets: payloadMarkets,
        }),
      })
      toast.success("Evento criado com sucesso")
      queryClient.invalidateQueries({ queryKey: getGetEventsQueryKey() })
      navigate("/events")
    } catch (e) {
      toast.error(errMsg(e, "Erro ao criar evento"))
    } finally {
      setSubmitting(false)
    }
  }

  if (isEdit && !hydrated) {
    return (
      <div className="space-y-6 max-w-3xl">
        <PageHeader
          title="Editar Evento"
          description="Carregando dados do evento..."
          actions={
            <Button variant="outline" onClick={() => navigate("/events")}>
              Voltar
            </Button>
          }
        />
        <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">Carregando evento...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title={isEdit ? "Editar Evento" : "Criar Evento"}
        description={isEdit ? "Altere as informações do evento" : "Crie um evento com seus mercados e odds geradas automaticamente"}
        actions={
          <div className="flex items-center gap-2">
            {isEdit && eventId &&
              !(eventDetailResponse as { event?: { resolved?: boolean } } | undefined)?.event?.resolved && (
              <EventEntriesToggleButton
                eventId={eventId}
                title={title || "este evento"}
                entriesDisabled={
                  (eventDetailResponse as { event?: { entriesDisabledAt?: string | null } } | undefined)?.event
                    ?.entriesDisabledAt != null
                }
              />
            )}
            <Button variant="outline" onClick={() => navigate("/events")}>
              Voltar
            </Button>
          </div>
        }
      />

      <div className="rounded-lg border bg-card p-6 space-y-5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Evento</h3>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Imagem do evento</label>
          <ImageField
            url={imageUrl}
            uploading={imageUploading}
            onUpload={handleEventImage}
            onRemove={() => setImageUrl("")}
            label="Adicionar imagem"
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Título</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: A China vai banir o Bitcoin até 2027?" maxLength={200} />
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Categoria</label>
          <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione">
                {() => localCategories.find((c) => c.id === categoryId)?.name ?? "Selecione"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {localCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Ticker</label>
          {isEdit ? (
            <>
              <Input value={ticker} disabled />
              <p className="text-xs text-muted-foreground mt-1.5">O ticker é definido na criação e não pode ser alterado.</p>
            </>
          ) : (
            <>
              <div className="flex gap-2">
                <Input
                  className="flex-1"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "-").replace(/-+/g, "-"))}
                  placeholder="MKT-NOBEL-PEACE-PRIZE-WINNER-2026-MQNJ0A4W"
                  maxLength={100}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!title.trim()}
                  onClick={() => setTicker(buildFullTicker(title))}
                >
                  Gerar Ticker
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Começa com <span className="font-medium text-foreground">MKT-</span> e termina com um ID de 8 caracteres (ex: <span className="font-medium text-foreground">MQNJ0A4W</span>). Use “Gerar Ticker” a partir do título.
              </p>
            </>
          )}
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Subtítulo</label>
          <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Opcional" maxLength={300} />
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Regras e detalhes</label>
          <Textarea value={rules} onChange={(e) => setRules(e.target.value)} rows={4} placeholder="Como o evento resolve, fontes, prazos..." maxLength={5000} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Fechamento do evento</label>
            <DatePicker value={closeDate} onChange={setCloseDate} placeholder="Selecionar data (opcional)" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Hora (BRT)</label>
            <TimePicker value={closeTime} onChange={setCloseTime} disabled={!closeDate} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground -mt-2">Quando bate, o evento é desativado. A resolução é sempre manual.</p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Encerramento das entradas</label>
            <DatePicker value={entriesCloseDate} onChange={setEntriesCloseDate} placeholder="Opcional — automático" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Hora (BRT)</label>
            <TimePicker value={entriesCloseTime} onChange={setEntriesCloseTime} disabled={!entriesCloseDate} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground -mt-2">
          Quando bate, para de aceitar apostas automaticamente (igual ao manual). O evento segue ativo até o fechamento. Deve ser ≤ o fechamento.
        </p>
        {!entriesCloseValid && (
          <p className="text-xs text-red-500 -mt-1">O encerramento das entradas deve ser antes ou igual ao fechamento do evento.</p>
        )}

        <div>
          <label className="text-sm font-medium mb-1.5 block">Limite por ordem (R$)</label>
          <Input
            value={maxOrderAmount}
            onChange={(e) => setMaxOrderAmount(e.target.value.replace(/[^\d,]/g, ""))}
            placeholder="Opcional — vazio = sem limite"
            inputMode="decimal"
          />
          <p className="text-xs text-muted-foreground mt-1.5">
            Vale para <span className="font-medium text-foreground">todos os mercados</span> deste evento. Vazio = sem limite (usa o teto global). Só restringe abaixo do teto global do sistema.
          </p>
          {maxOrderAmount.trim() !== "" && !maxOrderValid && (
            <p className="text-xs text-red-500 mt-1">Limite por ordem deve ficar entre R$1,00 e R$100,00.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={isTrending} onCheckedChange={setIsTrending} /> Trending
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={isNew} onCheckedChange={setIsNew} /> Novo
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={showOnTop} onCheckedChange={setShowOnTop} /> Destaque
          </label>
        </div>
      </div>

      {isEdit && (
      <div className="rounded-lg border bg-card p-6 space-y-5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Configurações do evento</h3>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={variationDisabled} onCheckedChange={setVariationDisabled} /> Desativar variação (odd fixa)
          </label>
          <p className="text-xs text-muted-foreground">
            {variationDisabled
              ? "Odd fixa: todos recebem a mesma odd, sem variar com as entradas no Sim/Não."
              : "A odd varia normalmente conforme as entradas."}
          </p>
        </div>

        {marketCount <= 1 && (
          <div className="border-t border-white/[0.08] pt-4 space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={singleSide !== ""} onCheckedChange={(v) => setSingleSide(v ? "yes" : "")} /> Mercado de lado único (só Sim ou só Não)
            </label>
            {singleSide !== "" && (
              <div className="flex gap-2">
                <Button type="button" variant={singleSide === "yes" ? "default" : "outline"} size="sm" onClick={() => setSingleSide("yes")}>
                  Só Sim
                </Button>
                <Button type="button" variant={singleSide === "no" ? "default" : "outline"} size="sm" onClick={() => setSingleSide("no")}>
                  Só Não
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Só o lado escolhido fica negociável (o backend bloqueia o outro, até via API). A odd atual é mantida.
            </p>
          </div>
        )}

        <div className="border-t border-white/[0.08] pt-4 space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={limitOrder} onCheckedChange={setLimitOrder} /> Limitar a 1 ordem por conta
          </label>
          {limitOrder && (
            maxOrderAmount.trim() !== "" ? (
              <p className="text-xs text-muted-foreground">
                Cada conta faz <span className="font-medium text-foreground">no máximo 1 ordem</span> no evento todo, usando o <span className="font-medium text-foreground">Limite por ordem (R$ {maxOrderAmount})</span> acima como teto.
              </p>
            ) : (
              <div>
                <label className="text-xs font-medium mb-1 block">Valor máximo da ordem (R$)</label>
                <Input
                  value={singleOrderValue}
                  onChange={(e) => setSingleOrderValue(e.target.value.replace(/[^\d,]/g, ""))}
                  placeholder="ex: 10,00"
                  inputMode="decimal"
                  className="max-w-[12rem]"
                />
                {singleOrderValue.trim() !== "" && !singleOrderValid && (
                  <p className="text-xs text-red-500 mt-1">Valor deve ficar entre R$1,00 e R$100,00.</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Cada conta faz no máximo 1 ordem no evento todo, de até esse valor.
                </p>
              </div>
            )
          )}
        </div>
      </div>
      )}

      {!isEdit && (
      <div className="rounded-lg border bg-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Mercados</h3>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={singleQuestion} onCheckedChange={setSingleQuestion} disabled={singleSide !== ""} /> Pergunta única (Sim/Não)
          </label>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-white/[0.08] pt-4">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={manualOdds} onCheckedChange={setManualOdds} /> Definir odds manualmente
          </label>
          {manualOdds && (
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={bypassRtp} onCheckedChange={setBypassRtp} /> Sem trava de RTP (promocional)
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={variationDisabled} onCheckedChange={setVariationDisabled} /> Desativar variação (odd fixa)
          </label>
        </div>

        <div className="border-t border-white/[0.08] pt-4 space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={singleSide !== ""}
              onCheckedChange={(v) => {
                if (v) {
                  setSingleSide("yes")
                  setSingleQuestion(true)
                } else {
                  setSingleSide("")
                  setSingleSideOdd("")
                }
              }}
            />
            Mercado de lado único (só Sim ou só Não)
          </label>
          {singleSide !== "" && (
            <div className="space-y-3 pl-1">
              <div className="flex gap-2">
                <Button type="button" variant={singleSide === "yes" ? "default" : "outline"} size="sm" onClick={() => setSingleSide("yes")}>
                  Só Sim
                </Button>
                <Button type="button" variant={singleSide === "no" ? "default" : "outline"} size="sm" onClick={() => setSingleSide("no")}>
                  Só Não
                </Button>
              </div>
              {manualOdds && (
                <div>
                  <label className="text-xs font-medium mb-1 block">Odd do {singleSide === "yes" ? "Sim" : "Não"} (payout)</label>
                  <Input
                    value={singleSideOdd}
                    onChange={(e) => setSingleSideOdd(e.target.value.replace(/[^\d.,]/g, ""))}
                    placeholder="ex: 1.80"
                    inputMode="decimal"
                    className="max-w-[12rem]"
                  />
                  {singleSideOdd && !singleSideOddValid && (
                    <p className="text-xs text-red-500 mt-1">
                      {singleAskInRange
                        ? `Essa odd é extrema demais e quebra o RTP da casa. Use uma odd um pouco menor ou ligue "Sem trava de RTP".`
                        : `Payout deve ficar entre ${(100 / MANUAL_ASK_MAX).toFixed(2)}x e ${(100 / MANUAL_ASK_MIN).toFixed(2)}x.`}
                    </p>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Só o lado <span className="font-medium text-foreground">{singleSide === "yes" ? "Sim" : "Não"}</span> será negociável (o backend bloqueia o outro lado até via API). Força pergunta única — sem submercados.
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-white/[0.08] pt-4 space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={limitOrder} onCheckedChange={setLimitOrder} /> Limitar a 1 ordem por conta
          </label>
          {limitOrder && (
            maxOrderAmount.trim() !== "" ? (
              <p className="text-xs text-muted-foreground">
                Cada conta faz <span className="font-medium text-foreground">no máximo 1 ordem</span> no evento todo, usando o <span className="font-medium text-foreground">Limite por ordem (R$ {maxOrderAmount})</span> acima como teto.
              </p>
            ) : (
              <div>
                <label className="text-xs font-medium mb-1 block">Valor máximo da ordem (R$)</label>
                <Input
                  value={singleOrderValue}
                  onChange={(e) => setSingleOrderValue(e.target.value.replace(/[^\d,]/g, ""))}
                  placeholder="ex: 10,00"
                  inputMode="decimal"
                  className="max-w-[12rem]"
                />
                {singleOrderValue.trim() !== "" && !singleOrderValid && (
                  <p className="text-xs text-red-500 mt-1">Valor deve ficar entre R$1,00 e R$100,00.</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Cada conta faz <span className="font-medium text-foreground">no máximo 1 ordem</span> no evento todo (qualquer mercado dele), de até esse valor. Dica: se preencher o "Limite por ordem" acima, ele é reutilizado aqui.
                </p>
              </div>
            )
          )}
        </div>

        {singleQuestion ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {manualOdds
                ? "O evento vira uma pergunta Sim/Não — você define as odds abaixo (geração automática desligada)."
                : "O evento vira uma pergunta Sim/Não com odds geradas automaticamente (viés da casa)."}
              {variationDisabled
                ? " Variação desligada: a odd fica fixa e todos recebem a mesma."
                : " As odds se movem por volume."}
            </p>
            {manualOdds && singleSide === "" && (
              <ManualOddsFields yes={manualYes} no={manualNo} onYes={setManualYes} onNo={setManualNo} bypassRtp={bypassRtp} />
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {markets.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum mercado adicionado.</p>
            )}
            {markets.map((m, idx) => (
              <div key={m.key} className="rounded-md border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Mercado {idx + 1}</span>
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => setMarkets((prev) => prev.filter((x) => x.key !== m.key))}>
                    Remover mercado
                  </Button>
                </div>
                <Input
                  value={m.title}
                  onChange={(e) => updateMarket(m.key, { title: e.target.value })}
                  placeholder="Nome do mercado (ex: candidato)"
                  maxLength={200}
                />
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={m.useEventImage}
                    onCheckedChange={(v) => updateMarket(m.key, { useEventImage: v })}
                  />
                  Usar imagem do evento
                </label>
                {!m.useEventImage && (
                  <ImageField
                    url={m.imageUrl}
                    uploading={m.uploading}
                    onUpload={(file) => handleMarketImage(m.key, file)}
                    onRemove={() => updateMarket(m.key, { imageUrl: "" })}
                    label="Imagem do mercado"
                    size="sm"
                  />
                )}
                {manualOdds && (
                  <ManualOddsFields
                    yes={m.manualYes}
                    no={m.manualNo}
                    onYes={(v) => updateMarket(m.key, { manualYes: v })}
                    onNo={(v) => updateMarket(m.key, { manualNo: v })}
                    bypassRtp={bypassRtp}
                  />
                )}
              </div>
            ))}
            <Button variant="outline" onClick={() => setMarkets((prev) => [...prev, newMarketDraft()])}>
              <SolarIcon icon={PlusSignIcon} strokeWidth={2} size={16} />
              Adicionar mercado
            </Button>
          </div>
        )}
      </div>
      )}

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate("/events")} disabled={submitting}>
          Cancelar
        </Button>
        <Button onClick={handleSubmit} disabled={!canSubmit || submitting}>
          {isEdit
            ? submitting
              ? "Salvando..."
              : "Salvar alterações"
            : submitting
              ? "Criando..."
              : "Criar Evento"}
        </Button>
      </div>
    </div>
  )
}
