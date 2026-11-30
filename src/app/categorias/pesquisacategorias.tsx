"use client"

import type React from "react"
import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Search,
  Image as ImageIcon,
  Palette,
  Check,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import {
  QUICK_COLOR_OPTIONS,
  ALL_MAIN_NAMED_COLORS,
} from "../../lib/colorPalette"

const categories = [
  { name: "Laços", image: "/imagens/product1.jpg" },
  { name: "Tiaras", image: "/imagens/product2.jpg" },
  { name: "Presilhas", image: "/imagens/product3.jpg" },
  { name: "Pulseiras", image: "/imagens/product4.jpg" },
  { name: "Bolsas", image: "/imagens/product5.jpg" },
  { name: "Faixas", image: "/imagens/product6.jpg" },
]

export default function CategoriesAndSearch() {
  const router = useRouter()
  const [imageError, setImageError] = useState<{ [key: string]: boolean }>({})
  const [productName, setProductName] = useState("")
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const [paletteSearch, setPaletteSearch] = useState("")

  const handleImageError = (categoryName: string) => {
    setImageError((prev) => ({ ...prev, [categoryName]: true }))
  }

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    )
  }

  const toggleColor = (colorValue: string) => {
    if (!colorValue) {
      setSelectedColors([])
      return
    }
    setSelectedColors((prev) =>
      prev.includes(colorValue)
        ? prev.filter((c) => c !== colorValue)
        : [...prev, colorValue]
    )
  }

  const clearAllFilters = () => {
    setProductName("")
    setSelectedCategories([])
    setSelectedColors([])
    setIsPaletteOpen(false)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()

    if (selectedCategories.length > 0) {
      params.set("categoria", "acessorios")
      params.set("subcategorias", selectedCategories.join(","))
    }
    if (selectedColors.length > 0) {
      params.set("cores", selectedColors.join(","))
    }
    if (productName.trim()) {
      params.set("q", productName.trim())
    }

    const queryString = params.toString()
    router.push(queryString ? `/produtos?${queryString}` : "/produtos")
  }

  // Cores extras escolhidas pela Paleta que não estão nos 8 botões rápidos
  const extraSelectedPaletteColors = selectedColors.filter(
    (c) => !QUICK_COLOR_OPTIONS.some((q) => q.value === c)
  )

  const filteredPaletteColors = ALL_MAIN_NAMED_COLORS.filter((color) =>
    color.label.toLowerCase().includes(paletteSearch.trim().toLowerCase())
  )

  return (
    <section className="px-4 md:px-16 pb-10 mx-auto max-w-7xl">
      {/* Cabeçalho de categorias */}
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold mb-4 text-pink-600">Acessórios</h2>
        <div className="flex items-center justify-center">
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
          <span className="mx-4 text-4xl md:text-6xl">🎀</span>
          <hr className="w-16 md:w-60 border-2 border-pink-600" />
        </div>
      </div>

      {/* Grid de categorias */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-16">
        {categories.map((category) => (
          <Link
            href={`/produtos?categoria=acessorios&subcategorias=${encodeURIComponent(
              category.name
            )}`}
            key={category.name}
          >
            <div className="relative overflow-hidden rounded-lg shadow-md group cursor-pointer">
              <div className="w-full h-40">
                {!imageError[category.name] ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    width={160}
                    height={160}
                    className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-110"
                    onError={() => handleImageError(category.name)}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-pink-100 text-pink-600">
                    <ImageIcon className="w-12 h-12 mb-2" />
                    <span className="text-sm">{category.name}</span>
                  </div>
                )}
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-pink-600 to-transparent opacity-0 group-hover:opacity-70 transition-opacity duration-300" />
              <p className="absolute bottom-0 left-0 right-0 text-center bg-white bg-opacity-80 p-2 text-pink-600 font-semibold transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                {category.name}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Formulário "Encontre os seus desejos" */}
      <form
        onSubmit={handleSearch}
        className="mx-auto bg-gray-900 rounded-2xl shadow-xl overflow-hidden mb-16 border border-white/10"
      >
        <div className="px-6 sm:px-8 md:px-12 py-8 border-b border-white/10">
          <h3 className="text-2xl md:text-3xl font-bold text-white text-center">
            Encontre os seus <span className="text-pink-400">desejos</span>
          </h3>
          <p className="text-gray-400 text-sm text-center mt-1">
            Selecione uma ou mais categorias e cores para ir direto à coleção filtrada
          </p>
        </div>

        <div className="px-6 sm:px-8 md:px-12 py-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Coluna Esquerda: Nome do Produto + Multi-seleção de Categorias */}
          <div className="space-y-6">
            {/* Nome */}
            <div>
              <label
                htmlFor="product-name"
                className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2"
              >
                Nome do produto
              </label>
              <input
                id="product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Ex: Tiara Floral, Laço Cetim..."
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition text-sm"
              />
            </div>

            {/* Categorias (Permite marcar mais de uma) */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="block text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Categoria (pode marcar várias)
                </span>
                {selectedCategories.length > 0 && (
                  <span className="text-[11px] font-bold text-pink-400">
                    {selectedCategories.length} selecionada(s)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {categories.map(({ name }) => {
                  const checked = selectedCategories.includes(name)
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleCategory(name)}
                      aria-pressed={checked}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold border transition-all flex items-center justify-between gap-2 ${
                        checked
                          ? "bg-pink-500 border-pink-400 text-white shadow-sm shadow-pink-500/30"
                          : "bg-white/5 border-white/10 text-gray-300 hover:border-pink-400 hover:text-pink-300"
                      }`}
                    >
                      <span>{name}</span>
                      {checked && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Coluna Direita: 8 Cores Rápidas + Botão Paleta de Cores (Lista com todas as cores por nome) */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="block text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Cor (pode marcar mais de uma)
                </span>
                {selectedColors.length > 0 && (
                  <span className="text-[11px] font-bold text-pink-400">
                    {selectedColors.length} cor(es) marcada(s)
                  </span>
                )}
              </div>

              {/* Botões de Cores Rápidas: Todas + 8 cores (4 originais + 4 novas) + Botão Paleta */}
              <div className="flex flex-wrap gap-2">
                {/* Botão Todas */}
                <button
                  type="button"
                  onClick={() => toggleColor("")}
                  aria-pressed={selectedColors.length === 0}
                  className={`min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                    selectedColors.length === 0
                      ? "border-pink-500 bg-pink-500/20 text-pink-300 shadow-xs"
                      : "border-white/10 bg-white/5 text-gray-300 hover:border-pink-400 hover:text-pink-300"
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full flex-shrink-0 bg-gradient-to-br from-pink-300 via-purple-300 to-amber-200" />
                  <span>Todas</span>
                </button>

                {/* 8 Cores Principais Diretas */}
                {QUICK_COLOR_OPTIONS.map((color) => {
                  const isChecked = selectedColors.includes(color.value)
                  return (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => toggleColor(color.value)}
                      aria-pressed={isChecked}
                      className={`min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                        isChecked
                          ? "border-pink-500 bg-pink-500/25 text-white ring-1 ring-pink-400/50"
                          : "border-white/10 bg-white/5 text-gray-300 hover:border-pink-400 hover:text-pink-300"
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full flex-shrink-0 ${
                          color.borderClass || "border border-white/20"
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.label}</span>
                      {isChecked && <Check className="w-3.5 h-3.5 text-pink-300" />}
                    </button>
                  )
                })}

                {/* Botão Paleta de Cores (substitui o antigo "Variado") */}
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen((prev) => !prev)}
                  aria-expanded={isPaletteOpen}
                  className={`min-h-[42px] flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    isPaletteOpen || extraSelectedPaletteColors.length > 0
                      ? "border-pink-400 bg-gradient-to-r from-pink-500/30 via-purple-500/30 to-amber-500/30 text-white"
                      : "border-white/15 bg-white/10 text-pink-200 hover:border-pink-400 hover:text-white"
                  }`}
                >
                  <Palette className="w-4 h-4 text-pink-400 shrink-0" />
                  <span>
                    Outras cores
                    {extraSelectedPaletteColors.length > 0
                      ? ` (+${extraSelectedPaletteColors.length})`
                      : ""}
                  </span>
                  {isPaletteOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 opacity-80" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  )}
                </button>
              </div>

              {/* Lista / Paleta que abre ao clicar com Todas as Cores Principais por Nome */}
              {isPaletteOpen && (
                <div className="mt-3 rounded-2xl bg-gray-950/95 border border-pink-500/40 p-4 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-pink-400" />
                      <span className="text-xs font-extrabold uppercase tracking-wider text-pink-300">
                        Paleta Completa de Cores por Nome ({ALL_MAIN_NAMED_COLORS.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPaletteOpen(false)}
                      className="text-xs font-bold text-gray-400 hover:text-white inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Fechar
                    </button>
                  </div>

                  {/* Busca rápida por nome da cor dentro da paleta */}
                  <input
                    type="text"
                    value={paletteSearch}
                    onChange={(e) => setPaletteSearch(e.target.value)}
                    placeholder="Filtrar cor pelo nome (ex.: Lilás, Rosa Bebê, Azul Marinho, Pérola)..."
                    className="w-full h-10 px-3.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-pink-400"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                    {filteredPaletteColors.map((color) => {
                      const isChecked = selectedColors.includes(color.value)
                      return (
                        <button
                          key={color.value}
                          type="button"
                          onClick={() => toggleColor(color.value)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2 transition-all ${
                            isChecked
                              ? "border-pink-400 bg-pink-500/25 text-white"
                              : "border-white/10 bg-white/5 text-gray-300 hover:border-pink-400/60 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                                color.borderClass || "border border-white/20"
                              }`}
                              style={{ backgroundColor: color.hex }}
                            />
                            <span className="truncate">{color.label}</span>
                          </span>
                          {isChecked && (
                            <Check className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Filtros ativos */}
            {(selectedCategories.length > 0 ||
              selectedColors.length > 0 ||
              productName.trim().length > 0) && (
              <div>
                <span className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                  Filtros marcados para pesquisar
                </span>
                <div className="flex flex-wrap gap-2">
                  {productName.trim() && (
                    <span className="px-2.5 py-1 bg-pink-500/20 text-pink-300 text-xs rounded-full border border-pink-500/30">
                      Busca: {productName}
                    </span>
                  )}
                  {selectedCategories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCategory(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-pink-500/20 hover:bg-pink-500/30 text-pink-200 text-xs rounded-full border border-pink-500/40"
                    >
                      <span>{c}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  {selectedColors.map((colorName) => (
                    <button
                      key={colorName}
                      type="button"
                      onClick={() => toggleColor(colorName)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-500/25 hover:bg-purple-500/35 text-pink-200 text-xs rounded-full border border-pink-400/40"
                    >
                      <span>Cor: {colorName}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-2.5 py-1 text-gray-400 hover:text-white text-xs underline transition-colors"
                  >
                    Limpar tudo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-8 md:px-12 pb-8 flex justify-center">
          <button
            type="submit"
            className="min-h-[52px] flex items-center gap-2 px-10 py-3.5 bg-pink-500 hover:bg-pink-600 text-white font-bold text-base rounded-full transition-colors shadow-lg shadow-pink-500/30"
          >
            <Search className="w-5 h-5" />
            <span>Pesquisar na Coleção</span>
          </button>
        </div>
      </form>
    </section>
  )
}
