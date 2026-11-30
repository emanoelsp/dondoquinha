"use client"

import type React from "react"
import { useState, useEffect, Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Star,
  Package,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  MessageSquareHeart,
  ChevronDown,
  ChevronUp,
  Send,
  Award,
  ShoppingBag,
} from "lucide-react"
import {
  subscribeToAuthState,
  getCustomerProfile,
  DEFAULT_CUSTOMER_PROFILE,
  type CustomerProfileData,
} from "../../services/clienteService"
import {
  listAllReviewsFromDb,
  submitOrderProductReviews,
  getAllProductsRatingSummaries,
  getProductRatingSummary,
  getReviewedOrderIds,
  REVIEWS_UPDATED_EVENT,
  type ProductRatingSummary,
} from "../../services/reviewService"
import {
  listAllOrdersFromDb,
  getCachedOrders,
  ORDERS_UPDATED_EVENT,
  type EcommerceOrder,
} from "../../services/orderService"

interface FinalizedOrderItem {
  id: number
  name: string
  color: string
  category: string
  quantity: number
  price: number
  image: string
}

interface FinalizedOrder {
  id: string
  deliveredAt: string
  items: FinalizedOrderItem[]
}

const STAR_LABELS: Record<number, string> = {
  1: "1 estrela — Precisa melhorar",
  2: "2 estrelas — Regular",
  3: "3 estrelas — Bom produto",
  4: "4 estrelas — Muito bom! Recomendo",
  5: "5 estrelas — Perfeito! Amei o acabamento",
}

const QUICK_COMMENT_CHIPS = [
  "Ficou lindo na minha filha!",
  "Acabamento impecável e não aperta",
  "Chegou super rápido e perfumado",
  "Qualidade excelente, igual à foto",
]

function mapEcommerceToFinalizedOrder(order: EcommerceOrder): FinalizedOrder {
  return {
    id: order.id,
    deliveredAt: `Entregue (${order.estimatedDelivery})`,
    items: order.items.map((item, idx) => ({
      id: item.productId || idx + 1,
      name: item.name,
      color: item.color,
      category: item.category,
      quantity: item.quantity,
      price: item.price,
      image: item.image,
    })),
  }
}

