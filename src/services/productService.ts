import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore"
import { db, isFirebaseConfigured } from "../firebase/config"

export const PRODUCTS_UPDATED_EVENT = "dondoquinha:products-updated"
export const MAX_FEATURED_PRODUCTS = 8

const LOCAL_PRODUCTS_CACHE_KEY = "dondoquinha:catalog_products_real_v3"
const LOCAL_STOCK_MOVEMENTS_KEY = "dondoquinha:stock_movements_v1"
const LEGACY_SEED_PURGED_KEY = "dondoquinha:legacy_fake_products_purged_v1"

export type ProductLineCategory = "Acessórios" | "Outlet" | "Kits"
export type ProductStatus = "ativo" | "inativo"
export type StockMovementType = "entrada" | "saida" | "ajuste"

export interface StockMovementRecord {
  id: string
  productId: number
  sku: string
  productName: string
  type: StockMovementType
  quantity: number
  previousStock: number
  newStock: number
  unitCost: number
  reason: string
  createdAt: string
}

export interface CatalogProduct {
  id: number
  sku: string
  name: string
  category: ProductLineCategory
  subcategory: string
  color: string
  extraColors: string[]
  age: string
  image: string
  costPrice: number // Custo de produção/compra da peça (CMV)
  packagingCost: number // Custo de embalagem/mimo por unidade (R$)
  feePercentage: number // Taxa média de gateway/imposto (%)
  originalPrice?: number // Preço "De" (para promoções/Outlet)
  price: number // Preço de Venda "Por" (R$)
  stock: number // Saldo atual em estoque
  minStock: number // Estoque mínimo de segurança (ponto de pedido)
  maxStock: number // Estoque máximo ideal (acima disso = capital parado)
  soldCount: number // Unidades vendidas acumuladas
  status: ProductStatus
  featured: boolean // Exibe na seção "Produtos em Destaque" da Home (máx. 8)
  createdByAdmin?: boolean
  description?: string
  createdAt?: string
  updatedAt?: string
}

export const AVAILABLE_PRODUCT_IMAGES = [
  { label: "Tiara Floral Bordada (produto1.png)", url: "/imagens/produto1.png" },
  { label: "Laço Cetim Duplo (produto2.png)", url: "/imagens/produto2.png" },
  { label: "Pulseira Charm (produto3.png)", url: "/imagens/produto3.png" },
  { label: "Laço Gorgurão Poá (produto4.png)", url: "/imagens/produto4.png" },
  { label: "Kit Presilhas Encantado (kit_encantado.png)", url: "/imagens/kit_encantado.png" },
  { label: "Kit Verão Mágico (kit_magico.png)", url: "/imagens/kit_magico.png" },
  { label: "Kit Sonhos de Princesa (kit_sonhos.png)", url: "/imagens/kit_sonhos.png" },
  { label: "Bolsa Infantil Perolada (product1.jpg)", url: "/imagens/product1.jpg" },
  { label: "Faixa Baby Soft (product2.jpg)", url: "/imagens/product2.jpg" },
  { label: "Tiara Pompom Colorida (product3.jpg)", url: "/imagens/product3.jpg" },
  { label: "Par Presilhas Estrelinhas (product4.jpg)", url: "/imagens/product4.jpg" },
  { label: "Bolsinha Tiracolo Laço (product5.jpg)", url: "/imagens/product5.jpg" },
  { label: "Faixa RN Meia de Seda (product6.jpg)", url: "/imagens/product6.jpg" },
  { label: "Tiara Outlet Cristais (outlet1.png)", url: "/imagens/outlet1.png" },
  { label: "Laço Outlet Festa (outlet2.png)", url: "/imagens/outlet2.png" },
  { label: "Presilha Borboleta Outlet (outlet3.png)", url: "/imagens/outlet3.png" },
  { label: "Pulseira Miçangas (outlet4.png)", url: "/imagens/outlet4.png" },
  { label: "Tiara Laço Duplo Cetim (outlet5.png)", url: "/imagens/outlet5.png" },
  { label: "Faixa Bebê Renda (outlet6.png)", url: "/imagens/outlet6.png" },
  { label: "Kit 4 Presilhas Florais (outlet7.png)", url: "/imagens/outlet7.png" },
  { label: "Bolsa Coração Glitter (outlet8.png)", url: "/imagens/outlet8.png" },
  { label: "Pulseira Pérolas Coroa (outlet9.png)", url: "/imagens/outlet9.png" },
]

