"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { Tag, ArrowRight, Sparkles } from "lucide-react"
import {
  listAllProductsFromDb,
  PRODUCTS_UPDATED_EVENT,
  type CatalogProduct,
} from "../../services/productService"

export default function OutletSection() {
  const [outletItems, setOutletItems] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    const loadOutlet = async () => {
      setLoading(true)
      try {
        const allProducts = await listAllProductsFromDb()
        const realOutlet = allProducts
          .filter(
            (p) =>
              p.status === "ativo" &&
              (p.category === "Outlet" ||
                (p.originalPrice && p.originalPrice > p.price))
          )
          .slice(0, 6)
        setOutletItems(realOutlet)
      } finally {
        setLoading(false)
      }
    }

    loadOutlet()
    window.addEventListener(PRODUCTS_UPDATED_EVENT, loadOutlet)
    return () => window.removeEventListener(PRODUCTS_UPDATED_EVENT, loadOutlet)
  }, [])

  return (
    <>
      <section className="px-4 md:px-16 pb-10 mx-auto max-w-7xl">
        {/* Cabeçalho */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4 text-pink-600">Outlet</h2>
          <div className="flex items-center justify-center">
            <hr className="w-16 md:w-60 border-2 border-pink-600" />
            <span className="mx-4 text-4xl md:text-6xl">🎀</span>
            <hr className="w-16 md:w-60 border-2 border-pink-600" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Imagem principal */}
          <div className="lg:col-span-1 relative rounded-2xl overflow-hidden shadow-lg group min-h-[420px]">
            <Image
              src="/imagens/outlet-main.png"
              alt="Outlet Dondoquinha"
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <span className="inline-flex items-center gap-1.5 bg-pink-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-3">
                <Tag className="w-3 h-3" /> Ofertas Especiais
              </span>
              <h3 className="text-white text-2xl font-bold leading-tight mb-3">
                Outlet Dondoquinha
              </h3>
              <Link
                href="/produtos?promocao=true"
                className="inline-flex items-center gap-2 bg-white text-pink-600 font-semibold px-5 py-2.5 rounded-full text-sm hover:bg-pink-50 transition-colors"
              >
                Ver tudo <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Grid de produtos */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-2xl p-3 border border-pink-100 animate-pulse space-y-2"
                  >
                    <div className="aspect-square bg-pink-50 rounded-xl" />
                    <div className="h-3 w-2/3 bg-pink-100 rounded-full" />
                    <div className="h-4 w-1/2 bg-gray-100 rounded-full" />
                  </div>
                ))}
              </div>
            ) : outletItems.length === 0 ? (
              <div className="h-full min-h-[320px] rounded-2xl bg-white border border-pink-100 p-8 flex flex-col items-center justify-center text-center space-y-2">
                <Sparkles className="w-7 h-7 text-pink-500" />
                <p className="text-sm font-extrabold text-gray-900">
                  Novas ofertas em breve
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {outletItems.map((item) => {
                  const discountPct =
                    item.originalPrice && item.originalPrice > item.price
                      ? Math.round(
                          ((item.originalPrice - item.price) /
                            item.originalPrice) *
                            100
                        )
                      : null

                  return (
                    <Link
                      key={item.id}
                      href={`/produtos?q=${encodeURIComponent(item.name)}`}
                      className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-pink-50 flex flex-col"
                    >
                      <div className="relative aspect-square overflow-hidden bg-pink-50/40">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        {discountPct ? (
                          <span className="absolute top-2 left-2 bg-pink-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            -{discountPct}%
                          </span>
                        ) : (
                          <span className="absolute top-2 left-2 bg-pink-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            Outlet
                          </span>
                        )}
                        <div className="absolute inset-0 bg-pink-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                          <span className="bg-white text-pink-600 text-xs font-bold px-4 py-2 rounded-full shadow">
                            Ver produto
                          </span>
                        </div>
                      </div>
                      <div className="p-3">
                        <p className="text-xs font-semibold text-gray-700 truncate mb-1">
                          {item.name}
                        </p>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-pink-600 font-bold text-sm">
                            R$ {item.price.toFixed(2).replace(".", ",")}
                          </span>
                          {item.originalPrice &&
                            item.originalPrice > item.price && (
                              <span className="text-gray-400 text-xs line-through">
                                R${" "}
                                {item.originalPrice
                                  .toFixed(2)
                                  .replace(".", ",")}
                              </span>
                            )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* CTA bottom */}
        <div className="text-center mt-8">
          <Link
            href="/produtos?promocao=true"
            className="inline-flex items-center gap-2 border-2 border-pink-500 text-pink-600 hover:bg-pink-500 hover:text-white font-semibold px-8 py-3 rounded-full transition-colors"
          >
            Ver todos os produtos em outlet <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-4 md:px-16 mb-16">
        <div className="bg-gradient-to-r from-fuchsia-600 via-pink-500 to-pink-400 rounded-2xl px-8 md:px-12 py-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg shadow-pink-300/40">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white">
              Receba nossas novidades
            </h2>
            <p className="text-pink-100 text-sm mt-0.5">
              Inscreva-se para receber ofertas exclusivas e lançamentos!
            </p>
          </div>
          <form className="flex w-full md:w-auto gap-2 flex-shrink-0">
            <input
              type="email"
              placeholder="Seu e-mail"
              className="flex-1 md:w-56 px-4 py-2.5 rounded-full text-gray-800 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-white/50"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-white text-pink-600 font-semibold rounded-full text-sm hover:bg-pink-50 transition-colors whitespace-nowrap"
            >
              Inscrever
            </button>
          </form>
        </div>
      </section>
    </>
  )
}
