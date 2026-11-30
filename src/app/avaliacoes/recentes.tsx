"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Star, ShieldCheck, ArrowRight } from "lucide-react"
import {
  listAllReviewsFromDb,
  getLatestTopReviews,
  getAllProductsRatingSummaries,
  REVIEWS_UPDATED_EVENT,
  type ProductReview,
  type ProductRatingSummary,
} from "../../services/reviewService"

export default function Avaliacoes() {
  const [topReviews, setTopReviews] = useState<ProductReview[]>([])
  const [summaries, setSummaries] = useState<ProductRatingSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const loadReviews = async () => {
      setLoading(true)
      await listAllReviewsFromDb()
      if (!active) return
      setTopReviews(getLatestTopReviews(6))
      setSummaries(getAllProductsRatingSummaries())
      setLoading(false)
    }
    loadReviews()

    const handleUpdated = () => {
      setTopReviews(getLatestTopReviews(6))
      setSummaries(getAllProductsRatingSummaries())
    }
    window.addEventListener(REVIEWS_UPDATED_EVENT, handleUpdated)
    window.addEventListener("storage", handleUpdated)
    return () => {
      active = false
      window.removeEventListener(REVIEWS_UPDATED_EVENT, handleUpdated)
      window.removeEventListener("storage", handleUpdated)
    }
  }, [])

  const totalCount = summaries.reduce((acc, s) => acc + s.count, 0)
  const overallAverage =
    summaries.length > 0
      ? (
          summaries.reduce((acc, s) => acc + s.average * s.count, 0) /
          Math.max(1, totalCount)
        ).toFixed(1)
      : "5.0"

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-10 bg-pink-50/70">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-pink-600 tracking-tight">
              Avaliações de Clientes
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              O que as mamães dizem sobre nossos acessórios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white border border-pink-200 px-4 py-2.5 shadow-2xs flex items-center gap-3">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="w-4 h-4 text-amber-400 fill-amber-400"
                  />
                ))}
              </div>
              <div>
                <p className="text-xs font-black text-gray-900 tabular-nums">
                  {totalCount > 0 ? `${overallAverage} de 5.0 estrelas` : "Sem avaliações ainda"}
                </p>
                <p className="text-[11px] text-gray-500">
                  {totalCount} {totalCount === 1 ? "avaliação registrada" : "avaliações registradas"}
                </p>
              </div>
            </div>

            <Link
              href="/avaliacoes"
              className="min-h-[44px] px-4 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-sm shadow-pink-500/20 transition-all"
            >
              <span>Avaliar Meus Pedidos</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-5 border border-pink-100 animate-pulse space-y-3"
              >
                <div className="h-4 w-1/2 bg-pink-100 rounded-lg" />
                <div className="h-12 w-full bg-gray-100 rounded-xl" />
                <div className="h-3 w-1/3 bg-gray-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : topReviews.length === 0 ? (
          <div className="bg-white rounded-3xl border border-pink-100 p-8 text-center max-w-md mx-auto shadow-xs space-y-2">
            <Star className="w-6 h-6 text-pink-500 mx-auto" />
            <h3 className="text-base font-extrabold text-gray-900">
              Sem avaliações ainda
            </h3>
          </div>
        ) : (
          /* Grid das últimas avaliações reais */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {topReviews.map((review) => {
              const prodSummary = summaries.find(
                (s) => s.productId === review.productId
              )
              return (
                <div
                  key={review.id}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all p-4 sm:p-5 border border-pink-100 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    {/* Topo: Avatar + Nome + Selo Compra Verificada */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full ${review.avatarColor} text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                        >
                          {review.customerInitials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-gray-900 text-sm truncate">
                            {review.customerName}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            Pedido #{review.orderId}
                          </span>
                        </div>
                      </div>

                      {/* Estrelas da avaliação */}
                      <div className="flex items-center gap-0.5 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-full shrink-0">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < review.rating
                                ? "text-amber-400 fill-amber-400"
                                : "text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Comentário do Cliente */}
                    <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-3">
                      “{review.comment}”
                    </p>
                  </div>

                  {/* Rodapé do Card: Produto Avaliado + Média do Produto */}
                  <div className="pt-3 border-t border-pink-50 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">
                        Produto Avaliado
                      </span>
                      <span className="font-extrabold text-pink-700 truncate block">
                        {review.productName}
                      </span>
                    </div>

                    {prodSummary && (
                      <span className="shrink-0 rounded-lg bg-pink-50 border border-pink-100 px-2 py-1 font-extrabold text-pink-700 tabular-nums">
                        ★ {prodSummary.average.toFixed(1)} ({prodSummary.count})
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
