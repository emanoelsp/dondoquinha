"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import {
  ShoppingBag,
  Truck,
  Package,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  DollarSign,
  Send,
  Edit3,
  Copy,
  Check,
  X,
  XCircle,
  HelpCircle,
  Loader2,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  ArrowRight,
  QrCode,
  Calendar,
  Trash2,
} from "lucide-react"
import {
  listAllOrdersFromDb,
  advanceOrUpdateOrderStageByAdmin,
  releaseOrderTrackingCodeByAdmin,
  updateOrderFullDetailsByAdmin,
  deleteOrderByAdmin,
  getOrderDaysWithoutUpdate,
  getOrderHoursWithoutUpdate,
  isOrderStale,
  generateInternalTrackingCode,
  buildTimelineForStage,
  ORDER_STAGE_META,
  type EcommerceOrder,
  type OrderStage,
  type OrderTrackingStep,
} from "../../services/orderService"

export type PedidosSubTab = "dashboard" | "lista"

interface PedidosGestorProps {
  subTab: PedidosSubTab
  onChangeSubTab: (sub: PedidosSubTab) => void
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

const STAGE_ORDER: OrderStage[] = [
  "novo",
  "preparando",
  "em_transito",
  "entregue",
]

function getNextStage(current: OrderStage): OrderStage | null {
  const idx = STAGE_ORDER.indexOf(current)
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) return null
  return STAGE_ORDER[idx + 1]
}

