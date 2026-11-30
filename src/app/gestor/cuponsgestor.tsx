"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Tag,
  Plus,
  Search,
  RefreshCw,
  Percent,
  DollarSign,
  Truck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Edit3,
  Trash2,
  Power,
  Copy,
  Check,
  X,
  Loader2,
  Calendar,
} from "lucide-react"
import {
  listAllCouponsFromDb,
  upsertCouponByAdmin,
  toggleCouponStatusByAdmin,
  deleteCouponByAdmin,
  type DiscountCoupon,
  type CouponDiscountType,
} from "../../services/couponService"

export type CuponsSubTab = "dashboard" | "lista"

interface CuponsGestorProps {
  subTab: CuponsSubTab
  onChangeSubTab: (sub: CuponsSubTab) => void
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

const EMPTY_COUPON_FORM: Omit<DiscountCoupon, "createdAt"> = {
  code: "",
  description: "",
  campaign: "Campanha Sazonal Dondoquinha",
  type: "percentage",
  value: 10,
  minOrderValue: 60,
  maxDiscountValue: 80,
  usageLimit: 200,
  usedCount: 0,
  expiresAt: "2027-12-31",
  status: "ativo",
  firstPurchaseOnly: false,
}

export default function CuponsGestor({
  subTab,
  onChangeSubTab,
  globalSearch = "",
}: CuponsGestorProps) {
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [localSearch, setLocalSearch] = useState<string>("")
  const [typeFilter, setTypeFilter] = useState<"todos" | CouponDiscountType>(
    "todos"
  )
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  // Modal de Cadastro / Edição de Cupom
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false)
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [formState, setFormState] =
    useState<Omit<DiscountCoupon, "createdAt">>(EMPTY_COUPON_FORM)

  const [isProcessing, setIsProcessing] = useState<boolean>(false)
  const [sweetAlert, setSweetAlert] = useState<SweetAlertState>({
    open: false,
    type: "question",
    title: "",
    description: "",
    confirmLabel: "OK",
  })
  const [confirmationInput, setConfirmationInput] = useState<string>("")