// Nomes dos 24 produtos fictícios antigos para expurgo automático do banco de dados caso tenham sido semeados antes
const LEGACY_FAKE_PRODUCT_NAMES = new Set([
  "Tiara Floral Bordada à Mão",
  "Laço Cetim Duplo Luxo",
  "Kit Presilhas Encantado (6 peças)",
  "Bolsa Infantil Perolada",
  "Pulseira Charm Infantil",
  "Faixa de Cabelo Baby Soft",
  "Kit Verão Mágico Completo",
  "Tiara Outlet Cristais",
  "Kit Sonhos de Princesa (8 peças)",
  "Laço Gorgurão Poá Delicado",
  "Tiara Pompom Colorida",
  "Par de Presilhas Estrelinhas",
  "Bolsinha Tiracolo Laço Real",
  "Faixa RN Meia de Seda Florzinha",
  "Laço Outlet Festa Brilhante",
  "Presilha Borboleta Vazada Outlet",
  "Pulseira Miçangas Arco-Íris",
  "Tiara Laço Duplo Cetim",
  "Faixa Bebê Renda Francesa",
  "Kit 4 Presilhas Florais",
  "Bolsa Infantil Coração Glitter",
  "Pulseira Pérolas com Pingente Coroa",
  "Laço Boutique Maxi Glamour",
  "Tiara Pérolas Reais Dondoquinha",
])

/**
 * Remove propriedades com valor `undefined` antes de enviar ao Firestore,
 * evitando o erro `Unsupported field value: undefined`.
 */
function sanitizeForFirestore<T extends object>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value
    }
  }
  return clean
}

// Funções utilitárias de cálculo financeiro de e-commerce por produto
export function getUnitTotalCost(p: {
  costPrice: number
  packagingCost?: number
  price: number
  feePercentage?: number
}): number {
  const cmv = Number(p.costPrice) || 0
  const pack = Number(p.packagingCost) || 0
  const fee = ((Number(p.feePercentage) || 0) / 100) * (Number(p.price) || 0)
  return cmv + pack + fee
}

export function getUnitNetProfit(p: {
  costPrice: number
  packagingCost?: number
  price: number
  feePercentage?: number
}): number {
  return (Number(p.price) || 0) - getUnitTotalCost(p)
}

export function getUnitMarginPercent(p: {
  costPrice: number
  packagingCost?: number
  price: number
  feePercentage?: number
}): number {
  const price = Number(p.price) || 0
  if (price <= 0) return 0
  return Math.round((getUnitNetProfit(p) / price) * 100)
}

function notifyProductsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PRODUCTS_UPDATED_EVENT))
  }
}

function saveLocalProductsCache(products: CatalogProduct[]) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(LOCAL_PRODUCTS_CACHE_KEY, JSON.stringify(products))
    // Remove caches legados que continham produtos fictícios
    localStorage.removeItem("dondoquinha:catalog_products_v2")
    localStorage.removeItem("dondoquinha:catalog_products_v1")
  } catch {
    // Ignora falha de armazenamento local
  }
}