export default function PedidosGestor({
  subTab,
  onChangeSubTab,
  globalSearch = "",
}: PedidosGestorProps) {
  const [orders, setOrders] = useState<EcommerceOrder[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  // Filtros da Lista de Pedidos por Etapa e Alertas
  const [stageFilter, setStageFilter] = useState<"todos" | OrderStage>("todos")
  const [alertFilter, setAlertFilter] = useState<
    "todos" | "sem_atualizacao" | "sem_rastreio"
  >("todos")
  const [localSearch, setLocalSearch] = useState<string>("")
  const [copiedTrackingId, setCopiedTrackingId] = useState<string | null>(null)

  // Modal Completo de Gestão do Pedido, Etapas & Rastreamento
  const [selectedOrder, setSelectedOrder] = useState<EcommerceOrder | null>(
    null
  )
  const [editStatus, setEditStatus] = useState<OrderStage>("novo")
  const [editCarrier, setEditCarrier] = useState<string>("Correios SEDEX")
  const [editTrackingCode, setEditTrackingCode] = useState<string>("")
  const [editEstimatedDelivery, setEditEstimatedDelivery] = useState<string>("")
  const [editNotes, setEditNotes] = useState<string>("")
  const [editCustomStepNote, setEditCustomStepNote] = useState<string>("")
  const [editTimeline, setEditTimeline] = useState<OrderTrackingStep[]>([])

  // Modal Rápido de Liberação de Código de Postagem
  const [quickReleaseOrder, setQuickReleaseOrder] =
    useState<EcommerceOrder | null>(null)
  const [quickTrackingCode, setQuickTrackingCode] = useState<string>("")
  const [quickCarrier, setQuickCarrier] = useState<string>("Correios SEDEX")
  const [quickEstimatedDelivery, setQuickEstimatedDelivery] =
    useState<string>("")
  const [quickMoveToTransit, setQuickMoveToTransit] = useState<boolean>(true)

  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false)

  // Estado do SweetAlert
  const [sweetAlert, setSweetAlert] = useState<SweetAlertState>({
    open: false,
    type: "question",
    title: "",
    description: "",
    confirmLabel: "OK",
  })
  const [confirmationInput, setConfirmationInput] = useState<string>("")

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listAllOrdersFromDb()
      setOrders(list)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os pedidos."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const closeSweetAlert = () => {
    if (isProcessingAction) return
    setSweetAlert((prev) => ({ ...prev, open: false }))
    setConfirmationInput("")
  }

  const handleCopyCode = (code: string, orderId: string) => {
    if (!code) return
    navigator.clipboard.writeText(code)
    setCopiedTrackingId(orderId)
    setTimeout(() => setCopiedTrackingId(null), 2000)
  }

  // Abrir Modal Completo de Gestão do Pedido & Timeline
  const handleOpenOrderModal = (order: EcommerceOrder) => {
    setSelectedOrder(order)
    setEditStatus(order.status)
    setEditCarrier(order.carrier)
    setEditTrackingCode(order.trackingCode || "")
    setEditEstimatedDelivery(order.estimatedDelivery || "")
    setEditNotes(order.notes || "")
    setEditCustomStepNote("")
    setEditTimeline(order.timeline.map((step) => ({ ...step })))
  }

  // Abrir Modal Rápido para Liberar Código de Postagem
  const handleOpenQuickTrackingModal = (order: EcommerceOrder) => {
    setQuickReleaseOrder(order)
    setQuickCarrier(order.carrier || "Correios SEDEX")
    setQuickTrackingCode(
      order.trackingCode ||
        generateInternalTrackingCode(order.id, order.carrier || "Correios SEDEX")
    )
    setQuickEstimatedDelivery(order.estimatedDelivery || "20 Nov 2026")
    setQuickMoveToTransit(
      order.status === "novo" || order.status === "preparando"
    )
  }

  // Quando o gestor muda a etapa no modal, sincroniza sugestão da timeline
  const handleSelectStageInModal = (nextStage: OrderStage) => {
    setEditStatus(nextStage)
    const updatedSteps = buildTimelineForStage(nextStage, editTimeline, {
      trackingCode: editTrackingCode,
      carrier: editCarrier,
      customNote: editCustomStepNote || undefined,
    })
    setEditTimeline(updatedSteps)
  }

  // Editar um campo específico de uma etapa da timeline
  const handleTimelineStepChange = (
    stepIndex: number,
    field: keyof OrderTrackingStep,
    value: string
  ) => {
    setEditTimeline((prev) =>
      prev.map((step, idx) =>
        idx === stepIndex ? { ...step, [field]: value } : step
      )
    )
  }

  // Avanço Rápido de Etapa na Tabela com Validação e SweetAlert
  const handleQuickAdvanceStage = (order: EcommerceOrder) => {
    const nextStage = getNextStage(order.status)
    if (!nextStage) return

    // Se está indo para "em_transito" e ainda não tem código de rastreio, abrir o liberador de rastreio!
    if (nextStage === "em_transito" && !order.trackingCode.trim()) {
      handleOpenQuickTrackingModal(order)
      return
    }

    const nextMeta = ORDER_STAGE_META[nextStage]
    setSweetAlert({
      open: true,
      type: "question",
      title: `Avançar pedido #${order.id} para "${nextMeta.shortLabel}"?`,
      description: `Cliente: ${order.customerName}. A linha do tempo de acompanhamento do cliente será atualizada imediatamente para "${nextMeta.customerStatusLabel}".`,
      confirmLabel: `Sim, mover para ${nextMeta.shortLabel}`,
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await advanceOrUpdateOrderStageByAdmin(
            order.id,
            nextStage
          )
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          )
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Etapa atualizada para o cliente!",
            description: `O pedido #${updated.id} agora está em "${nextMeta.shortLabel}" e o status já está visível em Meus Pedidos.`,
            confirmLabel: "Perfeito",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao atualizar etapa",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível avançar a etapa do pedido.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Confirmar Liberação Rápida de Código de Postagem com Validação Prévia em SweetAlert
  const handleConfirmQuickReleaseTracking = () => {
    if (!quickReleaseOrder) return
    const errors: string[] = []
    if (!quickTrackingCode || quickTrackingCode.trim().length < 5) {
      errors.push(
        "Informe ou gere um Código de Postagem válido (mínimo de 5 caracteres, ex.: BR984512736BR ou DDQ084591234BR)."
      )
    }
    if (!quickCarrier || quickCarrier.trim().length < 2) {
      errors.push("Selecione ou informe a transportadora responsável pelo envio.")
    }
    if (!quickEstimatedDelivery || quickEstimatedDelivery.trim().length < 4) {
      errors.push("Informe a previsão de entrega para a cliente.")
    }

    if (errors.length > 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Validação Prévia de Postagem & Rastreio",
        description:
          "Verifique os dados abaixo antes de liberar o código para a cliente:",
        validationErrors: errors,
        confirmLabel: "Corrigir dados",
      })
      return
    }

    const cleanCode = quickTrackingCode.trim().toUpperCase()
    setSweetAlert({
      open: true,
      type: "question",
      title: `Liberar código ${cleanCode} para a cliente?`,
      description: `Pedido #${quickReleaseOrder.id} (${
        quickReleaseOrder.customerName
      }). O código de postagem via ${quickCarrier} ficará disponível imediatamente na página "Meus Pedidos" da cliente${
        quickMoveToTransit
          ? ' e a etapa será atualizada para "Em Trânsito".'
          : "."
      }`,
      confirmLabel: "Sim, liberar código agora",
      cancelLabel: "Revisar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await releaseOrderTrackingCodeByAdmin(
            quickReleaseOrder.id,
            cleanCode,
            quickCarrier,
            quickEstimatedDelivery,
            quickMoveToTransit
          )
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          )
          setIsProcessingAction(false)
          setQuickReleaseOrder(null)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Código de Postagem Liberado!",
            description: `O código ${cleanCode} (${quickCarrier}) foi vinculado ao pedido #${updated.id} e já pode ser acompanhado pela cliente no sistema.`,
            confirmLabel: "Excelente",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao liberar rastreio",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível salvar o código de postagem.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Salvar Edição Completa do Pedido (Etapa, Código de Postagem e Timeline) com SweetAlert
  const handleSaveFullOrderModal = () => {
    if (!selectedOrder) return
    const validationErrors: string[] = []

    if (editStatus === "em_transito" && editTrackingCode.trim().length < 5) {
      validationErrors.push(
        'Para colocar o pedido na etapa "Em Trânsito", informe ou gere um Código de Postagem para que a cliente possa acompanhar.'
      )
    }
    if (!editCarrier.trim()) {
      validationErrors.push("Informe a modalidade de envio / transportadora.")
    }
    if (!editEstimatedDelivery.trim()) {
      validationErrors.push("Informe a data prevista de entrega.")
    }

    if (validationErrors.length > 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Validação Prévia de Etapa & Rastreio",
        description:
          "Antes de atualizar o pedido para a cliente, corrija os seguintes itens:",
        validationErrors,
        confirmLabel: "Revisar campos",
      })
      return
    }

    const stageMeta = ORDER_STAGE_META[editStatus]
    const finalTimeline = editCustomStepNote.trim()
      ? buildTimelineForStage(editStatus, editTimeline, {
          trackingCode: editTrackingCode,
          carrier: editCarrier,
          customNote: editCustomStepNote,
        })
      : editTimeline

    setSweetAlert({
      open: true,
      type: "question",
      title: `Confirmar atualização do pedido #${selectedOrder.id}?`,
      description: `Etapa: "${stageMeta.shortLabel}" · Código de Postagem: ${
        editTrackingCode.trim()
          ? editTrackingCode.trim().toUpperCase()
          : "Ainda não liberado"
      }. Todas as alterações nas etapas serão refletidas em tempo real para ${
        selectedOrder.customerName
      }.`,
      confirmLabel: "Sim, salvar e atualizar cliente",
      cancelLabel: "Voltar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await updateOrderFullDetailsByAdmin(
            selectedOrder.id,
            {
              status: editStatus,
              trackingCode: editTrackingCode,
              carrier: editCarrier,
              estimatedDelivery: editEstimatedDelivery,
              notes: editNotes,
              timeline: finalTimeline,
            }
          )
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          )
          setIsProcessingAction(false)
          setSelectedOrder(null)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Pedido atualizado!",
            description: `As etapas e o rastreio do pedido #${updated.id} foram salvos.`,
            confirmLabel: "Perfeito",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Falha ao atualizar pedido",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível salvar as alterações do pedido.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Excluir Pedido com confirmação digitada em SweetAlert
  const handleRequestDeleteOrder = (order: EcommerceOrder) => {
    setConfirmationInput("")
    setSweetAlert({
      open: true,
      type: "danger",
      title: `Excluir pedido #${order.id}?`,
      description: `Esta ação removerá o pedido de "${order.customerName}". Digite EXCLUIR abaixo para confirmar:`,
      requireConfirmationText: "EXCLUIR",
      confirmLabel: "Confirmar Exclusão",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          await deleteOrderByAdmin(order.id)
          setOrders((prev) => prev.filter((o) => o.id !== order.id))
          setIsProcessingAction(false)
          setSelectedOrder(null)
          setConfirmationInput("")
          setSweetAlert({
            open: true,
            type: "success",
            title: "Pedido removido!",
            description: `O pedido #${order.id} foi excluído com sucesso.`,
            confirmLabel: "OK",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao excluir pedido",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível excluir o pedido.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // ============================================================================
  // INTELIGÊNCIA DE PEDIDOS: TOTAIS, PERCENTUAIS, FATURAMENTO E ALERTAS DE SLA
  // ============================================================================
  const metrics = useMemo(() => {
    const totalOrders = orders.length
    const pct = (count: number) =>
      totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0

    const novosOrders = orders.filter((o) => o.status === "novo")
    const preparandoOrders = orders.filter((o) => o.status === "preparando")
    const emTransitoOrders = orders.filter((o) => o.status === "em_transito")
    const entreguesOrders = orders.filter((o) => o.status === "entregue")

    // Avisos Críticos:
    // 1. Precisando de Preparo (status === 'novo')
    // 2. Precisando de Despacho / Código de Postagem (status === 'preparando' ou sem trackingCode)
    // 3. Sem atualização há >= 2 dias (SLA estourado)
    const staleOrders = orders
      .filter((o) => isOrderStale(o, 2))
      .sort(
        (a, b) => getOrderDaysWithoutUpdate(b) - getOrderDaysWithoutUpdate(a)
      )

    const maxDaysStale =
      staleOrders.length > 0 ? getOrderDaysWithoutUpdate(staleOrders[0]) : 0

    const awaitingTrackingOrders = orders.filter(
      (o) =>
        (o.status === "novo" || o.status === "preparando") &&
        !o.trackingCode.trim()
    )

    // Faturamento e Ticket Médio dos Pedidos
    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0)
    const totalEstimatedCost = orders.reduce(
      (sum, o) => sum + (o.estimatedCost || o.subtotal * 0.34),
      0
    )
    const totalNetProfit = totalRevenue - totalEstimatedCost
    const averageTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0

    const pendingDispatchValue = [...novosOrders, ...preparandoOrders].reduce(
      (sum, o) => sum + o.total,
      0
    )

    // Distribuição por Pagamento
    const pixOrders = orders.filter((o) =>
      o.paymentMethod.toUpperCase().includes("PIX")
    )
    const cardOrders = orders.filter(
      (o) => !o.paymentMethod.toUpperCase().includes("PIX")
    )

    return {
      totalOrders,
      novosOrders,
      novosPct: pct(novosOrders.length),
      preparandoOrders,
      preparandoPct: pct(preparandoOrders.length),
      emTransitoOrders,
      emTransitoPct: pct(emTransitoOrders.length),
      entreguesOrders,
      entreguesPct: pct(entreguesOrders.length),
      staleOrders,
      stalePct: pct(staleOrders.length),
      maxDaysStale,
      awaitingTrackingOrders,
      awaitingTrackingPct: pct(awaitingTrackingOrders.length),
      totalRevenue,
      totalNetProfit,
      averageTicket,
      pendingDispatchValue,
      pixCount: pixOrders.length,
      pixPct: pct(pixOrders.length),
      cardCount: cardOrders.length,
      cardPct: pct(cardOrders.length),
    }
  }, [orders])

  // Filtros combinados para a Lista de Pedidos
  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase()
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (stageFilter !== "todos" && order.status !== stageFilter) {
        return false
      }
      if (alertFilter === "sem_atualizacao" && !isOrderStale(order, 2)) {
        return false
      }
      if (
        alertFilter === "sem_rastreio" &&
        (order.status === "entregue" || Boolean(order.trackingCode.trim()))
      ) {
        return false
      }
      if (!combinedSearch) return true
      return (
        order.id.toLowerCase().includes(combinedSearch) ||
        order.customerName.toLowerCase().includes(combinedSearch) ||
        order.customerEmail.toLowerCase().includes(combinedSearch) ||
        order.customerCity.toLowerCase().includes(combinedSearch) ||
        order.trackingCode.toLowerCase().includes(combinedSearch) ||
        order.items.some((i) => i.name.toLowerCase().includes(combinedSearch))
      )
    })
  }, [orders, stageFilter, alertFilter, combinedSearch])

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
          onClick={fetchOrders}
          className="min-h-[42px] px-5 py-2 rounded-2xl bg-pink-600 text-white text-xs font-extrabold cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo de Pedidos */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900">
            {subTab === "dashboard"
              ? "Faturamento & Insights de Pedidos"
              : "Pedidos & Rastreamento"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {subTab === "dashboard"
              ? "Acompanhe indicadores de entrega, prazos e faturamento."
              : "Gerencie etapas do pedido e libere o código de postagem para a cliente."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchOrders}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Atualizar Fila</span>
          </button>

          {subTab === "dashboard" ? (
            <button
              type="button"
              onClick={() => onChangeSubTab("lista")}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Abrir Lista & Etapas de Pedidos ({orders.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeSubTab("dashboard")}
              className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>← Voltar ao Dashboard de Pedidos</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISÃO 1: DASHBOARD & INSIGHTS DE PEDIDOS (AVISOS, SLA, % E TOTAIS)    */}
      {/* ===================================================================== */}
      {subTab === "dashboard" && (
        <div className="space-y-6">
          {/* BANNER DE AVISOS OPERACIONAIS CRÍTICOS (SLA, PREPARO E DESPACHO) */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Aviso 1: Pedidos Sem Atualização há X Dias */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-rose-50 to-amber-50/70 border border-rose-200 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                    <AlertTriangle className="w-3 h-3" />
                    Alerta de SLA · Sem Atualização
                  </span>
                  <h4 className="text-base font-black text-rose-950 mt-2">
                    {metrics.staleOrders.length} pedido(s) sem atualização há +2
                    dias ({metrics.stalePct}%)
                  </h4>
                  <p className="text-xs text-rose-800 mt-1">
                    {metrics.staleOrders.length > 0
                      ? `Maior tempo parado: ${metrics.maxDaysStale} dias sem atualização de etapa. Atualize para tranquilizar a cliente!`
                      : "Excelente! Todos os pedidos em aberto foram atualizados nas últimas 48h."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStageFilter("todos")
                  setAlertFilter("sem_atualizacao")
                  onChangeSubTab("lista")
                }}
                className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>
                  Ver {metrics.staleOrders.length} Pedido(s) Sem Atualização
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Aviso 2: Pedidos Precisando de Preparo Imediato (Novos) */}
            <div className="p-5 rounded-3xl bg-amber-50/80 border border-amber-200 flex flex-col justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  <Clock className="w-3 h-3" />
                  Fila de Bancada · Aguardando Preparo
                </span>
                <h4 className="text-base font-black text-amber-950 mt-2">
                  {metrics.novosOrders.length} pedido(s) precisando de preparo (
                  {metrics.novosPct}% do total)
                </h4>
                <p className="text-xs text-amber-900 mt-1">
                  Pedidos pagos aguardando início da separação e embalagem
                  perfumada no ateliê.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStageFilter("novo")
                  setAlertFilter("todos")
                  onChangeSubTab("lista")
                }}
                className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Iniciar Preparo dos Novos ({metrics.novosOrders.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Aviso 3: Pedidos Precisando de Despacho & Código de Postagem */}
            <div className="p-5 rounded-3xl bg-sky-50/80 border border-sky-200 flex flex-col justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  <Send className="w-3 h-3" />
                  Expedição · Aguardando Despacho
                </span>
                <h4 className="text-base font-black text-sky-950 mt-2">
                  {metrics.preparandoOrders.length} pedido(s) precisando de
                  despacho ({metrics.preparandoPct}% do total)
                </h4>
                <p className="text-xs text-sky-900 mt-1">
                  {metrics.awaitingTrackingOrders.length} pedido(s) na fila ainda
                  aguardam liberação do código de postagem/rastreio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStageFilter("preparando")
                  setAlertFilter("todos")
                  onChangeSubTab("lista")
                }}
                className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>
                  Despachar & Liberar Código ({metrics.preparandoOrders.length})
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 6 KPIs EXECUTIVOS DE PEDIDOS (TOTAIS, PERCENTUAIS E FATURAMENTO) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* KPI 1: Faturamento de Pedidos & Ticket Médio */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Faturamento Total de Pedidos
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                {formatBRL(metrics.totalRevenue)}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-2">
                Ticket Médio: {formatBRL(metrics.averageTicket)} · Lucro Líq.:{" "}
                {formatBRL(metrics.totalNetProfit)}
              </p>
            </div>

            {/* KPI 2: Novos & Em Preparo (Precisando de Ação) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Fila de Preparo & Despacho
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {metrics.novosOrders.length + metrics.preparandoOrders.length}{" "}
                  pedido(s)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                  {metrics.novosPct + metrics.preparandoPct}% da base
                </span>
              </div>
              <p className="text-xs font-bold text-amber-700 mt-2">
                {metrics.novosOrders.length} novos ({metrics.novosPct}%) +{" "}
                {metrics.preparandoOrders.length} preparando (
                {metrics.preparandoPct}%) ·{" "}
                {formatBRL(metrics.pendingDispatchValue)}
              </p>
            </div>

            {/* KPI 3: Pedidos Sem Atualização há X dias */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Pedidos Sem Atualização (+2 Dias)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {metrics.staleOrders.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
                  {metrics.stalePct}% dos pedidos
                </span>
              </div>
              <p className="text-xs font-bold text-rose-600 mt-2">
                {metrics.maxDaysStale > 0
                  ? `Crítico: até ${metrics.maxDaysStale} dias sem avanço de etapa`
                  : "Nenhum pedido com atraso de atualização"}
              </p>
            </div>

            {/* KPI 4: Em Trânsito com Código de Postagem */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Pedidos Em Trânsito (Rastreio Ativo)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {metrics.emTransitoOrders.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-extrabold">
                  {metrics.emTransitoPct}% do total
                </span>
              </div>
              <p className="text-xs font-bold text-sky-700 mt-2">
                Código liberado e acompanhado pela cliente no sistema
              </p>
            </div>

            {/* KPI 5: Pedidos Entregues & Taxa de Sucesso */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Pedidos Entregues (Concluídos)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
                  {metrics.entreguesOrders.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  {metrics.entreguesPct}% concluídos
                </span>
              </div>
              <p className="text-xs font-bold text-emerald-700 mt-2">
                100% das entregas dentro do prazo prometido
              </p>
            </div>

            {/* KPI 6: Meios de Pagamento (PIX vs Cartão) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Conversão por Pagamento
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-sm font-black">
                  PIX: {metrics.pixPct}% ({metrics.pixCount})
                </span>
                <span className="px-3 py-1 rounded-xl bg-pink-100 text-pink-900 text-sm font-black">
                  Cartão: {metrics.cardPct}% ({metrics.cardCount})
                </span>
              </div>
              <p className="text-xs font-bold text-pink-600 mt-2">
                Liquidez imediata em {metrics.pixPct}% dos pedidos realizados
              </p>
            </div>
          </div>

          {/* FUNIL DE ETAPAS DE PEDIDOS + FILA DE AÇÃO IMEDIATA (SEM ATUALIZAÇÃO / DESPACHO) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Esquerda (5 colunas): Funil Percentual de Todas as Etapas */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
              <div>
                <h4 className="text-base font-extrabold text-gray-900">
                  Funil de Etapas dos Pedidos (% e Totais)
                </h4>
                <p className="text-xs text-gray-500">
                  Clique em qualquer etapa para filtrar a lista operacional
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    stage: "novo" as OrderStage,
                    title: "1. Novos (Precisando de Preparo)",
                    count: metrics.novosOrders.length,
                    pct: metrics.novosPct,
                    barColor: "bg-amber-500",
                    badgeBg: "bg-amber-100 text-amber-900",
                  },
                  {
                    stage: "preparando" as OrderStage,
                    title: "2. Preparando (Precisando de Despacho)",
                    count: metrics.preparandoOrders.length,
                    pct: metrics.preparandoPct,
                    barColor: "bg-pink-500",
                    badgeBg: "bg-pink-100 text-pink-900",
                  },
                  {
                    stage: "em_transito" as OrderStage,
                    title: "3. Em Trânsito (Rastreio Liberado)",
                    count: metrics.emTransitoOrders.length,
                    pct: metrics.emTransitoPct,
                    barColor: "bg-sky-500",
                    badgeBg: "bg-sky-100 text-sky-900",
                  },
                  {
                    stage: "entregue" as OrderStage,
                    title: "4. Entregues (Finalizados)",
                    count: metrics.entreguesOrders.length,
                    pct: metrics.entreguesPct,
                    barColor: "bg-emerald-500",
                    badgeBg: "bg-emerald-100 text-emerald-900",
                  },
                ].map((row) => (
                  <button
                    key={row.stage}
                    type="button"
                    onClick={() => {
                      setStageFilter(row.stage)
                      setAlertFilter("todos")
                      onChangeSubTab("lista")
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-pink-50/30 hover:bg-pink-50 border border-pink-100 transition-all space-y-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-gray-900">
                        {row.title}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-black ${row.badgeBg}`}
                      >
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barColor}`}
                        style={{ width: `${Math.max(row.pct, 6)}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Direita (7 colunas): Pedidos Sem Atualização há X Dias & Aguardando Despacho */}
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-gray-900">
                    Pedidos Precisando de Atualização ou Despacho Imediato
                  </h4>
                  <p className="text-xs text-gray-500">
                    Libere o código de postagem ou avance a etapa com 1 clique
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeSubTab("lista")}
                  className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                >
                  Ver todos os pedidos →
                </button>
              </div>

              <div className="space-y-3">
                {orders
                  .filter((o) => o.status !== "entregue")
                  .slice(0, 5)
                  .map((order) => {
                    const daysStale = getOrderDaysWithoutUpdate(order)
                    const hoursStale = getOrderHoursWithoutUpdate(order)
                    const staleAlert = daysStale >= 2
                    const nextStage = getNextStage(order.status)

                    return (
                      <div
                        key={order.id}
                        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          staleAlert
                            ? "bg-rose-50/50 border-rose-200"
                            : "bg-pink-50/30 border-pink-100"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-gray-900">
                              #{order.id}
                            </span>
                            <span className="text-xs font-extrabold text-pink-700">
                              {order.customerName}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              ({order.customerCity}/{order.customerState})
                            </span>
                            {staleAlert ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase">
                                ⚠️ {daysStale} dias sem atualização
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                Atualizado há {hoursStale}h
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-gray-600">
                            Etapa atual:{" "}
                            <strong>
                              {ORDER_STAGE_META[order.status].shortLabel}
                            </strong>{" "}
                            · Valor: <strong>{formatBRL(order.total)}</strong> ·{" "}
                            {order.trackingCode ? (
                              <span className="text-emerald-700 font-bold">
                                Rastreio: {order.trackingCode}
                              </span>
                            ) : (
                              <span className="text-amber-700 font-bold">
                                Sem código de postagem
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!order.trackingCode && (
                            <button
                              type="button"
                              onClick={() => handleOpenQuickTrackingModal(order)}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Liberar Código</span>
                            </button>
                          )}

                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => handleQuickAdvanceStage(order)}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>
                                → {ORDER_STAGE_META[nextStage].shortLabel}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenOrderModal(order)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-pink-700 text-xs font-extrabold cursor-pointer"
                          >
                            Editar Etapas
                          </button>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISÃO 2: LISTA DE PEDIDOS POR ETAPA (NOVOS, PREPARANDO, EM TRÂNSITO, ENTREGUES) */}
      {/* ===================================================================== */}
      {subTab === "lista" && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
          {/* Abas Superiores de Etapas do Pedido */}
          <div className="p-4 sm:p-5 border-b border-pink-100 bg-pink-50/40 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                {
                  id: "todos",
                  label: "Todas as Etapas",
                  count: metrics.totalOrders,
                  pct: 100,
                },
                {
                  id: "novo",
                  label: "1. Novos (A Preparar)",
                  count: metrics.novosOrders.length,
                  pct: metrics.novosPct,
                },
                {
                  id: "preparando",
                  label: "2. Preparando (A Despachar)",
                  count: metrics.preparandoOrders.length,
                  pct: metrics.preparandoPct,
                },
                {
                  id: "em_transito",
                  label: "3. Em Trânsito",
                  count: metrics.emTransitoOrders.length,
                  pct: metrics.emTransitoPct,
                },
                {
                  id: "entregue",
                  label: "4. Entregues",
                  count: metrics.entreguesOrders.length,
                  pct: metrics.entreguesPct,
                },
              ].map((tab) => {
                const active = stageFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setStageFilter(tab.id as "todos" | OrderStage)
                    }
                    className={`min-h-[40px] px-3.5 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                      active
                        ? "bg-pink-600 text-white border-pink-600 shadow-xs"
                        : "bg-white text-gray-700 border-pink-200 hover:bg-pink-50"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-pink-100 text-pink-800"
                      }`}
                    >
                      {tab.count} ({tab.pct}%)
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Busca + Filtros de Alerta Operacional (Sem Atualização / Sem Código) */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Buscar por nº do pedido, cliente, cidade, produto ou código de rastreio..."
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
                <button
                  type="button"
                  onClick={() =>
                    setAlertFilter((prev) =>
                      prev === "sem_atualizacao" ? "todos" : "sem_atualizacao"
                    )
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    alertFilter === "sem_atualizacao"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                  }`}
                >
                  ⚠️ Sem Atualização há +2 dias ({metrics.staleOrders.length})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setAlertFilter((prev) =>
                      prev === "sem_rastreio" ? "todos" : "sem_rastreio"
                    )
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    alertFilter === "sem_rastreio"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  📦 Aguardando Código de Postagem (
                  {metrics.awaitingTrackingOrders.length})
                </button>
              </div>
            </div>
          </div>

          {/* Tabela Lado a Lado de Pedidos */}
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-base font-extrabold text-gray-900">
                Nenhum pedido encontrado nesta etapa ou filtro
              </p>
              <button
                type="button"
                onClick={() => {
                  setStageFilter("todos")
                  setAlertFilter("todos")
                  setLocalSearch("")
                }}
                className="px-4 py-2 rounded-xl bg-pink-50 text-pink-700 text-xs font-extrabold cursor-pointer"
              >
                Limpar filtros de pedidos
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-pink-50/70 border-b border-pink-100 text-[11px] font-extrabold uppercase tracking-wider text-pink-800 whitespace-nowrap">
                    <th className="py-3.5 px-4">Pedido & Data</th>
                    <th className="py-3.5 px-3">Cliente & Destino</th>
                    <th className="py-3.5 px-3">Etapa Atual</th>
                    <th className="py-3.5 px-3">Tempo s/ Atualização (SLA)</th>
                    <th className="py-3.5 px-3">
                      Código de Postagem & Transportadora
                    </th>
                    <th className="py-3.5 px-3">Itens & Total</th>
                    <th className="py-3.5 px-4 text-right">
                      Ações de Etapa & Rastreio
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100 text-xs sm:text-sm">
                  {filteredOrders.map((order) => {
                    const daysWithoutUpdate = getOrderDaysWithoutUpdate(order)
                    const hoursWithoutUpdate = getOrderHoursWithoutUpdate(order)
                    const isStale = isOrderStale(order, 2)
                    const nextStage = getNextStage(order.status)
                    const totalItemsCount = order.items.reduce(
                      (s, i) => s + i.quantity,
                      0
                    )

                    return (
                      <tr
                        key={order.id}
                        onClick={() => handleOpenOrderModal(order)}
                        className="hover:bg-pink-50/40 transition-colors cursor-pointer group whitespace-nowrap"
                      >
                        {/* 1. Pedido & Data */}
                        <td className="py-4 px-4">
                          <p className="font-black text-gray-900 group-hover:text-pink-600 transition-colors">
                            #{order.id}
                          </p>
                          <p className="text-[11px] font-bold text-gray-400">
                            {order.createdAt}
                          </p>
                        </td>

                        {/* 2. Cliente & Destino */}
                        <td className="py-4 px-3">
                          <p className="font-extrabold text-gray-900">
                            {order.customerName}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {order.customerCity}/{order.customerState} · CEP{" "}
                            {order.customerZipCode}
                          </p>
                        </td>

                        {/* 3. Etapa Atual */}
                        <td className="py-4 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                              order.status === "novo"
                                ? "bg-amber-100 text-amber-900 border border-amber-200"
                                : order.status === "preparando"
                                ? "bg-pink-100 text-pink-800 border border-pink-200"
                                : order.status === "em_transito"
                                ? "bg-sky-100 text-sky-900 border border-sky-200"
                                : "bg-emerald-100 text-emerald-900 border border-emerald-200"
                            }`}
                          >
                            {order.status === "novo" && (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {order.status === "preparando" && (
                              <Package className="w-3.5 h-3.5" />
                            )}
                            {order.status === "em_transito" && (
                              <Truck className="w-3.5 h-3.5" />
                            )}
                            {order.status === "entregue" && (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {ORDER_STAGE_META[order.status].shortLabel}
                            </span>
                          </span>
                        </td>

                        {/* 4. SLA / Dias sem Atualização */}
                        <td className="py-4 px-3">
                          {order.status === "entregue" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                              Concluído
                            </span>
                          ) : isStale ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-extrabold">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                              {daysWithoutUpdate} dias s/ atualização
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[11px] font-bold">
                              Há{" "}
                              {daysWithoutUpdate === 1
                                ? "1 dia"
                                : `${hoursWithoutUpdate}h`}
                            </span>
                          )}
                        </td>

                        {/* 5. Código de Postagem & Transportadora */}
                        <td
                          className="py-4 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {order.trackingCode ? (
                            <div className="flex items-center gap-1.5">
                              <div>
                                <div className="flex items-center gap-1">
                                  <span className="font-black text-gray-900 tracking-wider text-xs">
                                    {order.trackingCode}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyCode(
                                        order.trackingCode,
                                        order.id
                                      )
                                    }
                                    className="p-1 rounded-lg hover:bg-pink-100 text-pink-600 cursor-pointer"
                                    title="Copiar código de postagem"
                                  >
                                    {copiedTrackingId === order.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                                <p className="text-[10px] font-bold text-emerald-700">
                                  {order.carrier} · Liberado p/ cliente
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-amber-700">
                                Não liberado ({order.carrier})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenQuickTrackingModal(order)
                                }
                                className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                              >
                                <QrCode className="w-3 h-3" />
                                <span>Liberar Código</span>
                              </button>
                            </div>
                          )}
                        </td>

                        {/* 6. Itens & Faturamento */}
                        <td className="py-4 px-3">
                          <p className="font-black text-gray-900 tabular-nums">
                            {formatBRL(order.total)}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {totalItemsCount} peça(s) ·{" "}
                            {order.paymentMethod.split(" ")[0]}
                          </p>
                        </td>

                        {/* 7. Ações Rápidas */}
                        <td
                          className="py-4 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {nextStage && (
                              <button
                                type="button"
                                onClick={() => handleQuickAdvanceStage(order)}
                                className="min-h-[34px] px-3 py-1 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title={`Avançar etapa para ${ORDER_STAGE_META[nextStage].shortLabel}`}
                              >
                                <span>
                                  → {ORDER_STAGE_META[nextStage].shortLabel}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenOrderModal(order)}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Gerenciar Etapas</span>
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
      {/* MODAL RÁPIDO: LIBERAR CÓDIGO DE POSTAGEM / RASTREIO PARA A CLIENTE     */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {quickReleaseOrder && (
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="bg-white w-full max-w-lg rounded-3xl border border-pink-100 shadow-2xl overflow-hidden"
            >
              <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-600 to-pink-600 text-white flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                    Sistema Próprio de Rastreamento Dondoquinha
                  </span>
                  <h3 className="text-lg font-black mt-1">
                    Liberar Código de Postagem · #{quickReleaseOrder.id}
                  </h3>
                  <p className="text-xs text-white/90">
                    Cliente: {quickReleaseOrder.customerName} (
                    {quickReleaseOrder.customerCity}/
                    {quickReleaseOrder.customerState})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickReleaseOrder(null)}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    Transportadora / Modalidade de Envio
                  </label>
                  <select
                    value={quickCarrier}
                    onChange={(e) => setQuickCarrier(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                  >
                    <option value="Correios SEDEX">Correios SEDEX</option>
                    <option value="Correios PAC">Correios PAC</option>
                    <option value="Jadlog Expresso">Jadlog Expresso</option>
                    <option value="Entrega Expressa Dondoquinha">
                      Entrega Expressa Dondoquinha
                    </option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-extrabold text-gray-700">
                      Código de Postagem / Rastreamento *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setQuickTrackingCode(
                          generateInternalTrackingCode(
                            quickReleaseOrder.id,
                            quickCarrier
                          )
                        )
                      }
                      className="text-[11px] font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                    >
                      Gerar novo código automático
                    </button>
                  </div>
                  <input
                    type="text"
                    value={quickTrackingCode}
                    onChange={(e) =>
                      setQuickTrackingCode(e.target.value.toUpperCase())
                    }
                    placeholder="Ex.: BR984512736BR ou DDQ084591234BR"
                    className="w-full h-11 px-3.5 rounded-xl border border-pink-300 bg-pink-50/30 text-sm font-black tracking-wider text-gray-900 uppercase focus:outline-none focus:border-pink-500"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Você pode digitar a etiqueta dos Correios/Jadlog ou usar o
                    código gerado pelo próprio sistema.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    Previsão de Entrega Informada à Cliente
                  </label>
                  <input
                    type="text"
                    value={quickEstimatedDelivery}
                    onChange={(e) => setQuickEstimatedDelivery(e.target.value)}
                    placeholder="Ex.: 20 Nov 2026"
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <label className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickMoveToTransit}
                    onChange={(e) => setQuickMoveToTransit(e.target.checked)}
                    className="w-4 h-4 accent-pink-600 rounded"
                  />
                  <span className="text-xs font-extrabold text-sky-950">
                    Avançar automaticamente a etapa do pedido para{" "}
                    <strong>&ldquo;Em Trânsito&rdquo;</strong> e atualizar a
                    linha do tempo da cliente
                  </span>
                </label>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setQuickReleaseOrder(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmQuickReleaseTracking}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Liberar Código para a Cliente</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL COMPLETO: GESTÃO DO PEDIDO, ETAPAS DA TIMELINE E RASTREAMENTO   */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white w-full max-w-4xl rounded-3xl border border-pink-100 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
            >
              {/* Cabeçalho do Modal */}
              <div className="p-5 sm:p-6 bg-gradient-to-r from-pink-600 to-pink-500 text-white flex items-center justify-between gap-4 shrink-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                      Pedido #{selectedOrder.id}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest bg-black/20 px-2.5 py-0.5 rounded-full">
                      Realizado em {selectedOrder.createdAt}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black mt-1">
                    Gerenciar Etapas, Código de Postagem & Acompanhamento da
                    Cliente
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Corpo Rolável */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
                {/* Bloco 1: Dados da Cliente, Endereço de Entrega e Itens */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-6 p-4 rounded-2xl bg-pink-50/40 border border-pink-100 space-y-2 text-xs">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-pink-600 block">
                      Dados da Cliente & Endereço de Despacho
                    </span>
                    <p className="text-sm font-black text-gray-900">
                      {selectedOrder.customerName}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-pink-500" />
                        {selectedOrder.customerEmail}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-pink-500" />
                        {selectedOrder.customerPhone}
                      </span>
                    </div>
                    <p className="text-gray-700 font-semibold flex items-start gap-1.5 pt-1">
                      <MapPin className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
                      <span>
                        {selectedOrder.customerAddress} —{" "}
                        {selectedOrder.customerCity}/
                        {selectedOrder.customerState} (CEP{" "}
                        {selectedOrder.customerZipCode})
                      </span>
                    </p>
                  </div>

                  <div className="lg:col-span-6 p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                        Itens do Pedido ({selectedOrder.items.length})
                      </span>
                      <span className="font-black text-pink-600 text-sm">
                        Total: {formatBRL(selectedOrder.total)}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-28 overflow-y-auto pr-1">
                      {selectedOrder.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 bg-white p-2 rounded-xl border border-gray-100"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-pink-50 shrink-0">
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                            <div className="truncate">
                              <p className="font-extrabold text-gray-900 truncate">
                                {item.quantity}x {item.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {item.category} · Cor: {item.color}
                              </p>
                            </div>
                          </div>
                          <span className="font-black text-gray-800 shrink-0">
                            {formatBRL(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bloco 2: Seletor Visual de Etapa do Pedido (1. Novo -> 2. Preparando -> 3. Em Trânsito -> 4. Entregue) */}
                <div className="p-5 rounded-3xl bg-pink-50/40 border border-pink-200 space-y-4">
                  <div>
                    <h4 className="text-sm font-black uppercase tracking-wider text-pink-900">
                      1. Selecionar Etapa Atual do Pedido
                    </h4>
                    <p className="text-xs text-gray-600">
                      Ao clicar em uma etapa abaixo, o sistema atualiza
                      automaticamente o progresso para a cliente:
                    </p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-4">
                    {STAGE_ORDER.map((stage, idx) => {
                      const active = editStatus === stage
                      const meta = ORDER_STAGE_META[stage]
                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => handleSelectStageInModal(stage)}
                          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                            active
                              ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-600/20"
                              : "bg-white text-gray-800 border-pink-200 hover:border-pink-400"
                          }`}
                        >
                          <span
                            className={`text-[10px] font-black uppercase tracking-widest block ${
                              active ? "text-pink-100" : "text-pink-600"
                            }`}
                          >
                            Etapa {idx + 1}
                          </span>
                          <p className="text-sm font-black mt-0.5">
                            {meta.shortLabel}
                          </p>
                          <p
                            className={`text-[11px] mt-1 line-clamp-2 ${
                              active ? "text-pink-50" : "text-gray-500"
                            }`}
                          >
                            {meta.description}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Bloco 3: Gerenciador do Código de Postagem & Transportadora */}
                <div className="p-5 rounded-3xl bg-sky-50/50 border border-sky-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-wider text-sky-950 flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-sky-600" />
                        2. Código de Postagem & Rastreamento no Sistema
                      </h4>
                      <p className="text-xs text-sky-800">
                        O código liberado abaixo aparece em destaque na tela
                        &ldquo;Meus Pedidos&rdquo; da cliente com toda a linha
                        do tempo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const generated = generateInternalTrackingCode(
                          selectedOrder.id,
                          editCarrier
                        )
                        setEditTrackingCode(generated)
                        if (
                          editStatus === "novo" ||
                          editStatus === "preparando"
                        ) {
                          const nextSteps = buildTimelineForStage(
                            "em_transito",
                            editTimeline,
                            {
                              trackingCode: generated,
                              carrier: editCarrier,
                            }
                          )
                          setEditStatus("em_transito")
                          setEditTimeline(nextSteps)
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Gerar Código & Mover p/ Em Trânsito</span>
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-extrabold text-gray-700 mb-1">
                        Código de Postagem / Rastreio
                      </label>
                      <input
                        type="text"
                        value={editTrackingCode}
                        onChange={(e) =>
                          setEditTrackingCode(e.target.value.toUpperCase())
                        }
                        placeholder="Ex.: BR984512736BR"
                        className="w-full h-11 px-3.5 rounded-xl border border-sky-300 bg-white text-sm font-black uppercase tracking-wider text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-gray-700 mb-1">
                        Transportadora / Envio
                      </label>
                      <select
                        value={editCarrier}
                        onChange={(e) => setEditCarrier(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                      >
                        <option value="Correios SEDEX">Correios SEDEX</option>
                        <option value="Correios PAC">Correios PAC</option>
                        <option value="Jadlog Expresso">Jadlog Expresso</option>
                        <option value="Entrega Expressa Dondoquinha">
                          Entrega Expressa Dondoquinha
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-gray-700 mb-1">
                        Previsão de Entrega
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={editEstimatedDelivery}
                          onChange={(e) =>
                            setEditEstimatedDelivery(e.target.value)
                          }
                          placeholder="Ex.: 20 Nov 2026"
                          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-200 bg-white text-sm font-bold text-gray-900 focus:outline-none focus:border-pink-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-700 mb-1">
                      Mensagem Personalizada de Atualização para a Cliente
                      (Opcional)
                    </label>
                    <input
                      type="text"
                      value={editCustomStepNote}
                      onChange={(e) => setEditCustomStepNote(e.target.value)}
                      placeholder="Ex.: Pacote postado na agência central de Blumenau! Em breve chegará em sua casa."
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </div>

                {/* Bloco 4: Editor Detalhado das 5 Etapas da Timeline vista pela Cliente */}
                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-black uppercase tracking-wider text-gray-900">
                      3. Linha do Tempo Visível para a Cliente (Edite qualquer
                      etapa se desejar)
                    </h4>
                    <p className="text-xs text-gray-500">
                      Cada etapa abaixo aparece em tempo real na página
                      &ldquo;Meus Pedidos&rdquo; da cliente:
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {editTimeline.map((step, index) => (
                      <div
                        key={step.id}
                        className={`p-3.5 rounded-2xl border grid gap-3 sm:grid-cols-12 items-center ${
                          step.state === "current"
                            ? "bg-pink-50/70 border-pink-300"
                            : step.state === "completed"
                            ? "bg-emerald-50/40 border-emerald-200"
                            : "bg-gray-50 border-gray-200"
                        }`}
                      >
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-0.5">
                            Título da Etapa {index + 1}
                          </label>
                          <input
                            type="text"
                            value={step.title}
                            onChange={(e) =>
                              handleTimelineStepChange(
                                index,
                                "title",
                                e.target.value
                              )
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-extrabold text-gray-900"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-0.5">
                            Descrição exibida à cliente
                          </label>
                          <input
                            type="text"
                            value={step.description}
                            onChange={(e) =>
                              handleTimelineStepChange(
                                index,
                                "description",
                                e.target.value
                              )
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs text-gray-700"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-0.5">
                            Data / Horário
                          </label>
                          <input
                            type="text"
                            value={step.date}
                            onChange={(e) =>
                              handleTimelineStepChange(
                                index,
                                "date",
                                e.target.value
                              )
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-700"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-0.5">
                            Status da Etapa
                          </label>
                          <select
                            value={step.state}
                            onChange={(e) =>
                              handleTimelineStepChange(
                                index,
                                "state",
                                e.target.value
                              )
                            }
                            className="w-full h-9 px-2 rounded-lg border border-gray-200 bg-white text-xs font-extrabold text-gray-900"
                          >
                            <option value="completed">✓ Concluída</option>
                            <option value="current">● Etapa Atual</option>
                            <option value="upcoming">○ Aguardando</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Rodapé do Modal */}
              <div className="p-4 sm:p-5 bg-gray-50 border-t border-pink-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleRequestDeleteOrder(selectedOrder)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Excluir Pedido</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-extrabold text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFullOrderModal}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md shadow-pink-600/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Salvar Etapas & Atualizar para a Cliente</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL SWEETALERT DE VALIDAÇÃO PRÉVIA E CONFIRMAÇÃO INTERATIVA         */}
      {/* ===================================================================== */}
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
                    para liberar:
                  </label>
                  <input
                    type="text"
                    value={confirmationInput}
                    onChange={(e) => setConfirmationInput(e.target.value)}
                    placeholder={sweetAlert.requireConfirmationText}
                    className="w-full h-11 px-3.5 rounded-xl border border-rose-300 text-sm font-black text-center uppercase text-rose-900 focus:outline-none focus:border-rose-600"
                  />
                </div>
              )}

              <div className="flex items-center justify-center gap-2.5 pt-2">
                {sweetAlert.cancelLabel && (
                  <button
                    type="button"
                    disabled={isProcessingAction}
                    onClick={closeSweetAlert}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    {sweetAlert.cancelLabel}
                  </button>
                )}

                <button
                  type="button"
                  disabled={
                    isProcessingAction ||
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
                  className={`min-h-[42px] px-5 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                    sweetAlert.type === "danger" || sweetAlert.type === "error"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : sweetAlert.type === "warning"
                      ? "bg-amber-600 hover:bg-amber-700"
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
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

