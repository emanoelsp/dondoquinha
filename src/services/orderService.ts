import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore"
import { db, isFirebaseConfigured } from "../firebase/config"
import {
  listAllProductsFromDb,
  registerStockMovementByAdmin,
} from "./productService"

export type OrderStage = "novo" | "preparando" | "em_transito" | "entregue"

export interface OrderItem {
  id: string
  productId: number
  name: string
  category: string
  color: string
  price: number
  quantity: number
  image: string
}

export interface OrderTrackingStep {
  id: string
  title: string
  description: string
  date: string
  state: "completed" | "current" | "upcoming"
}

export interface EcommerceOrder {
  id: string
  customerName: string
  customerEmail: string
  customerPhone: string
  customerCity: string
  customerState: string
  customerAddress: string
  customerZipCode: string
  createdAt: string
  createdAtIso: string
  updatedAtIso: string
  estimatedDelivery: string
  status: OrderStage
  statusLabel: string
  trackingCode: string
  trackingReleasedAt?: string
  carrier: string
  paymentMethod: string
  subtotal: number
  shipping: number
  total: number
  estimatedCost: number
  couponCode?: string
  discountAmount?: number
  nfeStatus?: "pendente" | "emitida"
  nfeNumber?: string
  nfeSeries?: string
  nfeAccessKey?: string
  nfeIssuedAt?: string
  notes?: string
  items: OrderItem[]
  timeline: OrderTrackingStep[]
  createdByCustomer?: boolean
  createdByAdmin?: boolean
}

export interface ShippingQuoteOption {
  id: string
  carrier: string
  serviceName: string
  price: number
  originalPrice: number
  deliveryDays: number
  estimatedDateLabel: string
  badge?: string
}

const ORDERS_COLLECTION = "pedidos"
const ORDERS_CACHE_STORAGE_KEY = "dondoquinha:orders_catalog_v2_real"
export const ORDERS_UPDATED_EVENT = "dondoquinha:orders-updated"

/**
 * IDs dos pedidos fictícios de demonstração para limpeza automática no Firestore.
 */
const LEGACY_FAKE_ORDER_IDS = new Set([
  "DDQ-2026-0848",
  "DDQ-2026-0847",
  "DDQ-2026-0845",
  "DDQ-2026-0839",
  "DDQ-2026-0842",
  "DDQ-2026-0798",
])

function sanitizeForFirestore<T extends object>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value
    }
  }
  return clean
}

export const ORDER_STAGE_META: Record<
  OrderStage,
  {
    label: string
    shortLabel: string
    customerStatusLabel: string
    description: string
  }
> = {
  novo: {
    label: "Novo Pedido (Aguardando Preparo)",
    shortLabel: "Novos",
    customerStatusLabel: "Pedido Confirmado · Aguardando Preparo",
    description: "Pagamento confirmado. Precisa iniciar separação e produção.",
  },
  preparando: {
    label: "Preparando (Aguardando Despacho)",
    shortLabel: "Preparando",
    customerStatusLabel: "Em Produção & Embalagem Perfumada",
    description:
      "Peças em produção/embalagem. Falta gerar e liberar código de postagem.",
  },
  em_transito: {
    label: "Em Trânsito (Postado c/ Rastreio)",
    shortLabel: "Em Trânsito",
    customerStatusLabel: "Em Trânsito para Entrega",
    description:
      "Código de postagem liberado. Encomenda a caminho do endereço da cliente.",
  },
  entregue: {
    label: "Entregue ao Cliente",
    shortLabel: "Entregues",
    customerStatusLabel: "Pedido Entregue",
    description: "Entrega concluída com sucesso no endereço de destino.",
  },
}

