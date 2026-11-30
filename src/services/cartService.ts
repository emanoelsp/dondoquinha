export interface CartItem {
  id: number
  name: string
  price: number
  color: string
  age: string
  category: string
  subcategory?: string
  image: string
  quantity: number
}

const CART_STORAGE_KEY = "dondoquinha:cart_items_real_v2"
export const CART_UPDATED_EVENT = "dondoquinha:cart-updated"

export const INITIAL_CART_ITEMS: CartItem[] = []

function dispatchCartUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
  }
}

export function getCartItems(): CartItem[] {
  if (typeof window === "undefined") return []

  const raw = localStorage.getItem(CART_STORAGE_KEY)
  if (!raw) {
    return []
  }

  try {
    const parsed = JSON.parse(raw) as CartItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCartItems(items: CartItem[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  localStorage.removeItem("dondoquinha:cart_items")
  dispatchCartUpdated()
}

export function getCartCount(): number {
  return getCartItems().reduce((sum, item) => sum + item.quantity, 0)
}

export function addToCart(
  product: Omit<CartItem, "quantity">,
  quantity = 1
): CartItem[] {
  const current = getCartItems()
  const existingIndex = current.findIndex((item) => item.id === product.id)

  let updated: CartItem[]
  if (existingIndex >= 0) {
    updated = current.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + quantity }
        : item
    )
  } else {
    updated = [...current, { ...product, quantity }]
  }

  saveCartItems(updated)
  return updated
}

export function updateCartItemQuantity(
  id: number,
  quantity: number
): CartItem[] {
  const current = getCartItems()
  const updated =
    quantity <= 0
      ? current.filter((item) => item.id !== id)
      : current.map((item) => (item.id === id ? { ...item, quantity } : item))

  saveCartItems(updated)
  return updated
}

export function removeFromCart(id: number): CartItem[] {
  const updated = getCartItems().filter((item) => item.id !== id)
  saveCartItems(updated)
  return updated
}

export function clearCart(): void {
  saveCartItems([])
}
