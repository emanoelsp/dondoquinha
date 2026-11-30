"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Copy,
  Check,
  Search,
  ShoppingBag,
  ArrowRight,
  User,
  ShieldCheck,
  Gift,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Star,
  Sparkles,
} from "lucide-react"
import {
  subscribeToAuthState,
  getCustomerProfile,
  DEFAULT_CUSTOMER_PROFILE,
  type CustomerProfileData,
} from "../../../services/clienteService"
import { addToCart } from "../../../services/cartService"
import {
  getReviewedOrderIds,
  REVIEWS_UPDATED_EVENT,
} from "../../../services/reviewService"
import {
  listAllOrdersFromDb,
  getCachedOrders,
  ORDERS_UPDATED_EVENT,
  type EcommerceOrder,
} from "../../../services/orderService"

type OrderStatus = "novo" | "em_transito" | "preparando" | "entregue"
type FilterType = "todos" | "andamento" | "entregues"

interface OrderTrackingStep {
  id: string
  title: string
  description: string
  date: string
  state: "completed" | "current" | "upcoming"
}

interface OrderItem {
  id: number
  name: string
  color: string
  category: string
  quantity: number
  price: number
  image: string
}

interface CustomerOrder {
  id: string
  createdAt: string
  estimatedDelivery: string
  status: OrderStatus
  statusLabel: string
  trackingCode: string
  carrier: string
  paymentMethod: string
  subtotal: number
  shipping: number
  total: number
  items: OrderItem[]
  timeline: OrderTrackingStep[]
}

const ORDERS_PER_PAGE = 2
const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1]

function mapEcommerceOrderToCustomerOrder(order: EcommerceOrder): CustomerOrder {
  return {
    id: order.id,
    createdAt: order.createdAt,
    estimatedDelivery:
      order.status === "entregue"
        ? `Entregue (${order.estimatedDelivery})`
        : `Previsão: ${order.estimatedDelivery}`,
    status: order.status,
    statusLabel: order.statusLabel,
    trackingCode: order.trackingCode || "",
    carrier: order.carrier,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    items: order.items.map((it, idx) => ({
      id: it.productId || idx + 1,
      name: it.name,
      color: it.color,
      category: it.category,
      quantity: it.quantity,
      price: it.price,
      image: it.image,
    })),
    timeline: order.timeline,
  }
}

