"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  ShieldCheck,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  Heart,
  CheckCircle2,
  Copy,
  Check,
  Printer,
  ChevronDown,
  ChevronUp,
  Search,
  FileText,
  Truck,
  QrCode,
  ArrowRight,
  User,
} from "lucide-react"
import {
  subscribeToAuthState,
  getCustomerProfile,
  DEFAULT_CUSTOMER_PROFILE,
  type CustomerProfileData,
} from "../../../services/clienteService"
import {
  listAllOrdersFromDb,
  getCachedOrders,
  ORDERS_UPDATED_EVENT,
  type EcommerceOrder,
} from "../../../services/orderService"
import { submitCustomerSupportTicket } from "../../../services/contactService"

type ActiveTab = "troca" | "suporte"
type SupportCategory = "mensagem" | "reclamacao" | "comentario"
type ResolutionPreference = "troca" | "reembolso"

interface OrderItemOption {
  id: number
  name: string
  color: string
  price: number
  quantity: number
  image: string
}

interface OrderOption {
  id: string
  date: string
  statusLabel: string
  total: number
  items: OrderItemOption[]
}

interface GeneratedExchangeLabel {
  protocol: string
  postingCode: string
  expiresAt: string
  orderId: string
  selectedItems: OrderItemOption[]
  reason: string
  details: string
  resolution: ResolutionPreference
  createdAt: string
}

interface SupportTicket {
  protocol: string
  category: SupportCategory
  orderId: string
  subject: string
  message: string
  createdAt: string
}

const PROBLEM_REASONS = [
  "Tamanho ou ajuste diferente do esperado",
  "Quero trocar por outra cor ou modelo",
  "Peça chegou com detalhe ou avaria no transporte",
  "Arrependimento da compra (Devolução em até 30 dias)",
]

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1]

function mapEcommerceToOrderOption(order: EcommerceOrder): OrderOption {
  return {
    id: order.id,
    date: order.createdAt,
    statusLabel: order.statusLabel,
    total: order.total,
    items: order.items.map((it, idx) => ({
      id: it.productId || idx + 1,
      name: it.name,
      color: it.color,
      price: it.price,
      quantity: it.quantity,
      image: it.image,
    })),
  }
}