function AvaliacoesPageContent() {
  const searchParams = useSearchParams()

  const [finalizedOrders, setFinalizedOrders] = useState<FinalizedOrder[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string>("")
  const [profile, setProfile] = useState<CustomerProfileData>(
    DEFAULT_CUSTOMER_PROFILE
  )
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([])
  const [productSummaries, setProductSummaries] = useState<
    ProductRatingSummary[]
  >([])
  const [showAllProductAverages, setShowAllProductAverages] = useState(false)

  // Estado de avaliação individual por produto do pedido selecionado: { [productId]: { rating, comment } }
  const [itemRatings, setItemRatings] = useState<Record<number, number>>({})
  const [itemComments, setItemComments] = useState<Record<number, string>>({})
  const [submittedOrderSuccess, setSubmittedOrderSuccess] = useState<
    string | null
  >(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const loadRealData = async () => {
      const [dbOrders] = await Promise.all([
        listAllOrdersFromDb(),
        listAllReviewsFromDb(),
      ])
      if (!active) return
      const delivered = dbOrders
        .filter((o) => o.status === "entregue")
        .map(mapEcommerceToFinalizedOrder)
      setFinalizedOrders(delivered)
      setReviewedOrderIds(getReviewedOrderIds())
      setProductSummaries(getAllProductsRatingSummaries())

      const pedidoParam = searchParams.get("pedido")
      if (pedidoParam && delivered.some((o) => o.id === pedidoParam)) {
        setSelectedOrderId(pedidoParam)
      } else if (delivered[0]) {
        setSelectedOrderId((prev) => prev || delivered[0].id)
      }
    }
    loadRealData()

    const handleOrdersUpdated = () => {
      const delivered = getCachedOrders()
        .filter((o) => o.status === "entregue")
        .map(mapEcommerceToFinalizedOrder)
      setFinalizedOrders(delivered)
      if (delivered[0]) {
        setSelectedOrderId((prev) => prev || delivered[0].id)
      }
    }

    const refreshReviews = () => {
      setReviewedOrderIds(getReviewedOrderIds())
      setProductSummaries(getAllProductsRatingSummaries())
    }

    window.addEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
    window.addEventListener(REVIEWS_UPDATED_EVENT, refreshReviews)
    window.addEventListener("storage", refreshReviews)
    return () => {
      active = false
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
      window.removeEventListener(REVIEWS_UPDATED_EVENT, refreshReviews)
      window.removeEventListener("storage", refreshReviews)
    }
  }, [searchParams])

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      const data = await getCustomerProfile(user?.uid, user?.email)
      setProfile(data)
    })
    return () => unsubscribe()
  }, [])

  const selectedOrder =
    finalizedOrders.find((o) => o.id === selectedOrderId) ||
    finalizedOrders[0] ||
    null

  const isSelectedOrderReviewed = selectedOrder
    ? reviewedOrderIds.includes(selectedOrder.id)
    : false

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId)
    setSubmittedOrderSuccess(null)
    setFormError(null)
  }

  const handleSetRating = (productId: number, stars: number) => {
    setItemRatings((prev) => ({ ...prev, [productId]: stars }))
    setFormError(null)
  }

  const handleSetComment = (productId: number, text: string) => {
    setItemComments((prev) => ({ ...prev, [productId]: text }))
    setFormError(null)
  }

  const handleAddQuickChip = (productId: number, chip: string) => {
    setItemComments((prev) => {
      const current = prev[productId]?.trim() || ""
      if (current.includes(chip)) return prev
      return {
        ...prev,
        [productId]: current ? `${current} ${chip}` : chip,
      }
    })
    setFormError(null)
  }

  const handleSubmitOrderEvaluation = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrder) return

    // Valida se todos os produtos do pedido possuem estrelinhas (1..5) e comentário preenchido
    for (const item of selectedOrder.items) {
      const rating = itemRatings[item.id] ?? 5
      const comment = (itemComments[item.id] || "").trim()
      if (rating < 1) {
        setFormError(`Escolha a quantidade de estrelinhas para "${item.name}".`)
        return
      }
      if (comment.length < 5) {
        setFormError(
          `Escreva um pequeno comentário sobre "${item.name}" para ajudar outras mamães.`
        )
        return
      }
    }

    const payload = selectedOrder.items.map((item) => ({
      productId: item.id,
      productName: item.name,
      productImage: item.image,
      category: item.category,
      rating: itemRatings[item.id] ?? 5,
      comment: itemComments[item.id] || "",
    }))

    submitOrderProductReviews(selectedOrder.id, profile.fullName, payload)
    setReviewedOrderIds(getReviewedOrderIds())
    setProductSummaries(getAllProductsRatingSummaries())
    setSubmittedOrderSuccess(selectedOrder.id)
    setFormError(null)
  }

  const visibleProductSummaries = showAllProductAverages
    ? productSummaries
    : productSummaries.slice(0, 4)

  const overallStoreAverage =
    productSummaries.length > 0
      ? (
          productSummaries.reduce((acc, s) => acc + s.average, 0) /
          productSummaries.length
        ).toFixed(1)
      : "5.0"

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-24 sm:pt-32 pb-24 sm:pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Container Split-Screen Editorial (5 colunas Pedidos Finalizados + Média por Produto / 7 colunas Avaliação dos Produtos do Pedido) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          {/* COLUNA ESQUERDA: PEDIDOS FINALIZADOS COM AVISO PENDENTE & MÉDIA CALCULADA POR PRODUTO */}
          <aside className="lg:col-span-5 relative bg-pink-600 text-white p-5 sm:p-8 flex flex-col justify-between overflow-hidden">
            <Image
              src="/imagens/cs_2.png"
              alt=""
              fill
              className="object-cover opacity-15 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-pink-600/85 via-pink-600/90 to-pink-800/95 pointer-events-none" />

            <div className="relative z-10 space-y-6">
              {/* Topo Editorial */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href="/clientes/pedidos"
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Voltar para Pedidos</span>
                </Link>
              </div>

              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] leading-tight">
                  Avalie seus Produtos
                </h1>
                <p className="text-xs sm:text-sm text-pink-100 leading-relaxed">
                  Selecione um pedido entregue e dê sua nota para cada peça.
                </p>
              </div>

              {/* 1. Lista de Pedidos Finalizados para Avaliar */}
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-pink-200">
                  Pedidos Entregues ({finalizedOrders.length})
                </p>
                {finalizedOrders.length === 0 ? (
                  <div className="rounded-2xl bg-white/10 border border-white/20 p-4 text-center space-y-1">
                    <Package className="w-5 h-5 text-pink-200 mx-auto" />
                    <p className="text-xs font-bold text-white">
                      Nenhum pedido entregue ainda
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {finalizedOrders.map((order) => {
                      const isSelected = selectedOrder?.id === order.id
                      const isReviewed = reviewedOrderIds.includes(order.id)
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => handleSelectOrder(order.id)}
                          className={`w-full text-left rounded-2xl p-4 transition-all border-2 ${
                            isSelected
                              ? "bg-white text-gray-900 border-white shadow-lg"
                              : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className={`text-xs font-extrabold tabular-nums flex items-center gap-1.5 ${
                                isSelected ? "text-pink-600" : "text-pink-100"
                              }`}
                            >
                              <Package className="w-3.5 h-3.5" />#{order.id}
                            </span>

                            {isReviewed ? (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                  isSelected
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-emerald-500/25 text-emerald-100 border border-emerald-300/30"
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Avaliado
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                                  isSelected
                                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                                    : "bg-amber-400 text-gray-950"
                                }`}
                              >
                                <Star className="w-3 h-3 fill-current" />
                                Avaliação Pendente
                              </span>
                            )}
                          </div>

                          <p
                            className={`text-xs sm:text-sm font-bold truncate ${
                              isSelected ? "text-gray-900" : "text-white"
                            }`}
                          >
                            {order.items.map((i) => i.name).join(" + ")}
                          </p>

                          <p
                            className={`text-[11px] mt-1 ${
                              isSelected ? "text-gray-500" : "text-pink-100"
                            }`}
                          >
                            {order.deliveredAt} · {order.items.length}{" "}
                            {order.items.length === 1 ? "produto" : "produtos"}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 2. Painel de Média de Estrelinhas por Produto */}
              <div className="rounded-2xl bg-white/10 border border-white/20 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    Média por Produto
                  </p>
                  <span className="text-sm font-black tabular-nums text-white flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                    {overallStoreAverage}
                  </span>
                </div>

                {visibleProductSummaries.length === 0 ? (
                  <p className="text-xs text-pink-100 pt-1">
                    Nenhuma avaliação registrada ainda.
                  </p>
                ) : (
                  <div className="space-y-2 pt-1">
                    {visibleProductSummaries.map((summary) => (
                      <div
                        key={summary.productId}
                        className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {summary.productName}
                          </p>
                          <p className="text-[10px] text-pink-200">
                            {summary.count}{" "}
                            {summary.count === 1 ? "avaliação" : "avaliações"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 bg-white/15 px-2.5 py-1 rounded-lg">
                          <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                          <span className="text-xs font-black tabular-nums text-white">
                            {summary.average.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {productSummaries.length > 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowAllProductAverages(!showAllProductAverages)
                    }
                    className="w-full min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-pink-100 inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <span>
                      {showAllProductAverages
                        ? "Resumir lista de produtos"
                        : `Ver média de todos os ${productSummaries.length} produtos`}
                    </span>
                    {showAllProductAverages ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* COLUNA DIREITA: AVALIAÇÃO INDIVIDUAL DOS PRODUTOS DO PEDIDO */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white">
            {!selectedOrder ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-pink-50 border border-pink-100 flex items-center justify-center text-pink-500">
                  <Star className="w-8 h-8" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h2 className="text-xl font-extrabold text-gray-900">
                    Nenhum pedido entregue para avaliar
                  </h2>
                  <p className="text-sm text-gray-500">
                    Assim que seu pedido for entregue, seus produtos aparecerão aqui para avaliação.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/clientes/pedidos"
                    className="min-h-[44px] px-5 rounded-2xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-colors"
                  >
                    <Package className="w-4 h-4" />
                    <span>Acompanhar Meus Pedidos</span>
                  </Link>
                  <Link
                    href="/produtos"
                    className="min-h-[44px] px-5 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm shadow-pink-500/20 transition-all"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Ver Produtos da Loja</span>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* Cabeçalho do Pedido em Avaliação */}
                <div className="border-b border-pink-100 bg-pink-50/40 p-5 sm:px-10 sm:py-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-pink-700">
                        Pedido Finalizado
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                          isSelectedOrderReviewed
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : "bg-amber-100 text-amber-900 border-amber-300"
                        }`}
                      >
                        {isSelectedOrderReviewed ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            Pedido Avaliado
                          </>
                        ) : (
                          <>
                            <Star className="w-3 h-3 fill-current" />
                            Avaliação Pendente
                          </>
                        )}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tabular-nums">
                      Produtos do Pedido #{selectedOrder.id}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {selectedOrder.deliveredAt} · Avaliando como{" "}
                      <strong className="text-gray-700">
                        {profile.fullName}
                      </strong>
                    </p>
                  </div>

                  <Link
                    href="/#avaliacoes-recentes"
                    className="min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-pink-50 border border-pink-200 text-xs font-bold text-pink-700 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>Ver Avaliações no Início</span>
                  </Link>
                </div>

                {/* Formulário de Estrelinhas + Comentário para cada Produto do Pedido */}
                <form
                  onSubmit={handleSubmitOrderEvaluation}
                  className="p-5 sm:p-10 space-y-6 flex-1 flex flex-col justify-between"
                >
                  <div className="space-y-6">
                    {submittedOrderSuccess === selectedOrder.id && (
                      <div className="rounded-3xl bg-emerald-50 border-2 border-emerald-200 p-5 space-y-3">
                        <div className="flex items-start gap-3">
                          <span className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-5 h-5" />
                          </span>
                          <div>
                            <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                              Avaliação enviada com sucesso! Muito obrigada! 🎀
                            </h3>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          <Link
                            href="/"
                            className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Ver no Site Principal</span>
                          </Link>
                          <Link
                            href="/clientes/pedidos"
                            className="min-h-[42px] px-4 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <span>Voltar para Meus Pedidos</span>
                          </Link>
                        </div>
                      </div>
                    )}

                    {formError && (
                      <div
                        role="alert"
                        className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs sm:text-sm font-bold text-red-700"
                      >
                        {formError}
                      </div>
                    )}

                    {/* Cards de Avaliação de Cada Produto do Pedido */}
                    <div className="space-y-5">
                      {selectedOrder.items.map((item, index) => {
                        const currentStars = itemRatings[item.id] ?? 5
                        const currentComment = itemComments[item.id] ?? ""
                        const liveSummary = getProductRatingSummary(
                          item.id,
                          item.name
                        )

                        return (
                          <div
                            key={item.id}
                            className="rounded-3xl border-2 border-pink-100 bg-pink-50/20 p-4 sm:p-6 space-y-5 transition-all hover:border-pink-200"
                          >
                            {/* Dados do Produto + Média Calculada Atual */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-pink-100">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-pink-50 border border-pink-200 shrink-0">
                                  <Image
                                    src={item.image}
                                    alt={item.name}
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <span className="inline-flex items-center rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-pink-700">
                                    Produto {index + 1} de{" "}
                                    {selectedOrder.items.length} ·{" "}
                                    {item.category}
                                  </span>
                                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 truncate mt-0.5">
                                    {item.name}
                                  </h3>
                                  <p className="text-xs text-gray-500">
                                    Cor: {item.color} · Qtd no pedido:{" "}
                                    {item.quantity} un.
                                  </p>
                                </div>
                              </div>

                              {/* Badge com a Média Calculada pelo Sistema para este Produto */}
                              <div className="rounded-2xl bg-white border border-amber-200 px-3.5 py-2 text-right shadow-2xs shrink-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                  Média do Produto
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                  <span className="text-sm font-black text-gray-900 tabular-nums">
                                    {liveSummary.average.toFixed(1)}
                                  </span>
                                  <span className="text-[11px] text-gray-400">
                                    ({liveSummary.count})
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Seletor de Estrelinhas (Touch Target >= 44x44px) */}
                            <div className="space-y-2">
                              <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-700">
                                1. Quantidade de Estrelinhas para este produto
                              </label>
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="inline-flex items-center gap-1.5 bg-white border border-pink-200 rounded-2xl p-1.5 shadow-2xs">
                                  {[1, 2, 3, 4, 5].map((starValue) => {
                                    const active = starValue <= currentStars
                                    return (
                                      <button
                                        key={starValue}
                                        type="button"
                                        onClick={() =>
                                          handleSetRating(item.id, starValue)
                                        }
                                        aria-label={`Dar ${starValue} estrelas para ${item.name}`}
                                        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                                          active
                                            ? "bg-amber-50 text-amber-400 scale-105"
                                            : "text-gray-300 hover:text-amber-300 hover:bg-gray-50"
                                        }`}
                                      >
                                        <Star
                                          className={`w-6 h-6 ${
                                            active
                                              ? "fill-amber-400 text-amber-400"
                                              : "fill-gray-200 text-gray-200"
                                          }`}
                                        />
                                      </button>
                                    )
                                  })}
                                </div>
                                <span className="text-xs sm:text-sm font-extrabold text-pink-700 bg-pink-50 px-3 py-2 rounded-xl border border-pink-100">
                                  {STAR_LABELS[currentStars]}
                                </span>
                              </div>
                            </div>

                            {/* Campo de Comentário do Cliente + Sugestões Rápidas Mobile */}
                            <div className="space-y-2.5">
                              <label
                                htmlFor={`comment-product-${item.id}`}
                                className="block text-xs font-extrabold uppercase tracking-wider text-gray-700"
                              >
                                2. Seu Comentário sobre o produto
                              </label>

                              {/* Sugestões rápidas de toque único para Mobile */}
                              <div className="flex flex-wrap gap-1.5">
                                {QUICK_COMMENT_CHIPS.map((chip) => (
                                  <button
                                    key={chip}
                                    type="button"
                                    onClick={() =>
                                      handleAddQuickChip(item.id, chip)
                                    }
                                    className="min-h-[34px] px-3 py-1 rounded-full bg-white hover:bg-pink-50 border border-pink-200 text-[11px] font-semibold text-pink-700 transition-colors"
                                  >
                                    + {chip}
                                  </button>
                                ))}
                              </div>

                              <textarea
                                id={`comment-product-${item.id}`}
                                rows={3}
                                value={currentComment}
                                onChange={(e) =>
                                  handleSetComment(item.id, e.target.value)
                                }
                                placeholder={`Conte o que achou de "${item.name}" (acabamento, conforto, entrega)...`}
                                className="w-full rounded-2xl border-2 border-pink-100 bg-white p-4 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Botão de Envio Mobile-First (Thumb Zone >= 52px) */}
                  <div className="pt-4 border-t border-pink-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <MessageSquareHeart className="w-4 h-4 text-pink-500 shrink-0" />
                      <span>
                        Notas de 4 e 5 estrelas entram para a{" "}
                        <strong className="text-gray-700">
                          vitrine principal da loja
                        </strong>
                        .
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="min-h-[52px] px-7 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20 transition-all cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isSelectedOrderReviewed
                          ? "Atualizar Avaliação deste Pedido"
                          : "Enviar Avaliação dos Produtos"}
                      </span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AvaliacoesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-pink-50/40">
          <div className="w-8 h-8 rounded-full border-3 border-pink-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <AvaliacoesPageContent />
    </Suspense>
  )
}