export function getStockMovementsHistory(): StockMovementRecord[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_STOCK_MOVEMENTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function recordStockMovement(movement: StockMovementRecord) {
  if (typeof window === "undefined") return
  try {
    const current = getStockMovementsHistory()
    const next = [movement, ...current].slice(0, 100)
    localStorage.setItem(LOCAL_STOCK_MOVEMENTS_KEY, JSON.stringify(next))
  } catch {
    // Ignora falha local
  }
}

export function getCachedCatalogProducts(): CatalogProduct[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LOCAL_PRODUCTS_CACHE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed
        .filter(
          (item) =>
            Boolean(item?.createdByAdmin) ||
            (typeof item?.name === "string" &&
              !LEGACY_FAKE_PRODUCT_NAMES.has(item.name.trim()))
        )
        .map((item, idx) => normalizeProduct(item, idx + 1))
    }
  } catch {
    // Sem fallback fictício
  }
  return []
}

function normalizeProduct(
  raw: Partial<CatalogProduct>,
  fallbackId: number
): CatalogProduct {
  const id = Number(raw.id) || fallbackId
  const price = Math.max(0, Number(raw.price) || 0)
  const costPrice = Math.max(0, Number(raw.costPrice ?? 0))
  const packagingCost = Math.max(0, Number(raw.packagingCost ?? 0))
  const feePercentage = Math.max(0, Math.min(50, Number(raw.feePercentage ?? 0)))
  const originalPrice =
    raw.originalPrice && Number(raw.originalPrice) > price
      ? Number(raw.originalPrice)
      : undefined
  const stock = Math.max(0, Number(raw.stock ?? 0))
  const minStock = Math.max(1, Number(raw.minStock ?? 5))
  const maxStock = Math.max(minStock + 1, Number(raw.maxStock ?? 35))
  const soldCount = Math.max(0, Number(raw.soldCount ?? 0))

  const category: ProductLineCategory =
    raw.category === "Outlet" || raw.category === "Kits"
      ? raw.category
      : "Acessórios"

  const status: ProductStatus = raw.status === "inativo" ? "inativo" : "ativo"
  const featured = Boolean(raw.featured)
  const nowIso = new Date().toISOString()

  const normalized: CatalogProduct = {
    id,
    sku: raw.sku || `DDQ-${String(id).padStart(3, "0")}`,
    name: (raw.name || "Produto sem nome").trim(),
    category,
    subcategory: (raw.subcategory || "Laços").trim(),
    color: (raw.color || "Rosa").trim(),
    extraColors: Array.isArray(raw.extraColors) ? raw.extraColors : [],
    age: (raw.age || "Infantil").trim(),
    image: raw.image || "/imagens/produto1.png",
    costPrice,
    packagingCost,
    feePercentage,
    price,
    stock,
    minStock,
    maxStock,
    soldCount,
    status,
    featured,
    createdByAdmin: Boolean(raw.createdByAdmin),
    description: raw.description || "",
    createdAt: raw.createdAt || nowIso,
    updatedAt: raw.updatedAt || nowIso,
  }

  if (originalPrice !== undefined) {
    normalized.originalPrice = originalPrice
  }

  return normalized
}