export default function CustomerOrdersPage() {
  const prefersReducedMotion = useReducedMotion()
  const router = useRouter()

  const [ordersList, setOrdersList] = useState<CustomerOrder[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string>("")
  const [filter, setFilter] = useState<FilterType>("todos")
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(true)
  const [isItemsExpanded, setIsItemsExpanded] = useState(true)
  const [copiedTracking, setCopiedTracking] = useState(false)
  const [profile, setProfile] = useState<CustomerProfileData>(DEFAULT_CUSTOMER_PROFILE)
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([])

  useEffect(() => {
    let active = true
    listAllOrdersFromDb().then((dbOrders) => {
      if (active) {
        const mapped = dbOrders.map(mapEcommerceOrderToCustomerOrder)
        setOrdersList(mapped)
        if (mapped[0]) {
          setSelectedOrderId((prev) => prev || mapped[0].id)
        }
      }
    })
    const handleOrdersUpdated = () => {
      const cached = getCachedOrders()
      const mapped = cached.map(mapEcommerceOrderToCustomerOrder)
      setOrdersList(mapped)
      if (mapped[0]) {
        setSelectedOrderId((prev) => prev || mapped[0].id)
      }
    }
    window.addEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
    window.addEventListener("storage", handleOrdersUpdated)
    return () => {
      active = false
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
      window.removeEventListener("storage", handleOrdersUpdated)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      const data = await getCustomerProfile(user?.uid, user?.email)
      setProfile(data)
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    const syncReviewed = () => setReviewedOrderIds(getReviewedOrderIds())
    syncReviewed()
    window.addEventListener(REVIEWS_UPDATED_EVENT, syncReviewed)
    window.addEventListener("storage", syncReviewed)
    return () => {
      window.removeEventListener(REVIEWS_UPDATED_EVENT, syncReviewed)
      window.removeEventListener("storage", syncReviewed)
    }
  }, [])

  const pendingReviewOrders = ordersList.filter(
    (o) => o.status === "entregue" && !reviewedOrderIds.includes(o.id)
  )

  const filteredOrders = ordersList.filter((order) => {
    const matchesFilter =
      filter === "todos"
        ? true
        : filter === "andamento"
        ? order.status !== "entregue"
        : order.status === "entregue"

    const q = searchQuery.trim().toLowerCase()
    if (!q) return matchesFilter

    const matchesId = order.id.toLowerCase().includes(q)
    const matchesItem = order.items.some((item) => item.name.toLowerCase().includes(q))
    return matchesFilter && (matchesId || matchesItem)
  })

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * ORDERS_PER_PAGE,
    safePage * ORDERS_PER_PAGE
  )

  const selectedOrder =
    ordersList.find((o) => o.id === selectedOrderId) || filteredOrders[0] || ordersList[0] || null

  const visibleTimeline = !selectedOrder
    ? []
    : isTimelineExpanded
    ? selectedOrder.timeline
    : selectedOrder.timeline.filter((s) => s.state === "current" || s.id === "step-5")

  const handleCopyTracking = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code)
    }
    setCopiedTracking(true)
    setTimeout(() => setCopiedTracking(false), 2500)
  }

  const handleBuyAgain = (order: CustomerOrder) => {
    order.items.forEach((item) => {
      addToCart(
        {
          id: item.id,
          name: item.name,
          price: item.price,
          color: item.color,
          age: "Infantil",
          category: item.category,
          image: item.image,
        },
        item.quantity
      )
    })
    router.push("/carrinho")
  }

  const getStatusBadgeClasses = (status: OrderStatus) => {
    if (status === "entregue") {
      return "bg-emerald-100 text-emerald-800 border-emerald-200"
    }
    if (status === "em_transito") {
      return "bg-amber-100 text-amber-900 border-amber-300"
    }
    return "bg-pink-100 text-pink-800 border-pink-200"
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-24 sm:pt-32 pb-24 sm:pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* AVISO DE AVALIAÇÃO PENDENTE APÓS PEDIDO SER FINALIZADO */}
        {pendingReviewOrders.length > 0 && (
          <div className="rounded-3xl bg-gradient-to-r from-amber-50 via-pink-50 to-amber-50 border-2 border-amber-300/80 shadow-md p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-amber-400 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Star className="w-5 h-5 fill-white" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    Avaliação Pendente ({pendingReviewOrders.length}{" "}
                    {pendingReviewOrders.length === 1 ? "pedido finalizado" : "pedidos finalizados"})
                  </span>
                </div>
                <p className="text-sm sm:text-base font-extrabold text-gray-900 mt-1">
                  Seu pedido já foi entregue! Que tal dar suas estrelinhas para os produtos?
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  Dê sua nota de 1 a 5 estrelas e deixe seu comentário para cada item do pedido{" "}
                  <strong className="text-pink-700">#{pendingReviewOrders[0].id}</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFilter("entregues")
                  setCurrentPage(1)
                  setSelectedOrderId(pendingReviewOrders[0].id)
                }}
                className="min-h-[44px] px-3.5 rounded-2xl bg-white hover:bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 transition-colors"
              >
                Ver Pedido
              </button>
              <Link
                href={`/avaliacoes?pedido=${pendingReviewOrders[0].id}`}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm shadow-pink-500/20 transition-all"
              >
                <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                <span>Avaliar Produtos Agora</span>
              </Link>
            </div>
          </div>
        )}

        {/* Container Split-Screen Editorial (5 colunas Lista Geral Paginada / 7 colunas Acompanhamento Individual) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          {/* COLUNA ESQUERDA: LISTA GERAL DE PEDIDOS COM PAGINAÇÃO */}
          <aside className="lg:col-span-5 relative bg-pink-600 text-white p-5 sm:p-8 flex flex-col justify-between overflow-hidden">
            <Image
              src="/imagens/cs_2.png"
              alt=""
              fill
              className="object-cover opacity-15 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-pink-600/85 via-pink-600/90 to-pink-800/95 pointer-events-none" />

            <div className="relative z-10 space-y-5">
              {/* Topo Editorial com Meu Perfil (Botão Sair fica só no Menu Principal) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3 py-1.5 text-xs font-semibold tracking-wide text-pink-50">
                  <Package className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Central de Entregas</span>
                </div>
                <Link
                  href="/clientes"
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Meu Perfil</span>
                </Link>
              </div>

              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] leading-tight">
                  Meus Pedidos
                </h1>
                <p className="text-xs sm:text-sm text-pink-100 leading-relaxed">
                  Toque em qualquer pedido abaixo para ver o rastreio detalhado.
                </p>
              </div>

              {/* Busca e Filtros com Área de Clique >= 44px */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-pink-200"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setCurrentPage(1)
                    }}
                    placeholder="Buscar por código (#DDQ) ou produto..."
                    className="w-full h-12 pl-10 pr-4 rounded-2xl bg-white/15 border border-white/25 text-xs sm:text-sm text-white placeholder:text-pink-200 focus:outline-none focus:bg-white/20 focus:border-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "todos", label: `Todos (${ordersList.length})` },
                      {
                        id: "andamento",
                        label: `Em andamento (${
                          ordersList.filter((o) => o.status !== "entregue").length
                        })`,
                      },
                      {
                        id: "entregues",
                        label: `Entregues (${
                          ordersList.filter((o) => o.status === "entregue").length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setFilter(tab.id)
                        setCurrentPage(1)
                      }}
                      className={`min-h-[42px] rounded-xl text-xs font-bold transition-all ${
                        filter === tab.id
                          ? "bg-white text-pink-700 shadow-sm"
                          : "bg-white/10 text-pink-100 hover:bg-white/20 border border-white/15"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lista Geral de Pedidos (Paginada) */}
              <div className="space-y-3 pt-1">
                {paginatedOrders.length === 0 ? (
                  <div className="rounded-2xl bg-white/10 border border-white/20 p-6 text-center space-y-2">
                    <Package className="h-8 w-8 text-pink-200 mx-auto" />
                    <p className="text-sm font-bold text-white">Nenhum pedido encontrado</p>
                    <p className="text-xs text-pink-100">
                      Tente limpar o filtro de busca acima.
                    </p>
                  </div>
                ) : (
                  paginatedOrders.map((order) => {
                    const isSelected = order.id === selectedOrder.id
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`w-full text-left rounded-2xl p-4 transition-all border-2 ${
                          isSelected
                            ? "bg-white text-gray-900 border-white shadow-lg"
                            : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`text-xs font-extrabold tabular-nums ${
                              isSelected ? "text-pink-600" : "text-pink-100"
                            }`}
                          >
                            #{order.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                              isSelected
                                ? getStatusBadgeClasses(order.status)
                                : "bg-white/20 text-white border-white/30"
                            }`}
                          >
                            {order.status === "entregue" ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : order.status === "em_transito" ? (
                              <Truck className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {order.statusLabel}
                          </span>
                        </div>

                        <p
                          className={`text-sm font-bold truncate ${
                            isSelected ? "text-gray-900" : "text-white"
                          }`}
                        >
                          {order.items.map((i) => `${i.quantity}x ${i.name}`).join(" + ")}
                        </p>

                        <div
                          className={`mt-3 pt-2.5 border-t flex items-center justify-between text-xs ${
                            isSelected
                              ? "border-gray-100 text-gray-500"
                              : "border-white/15 text-pink-100"
                          }`}
                        >
                          <span>{order.estimatedDelivery}</span>
                          <span
                            className={`font-extrabold tabular-nums ${
                              isSelected ? "text-pink-600" : "text-white"
                            }`}
                          >
                            R$ {order.total.toFixed(2).replace(".", ",")}
                          </span>
                        </div>

                        {/* Selo de Avaliação Pendente nos pedidos finalizados/entregues */}
                        {order.status === "entregue" && (
                          <div className="mt-2.5 pt-2 border-t border-dashed border-amber-300/50 flex items-center justify-between gap-2">
                            {reviewedOrderIds.includes(order.id) ? (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl ${
                                  isSelected
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-emerald-500/25 text-emerald-100 border border-emerald-300/30"
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Produtos avaliados
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-xl ${
                                  isSelected
                                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                                    : "bg-amber-400 text-gray-950"
                                }`}
                              >
                                <Star className="w-3.5 h-3.5 fill-current" />
                                Avaliação Pendente
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-bold underline ${
                                isSelected ? "text-pink-600" : "text-amber-200"
                              }`}
                            >
                              {reviewedOrderIds.includes(order.id)
                                ? "Ver notas →"
                                : "Dar estrelinhas →"}
                            </span>
                          </div>
                        )}
                      </button>
                    )
                  })
                )}
              </div>

              {/* Controles de Paginação da Lista de Pedidos (Mobile-First >= 44px) */}
              {totalPages > 1 && (
                <div className="pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>

                  <span className="text-xs font-extrabold tabular-nums text-pink-100">
                    Página {safePage} de {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Próxima</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Rodapé da Coluna Lateral */}
            <div className="relative z-10 mt-6 pt-5 border-t border-white/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-pink-100">
                <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                <span>Rastreio em tempo real</span>
              </div>
              <Link
                href="/produtos"
                className="min-h-[38px] inline-flex items-center gap-1 text-xs font-bold text-white underline underline-offset-2 hover:text-pink-100"
              >
                <span>Ver Coleção</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>

          {/* COLUNA DIREITA: ACOMPANHAMENTO INDIVIDUAL DO PEDIDO SELECIONADO */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white">
            {!selectedOrder ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-pink-50 border border-pink-100 flex items-center justify-center text-pink-500">
                  <Package className="w-8 h-8" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h2 className="text-xl font-extrabold text-gray-900">
                    Você ainda não realizou nenhum pedido
                  </h2>
                  <p className="text-sm text-gray-500">
                    Seus pedidos e códigos de rastreamento aparecerão aqui.
                  </p>
                </div>
                <Link
                  href="/produtos"
                  className="min-h-[46px] px-6 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md shadow-pink-500/20 transition-all"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Explorar Produtos da Loja</span>
                </Link>
              </div>
            ) : (
              <>
            {/* Cabeçalho do Pedido Selecionado */}
            <div className="border-b border-pink-100 bg-pink-50/40 p-5 sm:px-10 sm:py-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-pink-700">
                      Acompanhamento Individual
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClasses(
                        selectedOrder.status
                      )}`}
                    >
                      {selectedOrder.statusLabel}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tabular-nums">
                    Pedido #{selectedOrder.id}
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Realizado em {selectedOrder.createdAt} · {selectedOrder.paymentMethod}
                  </p>
                </div>

                {/* Card de Código de Rastreio */}
                <div className="w-full sm:w-auto rounded-2xl bg-white border border-pink-200 px-4 py-2.5 shadow-2xs flex items-center justify-between sm:justify-start gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      {selectedOrder.carrier}
                    </p>
                    <p className="text-xs font-extrabold tabular-nums text-pink-700">
                      {selectedOrder.trackingCode || "Código em liberação na postagem"}
                    </p>
                  </div>
                  {selectedOrder.trackingCode ? (
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(selectedOrder.trackingCode)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      {copiedTracking ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                      Aguardando Postagem
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Corpo do Acompanhamento Individual */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedOrder.id}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="p-5 sm:p-10 space-y-7 flex-1 flex flex-col justify-between"
              >
                {/* CARD DE AVALIAÇÃO PENDENTE QUANDO O PEDIDO ESTÁ FINALIZADO (ENTREGUE) */}
                {selectedOrder.status === "entregue" && (
                  <div
                    className={`rounded-3xl p-4 sm:p-5 border-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      reviewedOrderIds.includes(selectedOrder.id)
                        ? "bg-emerald-50/60 border-emerald-200"
                        : "bg-gradient-to-r from-amber-50 via-pink-50/80 to-amber-50 border-amber-300 shadow-xs"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                          reviewedOrderIds.includes(selectedOrder.id)
                            ? "bg-emerald-500 text-white"
                            : "bg-amber-400 text-white shadow-xs"
                        }`}
                      >
                        {reviewedOrderIds.includes(selectedOrder.id) ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Star className="w-5 h-5 fill-white" />
                        )}
                      </span>
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            reviewedOrderIds.includes(selectedOrder.id)
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-200/80 text-amber-950"
                          }`}
                        >
                          {reviewedOrderIds.includes(selectedOrder.id)
                            ? "Avaliação Concluída"
                            : "⭐ Avaliação Pendente"}
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-gray-900 mt-1">
                          {reviewedOrderIds.includes(selectedOrder.id)
                            ? "Você já avaliou os produtos deste pedido!"
                            : "Este pedido foi finalizado! Avalie os produtos recebidos"}
                        </h3>
                        <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                          {reviewedOrderIds.includes(selectedOrder.id)
                            ? "Suas estrelinhas já foram contabilizadas na média dos produtos da loja."
                            : "Dê a quantidade de estrelinhas (1 a 5) e deixe seu comentário para cada produto deste pedido."}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/avaliacoes?pedido=${selectedOrder.id}`}
                      className={`w-full sm:w-auto min-h-[46px] px-5 rounded-2xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 transition-all ${
                        reviewedOrderIds.includes(selectedOrder.id)
                          ? "bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                          : "bg-pink-500 hover:bg-pink-600 text-white shadow-sm shadow-pink-500/20"
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                      <span>
                        {reviewedOrderIds.includes(selectedOrder.id)
                          ? "Ver Minha Avaliação"
                          : "Avaliar Produtos do Pedido"}
                      </span>
                    </Link>
                  </div>
                )}

                {/* TIMELINE DE RASTREAMENTO COM BOTÃO DE RESUMIR / EXPANDIR */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-2">
                      <Truck className="h-4 w-4 text-pink-600" />
                      <span>Status da Entrega</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsTimelineExpanded(!isTimelineExpanded)}
                      className="min-h-[38px] px-3 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-xs font-bold text-pink-700 inline-flex items-center gap-1"
                    >
                      <span>
                        {isTimelineExpanded
                          ? "Resumir etapas"
                          : `Ver todas (${selectedOrder.timeline.length})`}
                      </span>
                      {isTimelineExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <ol className="space-y-3">
                    {visibleTimeline.map((step) => {
                      const isCompleted = step.state === "completed"
                      const isCurrent = step.state === "current"
                      return (
                        <li
                          key={step.id}
                          className={`flex items-start gap-3.5 p-3.5 rounded-2xl border-2 transition-all ${
                            isCurrent
                              ? "bg-pink-50/60 border-pink-400 shadow-2xs"
                              : isCompleted
                              ? "bg-emerald-50/35 border-emerald-200/80"
                              : "bg-gray-50/60 border-gray-200/70 opacity-75"
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              isCurrent
                                ? "bg-pink-500 text-white shadow-sm"
                                : isCompleted
                                ? "bg-emerald-500 text-white"
                                : "bg-gray-200 text-gray-500"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : isCurrent ? (
                              <Truck className="h-4 w-4" />
                            ) : (
                              <Clock className="h-4 w-4" />
                            )}
                          </span>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={`text-sm font-bold ${
                                  isCurrent
                                    ? "text-pink-900"
                                    : isCompleted
                                    ? "text-emerald-950"
                                    : "text-gray-600"
                                }`}
                              >
                                {step.title}
                              </p>
                              <span
                                className={`text-xs font-bold tabular-nums px-2.5 py-0.5 rounded-full ${
                                  isCurrent
                                    ? "bg-pink-500 text-white"
                                    : isCompleted
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-gray-200 text-gray-600"
                                }`}
                              >
                                {step.date}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                              {step.description}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                </div>

                {/* ENDEREÇO DE ENTREGA DESTE PEDIDO */}
                <div className="rounded-2xl bg-gray-50/80 border border-gray-200/80 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Endereço de Destino
                      </p>
                      <p className="text-sm font-bold text-gray-900">
                        {profile.address}, {profile.number}
                        {profile.complement ? ` · ${profile.complement}` : ""}
                      </p>
                      <p className="text-xs text-gray-500">
                        {profile.city} / {profile.state} · CEP {profile.zipCode}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/clientes"
                    className="min-h-[38px] inline-flex items-center px-3 rounded-xl bg-white border border-pink-200 text-xs font-bold text-pink-600 hover:bg-pink-50"
                  >
                    Alterar endereço
                  </Link>
                </div>

                {/* PRODUTOS DO PEDIDO (EXPANSÍVEL / RESUMÍVEL) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-pink-600" />
                      <span>Itens do Pedido ({selectedOrder.items.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsItemsExpanded(!isItemsExpanded)}
                      className="min-h-[36px] px-3 rounded-xl text-xs font-bold text-pink-600 hover:bg-pink-50 inline-flex items-center gap-1"
                    >
                      <span>{isItemsExpanded ? "Ocultar itens" : "Mostrar itens"}</span>
                      {isItemsExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200/80 overflow-hidden">
                    {isItemsExpanded &&
                      selectedOrder.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 bg-white flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-pink-50 border border-pink-100 shrink-0">
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-gray-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                Cor: {item.color} · Qtd: {item.quantity} un.
                              </p>
                            </div>
                          </div>
                          <p className="text-sm font-extrabold text-pink-600 tabular-nums shrink-0">
                            R$ {(item.price * item.quantity).toFixed(2).replace(".", ",")}
                          </p>
                        </div>
                      ))}

                    <div className="p-4 bg-pink-50/40 flex items-center justify-between text-sm">
                      <span className="font-semibold text-gray-600">
                        Total pago (Frete Grátis incluso)
                      </span>
                      <span className="text-base font-black text-pink-700 tabular-nums">
                        R$ {selectedOrder.total.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ações do Pedido (Thumb Zone >= 48px) */}
                <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    href="/clientes/suporte"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 rounded-2xl border-2 border-gray-200 hover:bg-gray-50 text-xs sm:text-sm font-bold text-gray-700 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-pink-600" />
                    <span>Solicitar Troca ou Suporte deste Pedido</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleBuyAgain(selectedOrder)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 rounded-2xl bg-pink-500 hover:bg-pink-600 text-xs sm:text-sm font-bold text-white shadow-md shadow-pink-500/20 transition-all"
                  >
                    <Gift className="h-4 w-4" />
                    <span>Comprar estes itens novamente</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
