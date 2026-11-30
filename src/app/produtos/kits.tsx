"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { ShoppingCart, Wand2, CheckCircle2, Sparkles } from "lucide-react"
import {
  listAllProductsFromDb,
  PRODUCTS_UPDATED_EVENT,
  type CatalogProduct,
} from "../../services/productService"
import { addToCart } from "../../services/cartService"

export default function KitsSection() {
  const [kits, setKits] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [addedId, setAddedId] = useState<number | null>(null)

  useEffect(() => {
    const loadKits = async () => {
      setLoading(true)
      try {
        const allProducts = await listAllProductsFromDb()
        const realKits = allProducts
          .filter((p) => p.status === "ativo" && p.category === "Kits")
          .slice(0, 6)
        setKits(realKits)
      } finally {
        setLoading(false)
      }
    }

    loadKits()
    window.addEventListener(PRODUCTS_UPDATED_EVENT, loadKits)
    return () => window.removeEventListener(PRODUCTS_UPDATED_EVENT, loadKits)
  }, [])

  const handleAddKit = (kit: CatalogProduct) => {
    addToCart(
      {
        id: kit.id,
        name: kit.name,
        price: kit.price,
        color: kit.color,
        age: kit.age,
        category: kit.category,
        subcategory: kit.subcategory,
        image: kit.image,
      },
      1
    )
    setAddedId(kit.id)
    setTimeout(() => {
      setAddedId((prev) => (prev === kit.id ? null : prev))
    }, 1800)
  }

  return (
    <section className="my-16 px-4 md:px-16 pb-2 mx-auto max-w-7xl">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold mb-4 text-pink-600">Kits</h2>
        <div className="flex items-center justify-center">
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
          <span className="mx-4 text-4xl md:text-6xl">🎀</span>
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
        </div>
      </div>

      {loading ? (
        <div className="space-y-8 mb-12">
          <div className="h-64 rounded-3xl bg-white border border-pink-100 animate-pulse" />
        </div>
      ) : kits.length === 0 ? (
        <div className="rounded-3xl bg-white border border-pink-100 p-8 text-center max-w-md mx-auto mb-12 space-y-2">
          <Sparkles className="w-7 h-7 text-pink-500 mx-auto" />
          <p className="text-base font-extrabold text-gray-900">
            Novos kits em breve
          </p>
        </div>
      ) : (
        <div className="space-y-16 mb-12">
          {kits.map((kit, index) => {
            const isAdded = addedId === kit.id
            return (
              <div
                key={kit.id}
                className={`flex flex-col ${
                  index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"
                } items-center lg:space-x-8`}
              >
                <div className="lg:w-1/2 mb-8 lg:mb-0">
                  <h3 className="text-3xl font-bold text-pink-600 mb-2">
                    {kit.name}
                  </h3>
                  <p className="text-xl font-black text-pink-500 mb-4">
                    R$ {kit.price.toFixed(2).replace(".", ",")}
                  </p>
                  <p className="text-gray-600 mb-8">
                    {kit.description ||
                      `Kit especial Dondoquinha (${kit.subcategory} · Cor: ${kit.color} · ${kit.age}).`}
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start sm:space-x-4 space-y-4 sm:space-y-0">
                    <button
                      type="button"
                      onClick={() => handleAddKit(kit)}
                      className={`w-full sm:w-auto px-6 py-3 rounded-lg transition-colors duration-300 flex items-center justify-center font-semibold cursor-pointer ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-pink-500 text-white hover:bg-pink-600"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 mr-2" />
                          Adicionado ao carrinho!
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-5 h-5 mr-2" />
                          Adicionar ao carrinho
                        </>
                      )}
                    </button>
                    <Link
                      href="/produtos?kits=true"
                      className="w-full sm:w-auto px-6 py-3 text-pink-600 bg-white border-2 border-pink-500 rounded-lg shadow-lg hover:bg-pink-100 hover:border-pink-600 transition-all duration-300 flex items-center justify-center font-semibold"
                    >
                      <Wand2 className="w-5 h-5 mr-2" />
                      Ver detalhes do kit
                    </Link>
                  </div>
                </div>
                <div className="lg:w-1/2">
                  <Image
                    src={kit.image}
                    alt={kit.name}
                    width={400}
                    height={400}
                    className="w-full max-w-md mx-auto rounded-lg shadow-lg object-cover"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="mx-auto max-w-7xl p-8 md:p-12 bg-gradient-to-r from-pink-100 to-pink-200 rounded-lg relative overflow-hidden mb-10 mt-10">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center space-y-6 md:space-y-0">
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-bold text-pink-600 mb-2">
              Encontre seu kit perfeito
            </h2>
            <p className="text-pink-700">Descubra algo surpreendente!</p>
          </div>

          <div className="flex w-full md:w-auto mt-4 md:mt-0 justify-center">
            <Link
              href="/produtos?kits=true"
              className="px-8 py-4 bg-pink-500 text-white text-lg rounded-full font-semibold hover:bg-pink-600 transition-colors duration-300 transform hover:scale-105"
            >
              Explore nossas opções
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