export default function CustomerSupportAndExchangePage() {
  const prefersReducedMotion = useReducedMotion()

  const [activeTab, setActiveTab] = useState<ActiveTab>("troca")
  const [isConditionsExpanded, setIsConditionsExpanded] = useState(false)
  const [profile, setProfile] = useState<CustomerProfileData>(DEFAULT_CUSTOMER_PROFILE)
  const [customerOrders, setCustomerOrders] = useState<OrderOption[]>([])

  // Estados do Fluxo de Troca / Devolução
  const [selectedOrderId, setSelectedOrderId] = useState<string>("")
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([])
  const [problemReason, setProblemReason] = useState<string>(PROBLEM_REASONS[0])
  const [problemDetails, setProblemDetails] = useState<string>("")
  const [resolutionPreference, setResolutionPreference] =
    useState<ResolutionPreference>("troca")
  const [acceptedConditions, setAcceptedConditions] = useState<boolean>(true)
  const [exchangeError, setExchangeError] = useState<string>("")
  const [generatedLabel, setGeneratedLabel] = useState<GeneratedExchangeLabel | null>(null)
  const [copiedCode, setCopiedCode] = useState<boolean>(false)

  // Estados do Fluxo de Suporte (Mensagem / Reclamação / Comentário)
  const [supportCategory, setSupportCategory] = useState<SupportCategory>("mensagem")
  const [supportOrderId, setSupportOrderId] = useState<string>("GERAL")
  const [supportSubject, setSupportSubject] = useState<string>("")
  const [supportMessage, setSupportMessage] = useState<string>("")
  const [supportError, setSupportError] = useState<string>("")
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(null)

  useEffect(() => {
    let active = true
    listAllOrdersFromDb().then((dbOrders) => {
      if (!active) return
      const mapped = dbOrders.map(mapEcommerceToOrderOption)
      setCustomerOrders(mapped)
      if (mapped[0]) {
        setSelectedOrderId(mapped[0].id)
        setSelectedItemIds(mapped[0].items[0] ? [mapped[0].items[0].id] : [])
        setSupportOrderId(mapped[0].id)
      }
    })
    const handleOrdersUpdated = () => {
      const mapped = getCachedOrders().map(mapEcommerceToOrderOption)
      setCustomerOrders(mapped)
      if (mapped[0]) {
        setSelectedOrderId((prev) => prev || mapped[0].id)
      }
    }
    window.addEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
    return () => {
      active = false
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleOrdersUpdated)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      const data = await getCustomerProfile(user?.uid, user?.email)
      setProfile(data)
    })
    return () => unsubscribe()
  }, [])

  const currentOrder =
    customerOrders.find((o) => o.id === selectedOrderId) || customerOrders[0] || null

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId)
    const found = customerOrders.find((o) => o.id === orderId)
    setSelectedItemIds(found && found.items.length > 0 ? [found.items[0].id] : [])
    setGeneratedLabel(null)
    setExchangeError("")
  }

  const toggleItemSelection = (itemId: number) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    )
    setExchangeError("")
  }

  const handleGenerateLabel = (e: React.FormEvent) => {
    e.preventDefault()
    setExchangeError("")

    if (!currentOrder) {
      setExchangeError("Você ainda não possui pedidos realizados para solicitar troca.")
      return
    }
    if (selectedItemIds.length === 0) {
      setExchangeError("Selecione pelo menos 1 item do pedido para gerar a etiqueta de troca.")
      return
    }
    if (!problemDetails.trim() || problemDetails.trim().length < 8) {
      setExchangeError("Relate brevemente o motivo ou problema da peça (mínimo 8 caracteres).")
      return
    }
    if (!acceptedConditions) {
      setExchangeError(
        "Confirme que está ciente das condições de recebimento e verificação de integridade."
      )
      return
    }

    const chosenItems = currentOrder.items.filter((i) => selectedItemIds.includes(i.id))
    const randomDigits = Math.floor(1000 + Math.random() * 9000)

    setGeneratedLabel({
      protocol: `TRC-2026-${randomDigits}`,
      postingCode: `REV-${randomDigits}-892BR`,
      expiresAt: "Validade: 10 dias corridos em qualquer agência dos Correios",
      orderId: currentOrder.id,
      selectedItems: chosenItems,
      reason: problemReason,
      details: problemDetails.trim(),
      resolution: resolutionPreference,
      createdAt: "Gerada agora · Logística Reversa Gratuita",
    })
  }

  const handleCopyPostingCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code)
    }
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2500)
  }

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSupportError("")

    if (!supportSubject.trim()) {
      setSupportError("Informe o assunto do seu atendimento.")
      return
    }
    if (!supportMessage.trim() || supportMessage.trim().length < 10) {
      setSupportError("Escreva sua mensagem, reclamação ou comentário com mais detalhes.")
      return
    }

    const ticketId = await submitCustomerSupportTicket({
      name: profile.fullName,
      email: profile.email,
      phone: profile.phoneNumber,
      subject: `[${supportCategory.toUpperCase()}] ${supportSubject.trim()}`,
      orderCode: supportOrderId,
      rating: 5,
      message: supportMessage.trim(),
    })

    setSubmittedTicket({
      protocol: ticketId,
      category: supportCategory,
      orderId: supportOrderId,
      subject: supportSubject.trim(),
      message: supportMessage.trim(),
      createdAt: "Retorno em até 2h úteis via WhatsApp ou E-mail",
    })
    setSupportSubject("")
    setSupportMessage("")
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-24 sm:pt-32 pb-24 sm:pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
        {/* 1. BANNER EDITORIAL + CARD DE CONDIÇÕES DE VISTORIA E INTEGRIDADE (Mobile-First) */}
        <section className="relative rounded-3xl bg-pink-600 text-white p-5 sm:p-8 shadow-xl overflow-hidden border border-pink-500">
          <Image
            src="/imagens/cs_2.png"
            alt=""
            fill
            className="object-cover opacity-15 pointer-events-none select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pink-600/95 via-pink-600/90 to-pink-800/95 pointer-events-none" />

          <div className="relative z-10 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-xs font-bold text-pink-50">
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Garantia Dondoquinha de 30 Dias</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-[-0.03em] leading-tight">
                  Central de Suporte, Trocas & Devoluções
                </h1>
                <p className="text-xs sm:text-sm text-pink-100 leading-relaxed">
                  Envie uma mensagem para nossa equipe ou gere sua etiqueta de troca e código
                  de postagem gratuita em poucos toques.
                </p>
              </div>

              {/* Botão Mobile-First para Expandir/Resumir as Condições */}
              <button
                type="button"
                onClick={() => setIsConditionsExpanded(!isConditionsExpanded)}
                className="min-h-[44px] self-start md:self-center px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-2 transition-colors shrink-0"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>
                  {isConditionsExpanded ? "Resumir Condições" : "Ver Condições de Troca"}
                </span>
                {isConditionsExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* BLOCO DE ÍCONE E TEXTO SOBRE CONDIÇÕES (Vistoria de Integridade antes da Troca/Reembolso) */}
            <AnimatePresence initial={false}>
              {isConditionsExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-2xl bg-white/10 border border-white/25 p-4 sm:p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 rounded-2xl bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                        <Search className="w-5 h-5" />
                      </span>
                      <div className="space-y-1">
                        <h2 className="text-sm sm:text-base font-extrabold text-white">
                          Condições de Troca e Reembolso — Como Funciona a Avaliação
                        </h2>
                        <p className="text-xs sm:text-sm text-pink-50 leading-relaxed">
                          Para garantir a qualidade artesanal da Dondoquinha, todo processo de
                          devolução passa pela nossa{" "}
                          <strong className="text-white underline underline-offset-2">
                            Conferência de Integridade
                          </strong>
                          : assim que os itens são recebidos em nosso ateliê, verificamos a
                          integridade das peças e confirmamos se não há danos por mau uso. Após
                          essa validação, a{" "}
                          <strong className="text-emerald-200">
                            troca ou o reembolso integral
                          </strong>{" "}
                          é liberado imediatamente.
                        </p>
                      </div>
                    </div>

                    {/* 3 Etapas das Condições */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/15 text-xs">
                      <div className="rounded-xl bg-white/10 p-3 flex items-start gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-white text-pink-600 font-black flex items-center justify-center shrink-0">
                          1
                        </span>
                        <div>
                          <p className="font-bold text-white">Postagem Gratuita</p>
                          <p className="text-pink-100/90 mt-0.5">
                            Gere a etiqueta e o código reverso aqui na plataforma e poste sem
                            custo nos Correios.
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white/10 p-3 flex items-start gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-amber-300 text-pink-950 font-black flex items-center justify-center shrink-0">
                          2
                        </span>
                        <div>
                          <p className="font-bold text-white">
                            Recebimento & Verificação de Integridade
                          </p>
                          <p className="text-pink-100/90 mt-0.5">
                            Recebemos os itens e avaliamos a integridade das peças e ausência de
                            danos em até 2 dias úteis.
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white/10 p-3 flex items-start gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-emerald-400 text-emerald-950 font-black flex items-center justify-center shrink-0">
                          3
                        </span>
                        <div>
                          <p className="font-bold text-white">Troca ou Reembolso Liberado</p>
                          <p className="text-pink-100/90 mt-0.5">
                            Aprovada a integridade, enviamos o novo produto ou fazemos o
                            reembolso na mesma forma de pagamento.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 2. SELETOR DE MODO PRINCIPAL (TROCA E DEVOLUÇÃO vs SUPORTE E MENSAGEM) */}
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          <div className="border-b border-pink-100 bg-pink-50/40 p-4 sm:px-8 sm:py-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("troca")}
                className={`min-h-[60px] flex items-center gap-3.5 px-4 sm:px-5 py-3.5 rounded-2xl border-2 text-left transition-all ${
                  activeTab === "troca"
                    ? "bg-white border-pink-500 text-pink-900 shadow-sm"
                    : "bg-white/80 border-pink-100 text-gray-600 hover:border-pink-300"
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                    activeTab === "troca"
                      ? "bg-pink-500 text-white shadow-xs"
                      : "bg-pink-100 text-pink-600"
                  }`}
                >
                  <RefreshCw className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-extrabold truncate">
                    Solicitar Troca ou Devolução
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    Escolher pedido, itens, relatar problema e gerar etiqueta
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("suporte")}
                className={`min-h-[60px] flex items-center gap-3.5 px-4 sm:px-5 py-3.5 rounded-2xl border-2 text-left transition-all ${
                  activeTab === "suporte"
                    ? "bg-white border-pink-500 text-pink-900 shadow-sm"
                    : "bg-white/80 border-pink-100 text-gray-600 hover:border-pink-300"
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                    activeTab === "suporte"
                      ? "bg-pink-500 text-white shadow-xs"
                      : "bg-pink-100 text-pink-600"
                  }`}
                >
                  <MessageSquare className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-extrabold truncate">
                    Suporte: Mensagem, Reclamação ou Comentário
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    Falar com nossa equipe, tirar dúvidas ou avaliar atendimento
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* CONTEÚDO DA ABA ATIVA */}
          <AnimatePresence mode="wait" initial={false}>
            {activeTab === "troca" ? (
              <motion.div
                key="aba-troca"
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.99 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="p-5 sm:p-8 lg:p-10 space-y-8"
              >
                {/* SE JÁ GEROU A ETIQUETA E CÓDIGO DE POSTAGEM, EXIBE EM DESTAQUE */}
                {generatedLabel && (
                  <div className="rounded-3xl bg-emerald-50/90 border-2 border-emerald-300 p-5 sm:p-7 space-y-6 shadow-md">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-200 pb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                          <CheckCircle2 className="w-6 h-6" />
                        </span>
                        <div>
                          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                            Solicitação Registrada · Protocolo #{generatedLabel.protocol}
                          </span>
                          <h3 className="text-lg sm:text-xl font-black text-emerald-950">
                            Etiqueta de Troca e Código de Postagem Gerados!
                          </h3>
                          <p className="text-xs text-emerald-800">{generatedLabel.createdAt}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="min-h-[44px] px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Imprimir / Salvar Etiqueta PDF</span>
                      </button>
                    </div>

                    {/* Grid: Código de Postagem + Etiqueta Oficial de Devolução */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Código de Autorização de Postagem */}
                      <div className="lg:col-span-5 rounded-2xl bg-white border border-emerald-200 p-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-600 bg-pink-50 px-2.5 py-1 rounded-full">
                            <Truck className="w-3.5 h-3.5" />
                            Correios Logística Reversa
                          </span>
                          <h4 className="text-sm font-extrabold text-gray-900">
                            Código de Postagem para Devolução
                          </h4>
                          <p className="text-xs text-gray-500 leading-relaxed">
                            Apresente este código no balcão de qualquer agência dos Correios
                            junto com a embalagem lacrada:
                          </p>
                        </div>

                        <div className="rounded-2xl bg-pink-50/70 border-2 border-dashed border-pink-300 p-4 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-bold uppercase text-pink-600">
                              Autorização de Postagem
                            </p>
                            <p className="text-lg sm:text-xl font-black tabular-nums text-pink-800 tracking-wide">
                              {generatedLabel.postingCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPostingCode(generatedLabel.postingCode)
                            }
                            className="min-h-[42px] px-3.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            {copiedCode ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Copiado!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="text-[11px] font-semibold text-gray-500">
                          ⏳ {generatedLabel.expiresAt}
                        </p>
                      </div>

                      {/* Etiqueta Visual Pronta para Impressão */}
                      <div className="lg:col-span-7 rounded-2xl bg-white border-2 border-gray-900 p-5 space-y-4 text-gray-900">
                        <div className="flex items-center justify-between border-b-2 border-gray-900 pb-3">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                              ETIQUETA DE TROCA / DEVOLUÇÃO REVERSA
                            </p>
                            <p className="text-sm font-black">
                              PEDIDO #{generatedLabel.orderId} · PROTOCOLO{" "}
                              {generatedLabel.protocol}
                            </p>
                          </div>
                          <QrCode className="w-10 h-10 text-gray-900 shrink-0" />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="text-[10px] font-bold uppercase text-gray-400">
                              REMETENTE (CLIENTE)
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5">
                              {profile.fullName}
                            </p>
                            <p className="text-gray-600">
                              {profile.address}, {profile.number} · {profile.city}/
                              {profile.state}
                            </p>
                            <p className="font-bold tabular-nums text-gray-800">
                              CEP: {profile.zipCode}
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-pink-50/50 border border-pink-200">
                            <p className="text-[10px] font-bold uppercase text-pink-600">
                              DESTINATÁRIO (CENTRO DE VISTORIA)
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5">
                              Ateliê Dondoquinha — Setor de Qualidade
                            </p>
                            <p className="text-gray-600">
                              Rua das Flores, 123 · São Paulo/SP
                            </p>
                            <p className="font-bold tabular-nums text-pink-700">
                              CEP: 01310-200
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span>
                            <strong>Itens ({generatedLabel.selectedItems.length}):</strong>{" "}
                            {generatedLabel.selectedItems.map((i) => i.name).join(", ")}
                          </span>
                          <span className="font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-gray-900 text-white text-[10px]">
                            Modalidade:{" "}
                            {generatedLabel.resolution === "troca"
                              ? "Troca por Nova Peça"
                              : "Reembolso após Vistoria"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Aviso de Conferência de Integridade na Etiqueta */}
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-950">
                      <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        <strong>Próximo passo importante:</strong> Assim que o pacote for
                        recebido em nosso ateliê, nossa equipe fará a{" "}
                        <strong>verificação de integridade e ausência de danos</strong> nos
                        itens devolvidos. Confirmada a integridade, sua{" "}
                        {generatedLabel.resolution === "troca"
                          ? "nova peça será despachada imediatamente"
                          : "solicitação de reembolso integral será processada na hora"}
                        .
                      </p>
                    </div>
                  </div>
                )}

                {/* FORMULÁRIO PASSO A PASSO DE TROCA / DEVOLUÇÃO */}
                <form onSubmit={handleGenerateLabel} className="space-y-8">
                  {exchangeError && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-xs sm:text-sm font-bold text-red-700"
                    >
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                      <span>{exchangeError}</span>
                    </div>
                  )}

                  {/* PASSO 1: ESCOLHA O PEDIDO */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-pink-500 text-white text-xs font-black inline-flex items-center justify-center">
                          1
                        </span>
                        <span>Escolha o Pedido</span>
                      </h3>
                      <Link
                        href="/clientes/pedidos"
                        className="text-xs font-bold text-pink-600 hover:underline"
                      >
                        Ver detalhes dos pedidos →
                      </Link>
                    </div>

                    {customerOrders.length === 0 ? (
                      <div className="rounded-2xl bg-pink-50/40 border border-pink-100 p-6 text-center space-y-2">
                        <p className="text-sm font-extrabold text-gray-900">
                          Nenhum pedido encontrado para troca ou devolução
                        </p>
                        <p className="text-xs text-gray-500">
                          Assim que você realizar um pedido na loja, ele ficará disponível aqui para logística reversa.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {customerOrders.map((order) => {
                          const isSelected = order.id === selectedOrderId
                          return (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => handleSelectOrder(order.id)}
                              className={`min-h-[88px] rounded-2xl p-4 text-left border-2 transition-all flex flex-col justify-between ${
                                isSelected
                                  ? "bg-pink-50/70 border-pink-500 shadow-xs"
                                  : "bg-white border-gray-200 hover:border-pink-300"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold tabular-nums text-pink-600">
                                  #{order.id}
                                </span>
                                <span className="text-[11px] font-semibold text-gray-500">
                                  {order.date}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-gray-900 truncate my-1.5">
                                {order.items.map((i) => i.name).join(" + ")}
                              </p>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-emerald-700 font-bold">
                                  ✓ Elegível para troca
                                </span>
                                <span className="font-extrabold text-gray-900 tabular-nums">
                                  R$ {order.total.toFixed(2).replace(".", ",")}
                                </span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* PASSO 2: ESCOLHA OS ITENS DO PEDIDO */}
                  {currentOrder && (
                  <div className="space-y-3.5">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-pink-500 text-white text-xs font-black inline-flex items-center justify-center">
                        2
                      </span>
                      <span>
                        Escolha os Itens do Pedido{" "}
                        <span className="text-pink-600">#{currentOrder.id}</span>
                      </span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {currentOrder.items.map((item) => {
                        const isChecked = selectedItemIds.includes(item.id)
                        return (
                          <label
                            key={item.id}
                            onClick={() => toggleItemSelection(item.id)}
                            className={`min-h-[76px] rounded-2xl p-4 border-2 cursor-pointer flex items-center justify-between gap-3 transition-all ${
                              isChecked
                                ? "bg-emerald-50/50 border-emerald-400 shadow-2xs"
                                : "bg-white border-gray-200 hover:border-pink-300"
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="w-5 h-5 rounded accent-pink-500 shrink-0"
                              />
                              <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-pink-50 border border-pink-100 shrink-0">
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-extrabold text-gray-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  Cor: {item.color} · Qtd: {item.quantity} un.
                                </p>
                              </div>
                            </div>
                            <span className="text-xs sm:text-sm font-black text-pink-600 tabular-nums shrink-0">
                              R$ {(item.price * item.quantity).toFixed(2).replace(".", ",")}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                  )}

                  {/* PASSO 3: RELATE OS PROBLEMAS & ESCOLHA ENTRE TROCA OU REEMBOLSO */}
                  <div className="space-y-5">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-pink-500 text-white text-xs font-black inline-flex items-center justify-center">
                        3
                      </span>
                      <span>Relate o Problema e Escolha a Solução</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="problem-reason"
                          className="block text-xs sm:text-sm font-bold text-gray-800 mb-2"
                        >
                          Motivo principal da solicitação <span className="text-pink-600">*</span>
                        </label>
                        <select
                          id="problem-reason"
                          value={problemReason}
                          onChange={(e) => setProblemReason(e.target.value)}
                          className="w-full h-14 px-4 text-sm font-semibold text-gray-900 bg-gray-50/70 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-pink-500 focus:outline-none"
                        >
                          {PROBLEM_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-gray-800 mb-2">
                          O que você prefere após a verificação do item?{" "}
                          <span className="text-pink-600">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setResolutionPreference("troca")}
                            className={`h-14 px-3 rounded-2xl border-2 text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                              resolutionPreference === "troca"
                                ? "bg-pink-50 border-pink-500 text-pink-800"
                                : "bg-white border-gray-200 text-gray-600 hover:border-pink-200"
                            }`}
                          >
                            <RefreshCw className="w-4 h-4 shrink-0" />
                            <span>Trocar Produto</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setResolutionPreference("reembolso")}
                            className={`h-14 px-3 rounded-2xl border-2 text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                              resolutionPreference === "reembolso"
                                ? "bg-pink-50 border-pink-500 text-pink-800"
                                : "bg-white border-gray-200 text-gray-600 hover:border-pink-200"
                            }`}
                          >
                            <ShieldCheck className="w-4 h-4 shrink-0" />
                            <span>Reembolso Integral</span>
                          </button>
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label
                          htmlFor="problem-details"
                          className="block text-xs sm:text-sm font-bold text-gray-800 mb-2"
                        >
                          Descreva os detalhes do problema ou qual peça deseja receber na
                          troca <span className="text-pink-600">*</span>
                        </label>
                        <textarea
                          id="problem-details"
                          rows={3}
                          value={problemDetails}
                          onChange={(e) => setProblemDetails(e.target.value)}
                          placeholder="Ex.: A tiara ficou um pouco justa e gostaria de trocar pelo tamanho maior na cor rosa bebê..."
                          className="w-full p-4 text-sm font-medium text-gray-900 bg-gray-50/70 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-pink-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Termo de Ciência da Verificação de Integridade */}
                    <label className="min-h-[56px] rounded-2xl bg-pink-50/50 border-2 border-pink-200/80 p-4 flex items-start gap-3.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedConditions}
                        onChange={(e) => setAcceptedConditions(e.target.checked)}
                        className="w-5 h-5 rounded accent-pink-500 mt-0.5 shrink-0"
                      />
                      <span className="text-xs sm:text-sm text-gray-800 leading-relaxed">
                        <strong>Condições de Troca e Reembolso:</strong> Estou ciente de que,
                        após a postagem, os itens serão recebidos pela Dondoquinha para{" "}
                        <strong className="text-pink-700">
                          verificação de integridade e ausência de danos
                        </strong>
                        , e logo após a aprovação será realizada a troca ou o reembolso.
                      </span>
                    </label>
                  </div>

                  {/* Botão Gerar Etiqueta e Código de Postagem */}
                  <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <span className="text-xs text-gray-500 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-pink-500 shrink-0" />
                      Geração instantânea de etiqueta + código reverso gratuito dos Correios
                    </span>

                    <button
                      type="submit"
                      className="min-h-[54px] px-8 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-md shadow-pink-500/20 transition-all"
                    >
                      <QrCode className="w-5 h-5" />
                      <span>Gerar Etiqueta de Troca e Código de Postagem</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              /* ABA 2: SUPORTE (MENSAGEM, RECLAMAÇÃO OU COMENTÁRIO) */
              <motion.div
                key="aba-suporte"
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.99 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="p-5 sm:p-8 lg:p-10 space-y-7"
              >
                {submittedTicket && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-3.5 text-emerald-900">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                        Protocolo #{submittedTicket.protocol}
                      </p>
                      <h4 className="text-base font-extrabold">
                        Sua manifestação foi enviada com sucesso!
                      </h4>
                      <p className="text-xs text-emerald-800">
                        Assunto: <strong>{submittedTicket.subject}</strong> ·{" "}
                        {submittedTicket.createdAt}
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSupportSubmit} className="space-y-6">
                  {supportError && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-xs sm:text-sm font-bold text-red-700"
                    >
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                      <span>{supportError}</span>
                    </div>
                  )}

                  {/* Escolha do Tipo: Mensagem, Reclamação ou Comentário */}
                  <div className="space-y-2.5">
                    <label className="block text-sm font-extrabold text-gray-900">
                      1. Qual o tipo do seu contato? <span className="text-pink-600">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setSupportCategory("mensagem")}
                        className={`min-h-[58px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                          supportCategory === "mensagem"
                            ? "bg-pink-50 border-pink-500 text-pink-900 shadow-2xs"
                            : "bg-white border-gray-200 text-gray-700 hover:border-pink-200"
                        }`}
                      >
                        <MessageSquare className="w-5 h-5 text-pink-600 shrink-0" />
                        <div>
                          <p className="text-xs sm:text-sm font-extrabold">
                            Mensagem / Dúvida
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Dúvidas sobre pedidos ou peças
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSupportCategory("reclamacao")}
                        className={`min-h-[58px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                          supportCategory === "reclamacao"
                            ? "bg-amber-50 border-amber-500 text-amber-950 shadow-2xs"
                            : "bg-white border-gray-200 text-gray-700 hover:border-amber-300"
                        }`}
                      >
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <p className="text-xs sm:text-sm font-extrabold">Reclamação</p>
                          <p className="text-[11px] text-gray-500">
                            Relatar atraso ou insatisfação
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSupportCategory("comentario")}
                        className={`min-h-[58px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                          supportCategory === "comentario"
                            ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-2xs"
                            : "bg-white border-gray-200 text-gray-700 hover:border-emerald-300"
                        }`}
                      >
                        <Heart className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-xs sm:text-sm font-extrabold">
                            Comentário / Elogio
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Sugestões e experiência
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="support-order"
                        className="block text-xs sm:text-sm font-bold text-gray-800 mb-2"
                      >
                        Pedido relacionado (opcional)
                      </label>
                      <select
                        id="support-order"
                        value={supportOrderId}
                        onChange={(e) => setSupportOrderId(e.target.value)}
                        className="w-full h-14 px-4 text-sm font-semibold text-gray-900 bg-gray-50/70 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-pink-500 focus:outline-none"
                      >
                        <option value="GERAL">Assunto geral (Sem pedido específico)</option>
                        {customerOrders.map((order) => (
                          <option key={order.id} value={order.id}>
                            Pedido #{order.id} ({order.items.map((i) => i.name).join(" + ")})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="support-subject"
                        className="block text-xs sm:text-sm font-bold text-gray-800 mb-2"
                      >
                        Assunto <span className="text-pink-600">*</span>
                      </label>
                      <input
                        id="support-subject"
                        type="text"
                        value={supportSubject}
                        onChange={(e) => setSupportSubject(e.target.value)}
                        placeholder="Ex.: Dúvida sobre prazo de entrega ou embalagem"
                        className="w-full h-14 px-4 text-sm font-medium text-gray-900 bg-gray-50/70 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-pink-500 focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label
                        htmlFor="support-message"
                        className="block text-xs sm:text-sm font-bold text-gray-800 mb-2"
                      >
                        Sua mensagem, reclamação ou comentário{" "}
                        <span className="text-pink-600">*</span>
                      </label>
                      <textarea
                        id="support-message"
                        rows={4}
                        value={supportMessage}
                        onChange={(e) => setSupportMessage(e.target.value)}
                        placeholder="Escreva aqui todos os detalhes para nossa equipe responder rapidinho..."
                        className="w-full p-4 text-sm font-medium text-gray-900 bg-gray-50/70 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-pink-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <User className="w-4 h-4 text-pink-500 shrink-0" />
                      <span>
                        Responderemos para <strong>{profile.email}</strong> e WhatsApp{" "}
                        <strong>{profile.phoneNumber}</strong>
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="min-h-[52px] px-8 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md shadow-pink-500/20 transition-all"
                    >
                      <span>Enviar Atendimento</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