export async function listAllProductsFromDb(): Promise<CatalogProduct[]> {
  const cachedAdminProducts = getCachedCatalogProducts().filter(
    (p) => p.createdByAdmin
  )

  if (!isFirebaseConfigured) {
    return cachedAdminProducts
  }

  try {
    const snap = await getDocs(collection(db, "produtos"))

    if (snap.empty) {
      // Se existirem produtos reais cadastrados pelo admin no cache local (ex.: regras do Firestore pendentes), preserva-os
      if (cachedAdminProducts.length > 0) {
        return cachedAdminProducts
      }
      saveLocalProductsCache([])
      return []
    }

    const list: CatalogProduct[] = []
    const legacyDocIdsToPurge: string[] = []

    snap.forEach((docSnap) => {
      const data = docSnap.data() as Partial<CatalogProduct>
      const isLegacyFakeProduct =
        !data.createdByAdmin &&
        typeof data.name === "string" &&
        LEGACY_FAKE_PRODUCT_NAMES.has(data.name.trim())

      if (isLegacyFakeProduct) {
        legacyDocIdsToPurge.push(docSnap.id)
      } else {
        const fallbackId = Number(docSnap.id) || list.length + 1
        list.push(normalizeProduct(data, fallbackId))
      }
    })

    // Remove automaticamente do Firestore qualquer produto fake antigo que tenha sido semeado anteriormente
    if (legacyDocIdsToPurge.length > 0) {
      try {
        const batch = writeBatch(db)
        legacyDocIdsToPurge.forEach((docId) => {
          batch.delete(doc(db, "produtos", docId))
        })
        await batch.commit()
        if (typeof window !== "undefined") {
          localStorage.setItem(LEGACY_SEED_PURGED_KEY, "true")
        }
      } catch {
        // Continua retornando apenas os produtos reais
      }
    }

    // Mescla com qualquer produto real recém-criado pelo admin no cache local que ainda não esteja no snapshot
    const byId = new Map<number, CatalogProduct>()
    list.forEach((p) => byId.set(p.id, p))
    cachedAdminProducts.forEach((localProd) => {
      if (!byId.has(localProd.id)) {
        byId.set(localProd.id, localProd)
      }
    })

    const sorted = Array.from(byId.values()).sort((a, b) => a.id - b.id)
    saveLocalProductsCache(sorted)
    return sorted
  } catch {
    return cachedAdminProducts
  }
}

export async function createProductByAdmin(
  input: Omit<CatalogProduct, "id" | "createdAt" | "updatedAt">
): Promise<CatalogProduct> {
  const current = await listAllProductsFromDb()

  if (input.featured) {
    const currentFeaturedCount = current.filter((p) => p.featured).length
    if (currentFeaturedCount >= MAX_FEATURED_PRODUCTS) {
      throw new Error(
        `Limite atingido: Você já possui ${MAX_FEATURED_PRODUCTS} produtos em destaque na Página Inicial (máximo permitido: ${MAX_FEATURED_PRODUCTS}). Desmarque outro produto antes de destacar este.`
      )
    }
  }

  const nextId =
    current.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1
  const now = new Date().toISOString()

  const newProduct: CatalogProduct = normalizeProduct(
    {
      ...input,
      id: nextId,
      sku: input.sku?.trim() || `DDQ-${String(nextId).padStart(3, "0")}`,
      featured: Boolean(input.featured),
      createdByAdmin: true,
      createdAt: now,
      updatedAt: now,
    },
    nextId
  )

  try {
    await setDoc(
      doc(db, "produtos", String(nextId)),
      sanitizeForFirestore(newProduct)
    )
  } catch (err) {
    console.warn("Aviso ao sincronizar produto com Firestore:", err)
  }

  const updatedList = [...current, newProduct].sort((a, b) => a.id - b.id)
  saveLocalProductsCache(updatedList)

  recordStockMovement({
    id: `mov-${Date.now()}`,
    productId: newProduct.id,
    sku: newProduct.sku,
    productName: newProduct.name,
    type: "entrada",
    quantity: newProduct.stock,
    previousStock: 0,
    newStock: newProduct.stock,
    unitCost: newProduct.costPrice,
    reason: "Estoque inicial no cadastro do produto",
    createdAt: now,
  })

  notifyProductsUpdated()
  return newProduct
}