export function formatShortPtDateTime(date = new Date()): string {
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ]
  const day = String(date.getDate()).padStart(2, "0")
  const month = months[date.getMonth()]
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${day} ${month}, ${hours}:${minutes}`
}

export function getOrderDaysWithoutUpdate(order: EcommerceOrder): number {
  if (order.status === "entregue") return 0
  const refIso = order.updatedAtIso || order.createdAtIso
  if (!refIso) return 0
  const parsed = new Date(refIso).getTime()
  if (Number.isNaN(parsed)) return 0
  const diffMs = Math.max(0, Date.now() - parsed)
  return Math.floor(diffMs / (1000 * 60 * 60 * 24))
}

export function getOrderHoursWithoutUpdate(order: EcommerceOrder): number {
  if (order.status === "entregue") return 0
  const refIso = order.updatedAtIso || order.createdAtIso
  if (!refIso) return 0
  const parsed = new Date(refIso).getTime()
  if (Number.isNaN(parsed)) return 0
  const diffMs = Math.max(0, Date.now() - parsed)
  return Math.floor(diffMs / (1000 * 60 * 60))
}

export function isOrderStale(
  order: EcommerceOrder,
  thresholdDays = 2
): boolean {
  if (order.status === "entregue") return false
  return getOrderDaysWithoutUpdate(order) >= thresholdDays
}

export function generateInternalTrackingCode(
  orderId: string,
  carrier: string
): string {
  const numericTail = orderId.replace(/\D/g, "").slice(-4) || "2026"
  const randomDigits = String(Math.floor(10000 + Math.random() * 90000))
  const upperCarrier = carrier.toUpperCase()
  if (upperCarrier.includes("JADLOG")) {
    return `JDL${numericTail}${randomDigits}BR`
  }
  if (upperCarrier.includes("SEDEX")) {
    return `SX${numericTail}${randomDigits}BR`
  }
  return `DDQ${numericTail}${randomDigits}BR`
}

export function buildTimelineForStage(
  stage: OrderStage,
  existingTimeline: OrderTrackingStep[],
  options?: {
    trackingCode?: string
    carrier?: string
    customNote?: string
  }
): OrderTrackingStep[] {
  const nowFormatted = formatShortPtDateTime(new Date())
  const code = options?.trackingCode?.trim() || ""
  const carrier = options?.carrier?.trim() || "Correios"
  const note = options?.customNote?.trim()

  const baseSteps: OrderTrackingStep[] =
    existingTimeline && existingTimeline.length === 5
      ? existingTimeline.map((s) => ({ ...s }))
      : [
          {
            id: "step-1",
            title: "Pedido Recebido",
            description: "Recebemos seu pedido com muito carinho no sistema.",
            date: nowFormatted,
            state: "completed",
          },
          {
            id: "step-2",
            title: "Pagamento Aprovado",
            description:
              "Pagamento confirmado! Seu pedido entrou na fila prioritária.",
            date: nowFormatted,
            state: "completed",
          },
          {
            id: "step-3",
            title: "Produção Artesanal & Embalagem Perfumada",
            description:
              "Cada laço e tiara foi revisado à mão e embalado com nosso cheirinho exclusivo.",
            date: "Aguardando",
            state: "upcoming",
          },
          {
            id: "step-4",
            title: "Em Trânsito para seu Endereço",
            description:
              "Objeto postado e em deslocamento para a unidade de distribuição da sua cidade.",
            date: "Aguardando postagem",
            state: "upcoming",
          },
          {
            id: "step-5",
            title: "Pedido Entregue",
            description:
              "Entrega finalizada no endereço cadastrado da cliente.",
            date: "Aguardando",
            state: "upcoming",
          },
        ]

  if (stage === "novo") {
    baseSteps[0].state = "completed"
    baseSteps[1].state = "current"
    if (note) baseSteps[1].description = note
    baseSteps[2].state = "upcoming"
    baseSteps[2].date = "Aguardando separação"
    baseSteps[3].state = "upcoming"
    baseSteps[3].date = "Aguardando postagem"
    baseSteps[4].state = "upcoming"
    baseSteps[4].date = "Previsto"
  } else if (stage === "preparando") {
    baseSteps[0].state = "completed"
    baseSteps[1].state = "completed"
    baseSteps[2].state = "current"
    baseSteps[2].date = nowFormatted
    baseSteps[2].description =
      note ||
      "Suas peças estão sendo separadas, revisadas à mão e embaladas com nosso cheirinho exclusivo."
    baseSteps[3].state = "upcoming"
    baseSteps[3].date = code ? `Etiqueta ${code} gerada` : "Aguardando despacho"
    baseSteps[4].state = "upcoming"
  } else if (stage === "em_transito") {
    baseSteps[0].state = "completed"
    baseSteps[1].state = "completed"
    baseSteps[2].state = "completed"
    if (baseSteps[2].date.startsWith("Aguardando")) {
      baseSteps[2].date = nowFormatted
    }
    baseSteps[3].state = "current"
    baseSteps[3].date = nowFormatted
    baseSteps[3].description =
      note ||
      (code
        ? `Encomenda postada via ${carrier} (Código de Postagem: ${code}). Acompanhe o deslocamento aqui no sistema.`
        : `Encomenda despachada via ${carrier} e em deslocamento para sua cidade.`)
    baseSteps[4].state = "upcoming"
  } else if (stage === "entregue") {
    baseSteps[0].state = "completed"
    baseSteps[1].state = "completed"
    baseSteps[2].state = "completed"
    baseSteps[3].state = "completed"
    if (baseSteps[3].date.startsWith("Aguardando")) {
      baseSteps[3].date = nowFormatted
    }
    baseSteps[4].state = "completed"
    baseSteps[4].date = `Entregue em ${nowFormatted}`
    baseSteps[4].description =
      note ||
      "Pedido entregue com sucesso no endereço cadastrado! Esperamos que sua pequena ame cada detalhe!"
  }

  return baseSteps
}

function normalizeOrder(
  raw: Partial<EcommerceOrder>,
  fallbackId: string
): EcommerceOrder {
  const status: OrderStage =
    raw.status === "novo" ||
    raw.status === "preparando" ||
    raw.status === "em_transito" ||
    raw.status === "entregue"
      ? raw.status
      : "preparando"

  return {
    id: raw.id || fallbackId,
    customerName: raw.customerName || "Cliente Dondoquinha",
    customerEmail: raw.customerEmail || "cliente@dondoquinha.com.br",
    customerPhone: raw.customerPhone || "(11) 99999-0000",
    customerCity: raw.customerCity || "São Paulo",
    customerState: raw.customerState || "SP",
    customerAddress: raw.customerAddress || "Endereço cadastrado no perfil",
    customerZipCode: raw.customerZipCode || "01000-000",
    createdAt: raw.createdAt || formatShortPtDateTime(new Date()),
    createdAtIso: raw.createdAtIso || new Date().toISOString(),
    updatedAtIso:
      raw.updatedAtIso || raw.createdAtIso || new Date().toISOString(),
    estimatedDelivery: raw.estimatedDelivery || "A definir",
    status,
    statusLabel:
      raw.statusLabel || ORDER_STAGE_META[status].customerStatusLabel,
    trackingCode: raw.trackingCode ?? "",
    trackingReleasedAt: raw.trackingReleasedAt,
    carrier: raw.carrier || "Correios SEDEX",
    paymentMethod: raw.paymentMethod || "PIX (5% OFF aplicado)",
    subtotal: Number(raw.subtotal ?? 0),
    shipping: Number(raw.shipping ?? 0),
    total: Number(raw.total ?? 0),
    estimatedCost: Number(
      raw.estimatedCost ?? Math.round(Number(raw.subtotal ?? 0) * 0.34)
    ),
    couponCode: raw.couponCode,
    discountAmount:
      raw.discountAmount !== undefined ? Number(raw.discountAmount) : undefined,
    nfeStatus:
      raw.nfeStatus === "emitida" ||
      status === "em_transito" ||
      status === "entregue"
        ? "emitida"
        : "pendente",
    nfeNumber:
      raw.nfeNumber ||
      (status === "em_transito" || status === "entregue"
        ? `000.${(raw.id || fallbackId).replace(/\D/g, "").slice(-3) || "850"}`
        : undefined),
    nfeSeries: raw.nfeSeries || "001",
    nfeAccessKey:
      raw.nfeAccessKey ||
      (status === "em_transito" || status === "entregue"
        ? `4226111489230100015555001000000${
            (raw.id || fallbackId).replace(/\D/g, "").slice(-3) || "850"
          }1928374651`
        : undefined),
    nfeIssuedAt:
      raw.nfeIssuedAt ||
      (status === "em_transito" || status === "entregue"
        ? raw.createdAt || formatShortPtDateTime(new Date())
        : undefined),
    notes: raw.notes || "",
    items: Array.isArray(raw.items) ? raw.items : [],
    timeline:
      Array.isArray(raw.timeline) && raw.timeline.length > 0
        ? raw.timeline
        : buildTimelineForStage(status, []),
    createdByCustomer: Boolean(raw.createdByCustomer),
    createdByAdmin: Boolean(raw.createdByAdmin),
  }
}

export function getCachedOrders(): EcommerceOrder[] {
  if (typeof window === "undefined") return []
  const raw = localStorage.getItem(ORDERS_CACHE_STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as EcommerceOrder[]
    if (Array.isArray(parsed)) {
      return parsed
        .filter(
          (item) =>
            !LEGACY_FAKE_ORDER_IDS.has(item.id) ||
            item.createdByCustomer ||
            item.createdByAdmin
        )
        .map((item, idx) => normalizeOrder(item, `DDQ-2026-085${idx}`))
    }
  } catch {
    // fallback
  }
  return []
}

export function saveCachedOrders(orders: EcommerceOrder[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(ORDERS_CACHE_STORAGE_KEY, JSON.stringify(orders))
  window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT))
}

/**
 * Lista todos os pedidos REAIS do Firestore (coleção `pedidos`).
 * Remove automaticamente pedidos fictícios legados que não foram criados por clientes/admin.
 */
export async function listAllOrdersFromDb(): Promise<EcommerceOrder[]> {
  const cachedRealOrders = getCachedOrders().filter(
    (o) => o.createdByCustomer || o.createdByAdmin
  )

  if (!isFirebaseConfigured) {
    return getCachedOrders()
  }

  try {
    const colRef = collection(db, ORDERS_COLLECTION)
    const snapshot = await getDocs(colRef)

    if (snapshot.empty) {
      if (cachedRealOrders.length > 0) {
        return cachedRealOrders
      }
      saveCachedOrders([])
      return []
    }

    const loaded: EcommerceOrder[] = []
    const docsToDelete: string[] = []

    snapshot.docs.forEach((docSnap) => {
      const data = docSnap.data() as Partial<EcommerceOrder>
      const orderId = data.id || docSnap.id
      const isLegacyFake =
        LEGACY_FAKE_ORDER_IDS.has(orderId) &&
        !data.createdByCustomer &&
        !data.createdByAdmin

      if (isLegacyFake) {
        docsToDelete.push(docSnap.id)
      } else {
        loaded.push(normalizeOrder({ ...data, id: docSnap.id }, docSnap.id))
      }
    })

    if (docsToDelete.length > 0) {
      await Promise.all(
        docsToDelete.map(async (docId) => {
          try {
            await deleteDoc(doc(db, ORDERS_COLLECTION, docId))
          } catch {
            // Ignora falha silenciosa de limpeza
          }
        })
      )
    }

    // Ordenar colocando os mais urgentes / recentes primeiro
    loaded.sort((a, b) => {
      const stagePriority: Record<OrderStage, number> = {
        novo: 0,
        preparando: 1,
        em_transito: 2,
        entregue: 3,
      }
      if (stagePriority[a.status] !== stagePriority[b.status]) {
        return stagePriority[a.status] - stagePriority[b.status]
      }
      return (
        new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
      )
    })

    saveCachedOrders(loaded)
    return loaded
  } catch {
    return getCachedOrders()
  }
}

/**
 * Avança ou altera a etapa de um pedido, atualizando automaticamente a timeline
 * e o código de postagem/rastreio para a cliente acompanhar em `/clientes/pedidos`.
 */
export async function advanceOrUpdateOrderStageByAdmin(
  orderId: string,
  nextStage: OrderStage,
  options?: {
    trackingCode?: string
    carrier?: string
    estimatedDelivery?: string
    customStepNote?: string
    notes?: string
  }
): Promise<EcommerceOrder> {
  const currentList = getCachedOrders()
  const existing = currentList.find((o) => o.id === orderId)
  if (!existing) {
    throw new Error("Pedido não encontrado na base de dados.")
  }

  const nowIso = new Date().toISOString()
  const nowFormatted = formatShortPtDateTime(new Date())
  const updatedTrackingCode =
    options?.trackingCode !== undefined
      ? options.trackingCode.trim().toUpperCase()
      : existing.trackingCode
  const updatedCarrier = options?.carrier?.trim() || existing.carrier
  const updatedEstimatedDelivery =
    options?.estimatedDelivery?.trim() || existing.estimatedDelivery

  const updatedTimeline = buildTimelineForStage(nextStage, existing.timeline, {
    trackingCode: updatedTrackingCode,
    carrier: updatedCarrier,
    customNote: options?.customStepNote,
  })

  const updatedOrder: EcommerceOrder = {
    ...existing,
    status: nextStage,
    statusLabel: ORDER_STAGE_META[nextStage].customerStatusLabel,
    trackingCode: updatedTrackingCode,
    trackingReleasedAt:
      updatedTrackingCode && !existing.trackingReleasedAt
        ? nowFormatted
        : existing.trackingReleasedAt,
    carrier: updatedCarrier,
    estimatedDelivery: updatedEstimatedDelivery,
    notes: options?.notes !== undefined ? options.notes : existing.notes,
    updatedAtIso: nowIso,
    timeline: updatedTimeline,
    createdByAdmin: true,
  }

  try {
    await setDoc(
      doc(db, ORDERS_COLLECTION, orderId),
      sanitizeForFirestore(updatedOrder),
      { merge: true }
    )
  } catch {
    // fallback localStorage
  }

  const nextList = currentList.map((o) => (o.id === orderId ? updatedOrder : o))
  saveCachedOrders(nextList)
  return updatedOrder
}

/**
 * Libera ou atualiza o Código de Postagem / Rastreamento para o cliente acompanhar
 * no próprio sistema (`/clientes/pedidos`) e opcionalmente já move o pedido para `em_transito`.
 */
export async function releaseOrderTrackingCodeByAdmin(
  orderId: string,
  trackingCode: string,
  carrier: string,
  estimatedDelivery: string,
  moveToInTransit = true,
  customDispatchNote?: string
): Promise<EcommerceOrder> {
  const cleanCode = trackingCode.trim().toUpperCase()
  const currentList = getCachedOrders()
  const existing = currentList.find((o) => o.id === orderId)
  if (!existing) {
    throw new Error("Pedido não encontrado.")
  }

  const targetStage: OrderStage = moveToInTransit
    ? "em_transito"
    : existing.status

  return advanceOrUpdateOrderStageByAdmin(orderId, targetStage, {
    trackingCode: cleanCode,
    carrier,
    estimatedDelivery,
    customStepNote:
      customDispatchNote ||
      `Objeto postado via ${carrier} (Código liberado: ${cleanCode}). Acompanhe cada etapa aqui no sistema.`,
  })
}

/**
 * Salva edição completa de todas as etapas da timeline, status, rastreio e dados do pedido.
 */
export async function updateOrderFullDetailsByAdmin(
  orderId: string,
  payload: {
    status: OrderStage
    trackingCode: string
    carrier: string
    estimatedDelivery: string
    notes?: string
    timeline: OrderTrackingStep[]
  }
): Promise<EcommerceOrder> {
  const currentList = getCachedOrders()
  const existing = currentList.find((o) => o.id === orderId)
  if (!existing) {
    throw new Error("Pedido não encontrado.")
  }

  const nowIso = new Date().toISOString()
  const nowFormatted = formatShortPtDateTime(new Date())
  const cleanCode = payload.trackingCode.trim().toUpperCase()

  const updatedOrder: EcommerceOrder = {
    ...existing,
    status: payload.status,
    statusLabel: ORDER_STAGE_META[payload.status].customerStatusLabel,
    trackingCode: cleanCode,
    trackingReleasedAt:
      cleanCode && !existing.trackingReleasedAt
        ? nowFormatted
        : existing.trackingReleasedAt,
    carrier: payload.carrier.trim() || existing.carrier,
    estimatedDelivery:
      payload.estimatedDelivery.trim() || existing.estimatedDelivery,
    notes: payload.notes ?? existing.notes,
    updatedAtIso: nowIso,
    timeline: payload.timeline,
    createdByAdmin: true,
  }

  try {
    await setDoc(
      doc(db, ORDERS_COLLECTION, orderId),
      sanitizeForFirestore(updatedOrder),
      { merge: true }
    )
  } catch {
    // fallback localStorage
  }

  const nextList = currentList.map((o) => (o.id === orderId ? updatedOrder : o))
  saveCachedOrders(nextList)
  return updatedOrder
}

/**
 * Exclui um pedido (apenas se cancelado/teste pelo administrador).
 */
export async function deleteOrderByAdmin(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ORDERS_COLLECTION, orderId))
  } catch {
    // fallback localStorage
  }
  const currentList = getCachedOrders().filter((o) => o.id !== orderId)
  saveCachedOrders(currentList)
}

/**
 * Emite a Nota Fiscal Eletrônica (NF-e / DANFE) de um pedido no Back Office.
 */
export async function issueOrderNfeByAdmin(
  orderId: string
): Promise<EcommerceOrder> {
  const currentList = getCachedOrders()
  const existing = currentList.find((o) => o.id === orderId)
  if (!existing) {
    throw new Error("Pedido não encontrado para emissão de NF-e.")
  }

  const tail = orderId.replace(/\D/g, "").slice(-3) || "850"
  const randomDigits = String(
    Math.floor(1000000000 + Math.random() * 8999999999)
  )
  const accessKey = `4226111489230100015555001000000${tail}${randomDigits}`
  const nowFormatted = formatShortPtDateTime(new Date())

  const updatedOrder: EcommerceOrder = {
    ...existing,
    nfeStatus: "emitida",
    nfeNumber: `000.${tail}`,
    nfeSeries: "001",
    nfeAccessKey: accessKey,
    nfeIssuedAt: nowFormatted,
    updatedAtIso: new Date().toISOString(),
  }

  try {
    await setDoc(
      doc(db, ORDERS_COLLECTION, orderId),
      sanitizeForFirestore(updatedOrder),
      { merge: true }
    )
  } catch {
    // fallback localStorage
  }

  const nextList = currentList.map((o) => (o.id === orderId ? updatedOrder : o))
  saveCachedOrders(nextList)
  return updatedOrder
}

function addDaysFormattedPt(daysToAdd: number): string {
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ]
  const target = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000)
  return `${String(target.getDate()).padStart(2, "0")} ${
    months[target.getMonth()]
  } ${target.getFullYear()}`
}

/**
 * Calcula cotações de frete (Correios PAC, Correios SEDEX e Jadlog Expresso)
 * a partir do CEP de destino (Origem: Blumenau/SC - 89031-490).
 */
export function calculateShippingQuotesByCep(
  rawCep: string,
  subtotal: number,
  hasCouponFreeShipping = false
): ShippingQuoteOption[] {
  const digits = rawCep.replace(/\D/g, "")
  const prefix = digits.length >= 2 ? Number(digits.slice(0, 2)) : 89

  // Tarifas base por região partindo de Santa Catarina (Blumenau/SC)
  let pacBase = 16.9
  let sedexBase = 26.9
  let jadlogBase = 21.9
  let pacDays = 5
  let sedexDays = 2
  let jadlogDays = 3

  if (prefix >= 80 && prefix <= 99) {
    // Região Sul (PR, SC, RS)
    pacBase = 14.9
    sedexBase = 22.9
    jadlogBase = 18.5
    pacDays = 4
    sedexDays = 2
    jadlogDays = 3
  } else if (prefix >= 1 && prefix <= 39) {
    // Região Sudeste (SP, RJ, MG, ES)
    pacBase = 18.9
    sedexBase = 29.9
    jadlogBase = 23.9
    pacDays = 5
    sedexDays = 2
    jadlogDays = 4
  } else if (prefix >= 70 && prefix <= 79) {
    // Centro-Oeste
    pacBase = 22.9
    sedexBase = 36.9
    jadlogBase = 27.9
    pacDays = 6
    sedexDays = 3
    jadlogDays = 4
  } else {
    // Nordeste e Norte
    pacBase = 26.9
    sedexBase = 44.9
    jadlogBase = 32.9
    pacDays = 8
    sedexDays = 4
    jadlogDays = 6
  }

  const qualifiesForFreeShipping = subtotal >= 100 || hasCouponFreeShipping

  return [
    {
      id: "correios_pac",
      carrier: "Correios PAC",
      serviceName: "Correios PAC Econômico",
      price: qualifiesForFreeShipping ? 0 : pacBase,
      originalPrice: pacBase,
      deliveryDays: pacDays,
      estimatedDateLabel: addDaysFormattedPt(pacDays),
      badge: qualifiesForFreeShipping
        ? "Frete Grátis Desbloqueado"
        : "Mais Econômico",
    },
    {
      id: "jadlog_expresso",
      carrier: "Jadlog Expresso",
      serviceName: "Jadlog Package Expresso",
      price: qualifiesForFreeShipping
        ? Number((jadlogBase * 0.5).toFixed(2))
        : jadlogBase,
      originalPrice: jadlogBase,
      deliveryDays: jadlogDays,
      estimatedDateLabel: addDaysFormattedPt(jadlogDays),
      badge: "Transportadora Parceira",
    },
    {
      id: "correios_sedex",
      carrier: "Correios SEDEX",
      serviceName: "Correios SEDEX Prioritário",
      price: qualifiesForFreeShipping
        ? Number((sedexBase * 0.55).toFixed(2))
        : sedexBase,
      originalPrice: sedexBase,
      deliveryDays: sedexDays,
      estimatedDateLabel: addDaysFormattedPt(sedexDays),
      badge: "Entrega Mais Rápida",
    },
  ]
}

/**
 * Cria um novo pedido REAL no Firestore a partir do Checkout Transparente (/carrinho)
 * e dá baixa automática no estoque dos produtos comprados.
 */
export async function createOrderFromCheckout(payload: {
  customerName: string
  customerEmail: string
  customerPhone: string
  customerCity: string
  customerState: string
  customerAddress: string
  customerZipCode: string
  carrier: string
  estimatedDelivery: string
  paymentMethod: string
  subtotal: number
  shipping: number
  discountAmount: number
  couponCode?: string
  total: number
  items: OrderItem[]
}): Promise<EcommerceOrder> {
  const currentList = await listAllOrdersFromDb()
  const nextNumber = 850 + currentList.length + Math.floor(Math.random() * 40)
  const orderId = `DDQ-2026-0${nextNumber}`
  const now = new Date()
  const nowIso = now.toISOString()
  const shortNow = formatShortPtDateTime(now)

  const newOrder: EcommerceOrder = {
    id: orderId,
    customerName: payload.customerName || "Cliente Dondoquinha",
    customerEmail: payload.customerEmail || "cliente@dondoquinha.com.br",
    customerPhone: payload.customerPhone || "(47) 98869-4844",
    customerCity: payload.customerCity || "Blumenau",
    customerState: payload.customerState || "SC",
    customerAddress:
      payload.customerAddress || "Endereço de entrega cadastrado",
    customerZipCode: payload.customerZipCode || "89031-490",
    createdAt: `${shortNow}`,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    estimatedDelivery: payload.estimatedDelivery || addDaysFormattedPt(4),
    status: "novo",
    statusLabel: ORDER_STAGE_META.novo.customerStatusLabel,
    trackingCode: "",
    carrier: payload.carrier || "Correios PAC",
    paymentMethod: payload.paymentMethod,
    subtotal: Number(payload.subtotal.toFixed(2)),
    shipping: Number(payload.shipping.toFixed(2)),
    discountAmount: Number(payload.discountAmount.toFixed(2)),
    couponCode: payload.couponCode,
    total: Number(payload.total.toFixed(2)),
    estimatedCost: Number((payload.subtotal * 0.34).toFixed(2)),
    nfeStatus: "pendente",
    items: payload.items,
    createdByCustomer: true,
    timeline: [
      {
        id: "step-1",
        title: "Pedido Recebido",
        description: "Recebemos seu pedido com muito carinho no sistema.",
        date: shortNow,
        state: "completed",
      },
      {
        id: "step-2",
        title: "Pagamento Aprovado (Mercado Pago)",
        description: `Pagamento confirmado via ${payload.paymentMethod}! Seu pedido entrou na fila prioritária de separação.`,
        date: shortNow,
        state: "current",
      },
      {
        id: "step-3",
        title: "Produção Artesanal & Embalagem Perfumada",
        description:
          "Cada laço e tiara será revisado à mão e embalado com nosso cheirinho exclusivo.",
        date: "Aguardando preparo",
        state: "upcoming",
      },
      {
        id: "step-4",
        title: "Em Trânsito para seu Endereço",
        description: `Envio programado via ${payload.carrier}. Assim que postado, seu código aparecerá aqui.`,
        date: "Aguardando postagem",
        state: "upcoming",
      },
      {
        id: "step-5",
        title: "Pedido Entregue",
        description: "Entrega finalizada no endereço cadastrado da cliente.",
        date: `Previsto até ${payload.estimatedDelivery}`,
        state: "upcoming",
      },
    ],
  }

  try {
    await setDoc(
      doc(db, ORDERS_COLLECTION, orderId),
      sanitizeForFirestore(newOrder)
    )
  } catch {
    // fallback localStorage
  }

  // Baixa automática de estoque e incremento de unidades vendidas em `produtos` no Firestore
  try {
    const dbProducts = await listAllProductsFromDb()
    await Promise.all(
      payload.items.map(async (item) => {
        const matchedProduct = dbProducts.find(
          (p) =>
            p.id === item.productId ||
            p.name.toLowerCase() === item.name.toLowerCase()
        )
        if (!matchedProduct) return
        try {
          await registerStockMovementByAdmin({
            product: matchedProduct,
            type: "saida",
            quantity: item.quantity,
            reason: `Venda online Pedido #${orderId} (${payload.customerName})`,
          })
        } catch {
          // Caso o produto não seja encontrado, segue normalmente
        }
      })
    )
  } catch {
    // Segue normalmente
  }

  const nextList = [newOrder, ...currentList]
  saveCachedOrders(nextList)
  return newOrder
}
