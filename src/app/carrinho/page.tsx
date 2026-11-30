"use client"

import type React from "react"
import { useState, useEffect, useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Tag,
  Gift,
  Package,
  QrCode,
  CreditCard,
  Wallet,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  Loader2,
  X,
} from "lucide-react"
import {
  getCartItems,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
  CART_UPDATED_EVENT,
  type CartItem,
} from "../../services/cartService"
import {
  subscribeToAuthState,
  getCustomerProfile,
  DEFAULT_CUSTOMER_PROFILE,
  type CustomerProfileData,
} from "../../services/clienteService"
import {
  listAllCouponsFromDb,
  validateAndCalculateCoupon,
  incrementCouponUsage,
  COUPONS_UPDATED_EVENT,
  type DiscountCoupon,
} from "../../services/couponService"
import {
  calculateShippingQuotesByCep,
  createOrderFromCheckout,
} from "../../services/orderService"

const FREE_SHIPPING_THRESHOLD = 100

type MercadoPagoMethod = "pix" | "credit_card" | "mp_wallet"

export default function ShoppingCartPage() {
  const prefersReducedMotion = useReducedMotion()
  const router = useRouter()

  const [items, setItems] = useState<CartItem[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [profile, setProfile] = useState<CustomerProfileData>(
    DEFAULT_CUSTOMER_PROFILE
  )

  // Cálculo de Frete por CEP
  const [cepInput, setCepInput] = useState<string>("89031-490")
  const [selectedShippingId, setSelectedShippingId] =
    useState<string>("correios_pac")
  const [cepCalculatedMessage, setCepCalculatedMessage] = useState<
    string | null
  >(null)

  // Cupons de Desconto Conectados ao Back Office
  const [availableCoupons, setAvailableCoupons] = useState<DiscountCoupon[]>([])
  const [couponCode, setCouponCode] = useState<string>("")
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  )
  const [couponFeedback, setCouponFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // Checkout Transparente Mercado Pago / Mercado Livre na própria plataforma
  const [mpMethod, setMpMethod] = useState<MercadoPagoMethod>("pix")
  const [cardNumber, setCardNumber] = useState<string>("")
  const [cardHolder, setCardHolder] = useState<string>("")
  const [cardExpiry, setCardExpiry] = useState<string>("")
  const [cardCvv, setCardCvv] = useState<string>("")
  const [installments, setInstallments] = useState<number>(3)
  const [copiedPixCode, setCopiedPixCode] = useState<boolean>(false)

  // Processamento e Confirmação do Pedido
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false)
  const [orderCompletedId, setOrderCompletedId] = useState<string | null>(null)
  const [checkoutAlert, setCheckoutAlert] = useState<string | null>(null)

  useEffect(() => {
    const syncCart = () => {
      setItems(getCartItems())
      setIsLoaded(true)
    }
    syncCart()
    window.addEventListener(CART_UPDATED_EVENT, syncCart)
    return () => window.removeEventListener(CART_UPDATED_EVENT, syncCart)
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      const data = await getCustomerProfile(user?.uid, user?.email)
      setProfile(data)
      if (data.zipCode) {
        setCepInput(data.zipCode)
      }
      if (data.fullName) {
        setCardHolder(data.fullName.toUpperCase())
      }
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    const loadCoupons = async () => {
      const list = await listAllCouponsFromDb()
      setAvailableCoupons(list.filter((c) => c.status === "ativo"))
    }
    loadCoupons()
    window.addEventListener(COUPONS_UPDATED_EVENT, loadCoupons)
    return () => window.removeEventListener(COUPONS_UPDATED_EVENT, loadCoupons)
  }, [])

  const handleQuantityChange = (id: number, nextQty: number) => {
    const updated = updateCartItemQuantity(id, nextQty)
    setItems(updated)
  }

  const handleRemoveItem = (id: number) => {
    const updated = removeFromCart(id)
    setItems(updated)
  }

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  )
  const totalItemsCount = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  )

  // Validação em tempo real do cupom aplicado
  const activeCouponValidation = useMemo(() => {
    if (!appliedCouponCode) {
      return {
        valid: false,
        discountAmount: 0,
        freeShippingGranted: false,
        message: "",
      }
    }
    return validateAndCalculateCoupon(
      appliedCouponCode,
      subtotal,
      0,
      availableCoupons
    )
  }, [appliedCouponCode, subtotal, availableCoupons])

  // Cotações de frete por CEP
  const shippingQuotes = useMemo(() => {
    return calculateShippingQuotesByCep(
      cepInput,
      subtotal,
      activeCouponValidation.freeShippingGranted
    )
  }, [cepInput, subtotal, activeCouponValidation.freeShippingGranted])

  const selectedShippingOption = useMemo(() => {
    return (
      shippingQuotes.find((q) => q.id === selectedShippingId) ||
      shippingQuotes[0]
    )
  }, [shippingQuotes, selectedShippingId])

  const couponDiscount = activeCouponValidation.valid
    ? activeCouponValidation.discountAmount
    : 0
  const shippingCost =
    items.length === 0 ? 0 : selectedShippingOption?.price ?? 0

  // Desconto extra de 5% no PIX Mercado Pago
  const baseAfterCoupon = Math.max(0, subtotal - couponDiscount)
  const pixDiscount =
    mpMethod === "pix" ? Number((baseAfterCoupon * 0.05).toFixed(2)) : 0
  const finalTotal = Math.max(
    0,
    baseAfterCoupon - pixDiscount + shippingCost
  )

  const freeShippingProgress = Math.min(
    100,
    (subtotal / FREE_SHIPPING_THRESHOLD) * 100
  )
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - subtotal
  )

  const handleCalculateCep = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = cepInput.replace(/\D/g, "")
    if (clean.length < 8) {
      setCepCalculatedMessage(
        "Digite um CEP válido com 8 dígitos (ex.: 89031-490)."
      )
      return
    }
    setCepCalculatedMessage(
      `Opções atualizadas para o CEP ${cepInput} (${shippingQuotes.length} modalidades disponíveis).`
    )
  }

  const handleApplyCoupon = (e?: React.FormEvent, directCode?: string) => {
    if (e) e.preventDefault()
    const targetCode = (directCode ?? couponCode).trim().toUpperCase()
    const result = validateAndCalculateCoupon(
      targetCode,
      subtotal,
      shippingCost,
      availableCoupons
    )

    if (result.valid) {
      setAppliedCouponCode(targetCode)
      setCouponCode(targetCode)
      setCouponFeedback({ type: "success", text: result.message })
    } else {
      setAppliedCouponCode(null)
      setCouponFeedback({ type: "error", text: result.message })
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null)
    setCouponCode("")
    setCouponFeedback(null)
  }

  const pixCopyPasteKey = useMemo(() => {
    const valStr = finalTotal.toFixed(2).replace(".", "")
    return `00020126580014BR.GOV.BCB.PIX0136dondoquinha-mp-checkout-${valStr}5204000053039865802BR5925DONDOQUINHA ACESSORIOS6008BLUMENAU62070503***6304ABCD`
  }, [finalTotal])

  const handleCopyPixKey = () => {
    navigator.clipboard.writeText(pixCopyPasteKey)
    setCopiedPixCode(true)
    setTimeout(() => setCopiedPixCode(false), 2500)
  }

  const handleCheckout = async () => {
    if (items.length === 0 || isSubmittingOrder) return
    setCheckoutAlert(null)

    if (cepInput.replace(/\D/g, "").length < 8) {
      setCheckoutAlert(
        "Informe um CEP de entrega válido (8 dígitos) para calcular o envio."
      )
      return
    }

    if (mpMethod === "credit_card") {
      if (cardNumber.replace(/\D/g, "").length < 13) {
        setCheckoutAlert(
          "Digite o número do cartão de crédito no Checkout Transparente Mercado Pago."
        )
        return
      }
      if (!cardHolder.trim() || cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        setCheckoutAlert(
          "Preencha o nome do titular, validade (MM/AA) e código CVV do cartão."
        )
        return
      }
    }

    setIsSubmittingOrder(true)
    try {
      const paymentLabel =
        mpMethod === "pix"
          ? "PIX Mercado Pago (5% OFF aplicado)"
          : mpMethod === "credit_card"
          ? `Cartão Mercado Pago (${installments}x sem juros)`
          : "Saldo Conta Mercado Pago / Mercado Livre"

      const createdOrder = await createOrderFromCheckout({
        customerName: profile.fullName || "Cliente Dondoquinha",
        customerEmail: profile.email || "cliente@dondoquinha.com.br",
        customerPhone: profile.phoneNumber || "(47) 98869-4844",
        customerCity: profile.city || "Blumenau",
        customerState: profile.state || "SC",
        customerAddress: `${profile.address}, ${profile.number}${
          profile.complement ? ` - ${profile.complement}` : ""
        }`,
        customerZipCode: cepInput,
        carrier: selectedShippingOption.carrier,
        estimatedDelivery: selectedShippingOption.estimatedDateLabel,
        paymentMethod: paymentLabel,
        subtotal,
        shipping: shippingCost,
        discountAmount: couponDiscount + pixDiscount,
        couponCode: appliedCouponCode || undefined,
        total: finalTotal,
        items: items.map((it, idx) => ({
          id: `item-${Date.now()}-${idx}`,
          productId: it.id,
          name: it.name,
          category: it.category,
          color: it.color,
          price: it.price,
          quantity: it.quantity,
          image: it.image,
        })),
      })

      if (appliedCouponCode && activeCouponValidation.valid) {
        await incrementCouponUsage(appliedCouponCode)
      }

      setOrderCompletedId(createdOrder.id)
      setIsSubmittingOrder(false)

      setTimeout(() => {
        clearCart()
        router.push("/clientes/pedidos")
      }, 2200)
    } catch {
      setIsSubmittingOrder(false)
      setCheckoutAlert(
        "Não foi possível concluir o pedido no momento. Tente novamente."
      )
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-32 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Banner de Confirmação de Pedido Criado no Firestore */}
        <AnimatePresence>
          {orderCompletedId && (
            <motion.div
              role="status"
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-5 py-4 text-emerald-950 shadow-md"
            >
              <div className="flex items-center gap-3 text-sm font-extrabold">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                <span>
                  Pedido <strong>#{orderCompletedId}</strong> confirmado! Redirecionando para seus pedidos...
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Container Split-Screen Editorial */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          {/* COLUNA ESQUERDA: LISTA DE PRODUTOS + CÁLCULO DE FRETE + CUPONS (7 COLUNAS) */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white">
            {/* Cabeçalho + Barra de Progresso de Frete Grátis */}
            <div className="border-b border-pink-100 bg-pink-50/40 px-6 sm:px-10 pt-6 pb-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                  Meu Carrinho
                </h1>
                <span className="text-xs font-extrabold tabular-nums text-pink-600 bg-pink-100/80 px-3 py-1 rounded-full">
                  {totalItemsCount} {totalItemsCount === 1 ? "item" : "itens"}
                </span>
              </div>

              {/* Barra de Frete Grátis */}
              <div className="rounded-2xl bg-white border border-pink-100 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-800 flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-pink-500" />
                    {remainingForFreeShipping === 0 ||
                    activeCouponValidation.freeShippingGranted ? (
                      <span className="text-emerald-700 font-extrabold">
                        Parabéns! Você desbloqueou Frete Grátis e Embalagem
                        Perfumada!
                      </span>
                    ) : (
                      <span>
                        Faltam{" "}
                        <strong className="text-pink-600">
                          R${" "}
                          {remainingForFreeShipping
                            .toFixed(2)
                            .replace(".", ",")}
                        </strong>{" "}
                        para ganhar Frete Grátis (Correios PAC)
                      </span>
                    )}
                  </span>
                  <span className="font-extrabold tabular-nums text-pink-600">
                    {activeCouponValidation.freeShippingGranted
                      ? "100%"
                      : `${Math.round(freeShippingProgress)}%`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-pink-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      remainingForFreeShipping === 0 ||
                      activeCouponValidation.freeShippingGranted
                        ? "bg-emerald-500"
                        : "bg-pink-500"
                    }`}
                    style={{
                      width: `${
                        activeCouponValidation.freeShippingGranted
                          ? 100
                          : freeShippingProgress
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Corpo da Lista de Produtos + Simulador de Frete por CEP */}
            <div className="p-6 sm:p-10 flex-1 flex flex-col justify-between space-y-6">
              {!isLoaded ? (
                <div className="space-y-4 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 bg-gray-100 rounded-2xl" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center mx-auto">
                    <ShoppingCart className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-extrabold text-gray-900">
                      Seu carrinho está vazio
                    </h2>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                      Explore nossa coleção de tiaras, laços e kits exclusivos
                      para sua pequena.
                    </p>
                  </div>
                  <Link
                    href="/produtos"
                    className="inline-flex items-center gap-2 h-12 px-6 rounded-2xl bg-pink-500 hover:bg-pink-600 text-sm font-bold text-white shadow-md shadow-pink-500/20 transition-all"
                  >
                    <span>Explorar Produtos</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Lista de Itens */}
                  <div className="space-y-3.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="group rounded-2xl border-2 border-gray-100 hover:border-pink-200 bg-white p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all shadow-2xs"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="relative w-18 h-18 rounded-2xl overflow-hidden bg-pink-50 border border-pink-100 shrink-0">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span className="inline-flex items-center text-[11px] font-bold text-pink-600 bg-pink-50 px-2.5 py-0.5 rounded-full">
                              {item.category}
                            </span>
                            <h3 className="text-sm sm:text-base font-extrabold text-gray-900 truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-gray-500">
                              Cor:{" "}
                              <strong className="text-gray-700">
                                {item.color}
                              </strong>{" "}
                              · {item.age}
                            </p>
                            <p className="text-xs font-semibold text-gray-400 tabular-nums">
                              Unitário: R${" "}
                              {item.price.toFixed(2).replace(".", ",")}
                            </p>
                          </div>
                        </div>

                        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                          <div className="inline-flex items-center rounded-xl border-2 border-pink-100 bg-pink-50/40 p-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity - 1)
                              }
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-pink-700 hover:bg-white transition-colors cursor-pointer"
                              aria-label="Diminuir quantidade"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-extrabold tabular-nums text-gray-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity + 1)
                              }
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-pink-700 hover:bg-white transition-colors cursor-pointer"
                              aria-label="Aumentar quantidade"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="text-right min-w-[85px]">
                            <p className="text-sm sm:text-base font-black text-pink-600 tabular-nums">
                              R${" "}
                              {(item.price * item.quantity)
                                .toFixed(2)
                                .replace(".", ",")}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            aria-label={`Remover ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* SEÇÃO DE CÁLCULO DE FRETE E PRAZO POR CEP (CORREIOS & JADLOG) */}
                  <div className="rounded-3xl bg-pink-50/40 border border-pink-100 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-black uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-pink-600" />
                        Frete e Prazo
                      </h3>
                    </div>

                    <form
                      onSubmit={handleCalculateCep}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <div className="relative flex-1 min-w-[180px]">
                        <MapPin className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={cepInput}
                          onChange={(e) => setCepInput(e.target.value)}
                          placeholder="Digite seu CEP (ex.: 89031-490)"
                          className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-pink-200 text-xs sm:text-sm font-extrabold text-gray-900 focus:outline-none focus:border-pink-500"
                        />
                      </div>
                      <button
                        type="submit"
                        className="h-11 px-4 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition-colors cursor-pointer"
                      >
                        Calcular Frete
                      </button>
                    </form>

                    {cepCalculatedMessage && (
                      <p className="text-xs font-bold text-emerald-700">
                        {cepCalculatedMessage}
                      </p>
                    )}

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {shippingQuotes.map((quote) => {
                        const isSelected = selectedShippingId === quote.id
                        return (
                          <button
                            key={quote.id}
                            type="button"
                            onClick={() => setSelectedShippingId(quote.id)}
                            className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                              isSelected
                                ? "bg-white border-pink-500 shadow-sm"
                                : "bg-white/70 border-pink-100 hover:border-pink-300"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-black text-gray-900">
                                {quote.carrier}
                              </span>
                              <span
                                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                  isSelected
                                    ? "border-pink-600 bg-pink-600 text-white"
                                    : "border-gray-300"
                                }`}
                              >
                                {isSelected && <Check className="w-2.5 h-2.5" />}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500">
                              Até <strong>{quote.deliveryDays} dias úteis</strong>{" "}
                              ({quote.estimatedDateLabel})
                            </p>
                            <div className="flex items-baseline gap-1.5 pt-0.5">
                              <span
                                className={`text-sm font-black ${
                                  quote.price === 0
                                    ? "text-emerald-600"
                                    : "text-pink-600"
                                }`}
                              >
                                {quote.price === 0
                                  ? "Grátis"
                                  : `R$ ${quote.price
                                      .toFixed(2)
                                      .replace(".", ",")}`}
                              </span>
                              {quote.price < quote.originalPrice && (
                                <span className="text-[10px] line-through text-gray-400">
                                  R${" "}
                                  {quote.originalPrice
                                    .toFixed(2)
                                    .replace(".", ",")}
                                </span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Rodapé da Coluna de Produtos */}
              <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/produtos"
                  className="h-12 inline-flex items-center gap-2 px-5 rounded-2xl border-2 border-gray-200 hover:bg-gray-50 text-xs sm:text-sm font-bold text-gray-700 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Continuar Comprando</span>
                </Link>

                <Link
                  href="/clientes/pedidos"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-600 hover:text-pink-700 underline underline-offset-2"
                >
                  <Package className="h-4 w-4" />
                  <span>Acompanhar meus pedidos</span>
                </Link>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: CUPOM + CHECKOUT TRANSPARENTE MERCADO PAGO / MERCADO LIVRE (5 COLUNAS) */}
          <aside className="lg:col-span-5 relative bg-pink-600 text-white p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
            <Image
              src="/imagens/cs_2.png"
              alt=""
              fill
              className="object-cover opacity-15 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-pink-600/90 via-pink-700/95 to-[#2b0819]/98 pointer-events-none" />

            <div className="relative z-10 space-y-5">
              {/* Card de Endereço de Entrega */}
              <div className="rounded-2xl bg-white/10 border border-white/20 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-200">
                    <MapPin className="h-3.5 w-3.5" />
                    Endereço de Entrega
                  </span>
                  <Link
                    href="/clientes"
                    className="text-xs font-bold text-white underline underline-offset-2 hover:text-pink-100"
                  >
                    Editar Perfil
                  </Link>
                </div>
                <p className="text-xs sm:text-sm font-bold text-white">
                  {profile.address}, {profile.number}
                  {profile.complement ? ` · ${profile.complement}` : ""}
                </p>
                <p className="text-xs text-pink-100">
                  {profile.city} / {profile.state} · CEP {cepInput}
                </p>
              </div>

              {/* APLICAÇÃO DE CUPONS DE DESCONTO */}
              <div className="rounded-2xl bg-white/10 border border-white/20 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-pink-100">
                    Cupom de Desconto
                  </label>
                  {appliedCouponCode && (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[11px] font-bold text-pink-200 hover:text-white underline cursor-pointer"
                    >
                      Remover cupom
                    </button>
                  )}
                </div>

                <form onSubmit={(e) => handleApplyCoupon(e)} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-pink-200" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) =>
                        setCouponCode(e.target.value.toUpperCase())
                      }
                      placeholder="Ex.: DONDOQUINHA10"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/15 border border-white/25 text-xs font-black uppercase text-white placeholder:text-pink-200 focus:outline-none focus:bg-white/20"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-white text-pink-700 hover:bg-pink-50 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Aplicar
                  </button>
                </form>

                {/* Chips Rápidos com os Cupons Ativos Cadastrados no Back Office */}
                {availableCoupons.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] text-pink-200 font-bold">
                      Disponíveis:
                    </span>
                    {availableCoupons.slice(0, 4).map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(undefined, c.code)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border transition-all cursor-pointer ${
                          appliedCouponCode === c.code
                            ? "bg-emerald-400 text-emerald-950 border-emerald-300"
                            : "bg-white/10 hover:bg-white/20 text-white border-white/20"
                        }`}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}

                {couponFeedback && (
                  <p
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      couponFeedback.type === "success"
                        ? "text-emerald-300"
                        : "text-amber-200"
                    }`}
                  >
                    {couponFeedback.type === "success" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{couponFeedback.text}</span>
                  </p>
                )}
              </div>

              {/* CHECKOUT MERCADO PAGO */}
              <div className="rounded-2xl bg-white text-gray-900 p-4 sm:p-5 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-black text-gray-900">
                    Forma de Pagamento
                  </h3>
                  <Lock className="w-4 h-4 text-emerald-600" />
                </div>

                {/* Abas de Método de Pagamento */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setMpMethod("pix")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      mpMethod === "pix"
                        ? "border-pink-600 bg-pink-50 text-pink-700 font-black"
                        : "border-gray-200 text-gray-600 font-bold hover:border-pink-200"
                    }`}
                  >
                    <QrCode className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                    <span className="text-[11px] block">PIX (-5%)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMpMethod("credit_card")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      mpMethod === "credit_card"
                        ? "border-pink-600 bg-pink-50 text-pink-700 font-black"
                        : "border-gray-200 text-gray-600 font-bold hover:border-pink-200"
                    }`}
                  >
                    <CreditCard className="w-4 h-4 mx-auto mb-1 text-pink-600" />
                    <span className="text-[11px] block">Cartão 5x</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMpMethod("mp_wallet")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      mpMethod === "mp_wallet"
                        ? "border-sky-600 bg-sky-50 text-sky-800 font-black"
                        : "border-gray-200 text-gray-600 font-bold hover:border-sky-200"
                    }`}
                  >
                    <Wallet className="w-4 h-4 mx-auto mb-1 text-sky-600" />
                    <span className="text-[11px] block">Mercado Livre</span>
                  </button>
                </div>

                {/* Conteúdo Dinâmico de Pagamento Transparente */}
                {mpMethod === "pix" && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-emerald-900">
                        PIX Instantâneo Mercado Pago (5% OFF Extra)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                        Aprovação imediata
                      </span>
                    </div>
                    <p className="text-emerald-800 text-[11px]">
                      Copie a chave PIX abaixo ou clique em Finalizar Pagamento
                      para validar instantaneamente:
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={pixCopyPasteKey}
                        className="flex-1 h-9 px-2.5 rounded-lg bg-white border border-emerald-200 text-[10px] font-mono text-gray-600"
                      />
                      <button
                        type="button"
                        onClick={handleCopyPixKey}
                        className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedPixCode ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar PIX</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {mpMethod === "credit_card" && (
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-extrabold text-gray-600 mb-1">
                        Número do Cartão de Crédito
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="0000 0000 0000 0000"
                        maxLength={19}
                        className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-extrabold text-gray-600 mb-1">
                        Nome Impresso no Cartão
                      </label>
                      <input
                        type="text"
                        value={cardHolder}
                        onChange={(e) =>
                          setCardHolder(e.target.value.toUpperCase())
                        }
                        placeholder="NOME COMO NO CARTÃO"
                        className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold uppercase text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-extrabold text-gray-600 mb-1">
                          Validade
                        </label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/AA"
                          maxLength={5}
                          className="w-full h-10 px-2.5 rounded-xl border border-gray-200 text-xs font-bold text-center text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-gray-600 mb-1">
                          CVV
                        </label>
                        <input
                          type="text"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          maxLength={4}
                          className="w-full h-10 px-2.5 rounded-xl border border-gray-200 text-xs font-bold text-center text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-gray-600 mb-1">
                          Parcelas
                        </label>
                        <select
                          value={installments}
                          onChange={(e) =>
                            setInstallments(Number(e.target.value))
                          }
                          className="w-full h-10 px-2 rounded-xl border border-gray-200 bg-white text-xs font-extrabold text-gray-900"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}x de R${" "}
                              {(finalTotal / n).toFixed(2).replace(".", ",")} s/
                              juros
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {mpMethod === "mp_wallet" && (
                  <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-1.5 text-xs">
                    <p className="font-extrabold text-sky-950">
                      Conta Mercado Livre / Mercado Pago Conectada
                    </p>
                    <p className="text-sky-800 text-[11px]">
                      Pague usando seu saldo em conta ou cartões salvos no
                      Mercado Livre com proteção Compra Garantida sem sair da
                      Dondoquinha.
                    </p>
                  </div>
                )}
              </div>

              {/* Resumo Financeiro Completo */}
              <div className="rounded-2xl bg-white/10 border border-white/25 p-4 space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-pink-100">
                  <span>Subtotal ({totalItemsCount} itens)</span>
                  <span className="font-bold tabular-nums text-white">
                    R$ {subtotal.toFixed(2).replace(".", ",")}
                  </span>
                </div>

                {couponDiscount > 0 && (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span>Desconto Cupom ({appliedCouponCode})</span>
                    <span className="font-extrabold tabular-nums">
                      - R$ {couponDiscount.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                )}

                {pixDiscount > 0 && (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span>Desconto PIX Mercado Pago (5%)</span>
                    <span className="font-extrabold tabular-nums">
                      - R$ {pixDiscount.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-pink-100">
                  <span>Frete ({selectedShippingOption?.carrier})</span>
                  {shippingCost === 0 ? (
                    <span className="inline-flex items-center gap-1 font-extrabold text-emerald-300">
                      <Gift className="h-3.5 w-3.5" />
                      Grátis
                    </span>
                  ) : (
                    <span className="font-bold text-white">
                      R$ {shippingCost.toFixed(2).replace(".", ",")}
                    </span>
                  )}
                </div>

                <div className="pt-2.5 border-t border-white/20 flex items-baseline justify-between">
                  <div>
                    <p className="text-base font-extrabold text-white">
                      Total a Pagar
                    </p>
                    <p className="text-[11px] text-pink-200">
                      Entrega prevista até{" "}
                      {selectedShippingOption?.estimatedDateLabel}
                    </p>
                  </div>
                  <span className="text-2xl font-black text-white tabular-nums">
                    R$ {finalTotal.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>

              {checkoutAlert && (
                <div className="p-3 rounded-xl bg-amber-400/20 border border-amber-300 text-xs font-extrabold text-amber-100 flex items-center justify-between gap-2">
                  <span>{checkoutAlert}</span>
                  <button
                    type="button"
                    onClick={() => setCheckoutAlert(null)}
                    className="cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={
                  items.length === 0 ||
                  Boolean(orderCompletedId) ||
                  isSubmittingOrder
                }
                onClick={handleCheckout}
                className="w-full h-14 rounded-2xl bg-white hover:bg-pink-50 disabled:opacity-50 text-pink-700 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmittingOrder ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processando pagamento no Mercado Pago...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span>
                      Finalizar Pagamento · R${" "}
                      {finalTotal.toFixed(2).replace(".", ",")}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/20 flex items-center justify-between text-xs text-pink-100">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Checkout Transparente 100% Seguro
              </span>
              <span>NF-e & Rastreio Automático</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