export async function updateProductByAdmin(
  id: number,
  updates: Partial<CatalogProduct>
): Promise<CatalogProduct> {
  const current = await listAllProductsFromDb()
  const existing =
    current.find((p) => p.id === id) ||
    normalizeProduct({ id, ...updates }, id)

  const nextFeatured =
    updates.featured !== undefined ? Boolean(updates.featured) : existing.featured

  if (nextFeatured && !existing.featured) {
    const otherFeaturedCount = current.filter(
      (p) => p.id !== id && p.featured
    ).length
    if (otherFeaturedCount >= MAX_FEATURED_PRODUCTS) {
      throw new Error(
        `Limite atingido: A Página Inicial permite no máximo ${MAX_FEATURED_PRODUCTS} produtos em destaque simultaneamente.`
      )
    }
  }

  const updatedProduct: CatalogProduct = normalizeProduct(
    {
      ...existing,
      ...updates,
      id,
      featured: nextFeatured,
      createdByAdmin: true,
      updatedAt: new Date().toISOString(),
    },
    id
  )

  try {
    await setDoc(
      doc(db, "produtos", String(id)),
      sanitizeForFirestore(updatedProduct),
      { merge: true }
    )
  } catch (err) {
    console.warn("Aviso ao atualizar produto no Firestore:", err)
  }

  const existsInCurrent = current.some((p) => p.id === id)
  const nextList = existsInCurrent
    ? current.map((p) => (p.id === id ? updatedProduct : p))
    : [...current, updatedProduct].sort((a, b) => a.id - b.id)

  saveLocalProductsCache(nextList)
  notifyProductsUpdated()
  return updatedProduct
}

export async function toggleProductFeaturedByAdmin(
  id: number,
  featured: boolean
): Promise<CatalogProduct> {
  return updateProductByAdmin(id, { featured })
}

export async function registerStockMovementByAdmin(params: {
  product: CatalogProduct
  type: StockMovementType
  quantity: number
  newUnitCost?: number
  reason: string
}): Promise<CatalogProduct> {
  const { product, type, quantity, newUnitCost, reason } = params
  const cleanQty = Math.max(1, Math.round(quantity))

  let nextStock = product.stock
  let nextSoldCount = product.soldCount

  if (type === "entrada") {
    nextStock = product.stock + cleanQty
  } else if (type === "saida") {
    nextStock = Math.max(0, product.stock - cleanQty)
    nextSoldCount = product.soldCount + cleanQty
  } else {
    // ajuste direto de inventário/avaria
    nextStock = Math.max(0, product.stock - cleanQty)
  }

  const updatedCost =
    newUnitCost !== undefined && newUnitCost >= 0
      ? newUnitCost
      : product.costPrice

  const updated = await updateProductByAdmin(product.id, {
    stock: nextStock,
    soldCount: nextSoldCount,
    costPrice: updatedCost,
  })

  recordStockMovement({
    id: `mov-${Date.now()}`,
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    type,
    quantity: cleanQty,
    previousStock: product.stock,
    newStock: nextStock,
    unitCost: updatedCost,
    reason: reason.trim() || "Movimentação manual pelo Gestor",
    createdAt: new Date().toISOString(),
  })

  return updated
}

export async function adjustProductStockByAdmin(
  id: number,
  newStock: number,
  reason = "Ajuste rápido na tabela de produtos"
): Promise<CatalogProduct> {
  const current = await listAllProductsFromDb()
  const existing = current.find((p) => p.id === id)
  const cleanNext = Math.max(0, Math.round(newStock))

  if (existing && existing.stock !== cleanNext) {
    const diff = cleanNext - existing.stock
    recordStockMovement({
      id: `mov-${Date.now()}`,
      productId: existing.id,
      sku: existing.sku,
      productName: existing.name,
      type: diff > 0 ? "entrada" : "ajuste",
      quantity: Math.abs(diff),
      previousStock: existing.stock,
      newStock: cleanNext,
      unitCost: existing.costPrice,
      reason,
      createdAt: new Date().toISOString(),
    })
  }

  return updateProductByAdmin(id, { stock: cleanNext })
}

export async function toggleProductStatusByAdmin(
  id: number,
  nextStatus: ProductStatus
): Promise<CatalogProduct> {
  return updateProductByAdmin(id, { status: nextStatus })
}

export async function deleteProductByAdmin(id: number): Promise<void> {
  const current = getCachedCatalogProducts().filter((p) => p.id !== id)
  saveLocalProductsCache(current)
  try {
    await deleteDoc(doc(db, "produtos", String(id)))
  } catch (err) {
    console.warn("Aviso ao excluir produto no Firestore:", err)
  }
  notifyProductsUpdated()
}
