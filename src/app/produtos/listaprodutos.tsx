"use client"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Search,
  ShoppingCart,
  CheckCircle2,
  X,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Star,
  Palette,
  Check,
  ArrowUpDown,
} from "lucide-react"
import { addToCart } from "../../services/cartService"
import {
  getProductRatingSummary,
  REVIEWS_UPDATED_EVENT,
} from "../../services/reviewService"
import {
  QUICK_COLOR_OPTIONS,
  ALL_MAIN_NAMED_COLORS,
  ACCESSORY_SUBCATEGORIES,
} from "../../lib/colorPalette"
import {
  listAllProductsFromDb,
  PRODUCTS_UPDATED_EVENT,
  type CatalogProduct,
} from "../../services/productService"

type Product = CatalogProduct

const categories = [
  { name: "Todos", value: "" },
  {
    name: "Acessórios",
    value: "acessorios",
  },
  { name: "Outlet", value: "outlet" },
  { name: "Kits", value: "kits" },
]

const SORT_OPTIONS = [
  { value: "", label: "Destaques da Loja" },
  { value: "price-asc", label: "Menor preço primeiro" },
  { value: "price-desc", label: "Maior preço primeiro" },
  { value: "name-asc", label: "Nome (A–Z)" },
  { value: "name-desc", label: "Nome (Z–A)" },
]

