"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ChevronDown,
  ShoppingCart,
  CheckCircle2,
  Star,
  Sparkles,
} from "lucide-react"
import {
  listAllProductsFromDb,
  PRODUCTS_UPDATED_EVENT,
  MAX_FEATURED_PRODUCTS,
  type CatalogProduct,
} from "../../services/productService"
import { addToCart } from "../../services/cartService"

export default function FeaturedProducts() {
  const [featuredProducts, setFeaturedProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [showMore, setShowMore] = useState<boolean>(false)
  const [addedId, setAddedId] = useState<number | null>(null)

  useEffect(() => {
    const loadFeatured = async () => {
      setLoading(true)
      try {
        const allProducts = await listAllProductsFromDb()
        const activeFeatured = allProducts
          .filter((p) => p.status === "ativo" && p.featured === true)
          .slice(0, MAX_FEATURED_PRODUCTS)
        setFeaturedProducts(activeFeatured)
      } finally {
        setLoading(false)
      }
    }

    loadFeatured()
    window.addEventListener(PRODUCTS_UPDATED_EVENT, loadFeatured)
    return () =>
      window.removeEventListener(PRODUCTS_UPDATED_EVENT, loadFeatured)
  }, [])

  const handleAddToCart = (product: CatalogProduct) => {
    addToCart(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        color: product.color,
        age: product.age,
        category: product.category,
        subcategory: product.subcategory,
        image: product.image,
      },
      1
    )
    setAddedId(product.id)
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev))
    }, 1800)
  }

  const displayedProducts = showMore
    ? featuredProducts.slice(0, MAX_FEATURED_PRODUCTS)
    : featuredProducts.slice(0, 4)

  return (
    <section className="my-10 px-4 md:px-16 pb-10 mx-auto max-w-7xl">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold mb-4 text-pink-600">
          Produtos em Destaque
        </h2>
        <div className="flex items-center justify-center">
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
          <span className="mx-4 text-4xl md:text-6xl">🎀</span>
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl overflow-hidden border border-pink-100 p-4 animate-pulse space-y-3"
            >
              <div className="h-52 bg-pink-50 rounded-xl" />
              <div className="h-4 w-3/4 bg-pink-100 rounded-full" />
              <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
              <div className="h-10 bg-pink-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : featuredProducts.length === 0 ? (
        <div className="rounded-3xl bg-white border border-pink-100 p-8 text-center max-w-md mx-auto shadow-xs space-y-3">
          <Sparkles className="w-6 h-6 text-pink-500 mx-auto" />
          <h3 className="text-base font-extrabold text-gray-900">
            Novos destaques em breve
          </h3>
          <div className="pt-1">
            <Link
              href="/produtos"
              className="px-5 py-2.5 rounded-full bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-bold inline-block transition-colors"
            >
              Ver Coleção
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedProducts.map((product) => {
              const isAdded = addedId === product.id
              return (
                <div
                  key={product.id}
                  className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md border border-pink-50 hover:border-pink-100 transition-all duration-300 flex flex-col"
                >
                  {/* Imagem com overlay */}
                  <Link
                    href={`/produtos?q=${encodeURIComponent(product.name)}`}
                    className="relative h-52 overflow-hidden block bg-pink-50/40"
                  >
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-1 text-[10px] font-extrabold text-pink-600 shadow-2xs">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {product.subcategory || product.category}
                    </span>
                    <div className="absolute inset-0 bg-pink-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <span className="bg-white text-pink-600 text-sm font-bold px-5 py-2 rounded-full shadow-md translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                        Ver produto
                      </span>
                    </div>
                  </Link>

                  {/* Info */}
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="text-base font-bold mb-1 text-pink-600 line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-gray-500 mb-3 flex-1 line-clamp-2">
                      {product.description ||
                        `${product.subcategory} na cor ${product.color} (${product.age}).`}
                    </p>
                    <div className="flex items-baseline justify-between mb-3">
                      <div>
                        {product.originalPrice &&
                          product.originalPrice > product.price && (
                            <span className="text-xs text-gray-400 line-through mr-1.5">
                              R${" "}
                              {product.originalPrice
                                .toFixed(2)
                                .replace(".", ",")}
                            </span>
                          )}
                        <span className="text-lg font-bold text-pink-500">
                          R$ {product.price.toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        {product.stock > 0
                          ? `${product.stock} em estoque`
                          : "Sob encomenda"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className={`w-full py-2.5 px-4 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-pink-500 hover:bg-pink-600 text-white"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Adicionado ao Carrinho!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-4 w-4" />
                          <span>Adicionar ao Carrinho</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {featuredProducts.length > 4 && (
            <div className="flex justify-center mt-12">
              <button
                type="button"
                onClick={() => setShowMore(!showMore)}
                className="flex items-center text-lg bg-pink-600 hover:bg-pink-700 text-white px-6 py-3 rounded-full font-semibold transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-opacity-50 cursor-pointer"
              >
                {showMore
                  ? "Mostrar menos"
                  : `Ver todos os destaques (${featuredProducts.length})`}
                <ChevronDown
                  className={`ml-2 h-5 w-5 transition-transform duration-300 ${
                    showMore ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