  const fetchCoupons = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listAllCouponsFromDb()
      setCoupons(list)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCoupons()
  }, [fetchCoupons])

  const closeSweetAlert = () => {
    if (isProcessing) return
    setSweetAlert((prev) => ({ ...prev, open: false }))
    setConfirmationInput("")
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const handleOpenNewCoupon = () => {
    setEditingCode(null)
    setFormState({
      ...EMPTY_COUPON_FORM,
      code: `PRINCESA${Math.floor(10 + Math.random() * 20)}`,
    })
    setIsModalOpen(true)
  }

  const handleOpenEditCoupon = (coupon: DiscountCoupon) => {
    setEditingCode(coupon.code)
    setFormState({
      code: coupon.code,
      description: coupon.description,
      campaign: coupon.campaign,
      type: coupon.type,
      value: coupon.value,
      minOrderValue: coupon.minOrderValue,
      maxDiscountValue: coupon.maxDiscountValue,
      usageLimit: coupon.usageLimit,
      usedCount: coupon.usedCount,
      expiresAt: coupon.expiresAt,
      status: coupon.status,
      firstPurchaseOnly: coupon.firstPurchaseOnly,
    })
    setIsModalOpen(true)
  }

  const handleRequestSaveCoupon = () => {
    const errors: string[] = []
    const cleanCode = formState.code.trim().toUpperCase().replace(/\s+/g, "")

    if (!cleanCode || cleanCode.length < 3) {
      errors.push(
        "O código do cupom deve ter pelo menos 3 caracteres (ex.: DONDOQUINHA10)."
      )
    }
    if (!formState.description.trim()) {
      errors.push(
        "Informe uma descrição clara do benefício para aparecer no checkout."
      )
    }
    if (
      formState.type === "percentage" &&
      (formState.value <= 0 || formState.value > 80)
    ) {
      errors.push("Para cupom percentual, informe um desconto entre 1% e 80%.")
    }
    if (formState.type === "fixed" && formState.value <= 0) {
      errors.push(
        "Para cupom de valor fixo (R$), informe um valor maior que R$ 0,00."
      )
    }
    if (formState.usageLimit < 1) {
      errors.push("O limite de utilizações deve ser de pelo menos 1 uso.")
    }

    if (errors.length > 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Validação Prévia de Cupom Promocional",
        description: "Revise os campos abaixo antes de ativar o cupom na loja:",
        validationErrors: errors,
        confirmLabel: "Corrigir campos",
      })
      return
    }

    const isCreating = editingCode === null
    const benefitLabel =
      formState.type === "percentage"
        ? `${formState.value}% OFF`
        : formState.type === "fixed"
        ? `${formatBRL(formState.value)} OFF`
        : "Frete Grátis"

    setSweetAlert({
      open: true,
      type: "question",
      title: isCreating
        ? `Confirmar criação do cupom ${cleanCode}?`
        : `Confirmar alterações no cupom ${cleanCode}?`,
      description: `Benefício: ${benefitLabel} · Pedido mínimo: ${formatBRL(
        formState.minOrderValue
      )} · Limite: ${
        formState.usageLimit
      } usos. Este cupom ficará disponível imediatamente no Checkout do Carrinho (/carrinho).`,
      confirmLabel: isCreating ? "Sim, criar cupom" : "Sim, salvar alterações",
      cancelLabel: "Voltar",
      onConfirm: async () => {
        setIsProcessing(true)
        try {
          await upsertCouponByAdmin(
            { ...formState, code: cleanCode },
            editingCode || undefined
          )
          await fetchCoupons()
          setIsProcessing(false)
          setIsModalOpen(false)
          setSweetAlert({
            open: true,
            type: "success",
            title: isCreating
              ? "Cupom cadastrado com sucesso!"
              : "Cupom atualizado!",
            description: `O cupom ${cleanCode} (${benefitLabel}) já está sincronizado com o Checkout do Carrinho.`,
            confirmLabel: "Excelente",
          })
        } catch (err) {
          setIsProcessing(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao salvar cupom",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível gravar o cupom.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  const handleRequestToggleCoupon = (coupon: DiscountCoupon) => {
    const nextStatus = coupon.status === "ativo" ? "inativo" : "ativo"
    setSweetAlert({
      open: true,
      type: nextStatus === "inativo" ? "warning" : "question",
      title:
        nextStatus === "inativo"
          ? `Pausar cupom ${coupon.code}?`
          : `Ativar cupom ${coupon.code}?`,
      description:
        nextStatus === "inativo"
          ? `Enquanto estiver pausado, o código ${coupon.code} não poderá ser aplicado no carrinho.`
          : `O código ${coupon.code} voltará a ficar ativo imediatamente no checkout.`,
      confirmLabel: nextStatus === "inativo" ? "Sim, pausar" : "Sim, ativar",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessing(true)
        try {
          const updated = await toggleCouponStatusByAdmin(
            coupon.code,
            nextStatus
          )
          setCoupons((prev) =>
            prev.map((c) => (c.code === updated.code ? updated : c))
          )
          setIsProcessing(false)
          setSweetAlert({
            open: true,
            type: "success",
            title:
              nextStatus === "inativo" ? "Cupom pausado!" : "Cupom reativado!",
            description: `O status do cupom ${updated.code} agora é ${updated.status.toUpperCase()}.`,
            confirmLabel: "OK",
          })
        } catch {
          setIsProcessing(false)
        }
      },
    })
  }

  const handleRequestDeleteCoupon = (coupon: DiscountCoupon) => {
    setConfirmationInput("")
    setSweetAlert({
      open: true,
      type: "danger",
      title: `Excluir cupom ${coupon.code}?`,
      description: `Digite EXCLUIR abaixo para remover o cupom ${coupon.code}:`,
      requireConfirmationText: "EXCLUIR",
      confirmLabel: "Confirmar Exclusão",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessing(true)
        try {
          await deleteCouponByAdmin(coupon.code)
          setCoupons((prev) => prev.filter((c) => c.code !== coupon.code))
          setIsProcessing(false)
          setIsModalOpen(false)
          setConfirmationInput("")
          setSweetAlert({
            open: true,
            type: "success",
            title: "Cupom excluído!",
            description: `O cupom ${coupon.code} foi removido com sucesso.`,
            confirmLabel: "OK",
          })
        } catch {
          setIsProcessing(false)
        }
      },
    })
  }

  const metrics = useMemo(() => {
    const activeCount = coupons.filter((c) => c.status === "ativo").length
    const totalUsed = coupons.reduce((s, c) => s + c.usedCount, 0)
    const totalCapacity = coupons.reduce((s, c) => s + c.usageLimit, 0)
    // Receita estimada impulsionada pelos cupons (ticket médio de R$ 118 por uso)
    const influencedRevenue = totalUsed * 118.5
    const topCoupon = [...coupons].sort((a, b) => b.usedCount - a.usedCount)[0]

    return {
      totalCoupons: coupons.length,
      activeCount,
      inactiveCount: coupons.length - activeCount,
      totalUsed,
      totalCapacity,
      influencedRevenue,
      topCoupon,
    }
  }, [coupons])

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase()
  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      if (typeFilter !== "todos" && c.type !== typeFilter) return false
      if (!combinedSearch) return true
      return (
        c.code.toLowerCase().includes(combinedSearch) ||
        c.description.toLowerCase().includes(combinedSearch) ||
        c.campaign.toLowerCase().includes(combinedSearch)
      )
    })
  }, [coupons, typeFilter, combinedSearch])

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="bg-white rounded-3xl p-6 border border-pink-100 animate-pulse h-32"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo de Cupons */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900">
            {subTab === "dashboard"
              ? "Dashboard de Cupons"
              : "Cupons de Desconto"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Gerencie cupons de percentual, desconto fixo ou frete grátis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchCoupons}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Atualizar</span>
          </button>

          {subTab === "dashboard" ? (
            <button
              type="button"
              onClick={() => onChangeSubTab("lista")}
              className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              <span>Ver Lista de Cupons ({coupons.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeSubTab("dashboard")}
              className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>← Voltar ao Dashboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenNewCoupon}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Cupom</span>
          </button>
        </div>
      </div>

      {/* VISÃO 1: DASHBOARD DE CUPONS */}
      {subTab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase text-gray-500">
                  Cupons Ativos no Checkout
                </span>
                <Tag className="w-5 h-5 text-pink-600" />
              </div>
              <div className="text-3xl font-black text-gray-900">
                {metrics.activeCount}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-1">
                de {metrics.totalCoupons} cupons cadastrados na base
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase text-gray-500">
                  Total de Cupons Aplicados
                </span>
                <Percent className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-gray-900">
                {metrics.totalUsed} usos
              </div>
              <p className="text-xs font-bold text-gray-500 mt-1">
                Capacidade total configurada: {metrics.totalCapacity} usos
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase text-gray-500">
                  Faturamento Impulsionado
                </span>
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                {formatBRL(metrics.influencedRevenue)}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-1">
                Vendas convertidas com uso de cupom
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase text-gray-500">
                  Cupom Campeão de Conversão
                </span>
                <Sparkles className="w-5 h-5 text-pink-600" />
              </div>
              <div className="text-xl font-black text-pink-600">
                {metrics.topCoupon?.code || "—"}
              </div>
              <p className="text-xs font-bold text-gray-600 mt-1">
                {metrics.topCoupon
                  ? `${metrics.topCoupon.usedCount} pedidos convertidos`
                  : "Sem usos ainda"}
              </p>
            </div>
          </div>

          {/* Cards de Cupons em Destaque */}
          <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-extrabold text-gray-900">
                  Campanhas de Cupons Disponíveis na Loja
                </h4>
                <p className="text-xs text-gray-500">
                  Clique em qualquer cupom para editar regras, pedido mínimo ou
                  limite de usos
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenNewCoupon}
                className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
              >
                + Criar novo cupom
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {coupons.map((coupon) => {
                const usagePct = Math.min(
                  100,
                  Math.round((coupon.usedCount / coupon.usageLimit) * 100)
                )
                return (
                  <div
                    key={coupon.code}
                    onClick={() => handleOpenEditCoupon(coupon)}
                    className="p-4 rounded-2xl bg-pink-50/40 hover:bg-pink-50 border border-pink-200 transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-xl bg-pink-600 text-white text-xs font-black tracking-wider">
                            {coupon.code}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              coupon.status === "ativo"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-gray-200 text-gray-600"
                            }`}
                          >
                            {coupon.status}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-gray-900 mt-2">
                          {coupon.description}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Campanha: {coupon.campaign} · Mínimo:{" "}
                          <strong>{formatBRL(coupon.minOrderValue)}</strong>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-black text-pink-700">
                          {coupon.type === "percentage"
                            ? `${coupon.value}% OFF`
                            : coupon.type === "fixed"
                            ? `${formatBRL(coupon.value)} OFF`
                            : "Frete Grátis"}
                        </span>
                        <p className="text-[10px] text-gray-400">
                          Até {coupon.expiresAt}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600">
                        <span>
                          Utilizações: {coupon.usedCount} de {coupon.usageLimit}
                        </span>
                        <span>{usagePct}% utilizado</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-pink-100">
                        <div
                          className="h-full rounded-full bg-pink-500"
                          style={{ width: `${Math.max(usagePct, 5)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* VISÃO 2: LISTA E CADASTRO DE CUPONS */}
      {subTab === "lista" && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-pink-100 bg-pink-50/30 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar cupom por código, descrição ou campanha..."
                className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white border border-pink-200 text-xs sm:text-sm text-gray-800"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "todos", label: "Todos os Tipos" },
                { id: "percentage", label: "% Percentual" },
                { id: "fixed", label: "R$ Valor Fixo" },
                { id: "free_shipping", label: "Frete Grátis" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setTypeFilter(t.id as "todos" | CouponDiscountType)
                  }
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    typeFilter === t.id
                      ? "bg-pink-600 text-white border-pink-600"
                      : "bg-white text-gray-700 border-pink-200 hover:bg-pink-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-pink-50/70 border-b border-pink-100 text-[11px] font-extrabold uppercase tracking-wider text-pink-800 whitespace-nowrap">
                  <th className="py-3.5 px-4">Código do Cupom</th>
                  <th className="py-3.5 px-3">Campanha & Regra</th>
                  <th className="py-3.5 px-3">Benefício</th>
                  <th className="py-3.5 px-3">Pedido Mínimo</th>
                  <th className="py-3.5 px-3">Usos / Limite</th>
                  <th className="py-3.5 px-3">Validade & Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100 text-xs sm:text-sm">
                {filteredCoupons.map((coupon) => (
                  <tr
                    key={coupon.code}
                    onClick={() => handleOpenEditCoupon(coupon)}
                    className="hover:bg-pink-50/40 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <td
                      className="py-4 px-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <span className="px-3 py-1 rounded-xl bg-pink-100 text-pink-800 font-black tracking-wider text-xs">
                          {coupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(coupon.code)}
                          className="p-1.5 rounded-lg hover:bg-pink-50 text-pink-600 cursor-pointer"
                          title="Copiar código"
                        >
                          {copiedCode === coupon.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <p className="font-extrabold text-gray-900">
                        {coupon.description}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {coupon.campaign}
                      </p>
                    </td>

                    <td className="py-4 px-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                        {coupon.type === "percentage" && (
                          <Percent className="w-3 h-3" />
                        )}
                        {coupon.type === "fixed" && (
                          <DollarSign className="w-3 h-3" />
                        )}
                        {coupon.type === "free_shipping" && (
                          <Truck className="w-3 h-3" />
                        )}
                        <span>
                          {coupon.type === "percentage"
                            ? `${coupon.value}% OFF`
                            : coupon.type === "fixed"
                            ? `${formatBRL(coupon.value)} OFF`
                            : "Frete Grátis"}
                        </span>
                      </span>
                    </td>

                    <td className="py-4 px-3 font-extrabold text-gray-800">
                      {formatBRL(coupon.minOrderValue)}
                    </td>

                    <td className="py-4 px-3">
                      <p className="font-black text-gray-900">
                        {coupon.usedCount} / {coupon.usageLimit}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Restam {Math.max(0, coupon.usageLimit - coupon.usedCount)}{" "}
                        usos
                      </p>
                    </td>

                    <td className="py-4 px-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            coupon.status === "ativo"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {coupon.status}
                        </span>
                        <span className="text-xs text-gray-500">
                          {coupon.expiresAt}
                        </span>
                      </div>
                    </td>

                    <td
                      className="py-4 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCoupon(coupon)}
                          className="min-h-[34px] px-3 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestToggleCoupon(coupon)}
                          className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold cursor-pointer"
                          title="Ativar / Pausar cupom"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestDeleteCoupon(coupon)}
                          className="min-h-[34px] px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold cursor-pointer"
                          title="Excluir cupom"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE CADASTRO / EDIÇÃO DE CUPOM */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="bg-white w-full max-w-2xl rounded-3xl border border-pink-100 shadow-2xl overflow-hidden my-auto"
            >
              <div className="p-5 sm:p-6 bg-gradient-to-r from-pink-600 to-pink-500 text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                    Motor de Cupons & Promoções
                  </span>
                  <h3 className="text-lg sm:text-xl font-black mt-1">
                    {editingCode
                      ? `Editar Cupom ${editingCode}`
                      : "Cadastrar Novo Cupom de Desconto"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Código do Cupom *
                    </label>
                    <input
                      type="text"
                      value={formState.code}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                        }))
                      }
                      placeholder="Ex.: DONDOQUINHA10"
                      className="w-full h-11 px-3.5 rounded-xl border border-pink-300 bg-pink-50/30 text-sm font-black uppercase tracking-wider text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Tipo de Benefício *
                    </label>
                    <select
                      value={formState.type}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          type: e.target.value as CouponDiscountType,
                        }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-900"
                    >
                      <option value="percentage">
                        Desconto Percentual (% OFF)
                      </option>
                      <option value="fixed">
                        Desconto Fixo em Reais (R$ OFF)
                      </option>
                      <option value="free_shipping">
                        Frete Grátis (Qualquer CEP)
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    Descrição do Benefício (Exibida no Carrinho) *
                  </label>
                  <input
                    type="text"
                    value={formState.description}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Ex.: 10% de desconto em toda a coleção infantil"
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {formState.type !== "free_shipping" && (
                    <div>
                      <label className="block text-xs font-extrabold text-gray-700 mb-1">
                        {formState.type === "percentage"
                          ? "Percentual (% OFF)"
                          : "Valor do Desconto (R$)"}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={formState.value}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            value: Number(e.target.value),
                          }))
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-black text-gray-900"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Pedido Mínimo (R$)
                    </label>
                    <input
                      type="number"
                      step="5"
                      value={formState.minOrderValue}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          minOrderValue: Number(e.target.value),
                        }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Limite Máximo de Usos
                    </label>
                    <input
                      type="number"
                      value={formState.usageLimit}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          usageLimit: Number(e.target.value),
                        }))
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Nome da Campanha
                    </label>
                    <input
                      type="text"
                      value={formState.campaign}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          campaign: e.target.value,
                        }))
                      }
                      placeholder="Ex.: Mês das Princesas / Primeira Compra"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Data de Validade
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="date"
                        value={formState.expiresAt}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            expiresAt: e.target.value,
                          }))
                        }
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestSaveCoupon}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Salvar Cupom</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SWEETALERT */}
      <AnimatePresence>
        {sweetAlert.open && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 10 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-pink-100 text-center space-y-4"
            >
              <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center">
                {sweetAlert.type === "success" && (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "warning" && (
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                    <AlertTriangle className="w-9 h-9" />
                  </div>
                )}
                {(sweetAlert.type === "error" ||
                  sweetAlert.type === "danger") && (
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                    <XCircle className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "question" && (
                  <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center">
                    <HelpCircle className="w-9 h-9" />
                  </div>
                )}
              </div>

              <h4 className="text-lg font-black text-gray-900">
                {sweetAlert.title}
              </h4>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {sweetAlert.description}
              </p>

              {sweetAlert.validationErrors &&
                sweetAlert.validationErrors.length > 0 && (
                  <ul className="text-left bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-1.5 text-xs text-amber-900 font-semibold">
                    {sweetAlert.validationErrors.map((err, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600 font-black">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                )}

              {sweetAlert.requireConfirmationText && (
                <div className="text-left space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase text-rose-700">
                    Digite &ldquo;{sweetAlert.requireConfirmationText}&rdquo;
                    para confirmar:
                  </label>
                  <input
                    type="text"
                    value={confirmationInput}
                    onChange={(e) => setConfirmationInput(e.target.value)}
                    placeholder={sweetAlert.requireConfirmationText}
                    className="w-full h-11 px-3.5 rounded-xl border border-rose-300 text-sm font-black text-center uppercase text-rose-900"
                  />
                </div>
              )}

              <div className="flex items-center justify-center gap-2.5 pt-2">
                {sweetAlert.cancelLabel && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={closeSweetAlert}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    {sweetAlert.cancelLabel}
                  </button>
                )}

                <button
                  type="button"
                  disabled={
                    isProcessing ||
                    (Boolean(sweetAlert.requireConfirmationText) &&
                      confirmationInput.trim().toUpperCase() !==
                        sweetAlert.requireConfirmationText)
                  }
                  onClick={async () => {
                    if (sweetAlert.onConfirm) {
                      await sweetAlert.onConfirm()
                    } else {
                      closeSweetAlert()
                    }
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{sweetAlert.confirmLabel}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