export default function ProductListing() {
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [maxPriceLimit, setMaxPriceLimit] = useState<number>(500)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [sortOrder, setSortOrder] = useState<string>("")
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState<boolean>(false)
  const [isFiltersExpanded, setIsFiltersExpanded] = useState<boolean>(true)
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false)
  const [paletteSearch, setPaletteSearch] = useState<string>("")
  const [currentPage, setCurrentPage] = useState<number>(1)
  // Desktop (>=1024px): 3 linhas × 4 produtos = 12 | Tablet (640px-1023px): 2 linhas × 4 produtos = 8 | Celular (<640px): 4 produtos
  const [productsPerPage, setProductsPerPage] = useState<number>(12)
  const [addedId, setAddedId] = useState<number | null>(null)
  const [, setReviewsTick] = useState<number>(0)

  const sortDropdownRef = useRef<HTMLDivElement | null>(null)
  const searchParams = useSearchParams()

  // Atualiza a quantidade de produtos por página conforme o dispositivo (Desktop=12, Tablet=8, Celular=4)
  useEffect(() => {
    const updateProductsPerPage = () => {
      const width = window.innerWidth
      if (width >= 1024) {
        setProductsPerPage(12) // Desktop: 3 linhas de 4 produtos
      } else if (width >= 640) {
        setProductsPerPage(8) // Tablet: 2 linhas de 4 produtos
      } else {
        setProductsPerPage(4) // Celular: 4 produtos por página
      }
    }

    updateProductsPerPage()
    window.addEventListener("resize", updateProductsPerPage)
    return () => window.removeEventListener("resize", updateProductsPerPage)
  }, [])

  // Fecha o select customizado de ordenação ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSortDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    const syncCatalog = async () => {
      setLoadingCatalog(true)
      try {
        const dbList = await listAllProductsFromDb()
        const activeOnly = dbList.filter((p) => p.status !== "inativo")
        setProducts(activeOnly)
        const highestPrice = activeOnly.reduce(
          (max, item) => (item.price > max ? item.price : max),
          100
        )
        const dynamicCeiling = Math.max(100, Math.ceil(highestPrice / 50) * 50)
        setMaxPriceLimit(dynamicCeiling)
        setPriceRange([0, dynamicCeiling])
      } finally {
        setLoadingCatalog(false)
      }
    }
    syncCatalog()
    window.addEventListener(PRODUCTS_UPDATED_EVENT, syncCatalog)
    return () => window.removeEventListener(PRODUCTS_UPDATED_EVENT, syncCatalog)
  }, [])

  useEffect(() => {
    const refreshRatings = () => setReviewsTick((t) => t + 1)
    window.addEventListener(REVIEWS_UPDATED_EVENT, refreshRatings)
    window.addEventListener("storage", refreshRatings)
    return () => {
      window.removeEventListener(REVIEWS_UPDATED_EVENT, refreshRatings)
      window.removeEventListener("storage", refreshRatings)
    }
  }, [])

  // Sincroniza filtros vindos da Página Inicial ("Encontre os seus desejos") ou do Menu
  useEffect(() => {
    const category = searchParams.get("categoria")
    const subcategorySingle = searchParams.get("subcategoria")
    const subcategoriesMulti = searchParams.get("subcategorias")
    const colorSingle = searchParams.get("cor")
    const colorsMulti = searchParams.get("cores")
    const q = searchParams.get("q") || searchParams.get("nome")
    const acessorios = searchParams.get("acessorios")
    const promocao = searchParams.get("promocao")
    const kits = searchParams.get("kits")

    if (acessorios === "true") setSelectedCategory("acessorios")
    else if (promocao === "true") setSelectedCategory("outlet")
    else if (kits === "true") setSelectedCategory("kits")
    else setSelectedCategory(category || "")

    // Subcategorias (uma ou múltiplas)
    if (subcategoriesMulti) {
      const list = subcategoriesMulti
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      setSelectedSubcategories(list)
    } else if (subcategorySingle) {
      const formatted =
        subcategorySingle.charAt(0).toUpperCase() + subcategorySingle.slice(1)
      setSelectedSubcategories([formatted])
    } else {
      setSelectedSubcategories([])
    }

    // Cores (uma ou múltiplas)
    if (colorsMulti) {
      const list = colorsMulti
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
      setSelectedColors(list)
    } else if (colorSingle) {
      setSelectedColors([colorSingle.trim()])
    } else {
      setSelectedColors([])
    }

    if (q !== null) setSearchQuery(q)
  }, [searchParams])

  const toggleSubcategory = (sub: string) => {
    setSelectedSubcategories((prev) =>
      prev.includes(sub) ? prev.filter((item) => item !== sub) : [...prev, sub]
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

  useEffect(() => {
    let result = [...products]

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          (product.subcategory && product.subcategory.toLowerCase().includes(q)) ||
          product.color.toLowerCase().includes(q)
      )
    }

    if (selectedCategory && selectedSubcategories.length === 0) {
      result = result.filter((product) =>
        selectedCategory === "acessorios"
          ? product.category === "Acessórios"
          : product.category.toLowerCase() === selectedCategory
      )
    }

    if (selectedSubcategories.length > 0) {
      const lowerSubs = selectedSubcategories.map((s) => s.toLowerCase())
      result = result.filter(
        (product) =>
          product.subcategory && lowerSubs.includes(product.subcategory.toLowerCase())
      )
    }

    result = result.filter(
      (product) => product.price >= priceRange[0] && product.price <= priceRange[1]
    )

    if (selectedColors.length > 0) {
      const lowerColors = selectedColors.map((c) => c.toLowerCase())
      result = result.filter((product) => {
        const matchesMain = lowerColors.includes(product.color.toLowerCase())
        const matchesExtra =
          product.extraColors?.some((ec) => lowerColors.includes(ec.toLowerCase())) ||
          false
        return matchesMain || matchesExtra
      })
    }

    if (sortOrder === "price-asc") {
      result.sort((a, b) => a.price - b.price)
    } else if (sortOrder === "price-desc") {
      result.sort((a, b) => b.price - a.price)
    } else if (sortOrder === "name-asc") {
      result.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortOrder === "name-desc") {
      result.sort((a, b) => b.name.localeCompare(a.name))
    } else {
      // Ordenação padrão: Produtos em Destaque primeiro
      result.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    }

    setFilteredProducts(result)
    setCurrentPage(1)
  }, [
    products,
    searchQuery,
    priceRange,
    selectedColors,
    sortOrder,
    selectedCategory,
    selectedSubcategories,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * productsPerPage,
    safePage * productsPerPage
  )

  const handleAddProduct = (product: Product) => {
    addToCart(product, 1)
    setAddedId(product.id)
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev))
    }, 1800)
  }

  const extraSelectedPaletteColors = selectedColors.filter(
    (c) => !QUICK_COLOR_OPTIONS.some((q) => q.value === c)
  )

  const filteredPaletteColors = ALL_MAIN_NAMED_COLORS.filter((color) =>
    color.label.toLowerCase().includes(paletteSearch.trim().toLowerCase())
  )

  const hasActiveFilters =
    selectedColors.length > 0 ||
    selectedSubcategories.length > 0 ||
    Boolean(sortOrder) ||
    Boolean(searchQuery) ||
    Boolean(selectedCategory) ||
    priceRange[1] < maxPriceLimit

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortOrder)?.label || "Destaques da Loja"

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/70 via-white to-pink-50/30 pt-24 sm:pt-32 pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Banner Editorial de Busca & Coleção */}
        <div className="rounded-3xl bg-pink-600 text-white p-5 sm:p-9 shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-1 max-w-xl">
            <h1 className="text-xl sm:text-3xl font-black tracking-tight">
              Coleção Dondoquinha
            </h1>
            <p className="text-xs sm:text-sm text-pink-100">
              Encontre o acessório ideal por categoria, cor ou faixa de preço.
            </p>
          </div>

          {/* Barra de Busca Direta no Cabeçalho da Página */}
          <div className="w-full lg:w-96 relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-pink-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tiaras, laços, kits..."
              className="w-full h-13 sm:h-14 pl-12 pr-10 rounded-2xl bg-white text-sm font-semibold text-gray-900 placeholder:text-gray-400 shadow-md focus:outline-none focus:ring-4 focus:ring-white/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="w-10 h-10 inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Painel de Filtros Sincronizado com a Página Inicial */}
        <div className="bg-white border border-pink-100 rounded-3xl shadow-sm overflow-visible">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-pink-100 bg-pink-50/50 rounded-t-3xl">
            <button
              type="button"
              onClick={() => setIsFiltersExpanded((prev) => !prev)}
              className="min-h-[40px] inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pink-700 hover:text-pink-800 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-pink-600" />
              <span>Filtros da Coleção ({filteredProducts.length} produtos)</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    setSelectedCategory("")
                    setSelectedSubcategories([])
                    setSelectedColors([])
                    setSortOrder("")
                    setPriceRange([0, maxPriceLimit])
                    setIsPaletteOpen(false)
                  }}
                  className="min-h-[38px] px-2.5 text-xs font-bold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFiltersExpanded((prev) => !prev)}
                aria-expanded={isFiltersExpanded}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white border border-pink-200 hover:border-pink-400 hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <span>{isFiltersExpanded ? "Esconder filtros" : "Expandir filtros"}</span>
                {isFiltersExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-pink-600" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-pink-600" />
                )}
              </button>
            </div>
          </div>

          {!isFiltersExpanded && hasActiveFilters && (
            <div className="px-4 sm:px-6 py-3 bg-white rounded-b-3xl flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-gray-500">Filtros ativos:</span>
              {selectedSubcategories.map((sub) => (
                <span
                  key={sub}
                  className="px-2.5 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-700 font-bold"
                >
                  {sub}
                </span>
              ))}
              {selectedColors.map((col) => (
                <span
                  key={col}
                  className="px-2.5 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-700 font-bold"
                >
                  Cor: {col}
                </span>
              ))}
              {priceRange[1] < 100 && (
                <span className="px-2.5 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-700 font-bold">
                  Até R$ {priceRange[1]}
                </span>
              )}
              {sortOrder && (
                <span className="px-2.5 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-700 font-bold">
                  {currentSortLabel}
                </span>
              )}
            </div>
          )}

          {isFiltersExpanded && (
            <div className="divide-y divide-pink-100">
              {/* Linha 1: Multi-seleção de Categorias + Multi-seleção de Cores com Paleta */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-pink-100">
                {/* Categorias (Laços, Tiaras, Presilhas, Pulseiras, Bolsas, Faixas) */}
                <div className="lg:col-span-5 p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-extrabold text-gray-600 uppercase tracking-wider">
                      Categorias (marque uma ou mais)
                    </label>
                    {selectedSubcategories.length > 0 && (
                      <span className="text-[11px] font-bold text-pink-600">
                        {selectedSubcategories.length} marcada(s)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ACCESSORY_SUBCATEGORIES.map((sub) => {
                      const checked = selectedSubcategories.includes(sub)
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubcategory(sub)}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            checked
                              ? "border-pink-500 bg-pink-500 text-white shadow-xs"
                              : "border-gray-200 bg-gray-50/70 text-gray-700 hover:border-pink-300 hover:bg-pink-50/50"
                          }`}
                        >
                          <span>{sub}</span>
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Cores (Todas + 8 Cores Rápidas + Paleta Completa por Nome) */}
                <div className="lg:col-span-7 p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-extrabold text-gray-600 uppercase tracking-wider">
                      Cores (marque uma ou mais)
                    </label>
                    {selectedColors.length > 0 && (
                      <span className="text-[11px] font-bold text-pink-600">
                        {selectedColors.length} selecionada(s)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleColor("")}
                      className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        selectedColors.length === 0
                          ? "border-pink-500 bg-pink-50 text-pink-700"
                          : "border-gray-200 text-gray-600 hover:border-pink-300"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-gradient-to-br from-pink-400 via-purple-400 to-amber-300 inline-block shrink-0" />
                      <span>Todas</span>
                    </button>

                    {QUICK_COLOR_OPTIONS.map((color) => {
                      const isChecked = selectedColors.includes(color.value)
                      return (
                        <button
                          key={color.value}
                          type="button"
                          onClick={() => toggleColor(color.value)}
                          className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            isChecked
                              ? "border-pink-500 bg-pink-500 text-white shadow-xs"
                              : "border-gray-200 text-gray-600 hover:border-pink-300"
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full ${
                              color.borderClass || "border border-black/10"
                            } inline-block shrink-0`}
                            style={{ backgroundColor: color.hex }}
                          />
                          <span>{color.label}</span>
                          {isChecked && <Check className="w-3 h-3" />}
                        </button>
                      )
                    })}

                    {/* Botão Paleta de Cores */}
                    <button
                      type="button"
                      onClick={() => setIsPaletteOpen((prev) => !prev)}
                      className={`min-h-[38px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                        isPaletteOpen || extraSelectedPaletteColors.length > 0
                          ? "border-pink-500 bg-pink-50 text-pink-700"
                          : "border-pink-200 bg-pink-50/40 text-pink-700 hover:bg-pink-100/60"
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5 text-pink-600" />
                      <span>
                        Outras cores
                        {extraSelectedPaletteColors.length > 0
                          ? ` (+${extraSelectedPaletteColors.length})`
                          : ""}
                      </span>
                      {isPaletteOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Paleta de Todas as Cores Principais por Nome */}
                  {isPaletteOpen && (
                    <div className="mt-3 rounded-2xl bg-pink-50/50 border border-pink-200 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-pink-700 flex items-center gap-1.5">
                          <Palette className="w-4 h-4" />
                          Todas as cores principais por nome
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPaletteOpen(false)}
                          className="text-xs font-bold text-gray-500 hover:text-pink-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Fechar
                        </button>
                      </div>

                      <input
                        type="text"
                        value={paletteSearch}
                        onChange={(e) => setPaletteSearch(e.target.value)}
                        placeholder="Buscar cor pelo nome (ex.: Lilás, Rosa Bebê, Pérola, Azul Marinho)..."
                        className="w-full h-10 px-3.5 rounded-xl bg-white border border-pink-200 text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-pink-500"
                      />

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                        {filteredPaletteColors.map((color) => {
                          const isChecked = selectedColors.includes(color.value)
                          return (
                            <button
                              key={color.value}
                              type="button"
                              onClick={() => toggleColor(color.value)}
                              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                                isChecked
                                  ? "border-pink-500 bg-pink-500 text-white"
                                  : "border-pink-100 bg-white text-gray-700 hover:border-pink-300"
                              }`}
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className={`w-3 h-3 rounded-full shrink-0 ${
                                    color.borderClass || "border border-black/10"
                                  }`}
                                  style={{ backgroundColor: color.hex }}
                                />
                                <span className="truncate">{color.label}</span>
                              </span>
                              {isChecked && <Check className="w-3 h-3 shrink-0" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Linha 2: Linha (Todos/Acessórios/Outlet/Kits), Faixa de Preço Visível e Ordenação Customizada */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-pink-100">
                {/* Linha */}
                <div className="px-5 py-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">
                    Linha
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setSelectedCategory(cat.value)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selectedCategory === cat.value
                            ? "border-pink-500 bg-pink-500 text-white"
                            : "border-gray-200 text-gray-600 hover:border-pink-300"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Faixa de Preço com Barra de Progresso Visível */}
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between mb-3">
                    <label
                      htmlFor="price-range"
                      className="text-xs font-semibold text-gray-500 uppercase tracking-wide"
                    >
                      Preço máximo
                    </label>
                    <span className="text-xs font-extrabold text-pink-600 bg-pink-50 border border-pink-200 px-2.5 py-0.5 rounded-full tabular-nums">
                      até R$ {priceRange[1]}
                    </span>
                  </div>

                  <div className="relative flex items-center h-6">
                    {/* Trilho de fundo visível */}
                    <div className="w-full h-2.5 rounded-full bg-pink-100 border border-pink-200/80 overflow-hidden">
                      {/* Barra preenchida conforme o valor */}
                      <div
                        className="h-full bg-gradient-to-r from-pink-400 to-pink-600 rounded-full transition-all duration-150"
                        style={{
                          width: `${Math.min(
                            100,
                            (priceRange[1] / Math.max(1, maxPriceLimit)) * 100
                          )}%`,
                        }}
                      />
                    </div>

                    {/* Bolinha indicadora visual */}
                    <div
                      className="pointer-events-none absolute w-5 h-5 rounded-full bg-white border-2 border-pink-600 shadow-md -translate-x-1/2 transition-all duration-150"
                      style={{
                        left: `${Math.min(
                          100,
                          (priceRange[1] / Math.max(1, maxPriceLimit)) * 100
                        )}%`,
                      }}
                    />

                    {/* Input range interativo sobreposto */}
                    <input
                      type="range"
                      id="price-range"
                      min="0"
                      max={maxPriceLimit}
                      step="5"
                      value={priceRange[1]}
                      onChange={(e) =>
                        setPriceRange([0, Number.parseInt(e.target.value)])
                      }
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      aria-label="Filtrar por preço máximo"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 mt-1 tabular-nums">
                    <span>R$ 0</span>
                    <span>R$ {Math.round(maxPriceLimit / 2)}</span>
                    <span>R$ {maxPriceLimit}</span>
                  </div>
                </div>

                {/* Ordenar Por (Select Box Customizado Editorial) */}
                <div className="px-5 py-4" ref={sortDropdownRef}>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">
                    Ordenar por
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsSortDropdownOpen((prev) => !prev)}
                      aria-expanded={isSortDropdownOpen}
                      className={`w-full min-h-[42px] px-3.5 py-2 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isSortDropdownOpen || sortOrder
                          ? "border-pink-400 bg-pink-50/40 text-pink-700 shadow-2xs"
                          : "border-pink-200 bg-white text-gray-700 hover:border-pink-300 hover:bg-pink-50/20"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <ArrowUpDown className="w-4 h-4 text-pink-500 shrink-0" />
                        <span className="truncate">{currentSortLabel}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-pink-500 shrink-0 transition-transform duration-200 ${
                          isSortDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isSortDropdownOpen && (
                      <div className="absolute right-0 left-0 mt-2 rounded-2xl bg-white border border-pink-200 shadow-xl py-1.5 z-30 overflow-hidden">
                        {SORT_OPTIONS.map((option) => {
                          const isSelected = sortOrder === option.value
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                setSortOrder(option.value)
                                setIsSortDropdownOpen(false)
                              }}
                              className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-pink-50 text-pink-700"
                                  : "text-gray-700 hover:bg-pink-50/50 hover:text-pink-600"
                              }`}
                            >
                              <span>{option.label}</span>
                              {isSelected && (
                                <Check className="w-4 h-4 text-pink-600 shrink-0" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Grade de Produtos Paginada (Desktop: 3x4=12 | Tablet: 2x4=8 | Celular: 4 por página) */}
        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white rounded-3xl p-4 border border-pink-100 animate-pulse space-y-3"
              >
                <div className="h-52 bg-pink-50 rounded-2xl" />
                <div className="h-4 w-3/4 bg-pink-100 rounded-full" />
                <div className="h-3 w-1/2 bg-gray-100 rounded-full" />
                <div className="h-11 bg-pink-100 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-pink-100 p-10 text-center space-y-2">
            <p className="text-base font-extrabold text-gray-900">
              {products.length === 0
                ? "Novidades em breve"
                : "Nenhum produto encontrado"}
            </p>
            {products.length > 0 && (
              <p className="text-xs sm:text-sm text-gray-500">
                Experimente limpar ou ajustar os filtros selecionados.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {paginatedProducts.map((product) => {
              const isAdded = addedId === product.id
              const ratingSummary = getProductRatingSummary(product.id, product.name)
              return (
                <div
                  key={product.id}
                  className="group bg-white rounded-3xl overflow-hidden shadow-xs hover:shadow-xl border border-pink-100 transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-52 sm:h-44 lg:h-56 overflow-hidden bg-pink-50">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-pink-600 shadow-2xs">
                      {product.subcategory || product.category}
                    </span>
                    <span
                      className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs border border-amber-200 px-2.5 py-1 text-[11px] font-extrabold text-gray-900 shadow-2xs tabular-nums"
                      title="Média de estrelinhas calculada por produto"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {ratingSummary.average.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-4 lg:p-5 flex flex-col flex-1 justify-between space-y-4">
                    <div>
                      <h3 className="text-sm lg:text-base font-extrabold text-gray-900 line-clamp-1">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx <= Math.round(ratingSummary.average)
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-gray-200 text-gray-200"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-gray-600 tabular-nums">
                          {ratingSummary.average.toFixed(1)} ({ratingSummary.count}{" "}
                          {ratingSummary.count === 1 ? "avaliação" : "avaliações"})
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Cor: <strong className="text-gray-700">{product.color}</strong> ·{" "}
                        {product.age}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-lg lg:text-xl font-black text-pink-600 tabular-nums">
                          R$ {product.price.toFixed(2).replace(".", ",")}
                        </span>
                        <span className="text-[11px] text-emerald-700 font-semibold">
                          Em estoque
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddProduct(product)}
                        className={`w-full min-h-[44px] lg:min-h-[48px] rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isAdded
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-pink-500 hover:bg-pink-600 text-white shadow-sm shadow-pink-500/20"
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
                </div>
              )
            })}
          </div>
        )}

        {/* Paginação com Botões >= 44px */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-4 rounded-2xl bg-white border border-pink-200 text-xs font-bold text-gray-700 hover:bg-pink-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-11 h-11 rounded-2xl text-xs font-extrabold tabular-nums transition-all cursor-pointer ${
                  page === safePage
                    ? "bg-pink-500 text-white shadow-sm"
                    : "bg-white border border-pink-100 text-gray-700 hover:bg-pink-50"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[44px] px-4 rounded-2xl bg-white border border-pink-200 text-xs font-bold text-gray-700 hover:bg-pink-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Próxima</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Barra de Ir para o Carrinho */}
        <div className="rounded-3xl bg-pink-50 border border-pink-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-pink-500 text-white flex items-center justify-center shrink-0">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-gray-900">
                Pronta para finalizar sua compra?
              </p>
              <p className="text-xs text-gray-600">
                Confira todos os itens selecionados e aproveite o Frete Grátis.
              </p>
            </div>
          </div>
          <Link
            href="/carrinho"
            className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <span>Ver Produtos no Carrinho</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
