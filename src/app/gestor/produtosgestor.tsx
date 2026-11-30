"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import {
  Box,
  Plus,
  Search,
  RefreshCw,
  DollarSign,
  TrendingUp,
  PackageCheck,
  AlertTriangle,
  Edit3,
  Trash2,
  Power,
  CheckCircle2,
  XCircle,
  HelpCircle,
  X,
  Loader2,
  Tag,
  Palette,
  BarChart3,
  Minus,
  Check,
  Calculator,
  Upload,
  PackagePlus,
  Star,
} from "lucide-react"
import {
  listAllProductsFromDb,
  createProductByAdmin,
  updateProductByAdmin,
  adjustProductStockByAdmin,
  registerStockMovementByAdmin,
  toggleProductStatusByAdmin,
  toggleProductFeaturedByAdmin,
  deleteProductByAdmin,
  getUnitTotalCost,
  getUnitNetProfit,
  getUnitMarginPercent,
  AVAILABLE_PRODUCT_IMAGES,
  MAX_FEATURED_PRODUCTS,
  type CatalogProduct,
  type ProductLineCategory,
  type StockMovementType,
} from "../../services/productService"
import {
  ACCESSORY_SUBCATEGORIES,
  ALL_MAIN_NAMED_COLORS,
} from "../../lib/colorPalette"
import { uploadProductImageToStorage } from "../../services/storageService"

export type ProdutosSubTab = "dashboard" | "lista"

interface ProdutosGestorProps {
  subTab: ProdutosSubTab
  onChangeSubTab: (sub: ProdutosSubTab) => void
  globalSearch?: string
}

type SweetAlertType = "success" | "warning" | "error" | "question" | "danger"

interface SweetAlertState {
  open: boolean
  type: SweetAlertType
  title: string
  description: string
  validationErrors?: string[]
  requireConfirmationText?: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm?: () => Promise<void> | void
}

function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

const EMPTY_NEW_PRODUCT: Omit<CatalogProduct, "id" | "createdAt" | "updatedAt"> = {
  sku: "",
  name: "",
  category: "Acessórios",
  subcategory: "Laços",
  color: "Rosa",
  extraColors: [],
  age: "Infantil",
  image: "/imagens/produto1.png",
  costPrice: 9.5,
  packagingCost: 1.5,
  feePercentage: 8,
  originalPrice: undefined,
  price: 29.9,
  stock: 15,
  minStock: 5,
  maxStock: 35,
  soldCount: 0,
  status: "ativo",
  featured: false,
  description: "",
}

