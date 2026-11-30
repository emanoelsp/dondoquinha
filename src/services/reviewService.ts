import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore"
import { db, isFirebaseConfigured } from "../firebase/config"

export interface ProductReview {
  id: string
  orderId: string
  productId: number
  productName: string
  productImage: string
  category: string
  customerName: string
  customerInitials: string
  rating: number // 1 to 5
  comment: string
  createdAt: string
  timestamp: number
  avatarColor: string
  createdByCustomer?: boolean
}

export interface ProductRatingSummary {
  productId: number
  productName: string
  average: number
  count: number
}

export interface OrderReviewItemInput {
  productId: number
  productName: string
  productImage: string
  category: string
  rating: number
  comment: string
}

const REVIEWS_COLLECTION = "avaliacoes"
const REVIEWS_STORAGE_KEY = "dondoquinha_product_reviews_v2_real"
const REVIEWED_ORDERS_STORAGE_KEY = "dondoquinha_reviewed_orders_v2_real"
export const REVIEWS_UPDATED_EVENT = "dondoquinha:reviews-updated"

const LEGACY_FAKE_REVIEW_IDS = new Set([
  "rev-101",
  "rev-102",
  "rev-103",
  "rev-104",
  "rev-105",
  "rev-106",
  "rev-107",
  "rev-108",
  "rev-109",
  "rev-110",
  "rev-111",
])

const AVATAR_COLORS = [
  "bg-pink-500",
  "bg-rose-500",
  "bg-fuchsia-500",
  "bg-purple-500",
  "bg-violet-500",
  "bg-amber-500",
]

function notifyReviewsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT))
  }
}

export function getAllReviews(): ProductReview[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ProductReview[]
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((r) => !LEGACY_FAKE_REVIEW_IDS.has(r.id))
      .sort((a, b) => b.timestamp - a.timestamp)
  } catch {
    return []
  }
}

export function saveCachedReviews(reviews: ProductReview[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews))
  notifyReviewsUpdated()
}

/**
 * Busca todas as avaliações REAIS salvas na coleção `avaliacoes` do Firestore.
 */
export async function listAllReviewsFromDb(): Promise<ProductReview[]> {
  if (!isFirebaseConfigured) {
    return getAllReviews()
  }
  try {
    const colRef = collection(db, REVIEWS_COLLECTION)
    const snapshot = await getDocs(colRef)

    if (snapshot.empty) {
      saveCachedReviews([])
      return []
    }

    const loaded: ProductReview[] = []
    const docsToDelete: string[] = []

    snapshot.docs.forEach((docSnap) => {
      const data = docSnap.data() as ProductReview
      const id = data.id || docSnap.id
      if (LEGACY_FAKE_REVIEW_IDS.has(id) && !data.createdByCustomer) {
        docsToDelete.push(docSnap.id)
      } else {
        loaded.push({
          ...data,
          id,
        })
      }
    })

    if (docsToDelete.length > 0) {
      await Promise.all(
        docsToDelete.map(async (docId) => {
          try {
            await deleteDoc(doc(db, REVIEWS_COLLECTION, docId))
          } catch {
            // Ignora falha silenciosa
          }
        })
      )
    }

    loaded.sort((a, b) => b.timestamp - a.timestamp)
    saveCachedReviews(loaded)

    // Sincroniza IDs de pedidos já avaliados
    if (typeof window !== "undefined") {
      const reviewedIds = Array.from(
        new Set(loaded.map((r) => r.orderId).filter(Boolean))
      )
      localStorage.setItem(
        REVIEWED_ORDERS_STORAGE_KEY,
        JSON.stringify(reviewedIds)
      )
    }

    return loaded
  } catch {
    return getAllReviews()
  }
}

/**
 * Retorna as últimas avaliações reais com nota >= 4 estrelas,
 * ordenadas das mais recentes para as mais antigas, para exibição no site principal.
 */
