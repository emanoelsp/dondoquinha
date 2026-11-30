import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore"
import { db, isFirebaseConfigured } from "../firebase/config"

export type CouponDiscountType = "percentage" | "fixed" | "free_shipping"

export interface DiscountCoupon {
  code: string
  description: string
  campaign: string
  type: CouponDiscountType
  value: number // percentual (ex.: 15 -> 15%) ou valor fixo em R$ (ex.: 25 -> R$ 25,00)
  minOrderValue: number
  maxDiscountValue?: number
  usageLimit: number
  usedCount: number
  expiresAt: string
  status: "ativo" | "inativo"
  firstPurchaseOnly: boolean
  createdAt: string
  createdByAdmin?: boolean
}

export interface CouponValidationResult {
  valid: boolean
  coupon?: DiscountCoupon
  discountAmount: number
  freeShippingGranted: boolean
  message: string
}

const COUPONS_COLLECTION = "cupons"
const COUPONS_CACHE_STORAGE_KEY = "dondoquinha:coupons_catalog_v2_real"
export const COUPONS_UPDATED_EVENT = "dondoquinha:coupons-updated"

const LEGACY_FAKE_COUPON_CODES = new Set([
  "BEMVINDA10",
  "DONDOQUINHA15",
  "FRETEGRATIS",
  "MAES25",
  "NATAL30",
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

function normalizeCoupon(
  raw: Partial<DiscountCoupon>,
  fallbackCode: string
): DiscountCoupon {
  const type: CouponDiscountType =
    raw.type === "percentage" ||
    raw.type === "fixed" ||
    raw.type === "free_shipping"
      ? raw.type
      : "percentage"

  const code = (raw.code || fallbackCode).trim().toUpperCase()
  return {
    code,
    description: raw.description || "Cupom promocional Dondoquinha",
    campaign: raw.campaign || "Campanha Geral",
    type,
    value: Number(raw.value ?? 10),
    minOrderValue: Number(raw.minOrderValue ?? 0),
    maxDiscountValue:
      raw.maxDiscountValue !== undefined
        ? Number(raw.maxDiscountValue)
        : undefined,
    usageLimit: Math.max(1, Number(raw.usageLimit ?? 100)),
    usedCount: Math.max(0, Number(raw.usedCount ?? 0)),
    expiresAt: raw.expiresAt || "2027-12-31",
    status: raw.status === "inativo" ? "inativo" : "ativo",
    firstPurchaseOnly: Boolean(raw.firstPurchaseOnly),
    createdAt: raw.createdAt || "Hoje",
    createdByAdmin: Boolean(raw.createdByAdmin),
  }
}

export function getCachedCoupons(): DiscountCoupon[] {
  if (typeof window === "undefined") return []
  const raw = localStorage.getItem(COUPONS_CACHE_STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as DiscountCoupon[]
    if (Array.isArray(parsed)) {
      return parsed
        .filter(
          (item) =>
            !LEGACY_FAKE_COUPON_CODES.has((item.code || "").toUpperCase()) ||
            item.createdByAdmin
        )
        .map((c, idx) => normalizeCoupon(c, `CUPOM${idx}`))
    }
  } catch {
    // fallback
  }
  return []
}

export function saveCachedCoupons(coupons: DiscountCoupon[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(COUPONS_CACHE_STORAGE_KEY, JSON.stringify(coupons))
  window.dispatchEvent(new Event(COUPONS_UPDATED_EVENT))
}

/**
 * Lista todos os cupons REAIS da coleção `cupons` no Firestore.
 * Remove automaticamente cupons fictícios legados que não foram criados pelo gestor.
 */
export async function listAllCouponsFromDb(): Promise<DiscountCoupon[]> {
  if (!isFirebaseConfigured) {
    return getCachedCoupons()
  }
  try {
    const colRef = collection(db, COUPONS_COLLECTION)
    const snapshot = await getDocs(colRef)

    if (snapshot.empty) {
      saveCachedCoupons([])
      return []
    }

    const loaded: DiscountCoupon[] = []
    const docsToDelete: string[] = []

    snapshot.docs.forEach((docSnap) => {
      const data = docSnap.data() as Partial<DiscountCoupon>
      const code = (data.code || docSnap.id).trim().toUpperCase()
      const isLegacyFake =
        LEGACY_FAKE_COUPON_CODES.has(code) && !data.createdByAdmin

      if (isLegacyFake) {
        docsToDelete.push(docSnap.id)
      } else {
        loaded.push(normalizeCoupon({ ...data, code }, code))
      }
    })

    if (docsToDelete.length > 0) {
      await Promise.all(
        docsToDelete.map(async (docId) => {
          try {
            await deleteDoc(doc(db, COUPONS_COLLECTION, docId))
          } catch {
            // Ignora falha silenciosa
          }
        })
      )
    }

    loaded.sort((a, b) => {
      if (a.status !== b.status) return a.status === "ativo" ? -1 : 1
      return b.usedCount - a.usedCount
    })

    saveCachedCoupons(loaded)
    return loaded
  } catch {
    return getCachedCoupons()
  }
}

/**
 * Cria ou atualiza um cupom no Firestore (`cupons/{CODE}`).
 */
export async function upsertCouponByAdmin(
  payload: Omit<DiscountCoupon, "createdAt"> & { createdAt?: string },
  previousCode?: string
): Promise<DiscountCoupon> {
  const cleanCode = payload.code.trim().toUpperCase().replace(/\s+/g, "")
  if (cleanCode.length < 3) {
    throw new Error("O código do cupom deve ter no mínimo 3 caracteres.")
  }

  const currentList = await listAllCouponsFromDb()
  const now = new Date()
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
  const todayLabel = `${String(now.getDate()).padStart(2, "0")} ${
    months[now.getMonth()]
  } ${now.getFullYear()}`

  const normalized: DiscountCoupon = {
    code: cleanCode,
    description:
      payload.description.trim() || `Cupom promocional ${cleanCode}`,
    campaign: payload.campaign.trim() || "Campanha Geral",
    type: payload.type,
    value: payload.type === "free_shipping" ? 0 : Number(payload.value || 0),
    minOrderValue: Math.max(0, Number(payload.minOrderValue || 0)),
    maxDiscountValue:
      payload.maxDiscountValue && Number(payload.maxDiscountValue) > 0
        ? Number(payload.maxDiscountValue)
        : undefined,
    usageLimit: Math.max(1, Number(payload.usageLimit || 100)),
    usedCount: Math.max(0, Number(payload.usedCount || 0)),
    expiresAt: payload.expiresAt || "2027-12-31",
    status: payload.status,
    firstPurchaseOnly: Boolean(payload.firstPurchaseOnly),
    createdAt: payload.createdAt || todayLabel,
    createdByAdmin: true,
  }

  try {
    if (previousCode && previousCode !== cleanCode) {
      await deleteDoc(doc(db, COUPONS_COLLECTION, previousCode))
    }
    await setDoc(
      doc(db, COUPONS_COLLECTION, cleanCode),
      sanitizeForFirestore(normalized),
      { merge: true }
    )
  } catch {
    // fallback localStorage
  }

  const filtered = currentList.filter(
    (c) => c.code !== cleanCode && c.code !== previousCode
  )
  const nextList = [normalized, ...filtered]
  saveCachedCoupons(nextList)
  return normalized
}

export async function toggleCouponStatusByAdmin(
  code: string,
  nextStatus?: "ativo" | "inativo"
): Promise<DiscountCoupon> {
  const cleanCode = code.trim().toUpperCase()
  const currentList = await listAllCouponsFromDb()
  const existing = currentList.find((c) => c.code === cleanCode)
  if (!existing) {
    throw new Error("Cupom não encontrado.")
  }

  const updated: DiscountCoupon = {
    ...existing,
    status: nextStatus ?? (existing.status === "ativo" ? "inativo" : "ativo"),
    createdByAdmin: true,
  }

  try {
    await setDoc(
      doc(db, COUPONS_COLLECTION, cleanCode),
      sanitizeForFirestore(updated),
      { merge: true }
    )
  } catch {
    // fallback localStorage
  }

  const nextList = currentList.map((c) =>
    c.code === cleanCode ? updated : c
  )
  saveCachedCoupons(nextList)
  return updated
}

export async function deleteCouponByAdmin(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase()
  try {
    await deleteDoc(doc(db, COUPONS_COLLECTION, cleanCode))
  } catch {
    // fallback localStorage
  }
  const nextList = getCachedCoupons().filter((c) => c.code !== cleanCode)
  saveCachedCoupons(nextList)
}

export async function incrementCouponUsage(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase()
  const currentList = await listAllCouponsFromDb()
  const existing = currentList.find((c) => c.code === cleanCode)
  if (!existing) return

  const updated: DiscountCoupon = {
    ...existing,
    usedCount: existing.usedCount + 1,
    createdByAdmin: true,
  }

  try {
    await setDoc(
      doc(db, COUPONS_COLLECTION, cleanCode),
      sanitizeForFirestore(updated),
      { merge: true }
    )
  } catch {
    // fallback
  }

  const nextList = currentList.map((c) =>
    c.code === cleanCode ? updated : c
  )
  saveCachedCoupons(nextList)
}

/**
 * Valida e calcula o desconto de um cupom aplicado no Carrinho / Checkout.
 */
export function validateAndCalculateCoupon(
  rawCode: string,
  subtotal: number,
  currentShippingCost: number,
  couponsSource?: DiscountCoupon[]
): CouponValidationResult {
  const cleanCode = rawCode.trim().toUpperCase()
  if (!cleanCode) {
    return {
      valid: false,
      discountAmount: 0,
      freeShippingGranted: false,
      message: "Digite o código do cupom antes de aplicar.",
    }
  }

  const catalog = couponsSource || getCachedCoupons()
  const coupon = catalog.find((c) => c.code === cleanCode)

  if (!coupon) {
    return {
      valid: false,
      discountAmount: 0,
      freeShippingGranted: false,
      message: `Cupom "${cleanCode}" inválido ou não encontrado.`,
    }
  }

  if (coupon.status !== "ativo") {
    return {
      valid: false,
      coupon,
      discountAmount: 0,
      freeShippingGranted: false,
      message: `O cupom "${cleanCode}" está temporariamente inativo.`,
    }
  }

  if (coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      coupon,
      discountAmount: 0,
      freeShippingGranted: false,
      message: `O cupom "${cleanCode}" já atingiu o limite máximo de ${coupon.usageLimit} utilizações.`,
    }
  }

  if (subtotal < coupon.minOrderValue) {
    const missing = (coupon.minOrderValue - subtotal)
      .toFixed(2)
      .replace(".", ",")
    return {
      valid: false,
      coupon,
      discountAmount: 0,
      freeShippingGranted: false,
      message: `Pedido mínimo de R$ ${coupon.minOrderValue
        .toFixed(2)
        .replace(
          ".",
          ","
        )} para o cupom ${cleanCode}. Adicione mais R$ ${missing}!`,
    }
  }

  if (coupon.type === "free_shipping") {
    return {
      valid: true,
      coupon,
      discountAmount: currentShippingCost,
      freeShippingGranted: true,
      message: `Cupom ${cleanCode} aplicado! Você ganhou Frete Grátis neste pedido.`,
    }
  }

  let discount = 0
  if (coupon.type === "percentage") {
    discount = Number(((subtotal * coupon.value) / 100).toFixed(2))
    if (coupon.maxDiscountValue && discount > coupon.maxDiscountValue) {
      discount = coupon.maxDiscountValue
    }
  } else if (coupon.type === "fixed") {
    discount = Math.min(subtotal, coupon.value)
  }

  return {
    valid: true,
    coupon,
    discountAmount: discount,
    freeShippingGranted: false,
    message: `Cupom ${cleanCode} aplicado (-R$ ${discount
      .toFixed(2)
      .replace(".", ",")})!`,
  }
}