export default function ProdutosGestor({
  subTab,
  onChangeSubTab,
  globalSearch = "",
}: ProdutosGestorProps) {
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [localSearch, setLocalSearch] = useState<string>("")
  const [lineFilter, setLineFilter] = useState<string>("todos")
  const [stockFilter, setStockFilter] = useState<
    "todos" | "critico" | "curvaA" | "excesso" | "destaques"
  >("todos")
  const [dashboardTab, setDashboardTab] = useState<
    "categorias" | "curvaAbc" | "linhas"
  >("categorias")

  // Modal de Cadastro / Edição Completa de Produto
  const [isProductModalOpen, setIsProductModalOpen] = useState<boolean>(false)
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [formState, setFormState] =
    useState<Omit<CatalogProduct, "id" | "createdAt" | "updatedAt">>(
      EMPTY_NEW_PRODUCT
    )

  // Modal de Movimentação de Estoque (Entrada de Lote / Saída / Avaria)
  const [stockModalProduct, setStockModalProduct] =
    useState<CatalogProduct | null>(null)
  const [movementType, setMovementType] =
    useState<StockMovementType>("entrada")
  const [movementQty, setMovementQty] = useState<number>(10)
  const [movementCost, setMovementCost] = useState<number>(0)
  const [movementReason, setMovementReason] = useState<string>(
    "Entrada de produção / reposição de lote"
  )

  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false)
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false)

  // Estado do SweetAlert
  const [sweetAlert, setSweetAlert] = useState<SweetAlertState>({
    open: false,
    type: "question",
    title: "",
    description: "",
    confirmLabel: "OK",
  })
  const [confirmationInput, setConfirmationInput] = useState<string>("")

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listAllProductsFromDb()
      setProducts(list)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os produtos."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const closeSweetAlert = () => {
    if (isProcessingAction) return
    setSweetAlert((prev) => ({ ...prev, open: false }))
    setConfirmationInput("")
  }

  // Upload de Imagem do Computador no Modal do Produto (Firebase Storage)
  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingImage(true)
    try {
      const { url } = await uploadProductImageToStorage(
        file,
        formState.sku || "prod"
      )
      setFormState((prev) => ({ ...prev, image: url }))
    } catch {
      // Fallback caso ocorra erro inesperado
    } finally {
      setIsUploadingImage(false)
    }
  }

  // Calculadora de Preço Sugerido no Modal
  const applySuggestedPricing = (targetNetMarginPct: number) => {
    const baseFixedCost =
      Number(formState.costPrice || 0) + Number(formState.packagingCost || 0)
    const feeRate = Number(formState.feePercentage || 0) / 100
    const targetRate = targetNetMarginPct / 100
    const denominator = 1 - feeRate - targetRate
    if (denominator <= 0.05) return
    const suggested = Number((baseFixedCost / denominator).toFixed(2))
    setFormState((prev) => ({ ...prev, price: suggested }))
  }

  // Abrir modal para CADASTRAR NOVO PRODUTO
  const handleOpenNewProductModal = () => {
    const nextNumber =
      products.reduce((max, p) => (p.id > max ? p.id : max), 0) + 1
    setEditingProductId(null)
    setFormState({
      ...EMPTY_NEW_PRODUCT,
      sku: `DDQ-${String(nextNumber).padStart(3, "0")}`,
    })
    setIsProductModalOpen(true)
  }

  // Abrir modal para EDITAR PRODUTO EXISTENTE
  const handleOpenEditProductModal = (product: CatalogProduct) => {
    setEditingProductId(product.id)
    setFormState({
      sku: product.sku,
      name: product.name,
      category: product.category,
      subcategory: product.subcategory,
      color: product.color,
      extraColors: product.extraColors || [],
      age: product.age,
      image: product.image,
      costPrice: product.costPrice,
      packagingCost: product.packagingCost ?? 1.2,
      feePercentage: product.feePercentage ?? 8,
      originalPrice: product.originalPrice,
      price: product.price,
      stock: product.stock,
      minStock: product.minStock,
      maxStock: product.maxStock ?? 35,
      soldCount: product.soldCount,
      status: product.status,
      featured: Boolean(product.featured),
      description: product.description || "",
    })
    setIsProductModalOpen(true)
  }

  // Abrir modal de Movimentação de Estoque (Entrada de Lote / Saída / Avaria)
  const handleOpenStockMovementModal = (
    product: CatalogProduct,
    defaultType: StockMovementType = "entrada"
  ) => {
    setStockModalProduct(product)
    setMovementType(defaultType)
    setMovementQty(
      defaultType === "entrada"
        ? Math.max(10, product.maxStock - product.stock)
        : 1
    )
    setMovementCost(product.costPrice)
    setMovementReason(
      defaultType === "entrada"
        ? "Reposição de lote / produção própria"
        : defaultType === "saida"
        ? "Venda direta / pedido manual"
        : "Ajuste de inventário / avaria"
    )
  }

  const toggleExtraColor = (colorName: string) => {
    setFormState((prev) => {
      const exists = prev.extraColors.includes(colorName)
      return {
        ...prev,
        extraColors: exists
          ? prev.extraColors.filter((c) => c !== colorName)
          : [...prev.extraColors, colorName],
      }
    })
  }

  // Validação Prévia de Produto (Características, Estoque, Custo e Venda)
  const validateProductForm = (
    data: Omit<CatalogProduct, "id" | "createdAt" | "updatedAt">
  ): string[] => {
    const errors: string[] = []
    if (!data.name || data.name.trim().length < 3) {
      errors.push("O nome do produto deve ter pelo menos 3 caracteres.")
    }
    if (!data.sku || data.sku.trim().length < 2) {
      errors.push("Informe o código SKU do produto (ex.: DDQ-025).")
    }
    if (!data.subcategory) {
      errors.push("Selecione a categoria do acessório (Laços, Tiaras, etc.).")
    }
    if (!data.color) {
      errors.push("Selecione a cor principal do produto.")
    }
    if (Number.isNaN(data.costPrice) || data.costPrice < 0) {
      errors.push("O custo da peça (CMV) deve ser maior ou igual a zero.")
    }
    if (Number.isNaN(data.price) || data.price <= 0) {
      errors.push("O preço de venda deve ser maior que R$ 0,00.")
    }
    const totalUnitCost = getUnitTotalCost(data)
    if (data.price < totalUnitCost) {
      errors.push(
        `Alerta de Prejuízo: o Preço de Venda (${formatBRL(
          data.price
        )}) não cobre o Custo Total Unitário de ${formatBRL(
          totalUnitCost
        )} (CMV + Embalagem + Taxa de ${data.feePercentage}%).`
      )
    }
    if (Number.isNaN(data.stock) || data.stock < 0) {
      errors.push("A quantidade em estoque não pode ser negativa.")
    }
    if (Number.isNaN(data.minStock) || data.minStock < 1) {
      errors.push("O estoque mínimo de alerta deve ser de pelo menos 1 unidade.")
    }
    if (data.featured) {
      const otherFeaturedCount = products.filter(
        (p) => p.id !== editingProductId && p.featured
      ).length
      if (otherFeaturedCount >= MAX_FEATURED_PRODUCTS) {
        errors.push(
          `Limite de Destaques atingido (${MAX_FEATURED_PRODUCTS}/${MAX_FEATURED_PRODUCTS}): A Página Inicial permite no máximo ${MAX_FEATURED_PRODUCTS} produtos em destaque. Desmarque outro produto antes de destacar este.`
        )
      }
    }
    return errors
  }

  // Salvar (Criar ou Editar) Produto com Validação Prévia em SweetAlert
  const handleRequestSaveProduct = () => {
    const validationErrors = validateProductForm(formState)
    if (validationErrors.length > 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Validação Prévia de Produto & Precificação",
        description:
          "Corrija os pontos abaixo para garantir margem positiva e integridade do estoque:",
        validationErrors,
        confirmLabel: "Revisar e corrigir",
      })
      return
    }

    const isCreating = editingProductId === null
    const netProfit = getUnitNetProfit(formState)
    const netMargin = getUnitMarginPercent(formState)

    setSweetAlert({
      open: true,
      type: "question",
      title: isCreating
        ? "Confirmar cadastro de novo produto?"
        : "Confirmar alterações no produto?",
      description: `${
        isCreating ? "Cadastrar" : "Atualizar"
      } "${formState.name}" (${formState.sku}) com Venda de ${formatBRL(
        formState.price
      )}, Lucro Líquido de ${formatBRL(
        netProfit
      )}/un. (Margem Líquida ${netMargin}%) e Estoque de ${
        formState.stock
      } un.?`,
      confirmLabel: isCreating
        ? "Sim, cadastrar produto"
        : "Sim, salvar alterações",
      cancelLabel: "Voltar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          if (isCreating) {
            const created = await createProductByAdmin(formState)
            setProducts((prev) => [...prev, created].sort((a, b) => a.id - b.id))
            setIsProcessingAction(false)
            setIsProductModalOpen(false)
            setSweetAlert({
              open: true,
              type: "success",
              title: "Novo produto cadastrado!",
              description: `"${created.name}" (${created.sku}) já está disponível na loja.`,
              confirmLabel: "Excelente",
            })
          } else {
            const updated = await updateProductByAdmin(
              editingProductId,
              formState
            )
            setProducts((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            )
            setIsProcessingAction(false)
            setIsProductModalOpen(false)
            setSweetAlert({
              open: true,
              type: "success",
              title: "Produto atualizado!",
              description: `As alterações de "${updated.name}" foram salvas.`,
              confirmLabel: "Perfeito",
            })
          }
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao salvar produto",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível salvar o produto.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Confirmar Movimentação de Lote de Estoque com SweetAlert
  const handleRequestConfirmStockMovement = () => {
    if (!stockModalProduct) return
    if (!movementQty || movementQty <= 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Quantidade inválida",
        description: "Informe uma quantidade maior que zero para movimentar o estoque.",
        confirmLabel: "Entendi",
      })
      return
    }
    if (
      (movementType === "saida" || movementType === "ajuste") &&
      movementQty > stockModalProduct.stock
    ) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Saldo insuficiente em estoque",
        description: `O produto "${stockModalProduct.name}" possui apenas ${stockModalProduct.stock} un. disponíveis. Não é possível dar baixa de ${movementQty} un.`,
        confirmLabel: "Ajustar quantidade",
      })
      return
    }

    const nextStock =
      movementType === "entrada"
        ? stockModalProduct.stock + movementQty
        : stockModalProduct.stock - movementQty

    const actionTitle =
      movementType === "entrada"
        ? "Confirmar Entrada de Estoque?"
        : movementType === "saida"
        ? "Confirmar Saída / Venda Manual?"
        : "Confirmar Baixa / Ajuste de Inventário?"

    setSweetAlert({
      open: true,
      type: "question",
      title: actionTitle,
      description: `Produto: "${stockModalProduct.name}". O saldo passará de ${stockModalProduct.stock} un. para ${nextStock} un. Motivo: "${movementReason}".`,
      confirmLabel: "Confirmar Movimentação",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await registerStockMovementByAdmin({
            product: stockModalProduct,
            type: movementType,
            quantity: movementQty,
            newUnitCost: movementType === "entrada" ? movementCost : undefined,
            reason: movementReason,
          })
          setProducts((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
          setIsProcessingAction(false)
          setStockModalProduct(null)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Movimentação registrada!",
            description: `O estoque de "${updated.name}" foi atualizado para ${updated.stock} un. e registrado no histórico.`,
            confirmLabel: "Perfeito",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Falha ao movimentar estoque",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível registrar a movimentação.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Ajuste Rápido de Estoque (-1 / +1) com SweetAlert
  const handleQuickStockAdjustment = (
    product: CatalogProduct,
    delta: number
  ) => {
    const nextStock = Math.max(0, product.stock + delta)
    if (nextStock === product.stock) return

    setSweetAlert({
      open: true,
      type: "question",
      title: "Confirmar ajuste rápido de estoque?",
      description: `Alterar o estoque de "${product.name}" de ${product.stock} un. para ${nextStock} un. (${
        delta > 0 ? `+${delta}` : delta
      } un.)?`,
      confirmLabel: "Confirmar",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await adjustProductStockByAdmin(
            product.id,
            nextStock,
            delta > 0
              ? "Entrada rápida (+1) na tabela"
              : "Saída rápida (-1) na tabela"
          )
          setProducts((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Estoque atualizado!",
            description: `O saldo de "${updated.name}" agora é de ${updated.stock} unidade(s).`,
            confirmLabel: "OK",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao ajustar estoque",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível atualizar o estoque.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Desativar / Reativar Produto com SweetAlert
  const handleRequestToggleStatus = (product: CatalogProduct) => {
    const nextStatus = product.status === "inativo" ? "ativo" : "inativo"
    setSweetAlert({
      open: true,
      type: nextStatus === "inativo" ? "warning" : "question",
      title:
        nextStatus === "inativo"
          ? "Pausar produto na vitrine?"
          : "Ativar produto na vitrine?",
      description:
        nextStatus === "inativo"
          ? `Ao pausar "${product.name}", ele deixará de aparecer para compra na vitrine, mantendo seu saldo de estoque preservado.`
          : `Deseja ativar "${product.name}" para que volte a ficar disponível na loja?`,
      confirmLabel: nextStatus === "inativo" ? "Sim, pausar" : "Sim, ativar",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await toggleProductStatusByAdmin(
            product.id,
            nextStatus
          )
          setProducts((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "success",
            title:
              nextStatus === "inativo"
                ? "Produto pausado!"
                : "Produto ativado!",
            description: `O status de "${updated.name}" foi atualizado para ${nextStatus.toUpperCase()}.`,
            confirmLabel: "OK",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao alterar status",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível alterar o status do produto.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Destacar / Remover Destaque na Página Inicial (Máx. 8) com SweetAlert
  const handleRequestToggleFeatured = (product: CatalogProduct) => {
    const nextFeatured = !product.featured
    const currentFeaturedCount = products.filter((p) => p.featured).length

    if (nextFeatured && currentFeaturedCount >= MAX_FEATURED_PRODUCTS) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: `Limite de ${MAX_FEATURED_PRODUCTS} Destaques na Página Inicial atingido`,
        description: `Você já possui ${MAX_FEATURED_PRODUCTS} produtos marcados como Destaque na Home (máximo permitido: ${MAX_FEATURED_PRODUCTS}). Remova o destaque de um dos produtos atuais antes de destacar "${product.name}".`,
        confirmLabel: "Entendi",
      })
      return
    }

    setSweetAlert({
      open: true,
      type: "question",
      title: nextFeatured
        ? "Colocar produto em Destaque na Página Inicial?"
        : "Remover produto dos Destaques da Página Inicial?",
      description: nextFeatured
        ? `"${product.name}" aparecerá na vitrine "Produtos em Destaque" da Página Inicial (ocupando ${
            currentFeaturedCount + 1
          } de ${MAX_FEATURED_PRODUCTS} vagas).`
        : `"${product.name}" deixará de aparecer na seção de Destaques da Página Inicial, mas continuará ativo no catálogo normal.`,
      confirmLabel: nextFeatured
        ? "Sim, destacar na Home"
        : "Sim, remover destaque",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await toggleProductFeaturedByAdmin(
            product.id,
            nextFeatured
          )
          setProducts((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "success",
            title: nextFeatured
              ? "Produto em Destaque na Home!"
              : "Destaque removido!",
            description: nextFeatured
              ? `"${updated.name}" já está visível nos Produtos em Destaque da Página Inicial.`
              : `"${updated.name}" foi retirado dos Destaques da Página Inicial.`,
            confirmLabel: "Perfeito",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Não foi possível alterar destaque",
            description:
              err instanceof Error
                ? err.message
                : "Erro ao atualizar destaque do produto.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Excluir Produto Definitivamente com Validação Prévia em SweetAlert
  const handleRequestDeleteProduct = (product: CatalogProduct) => {
    setConfirmationInput("")
    setSweetAlert({
      open: true,
      type: "danger",
      title: "Excluir produto permanentemente?",
      description: `Esta ação removerá "${product.name}" (${product.sku}). Digite EXCLUIR abaixo para confirmar:`,
      requireConfirmationText: "EXCLUIR",
      confirmLabel: "Confirmar Exclusão Definitiva",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          await deleteProductByAdmin(product.id)
          setProducts((prev) => prev.filter((p) => p.id !== product.id))
          setIsProcessingAction(false)
          setIsProductModalOpen(false)
          setConfirmationInput("")
          setSweetAlert({
            open: true,
            type: "success",
            title: "Produto excluído!",
            description: `"${product.name}" foi removido da base de dados.`,
            confirmLabel: "Concluído",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao excluir produto",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível excluir o produto.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // ============================================================================
  // Inteligência de E-Commerce: Curva ABC, Giro, Custos, Margem Líquida e Reposição
  // ============================================================================
  const metrics = useMemo(() => {
    const totalSkus = products.length
    const activeSkus = products.filter((p) => p.status !== "inativo").length
    const inactiveSkus = products.filter((p) => p.status === "inativo").length

    const totalStockUnits = products.reduce((sum, p) => sum + p.stock, 0)
    const totalSoldUnits = products.reduce((sum, p) => sum + p.soldCount, 0)

    // Custos e Receitas do Estoque Atual
    const stockCmvTotal = products.reduce(
      (sum, p) => sum + p.stock * p.costPrice,
      0
    )
    const stockRevenuePotential = products.reduce(
      (sum, p) => sum + p.stock * p.price,
      0
    )
    const stockNetProfitPotential = products.reduce(
      (sum, p) => sum + p.stock * getUnitNetProfit(p),
      0
    )

    // Faturamento e Lucro Líquido Realizado (Vendas Já Feitas)
    const realizedRevenue = products.reduce(
      (sum, p) => sum + p.soldCount * p.price,
      0
    )
    const realizedNetProfit = products.reduce(
      (sum, p) => sum + p.soldCount * getUnitNetProfit(p),
      0
    )

    // Margem Líquida Média Real (descontando CMV + Embalagem + Taxa Gateway)
    const averageNetMarginPct =
      stockRevenuePotential > 0
        ? Math.round((stockNetProfitPotential / stockRevenuePotential) * 100)
        : 0

    // Classificação Curva ABC (Pareto 80% / 15% / 5% sobre o Faturamento Realizado)
    const sortedByRevenue = [...products].sort(
      (a, b) => b.soldCount * b.price - a.soldCount * a.price
    )
    const abcMap = new Map<number, "A" | "B" | "C">()
    let cumulativeRev = 0
    sortedByRevenue.forEach((p) => {
      const rev = p.soldCount * p.price
      const prevRatio =
        realizedRevenue > 0 ? cumulativeRev / realizedRevenue : 0
      cumulativeRev += rev
      if (prevRatio < 0.7) {
        abcMap.set(p.id, "A")
      } else if (prevRatio < 0.9) {
        abcMap.set(p.id, "B")
      } else {
        abcMap.set(p.id, "C")
      }
    })

    const classAProducts = products.filter((p) => abcMap.get(p.id) === "A")
    const classBProducts = products.filter((p) => abcMap.get(p.id) === "B")
    const classCProducts = products.filter((p) => abcMap.get(p.id) === "C")

    // Alertas de Estoque Crítico e Custo para Reposição Ideal
    const lowStockProducts = products.filter((p) => p.stock <= p.minStock)
    const outOfStockCount = products.filter((p) => p.stock === 0).length
    const overstockProducts = products.filter(
      (p) => p.stock > (p.maxStock || 35)
    )

    // Quanto custa repor todos os itens críticos até o estoque ideal (minStock * 2)
    const restockInvestmentNeeded = lowStockProducts.reduce((sum, p) => {
      const targetUnits = Math.max(p.minStock * 2, 12)
      const needed = Math.max(0, targetUnits - p.stock)
      return sum + needed * p.costPrice
    }, 0)

    // Rentabilidade por Subcategoria
    const bySubcategory = ACCESSORY_SUBCATEGORIES.map((sub) => {
      const items = products.filter(
        (p) => p.subcategory.toLowerCase() === sub.toLowerCase()
      )
      const units = items.reduce((s, p) => s + p.stock, 0)
      const cost = items.reduce((s, p) => s + p.stock * p.costPrice, 0)
      const revenue = items.reduce((s, p) => s + p.stock * p.price, 0)
      const netProfit = items.reduce(
        (s, p) => s + p.stock * getUnitNetProfit(p),
        0
      )
      const realized = items.reduce((s, p) => s + p.soldCount * p.price, 0)
      const realizedProfit = items.reduce(
        (s, p) => s + p.soldCount * getUnitNetProfit(p),
        0
      )
      const margin = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0
      return {
        name: sub,
        skuCount: items.length,
        units,
        cost,
        revenue,
        netProfit,
        realized,
        realizedProfit,
        margin,
      }
    }).sort((a, b) => b.realized - a.realized)

    // Faturamento por Linha Principal da Loja (Acessórios, Kits, Outlet)
    const byLine = ["Acessórios", "Kits", "Outlet"].map((line) => {
      const items = products.filter(
        (p) => p.category.toLowerCase() === line.toLowerCase()
      )
      const soldUnits = items.reduce((s, p) => s + p.soldCount, 0)
      const realized = items.reduce((s, p) => s + p.soldCount * p.price, 0)
      const realizedProfit = items.reduce(
        (s, p) => s + p.soldCount * getUnitNetProfit(p),
        0
      )
      const sharePct =
        realizedRevenue > 0 ? Math.round((realized / realizedRevenue) * 100) : 0
      return {
        line,
        skuCount: items.length,
        soldUnits,
        realized,
        realizedProfit,
        sharePct,
      }
    })

    const topSellingProducts = sortedByRevenue.slice(0, 5)
    const featuredProducts = products.filter((p) => p.featured)

    return {
      totalSkus,
      activeSkus,
      inactiveSkus,
      totalStockUnits,
      totalSoldUnits,
      stockCmvTotal,
      stockRevenuePotential,
      stockNetProfitPotential,
      realizedRevenue,
      realizedNetProfit,
      averageNetMarginPct,
      abcMap,
      classAProducts,
      classBProducts,
      classCProducts,
      lowStockProducts,
      outOfStockCount,
      overstockProducts,
      restockInvestmentNeeded,
      bySubcategory,
      byLine,
      topSellingProducts,
      featuredProducts,
      featuredCount: featuredProducts.length,
    }
  }, [products])

  // Filtros da Lista de Produtos
  const combinedQuery = (localSearch || globalSearch).trim().toLowerCase()
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (
        lineFilter !== "todos" &&
        p.category.toLowerCase() !== lineFilter.toLowerCase()
      ) {
        return false
      }
      if (stockFilter === "destaques" && !p.featured) return false
      if (stockFilter === "critico" && p.stock > p.minStock) return false
      if (stockFilter === "curvaA" && metrics.abcMap.get(p.id) !== "A") {
        return false
      }
      if (stockFilter === "excesso" && p.stock <= (p.maxStock || 35)) {
        return false
      }

      if (!combinedQuery) return true
      return (
        p.name.toLowerCase().includes(combinedQuery) ||
        p.sku.toLowerCase().includes(combinedQuery) ||
        p.subcategory.toLowerCase().includes(combinedQuery) ||
        p.category.toLowerCase().includes(combinedQuery) ||
        p.color.toLowerCase().includes(combinedQuery)
      )
    })
  }, [products, lineFilter, stockFilter, combinedQuery, metrics.abcMap])

  // Cálculos ao vivo no Modal de Cadastro/Edição
  const liveModalTotalUnitCost = getUnitTotalCost(formState)
  const liveModalUnitNetProfit = getUnitNetProfit(formState)
  const liveModalNetMarginPct = getUnitMarginPercent(formState)
  const liveModalMarkupMultiplier =
    formState.costPrice > 0
      ? (formState.price / formState.costPrice).toFixed(2)
      : "0.00"
  const liveModalStockCmv = formState.stock * formState.costPrice
  const liveModalStockRevenue = formState.stock * formState.price
  const liveModalStockNetProfit = formState.stock * liveModalUnitNetProfit

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl p-6 border border-pink-100 shadow-xs animate-pulse space-y-3"
            >
              <div className="h-4 w-36 bg-pink-100 rounded-full" />
              <div className="h-8 w-28 bg-gray-200 rounded-xl" />
              <div className="h-3 w-44 bg-gray-100 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-rose-200 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
        <h3 className="text-lg font-extrabold text-gray-900">{error}</h3>
        <button
          type="button"
          onClick={fetchProducts}
          className="min-h-[42px] px-5 py-2 rounded-2xl bg-pink-600 text-white text-xs font-extrabold cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo de Produtos, Estoque & Faturamento */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900">
            {subTab === "dashboard"
              ? "Faturamento & Insights de Produtos"
              : "Catálogo & Estoque"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {subTab === "dashboard"
              ? "Margem líquida, Curva ABC e indicadores de estoque."
              : "Gerencie produtos, preços, destaques da página inicial e saldo em estoque."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchProducts}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sincronizar</span>
          </button>

          {subTab === "dashboard" ? (
            <button
              type="button"
              onClick={() => onChangeSubTab("lista")}
              className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Box className="w-4 h-4" />
              <span>Abrir Lista & Estoque ({products.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeSubTab("dashboard")}
              className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>← Voltar ao Dashboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenNewProductModal}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Produto</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISÃO 1: DASHBOARD & INSIGHTS DE PRODUTOS, ESTOQUE E FATURAMENTO      */}
      {/* ===================================================================== */}
      {subTab === "dashboard" && (
        <div className="space-y-6">
          {/* 6 KPIs Executivos de E-commerce */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* KPI 1: Faturamento Realizado & Lucro Líquido Real */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Faturamento Bruto Realizado
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                {formatBRL(metrics.realizedRevenue)}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-2">
                Lucro líquido real: {formatBRL(metrics.realizedNetProfit)} ({metrics.totalSoldUnits} un. vendidas)
              </p>
            </div>

            {/* KPI 2: Valor de Venda do Estoque Atual (Potencial de Faturamento) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Faturamento Potencial em Estoque
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                {formatBRL(metrics.stockRevenuePotential)}
              </div>
              <p className="text-xs font-bold text-pink-600 mt-2">
                Lucro líquido projetado: +{formatBRL(metrics.stockNetProfitPotential)}
              </p>
            </div>

            {/* KPI 3: Capital Imobilizado (CMV) & Margem Líquida Média */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Custo Imobilizado (CMV) & Margem
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {formatBRL(metrics.stockCmvTotal)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                  Margem Líq. {metrics.averageNetMarginPct}%
                </span>
              </div>
              <p className="text-xs font-bold text-indigo-600 mt-2">
                Descontando CMV, embalagem e taxas sobre as {metrics.totalStockUnits} peças
              </p>
            </div>

            {/* KPI 4: Curva ABC de Faturamento */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Matriz Curva ABC (Pareto)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <PackageCheck className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-sm font-black">
                  A: {metrics.classAProducts.length}
                </span>
                <span className="px-3 py-1 rounded-xl bg-sky-100 text-sky-900 text-sm font-black">
                  B: {metrics.classBProducts.length}
                </span>
                <span className="px-3 py-1 rounded-xl bg-gray-100 text-gray-700 text-sm font-black">
                  C: {metrics.classCProducts.length}
                </span>
              </div>
              <p className="text-xs font-bold text-sky-700 mt-2">
                {metrics.classAProducts.length} produtos geram 70%+ de toda a receita da loja
              </p>
            </div>

            {/* KPI 5: Alerta de Ruptura & Orçamento de Reposição */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Alerta de Estoque Crítico & Reposição
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                {metrics.lowStockProducts.length} SKU(s)
              </div>
              <p className="text-xs font-bold text-amber-700 mt-2">
                Custo estimado p/ repor lote ideal:{" "}
                <strong>{formatBRL(metrics.restockInvestmentNeeded)}</strong>
              </p>
            </div>

            {/* KPI 6: Destaques na Página Inicial (Máx. 8) & Produto Campeão */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Destaques na Home (Máx. {MAX_FEATURED_PRODUCTS})
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
                  <Star className="w-5 h-5 fill-amber-400" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {metrics.featuredCount} / {MAX_FEATURED_PRODUCTS}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                  Vitrine Principal
                </span>
              </div>
              <p className="text-xs font-bold text-pink-600 mt-2 truncate">
                {metrics.topSellingProducts[0]
                  ? `Campeão: ${metrics.topSellingProducts[0].name} (${formatBRL(
                      metrics.topSellingProducts[0].soldCount *
                        metrics.topSellingProducts[0].price
                    )})`
                  : "Cadastre produtos e marque até 8 como Destaque na Home"}
              </p>
            </div>
          </div>

          {/* Linha 2: Central de Inteligência (Categorias / Curva ABC / Reposição / Histórico) + Top Produtos */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-gray-900">
                    Inteligência de Faturamento & Insights de Produtos
                  </h4>
                  <p className="text-xs text-gray-500">
                    Desempenho de receita, margem líquida e participação por categoria e linha
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "categorias", label: "Faturamento por Categoria" },
                    { id: "curvaAbc", label: "Curva ABC (Pareto)" },
                    { id: "linhas", label: "Receita por Linha" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setDashboardTab(
                          tab.id as "categorias" | "curvaAbc" | "linhas"
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        dashboardTab === tab.id
                          ? "border-pink-500 bg-pink-500 text-white"
                          : "border-gray-200 text-gray-600 hover:border-pink-300"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ABA 1: Faturamento e Rentabilidade por Categoria */}
              {dashboardTab === "categorias" && (
                <div className="space-y-3">
                  {metrics.bySubcategory.map((cat) => (
                    <div
                      key={cat.name}
                      className="p-3.5 rounded-2xl bg-pink-50/40 border border-pink-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-gray-900">
                            {cat.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[11px] font-bold text-pink-700">
                            {cat.skuCount} SKU(s)
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                            Margem Líq. {cat.margin}%
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Lucro Líquido Realizado:{" "}
                          <strong className="text-emerald-700">
                            {formatBRL(cat.realizedProfit)}
                          </strong>{" "}
                          · Potencial em vitrine:{" "}
                          <strong>{formatBRL(cat.revenue)}</strong>
                        </p>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block">
                          Faturamento Realizado
                        </span>
                        <span className="text-base font-black text-pink-600 tabular-nums">
                          {formatBRL(cat.realized)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ABA 2: Matriz Curva ABC */}
              {dashboardTab === "curvaAbc" && (
                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
                        Curva A — Carros-Chefe (70% do Faturamento)
                      </span>
                      <p className="font-bold text-emerald-950 mt-1.5">
                        {metrics.classAProducts.length} produtos de altíssimo giro geram a maior
                        parte do faturamento e lucro líquido da Dondoquinha.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStockFilter("curvaA")
                        onChangeSubTab("lista")
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold shrink-0 cursor-pointer"
                    >
                      Ver Curva A
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex items-center justify-between gap-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold uppercase">
                        Curva B — Giro Intermediário (20% do Faturamento)
                      </span>
                      <p className="font-bold text-sky-950 mt-1.5">
                        {metrics.classBProducts.length} produtos que complementam o carrinho e
                        elevam o ticket médio por cliente.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-pink-50/70 border border-pink-200 flex items-center justify-between gap-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold uppercase">
                        Curva C — Cauda Longa / Oportunidade de Kit ou Outlet (10%)
                      </span>
                      <p className="font-bold text-pink-950 mt-1.5">
                        {metrics.classCProducts.length} produtos de menor giro. Insights: agrupar
                        em Kits presenteáveis ou destacar no Outlet para acelerar receita.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 3: Receita por Linha da Loja (Acessórios / Kits / Outlet) */}
              {dashboardTab === "linhas" && (
                <div className="space-y-3">
                  {metrics.byLine.map((item) => (
                    <div
                      key={item.line}
                      className="p-4 rounded-2xl bg-pink-50/40 border border-pink-100 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-gray-900">
                            Linha {item.line}
                          </span>
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[11px] font-bold text-pink-700">
                            {item.skuCount} SKUs · {item.soldUnits} un. vendidas
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-pink-600 tabular-nums">
                            {formatBRL(item.realized)}
                          </span>
                          <span className="ml-1.5 text-xs font-extrabold text-gray-500">
                            ({item.sharePct}%)
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-pink-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-pink-500 to-pink-600"
                          style={{ width: `${Math.max(item.sharePct, 6)}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500">
                        Lucro líquido gerado pela linha:{" "}
                        <strong className="text-emerald-700">
                          {formatBRL(item.realizedProfit)}
                        </strong>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Painel Direito (5 colunas): Top 5 Produtos Campeões de Faturamento */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-extrabold text-gray-900">
                    Top Produtos por Faturamento
                  </h4>
                  <p className="text-xs text-gray-500">
                    Clique em qualquer item para editar preço, custo ou estoque
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeSubTab("lista")}
                  className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                >
                  Ver todos →
                </button>
              </div>

              <div className="space-y-2.5">
                {metrics.topSellingProducts.map((product) => {
                  const revenue = product.soldCount * product.price
                  const netMargin = getUnitMarginPercent(product)
                  const abc = metrics.abcMap.get(product.id) || "A"
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleOpenEditProductModal(product)}
                      className="w-full text-left p-3 rounded-2xl border border-pink-100 hover:border-pink-400 hover:bg-pink-50/40 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-pink-50 border border-pink-100 shrink-0">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs sm:text-sm font-extrabold text-gray-900 truncate group-hover:text-pink-600">
                              {product.name}
                            </p>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                              Curva {abc}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500">
                            Venda: <strong>{formatBRL(product.price)}</strong> · CMV:{" "}
                            {formatBRL(product.costPrice)} · Margem Líq. {netMargin}%
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-black text-emerald-600 tabular-nums">
                          {formatBRL(revenue)}
                        </p>
                        <p className="text-[10px] font-bold text-gray-400">
                          {product.soldCount} vendidos · Est: {product.stock}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISÃO 2: LISTA GERAL DE PRODUTOS, CUSTO, VENDA & ESTOQUE (LADO A LADO) */}
      {/* ===================================================================== */}
      {subTab === "lista" && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
          {/* Barra de Busca e Filtros de Linha, Curva ABC e Estoque */}
          <div className="p-4 sm:p-6 border-b border-pink-100 bg-pink-50/30 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar por nome, SKU, categoria ou cor..."
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white border border-pink-200 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-pink-500"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["todos", "Acessórios", "Kits", "Outlet"].map((line) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => setLineFilter(line)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    lineFilter === line
                      ? "border-pink-500 bg-pink-500 text-white"
                      : "border-pink-200 bg-white text-gray-700 hover:bg-pink-50"
                  }`}
                >
                  {line === "todos" ? "Todas as Linhas" : line}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  setStockFilter((prev) =>
                    prev === "destaques" ? "todos" : "destaques"
                  )
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  stockFilter === "destaques"
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>
                  Destaques Home ({metrics.featuredCount}/{MAX_FEATURED_PRODUCTS})
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStockFilter((prev) =>
                    prev === "curvaA" ? "todos" : "curvaA"
                  )
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  stockFilter === "curvaA"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Curva A ({metrics.classAProducts.length})
              </button>

              <button
                type="button"
                onClick={() =>
                  setStockFilter((prev) =>
                    prev === "critico" ? "todos" : "critico"
                  )
                }
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  stockFilter === "critico"
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                Estoque Crítico ({metrics.lowStockProducts.length})
              </button>
            </div>
          </div>

          {/* Tabela Lado a Lado de Produtos */}
          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-base font-extrabold text-gray-900">
                {products.length === 0
                  ? "Nenhum produto cadastrado"
                  : "Nenhum produto encontrado"}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {products.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleOpenNewProductModal}
                    className="px-5 py-2.5 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Cadastrar Produto</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalSearch("")
                      setLineFilter("todos")
                      setStockFilter("todos")
                    }}
                    className="px-4 py-2 rounded-xl bg-pink-50 text-pink-700 text-xs font-extrabold cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-pink-50/70 border-b border-pink-100 text-[11px] font-extrabold uppercase tracking-wider text-pink-800 whitespace-nowrap">
                    <th className="py-3.5 px-4">Produto & SKU</th>
                    <th className="py-3.5 px-3">Destaque Home / Status</th>
                    <th className="py-3.5 px-3">Categoria / Cor</th>
                    <th className="py-3.5 px-3">Estoque Atual</th>
                    <th className="py-3.5 px-3">CMV + Emb.</th>
                    <th className="py-3.5 px-3">Preço Venda</th>
                    <th className="py-3.5 px-3">Lucro Líq. / Margem</th>
                    <th className="py-3.5 px-3">Faturamento (Vendido / Est.)</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100 text-xs sm:text-sm">
                  {filteredProducts.map((product) => {
                    const isInactive = product.status === "inativo"
                    const isLowStock = product.stock <= product.minStock
                    const abcClass = metrics.abcMap.get(product.id) || "C"
                    const unitNetProfit = getUnitNetProfit(product)
                    const netMarginPct = getUnitMarginPercent(product)
                    const totalStockRevenue = product.stock * product.price
                    const realizedProductRevenue =
                      product.soldCount * product.price

                    return (
                      <tr
                        key={product.id}
                        onClick={() => handleOpenEditProductModal(product)}
                        className="hover:bg-pink-50/40 transition-colors cursor-pointer group whitespace-nowrap"
                      >
                        {/* Produto + Foto + SKU */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-pink-50 border border-pink-100 shrink-0">
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-extrabold text-gray-900 group-hover:text-pink-600 transition-colors">
                                {product.name}
                              </p>
                              <p className="text-[11px] font-bold text-gray-400">
                                {product.sku} · {product.age}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Destaque na Home (Máx 8) + Curva ABC + Status */}
                        <td
                          className="py-3.5 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleRequestToggleFeatured(product)
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 border transition-all cursor-pointer ${
                                product.featured
                                  ? "bg-amber-400 text-amber-950 border-amber-500 shadow-2xs"
                                  : "bg-white text-gray-500 border-gray-200 hover:border-amber-400 hover:text-amber-700"
                              }`}
                              title={`Exibir nos Destaques da Página Inicial (${metrics.featuredCount}/${MAX_FEATURED_PRODUCTS} ocupados)`}
                            >
                              <Star
                                className={`w-3 h-3 ${
                                  product.featured ? "fill-amber-950" : ""
                                }`}
                              />
                              <span>
                                {product.featured ? "Destaque" : "Destacar"}
                              </span>
                            </button>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                abcClass === "A"
                                  ? "bg-emerald-600 text-white"
                                  : abcClass === "B"
                                  ? "bg-sky-600 text-white"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                              title="Classificação na Curva ABC de Faturamento"
                            >
                              {abcClass}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                isInactive
                                  ? "bg-gray-100 text-gray-600 border border-gray-200"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              }`}
                            >
                              {isInactive ? "Pausado" : "Ativo"}
                            </span>
                          </div>
                        </td>

                        {/* Categoria & Cor */}
                        <td className="py-3.5 px-3">
                          <p className="font-extrabold text-gray-800">
                            {product.subcategory}{" "}
                            <span className="text-gray-400 font-semibold text-xs">
                              ({product.category})
                            </span>
                          </p>
                          <p className="text-[11px] font-semibold text-gray-500">
                            Cor: {product.color}
                            {product.extraColors &&
                              product.extraColors.length > 0 && (
                                <span className="text-pink-600 font-bold ml-1">
                                  +{product.extraColors.length} cores
                                </span>
                              )}
                          </p>
                        </td>

                        {/* Gestor Rápido de Estoque */}
                        <td
                          className="py-3.5 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickStockAdjustment(product, -1)
                              }
                              className="w-7 h-7 rounded-lg border border-pink-200 bg-white hover:bg-pink-50 text-gray-700 flex items-center justify-center cursor-pointer"
                              title="Saída rápida (-1)"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenStockMovementModal(product, "entrada")
                              }
                              className={`min-w-[58px] text-center px-2 py-1 rounded-lg text-xs font-black tabular-nums cursor-pointer ${
                                isLowStock
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : "bg-pink-50 text-pink-800 hover:bg-pink-100"
                              }`}
                              title="Clique para movimentar lote (Entrada / Saída / Avaria)"
                            >
                              {product.stock} un.
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickStockAdjustment(product, 1)
                              }
                              className="w-7 h-7 rounded-lg border border-pink-200 bg-white hover:bg-pink-50 text-gray-700 flex items-center justify-center cursor-pointer"
                              title="Entrada rápida (+1)"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        {/* Custo CMV + Embalagem */}
                        <td className="py-3.5 px-3 tabular-nums">
                          <p className="font-bold text-gray-700">
                            {formatBRL(product.costPrice)}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            +Emb: {formatBRL(product.packagingCost || 0)}
                          </p>
                        </td>

                        {/* Preço de Venda */}
                        <td className="py-3.5 px-3 tabular-nums">
                          {product.originalPrice &&
                            product.originalPrice > product.price && (
                              <span className="text-[10px] text-gray-400 line-through block">
                                {formatBRL(product.originalPrice)}
                              </span>
                            )}
                          <span className="font-black text-pink-600">
                            {formatBRL(product.price)}
                          </span>
                        </td>

                        {/* Lucro Líquido Unitário & Margem Real */}
                        <td className="py-3.5 px-3 tabular-nums">
                          <span className="font-extrabold text-emerald-700">
                            +{formatBRL(unitNetProfit)}
                          </span>
                          <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-800">
                            {netMarginPct}% líq.
                          </span>
                        </td>

                        {/* Faturamento Realizado & Estoque */}
                        <td className="py-3.5 px-3 tabular-nums">
                          <p className="font-extrabold text-gray-900">
                            {formatBRL(realizedProductRevenue)}{" "}
                            <span className="text-[10px] font-bold text-gray-400">
                              ({product.soldCount} vds)
                            </span>
                          </p>
                          <p className="text-[11px] font-bold text-pink-600">
                            Est: {formatBRL(totalStockRevenue)}
                          </p>
                        </td>

                        {/* Ações */}
                        <td
                          className="py-3.5 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenStockMovementModal(product, "entrada")
                              }
                              className="h-8 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-600 hover:text-white text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer"
                              title="Movimentar Lote de Estoque"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              <span>Lote</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditProductModal(product)}
                              className="h-8 px-2.5 rounded-lg bg-pink-50 border border-pink-200 hover:bg-pink-500 hover:text-white text-pink-700 text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestToggleStatus(product)}
                              className={`h-8 px-2.5 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                                isInactive
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-500 hover:text-white"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestDeleteProduct(product)}
                              className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL DE MOVIMENTAÇÃO DE LOTE DE ESTOQUE (ENTRADA / SAÍDA / AVARIA)   */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {stockModalProduct && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setStockModalProduct(null)}
          >
            <motion.div
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-pink-100 overflow-hidden"
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-pink-600 to-pink-500 text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest bg-black/20 px-2.5 py-0.5 rounded-full">
                    Gestor de Estoque · {stockModalProduct.sku}
                  </span>
                  <h3 className="text-lg font-black mt-1">
                    {stockModalProduct.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStockModalProduct(null)}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "entrada", label: "+ Entrada de Lote" },
                    { id: "saida", label: "- Venda Manual" },
                    { id: "ajuste", label: "Baixa / Avaria" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMovementType(t.id as StockMovementType)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        movementType === t.id
                          ? "border-pink-500 bg-pink-500 text-white shadow-xs"
                          : "border-gray-200 bg-gray-50 text-gray-700 hover:border-pink-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Quantidade (un.) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={movementQty}
                      onChange={(e) =>
                        setMovementQty(Math.max(1, Number(e.target.value)))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-black text-gray-900 focus:outline-none focus:border-pink-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Custo Unitário do Lote (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={movementType !== "entrada"}
                      value={movementCost}
                      onChange={(e) => setMovementCost(Number(e.target.value))}
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Motivo / Observação da Movimentação
                  </label>
                  <input
                    type="text"
                    value={movementReason}
                    onChange={(e) => setMovementReason(e.target.value)}
                    placeholder="Ex.: Produção ateliê lote #12 / Reposição fornecedor"
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-pink-50/60 border border-pink-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-gray-500 block">Projeção de Saldo:</span>
                    <strong className="text-sm text-gray-900">
                      {stockModalProduct.stock} un. →{" "}
                      {movementType === "entrada"
                        ? stockModalProduct.stock + movementQty
                        : Math.max(0, stockModalProduct.stock - movementQty)}{" "}
                      un.
                    </strong>
                  </div>
                  {movementType === "entrada" && (
                    <div className="text-right">
                      <span className="text-gray-500 block">
                        Investimento do Lote:
                      </span>
                      <strong className="text-sm text-pink-600">
                        {formatBRL(movementQty * movementCost)}
                      </strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-gray-50 border-t border-pink-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockModalProduct(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleRequestConfirmStockMovement}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Confirmar Movimentação
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL COMPLETO DE CADASTRO / EDIÇÃO DE PRODUTO + ESTOQUE + FINANCEIRO */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {isProductModalOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsProductModalOpen(false)}
          >
            <motion.div
              className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-pink-100 overflow-hidden my-auto"
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho do Modal */}
              <div className="bg-gradient-to-r from-pink-600 to-pink-500 text-white px-6 py-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-white/20 border border-white/30 shrink-0">
                    <Image
                      src={formState.image || "/imagens/produto1.png"}
                      alt={formState.name || "Produto"}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest bg-black/20 px-2.5 py-0.5 rounded-full">
                      {editingProductId === null
                        ? "Novo Cadastro de Produto"
                        : `Editando Produto #${editingProductId} (${formState.sku})`}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black mt-1">
                      {formState.name || "Cadastrar Novo Produto Dondoquinha"}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Corpo do Formulário */}
              <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
                {/* 1. Características do Produto */}
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-pink-600 flex items-center gap-1.5 border-b border-pink-100 pb-2">
                    <Tag className="w-4 h-4" />
                    1. Características & Classificação na Vitrine
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nome do Produto *
                      </label>
                      <input
                        type="text"
                        value={formState.name}
                        onChange={(e) =>
                          setFormState({ ...formState, name: e.target.value })
                        }
                        placeholder="Ex.: Tiara Borboleta Bordada com Pérolas"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Código SKU *
                      </label>
                      <input
                        type="text"
                        value={formState.sku}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            sku: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="DDQ-025"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Linha da Loja *
                      </label>
                      <select
                        value={formState.category}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            category: e.target.value as ProductLineCategory,
                          })
                        }
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-900 bg-white focus:outline-none focus:border-pink-500"
                      >
                        <option value="Acessórios">Acessórios</option>
                        <option value="Kits">Kits</option>
                        <option value="Outlet">Outlet (Promoção)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Categoria do Acessório *
                      </label>
                      <select
                        value={formState.subcategory}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            subcategory: e.target.value,
                          })
                        }
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-900 bg-white focus:outline-none focus:border-pink-500"
                      >
                        {ACCESSORY_SUBCATEGORIES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Faixa Etária *
                      </label>
                      <select
                        value={formState.age}
                        onChange={(e) =>
                          setFormState({ ...formState, age: e.target.value })
                        }
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-900 bg-white focus:outline-none focus:border-pink-500"
                      >
                        <option value="Infantil">Infantil</option>
                        <option value="RN (0–6m)">RN (0–6 meses)</option>
                        <option value="Bebê (0–24m)">Bebê (0–24 meses)</option>
                        <option value="Todas as idades">Todas as idades</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Selecionar Foto da Galeria Oficial
                      </label>
                      <select
                        value={
                          AVAILABLE_PRODUCT_IMAGES.some(
                            (i) => i.url === formState.image
                          )
                            ? formState.image
                            : ""
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            setFormState({ ...formState, image: e.target.value })
                          }
                        }}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:border-pink-500"
                      >
                        <option value="" disabled>
                          Foto personalizada carregada
                        </option>
                        {AVAILABLE_PRODUCT_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Ou Enviar Nova Foto
                      </label>
                      <label className="w-full h-11 px-3.5 rounded-xl border border-dashed border-pink-300 bg-pink-50/40 hover:bg-pink-50 text-xs font-extrabold text-pink-700 flex items-center justify-center gap-2 cursor-pointer">
                        {isUploadingImage ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Enviando foto...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Escolher arquivo de imagem...</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingImage}
                          onChange={handleImageFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Descrição Curta do Produto na Vitrine
                      </label>
                      <input
                        type="text"
                        value={formState.description || ""}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            description: e.target.value,
                          })
                        }
                        placeholder="Ex.: Laço artesanal forrado em gorgurão com bico de pato antideslizante."
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    {/* Toggle Produto em Destaque na Página Inicial (Máx. 8) */}
                    <div className="sm:col-span-6">
                      <button
                        type="button"
                        onClick={() => {
                          const nextFeatured = !formState.featured
                          const otherFeaturedCount = products.filter(
                            (p) => p.id !== editingProductId && p.featured
                          ).length
                          if (
                            nextFeatured &&
                            otherFeaturedCount >= MAX_FEATURED_PRODUCTS
                          ) {
                            setSweetAlert({
                              open: true,
                              type: "warning",
                              title: `Limite de ${MAX_FEATURED_PRODUCTS} Destaques na Página Inicial atingido`,
                              description: `Já existem ${MAX_FEATURED_PRODUCTS} produtos marcados como Destaque na Home. Desmarque um produto existente na lista antes de destacar este.`,
                              confirmLabel: "Entendi",
                            })
                            return
                          }
                          setFormState((prev) => ({
                            ...prev,
                            featured: nextFeatured,
                          }))
                        }}
                        className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-4 transition-all cursor-pointer ${
                          formState.featured
                            ? "border-amber-400 bg-amber-50/70"
                            : "border-pink-100 bg-pink-50/30 hover:border-amber-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              formState.featured
                                ? "bg-amber-400 text-amber-950"
                                : "bg-white border border-pink-200 text-gray-400"
                            }`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                formState.featured ? "fill-amber-950" : ""
                              }`}
                            />
                          </span>
                          <div>
                            <p className="text-xs sm:text-sm font-black text-gray-900">
                              Exibir em &ldquo;Produtos em Destaque&rdquo; na
                              Página Inicial (Máx. {MAX_FEATURED_PRODUCTS})
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {formState.featured
                                ? `Marcado como Destaque na Home! (${
                                    products.filter(
                                      (p) =>
                                        p.id !== editingProductId && p.featured
                                    ).length + 1
                                  } de ${MAX_FEATURED_PRODUCTS} vagas ocupadas)`
                                : `Clique para destacar este produto na Página Inicial (${
                                    products.filter(
                                      (p) =>
                                        p.id !== editingProductId && p.featured
                                    ).length
                                  } de ${MAX_FEATURED_PRODUCTS} vagas ocupadas atualmente)`}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                            formState.featured
                              ? "bg-amber-400 text-amber-950"
                              : "bg-white border border-gray-200 text-gray-600"
                          }`}
                        >
                          {formState.featured
                            ? "⭐ Em Destaque"
                            : "Não destacado"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Cores do Produto (Cor Principal + Variações) */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-pink-600 flex items-center gap-1.5 border-b border-pink-100 pb-2">
                    <Palette className="w-4 h-4" />
                    2. Cor Principal e Variações da Paleta
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Cor Principal *
                      </label>
                      <select
                        value={formState.color}
                        onChange={(e) =>
                          setFormState({ ...formState, color: e.target.value })
                        }
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 bg-white focus:outline-none focus:border-pink-500"
                      >
                        {ALL_MAIN_NAMED_COLORS.map((col) => (
                          <option key={col.value} value={col.value}>
                            {col.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Cores Secundárias / Variações (marque quantas quiser)
                      </label>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 rounded-2xl bg-pink-50/40 border border-pink-100">
                        {ALL_MAIN_NAMED_COLORS.map((col) => {
                          const checked = formState.extraColors.includes(col.value)
                          return (
                            <button
                              key={col.value}
                              type="button"
                              onClick={() => toggleExtraColor(col.value)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                                checked
                                  ? "border-pink-500 bg-pink-500 text-white"
                                  : "border-gray-200 bg-white text-gray-700 hover:border-pink-300"
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: col.hex }}
                              />
                              <span>{col.label}</span>
                              {checked && <Check className="w-3 h-3" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Precificação Profissional (CMV, Embalagem, Taxas, Venda) + Estoque */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 pb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-pink-600 flex items-center gap-1.5">
                      <Calculator className="w-4 h-4" />
                      3. Precificação (CMV, Embalagem, Taxa, Venda) & Controle de Estoque
                    </h4>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-gray-500">
                        Sugerir preço p/ margem líquida:
                      </span>
                      {[45, 55, 65].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => applySuggestedPricing(pct)}
                          className="px-2.5 py-1 rounded-lg bg-pink-50 border border-pink-200 hover:bg-pink-500 hover:text-white text-[11px] font-extrabold text-pink-700 transition-colors cursor-pointer"
                        >
                          {pct}% Líq.
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Custo da Peça / CMV (R$) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formState.costPrice}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            costPrice: Number(e.target.value),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Custo Embalagem / Mimo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formState.packagingCost}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            packagingCost: Number(e.target.value),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Taxa Cartão / Imposto (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="50"
                        value={formState.feePercentage}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            feePercentage: Number(e.target.value),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-pink-700 mb-1">
                        Preço de Venda Final (R$) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formState.price}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            price: Number(e.target.value),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border-2 border-pink-400 bg-pink-50/40 text-sm font-black text-pink-700 focus:outline-none focus:border-pink-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Estoque Atual (un.) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formState.stock}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            stock: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-black text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Estoque Mínimo (Alerta) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={formState.minStock}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            minStock: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Estoque Máximo Ideal
                      </label>
                      <input
                        type="number"
                        min="2"
                        value={formState.maxStock}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            maxStock: Math.max(2, Number(e.target.value)),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Unidades Já Vendidas
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formState.soldCount}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            soldCount: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>

                  {/* Simulador Financeiro Automático de Unit Economics & Estoque */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-gradient-to-r from-pink-50 via-white to-emerald-50 border border-pink-200">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 block">
                        Lucro Líquido Real / Un.
                      </span>
                      <span
                        className={`text-base font-black tabular-nums ${
                          liveModalUnitNetProfit >= 0
                            ? "text-emerald-700"
                            : "text-rose-600"
                        }`}
                      >
                        {formatBRL(liveModalUnitNetProfit)}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 block">
                        Margem Líq: {liveModalNetMarginPct}% · Markup:{" "}
                        {liveModalMarkupMultiplier}x
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 block">
                        Custo Total / Un. (c/ Taxas)
                      </span>
                      <span className="text-base font-black text-gray-800 tabular-nums">
                        {formatBRL(liveModalTotalUnitCost)}
                      </span>
                      <span className="text-[11px] text-gray-500 block">
                        CMV Estoque: {formatBRL(liveModalStockCmv)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 block">
                        Faturamento do Estoque
                      </span>
                      <span className="text-base font-black text-pink-600 tabular-nums">
                        {formatBRL(liveModalStockRevenue)}
                      </span>
                      <span className="text-[11px] text-pink-600 font-semibold block">
                        {formState.stock} un. × {formatBRL(formState.price)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 block">
                        Lucro Líquido do Estoque
                      </span>
                      <span className="text-base font-black text-emerald-700 tabular-nums">
                        +{formatBRL(liveModalStockNetProfit)}
                      </span>
                      <span className="text-[11px] text-emerald-700 font-semibold block">
                        Já vendido: {formatBRL(formState.soldCount * formState.price)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rodapé do Modal */}
              <div className="px-6 py-4 bg-pink-50/50 border-t border-pink-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {editingProductId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = products.find(
                          (p) => p.id === editingProductId
                        )
                        if (target) handleRequestDeleteProduct(target)
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-2xl border border-rose-300 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Excluir Produto</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsProductModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestSaveProduct}
                    className="min-h-[42px] px-5 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {editingProductId === null
                        ? "Cadastrar Produto"
                        : "Salvar Alterações"}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL SWEETALERT DE VALIDAÇÃO PRÉVIA E CONFIRMAÇÃO                    */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {sweetAlert.open && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-pink-100 text-center space-y-4"
              initial={{ scale: 0.9, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 12 }}
            >
              <div className="mx-auto flex items-center justify-center">
                {sweetAlert.type === "success" && (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center ring-8 ring-emerald-50">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "warning" && (
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center ring-8 ring-amber-50">
                    <AlertTriangle className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "error" && (
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center ring-8 ring-rose-50">
                    <XCircle className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "danger" && (
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center ring-8 ring-rose-50">
                    <Trash2 className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "question" && (
                  <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center ring-8 ring-pink-50">
                    <HelpCircle className="w-9 h-9" />
                  </div>
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-black text-gray-900">
                {sweetAlert.title}
              </h3>

              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {sweetAlert.description}
              </p>

              {sweetAlert.validationErrors &&
                sweetAlert.validationErrors.length > 0 && (
                  <ul className="text-left bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-1.5 text-xs font-bold text-amber-900">
                    {sweetAlert.validationErrors.map((err, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                )}

              {sweetAlert.requireConfirmationText && (
                <div className="text-left space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                    Confirmação de segurança obrigatória:
                  </label>
                  <input
                    type="text"
                    value={confirmationInput}
                    onChange={(e) =>
                      setConfirmationInput(e.target.value.toUpperCase())
                    }
                    placeholder={`Digite ${sweetAlert.requireConfirmationText} para liberar`}
                    className="w-full h-11 px-3.5 rounded-xl border-2 border-rose-200 text-center text-sm font-black tracking-widest text-rose-700 focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                {sweetAlert.cancelLabel && (
                  <button
                    type="button"
                    disabled={isProcessingAction}
                    onClick={closeSweetAlert}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl border border-gray-200 bg-gray-100 hover:bg-gray-200 text-xs font-extrabold text-gray-700 cursor-pointer disabled:opacity-50"
                  >
                    {sweetAlert.cancelLabel}
                  </button>
                )}

                <button
                  type="button"
                  disabled={
                    isProcessingAction ||
                    Boolean(
                      sweetAlert.requireConfirmationText &&
                        confirmationInput.trim() !==
                          sweetAlert.requireConfirmationText
                    )
                  }
                  onClick={async () => {
                    if (sweetAlert.onConfirm) {
                      await sweetAlert.onConfirm()
                    } else {
                      closeSweetAlert()
                    }
                  }}
                  className={`w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-2xl text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-40 ${
                    sweetAlert.type === "danger" || sweetAlert.type === "error"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : sweetAlert.type === "warning"
                      ? "bg-amber-600 hover:bg-amber-700"
                      : sweetAlert.type === "success"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-pink-600 hover:bg-pink-700"
                  }`}
                >
                  {isProcessingAction && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>{sweetAlert.confirmLabel}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