export function getLatestTopReviews(limit = 6): ProductReview[] {
  const all = getAllReviews()
  return all
    .filter((r) => r.rating >= 4)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit)
}

/**
 * Calcula a média real de estrelinhas e o total de avaliações de um produto específico.
 */
export function getProductRatingSummary(
  productId: number,
  productName?: string
): ProductRatingSummary {
  const all = getAllReviews()
  const matching = all.filter(
    (r) =>
      r.productId === productId ||
      (productName &&
        r.productName.toLowerCase() === productName.toLowerCase())
  )

  if (matching.length === 0) {
    return {
      productId,
      productName: productName || `Produto #${productId}`,
      average: 5.0,
      count: 0,
    }
  }

  const sum = matching.reduce((acc, item) => acc + item.rating, 0)
  const average = Number((sum / matching.length).toFixed(1))

  return {
    productId,
    productName: matching[0].productName,
    average,
    count: matching.length,
  }
}

/**
 * Retorna o mapa de médias calculadas para todos os produtos avaliados.
 */
export function getAllProductsRatingSummaries(): ProductRatingSummary[] {
  const all = getAllReviews()
  const uniqueProducts = new Map<number, string>()
  all.forEach((r) => {
    if (!uniqueProducts.has(r.productId)) {
      uniqueProducts.set(r.productId, r.productName)
    }
  })

  return Array.from(uniqueProducts.entries()).map(([id, name]) =>
    getProductRatingSummary(id, name)
  )
}

/**
 * Retorna a lista de IDs de pedidos que já foram avaliados pelo cliente.
 */
export function getReviewedOrderIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(REVIEWED_ORDERS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function isOrderReviewed(orderId: string): boolean {
  return getReviewedOrderIds().includes(orderId)
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "CL"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatPtShortDate(): string {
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
  const now = new Date()
  return `${String(now.getDate()).padStart(2, "0")} de ${
    months[now.getMonth()]
  }, ${now.getFullYear()}`
}

/**
 * Salva as avaliações reais de cada produto de um pedido finalizado no Firestore (`avaliacoes`),
 * recalcula as médias por produto e marca o pedido como avaliado.
 */
export function submitOrderProductReviews(
  orderId: string,
  customerName: string,
  items: OrderReviewItemInput[]
): ProductReview[] {
  const currentReviews = getAllReviews()
  const now = Date.now()
  const initials = getInitials(customerName || "Cliente Dondoquinha")
  const formattedDate = formatPtShortDate()

  const newReviews: ProductReview[] = items.map((item, idx) => ({
    id: `rev-${now}-${idx}`,
    orderId,
    productId: item.productId,
    productName: item.productName,
    productImage: item.productImage,
    category: item.category,
    customerName: customerName || "Cliente Dondoquinha",
    customerInitials: initials,
    rating: Math.min(5, Math.max(1, item.rating)),
    comment: item.comment.trim(),
    createdAt: formattedDate,
    timestamp: now + idx,
    avatarColor:
      AVATAR_COLORS[(currentReviews.length + idx) % AVATAR_COLORS.length],
    createdByCustomer: true,
  }))

  const updatedReviews = [...newReviews, ...currentReviews]

  if (typeof window !== "undefined") {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updatedReviews))
    const reviewedOrders = getReviewedOrderIds()
    if (!reviewedOrders.includes(orderId)) {
      localStorage.setItem(
        REVIEWED_ORDERS_STORAGE_KEY,
        JSON.stringify([...reviewedOrders, orderId])
      )
    }
    notifyReviewsUpdated()
  }

  // Persiste assincronamente na coleção `avaliacoes` do Firestore
  Promise.all(
    newReviews.map(async (rev) => {
      try {
        await setDoc(doc(db, REVIEWS_COLLECTION, rev.id), rev)
      } catch {
        // fallback localStorage
      }
    })
  ).catch(() => {})

  return newReviews
}
