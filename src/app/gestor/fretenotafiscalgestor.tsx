"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Truck,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Printer,
  Copy,
  Check,
  Calculator,
  ShieldCheck,
  QrCode,
  X,
  HelpCircle,
  Loader2,
  MapPin,
} from "lucide-react"
import {
  listAllOrdersFromDb,
  issueOrderNfeByAdmin,
  releaseOrderTrackingCodeByAdmin,
  generateInternalTrackingCode,
  calculateShippingQuotesByCep,
  type EcommerceOrder,
} from "../../services/orderService"

export type FreteNfeSubTab = "integracoes" | "nfe_etiquetas"

interface FreteNotaFiscalGestorProps {
  subTab: FreteNfeSubTab
  onChangeSubTab: (sub: FreteNfeSubTab) => void
}

export default function FreteNotaFiscalGestor({
  subTab,
  onChangeSubTab,
}: FreteNotaFiscalGestorProps) {
  const [orders, setOrders] = useState<EcommerceOrder[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Simulador de Frete no Back Office
  const [simCep, setSimCep] = useState<string>("05409-010")
  const [simOrderValue, setSimOrderValue] = useState<number>(89.9)
  const [freeShippingRuleValue, setFreeShippingRuleValue] =
    useState<number>(100)

  // Modal de Visualização de DANFE + Etiqueta de Envio
  const [danfeModalOrder, setDanfeModalOrder] =
    useState<EcommerceOrder | null>(null)

  // SweetAlert
  const [sweetAlertOpen, setSweetAlertOpen] = useState<boolean>(false)
  const [sweetAlertType, setSweetAlertType] = useState<
    "question" | "success" | "warning"
  >("question")
  const [sweetAlertTitle, setSweetAlertTitle] = useState<string>("")
  const [sweetAlertDesc, setSweetAlertDesc] = useState<string>("")
  const [sweetAlertConfirm, setSweetAlertConfirm] = useState<
    (() => Promise<void>) | null
  >(null)
  const [isProcessing, setIsProcessing] = useState<boolean>(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listAllOrdersFromDb()
      setOrders(list)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const formatBRL = (value: number) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(id)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  // Emitir NF-e para um pedido com confirmação em SweetAlert
  const handleRequestIssueNfe = (order: EcommerceOrder) => {
    setSweetAlertType("question")
    setSweetAlertTitle(`Emitir NF-e na SEFAZ para o pedido #${order.id}?`)
    setSweetAlertDesc(
      `Destinatário: ${order.customerName} (${order.customerCity}/${
        order.customerState
      }) · Valor Total: ${formatBRL(
        order.total
      )}. Será gerada a Nota Fiscal Série 001 e a Chave de Acesso de 44 dígitos.`
    )
    setSweetAlertConfirm(() => async () => {
      setIsProcessing(true)
      try {
        const updated = await issueOrderNfeByAdmin(order.id)
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o))
        )
        setIsProcessing(false)
        setSweetAlertType("success")
        setSweetAlertTitle(`NF-e ${updated.nfeNumber} Autorizada com Sucesso!`)
        setSweetAlertDesc(
          `Chave de Acesso: ${updated.nfeAccessKey}. O DANFE Simplificado e a Etiqueta já estão prontos para impressão.`
        )
        setSweetAlertConfirm(null)
      } catch {
        setIsProcessing(false)
      }
    })
    setSweetAlertOpen(true)
  }

  // Emitir NF-e + Gerar Etiqueta e Código de Rastreio juntos
  const handleIssueNfeAndLabelTogether = (order: EcommerceOrder) => {
    const generatedCode =
      order.trackingCode ||
      generateInternalTrackingCode(order.id, order.carrier)
    setSweetAlertType("question")
    setSweetAlertTitle(
      `Emitir NF-e + Gerar Etiqueta (${generatedCode}) para #${order.id}?`
    )
    setSweetAlertDesc(
      `Esta ação autoriza a NF-e do pedido de ${order.customerName}, libera o código de rastreio ${generatedCode} via ${order.carrier} e atualiza o painel da cliente!`
    )
    setSweetAlertConfirm(() => async () => {
      setIsProcessing(true)
      try {
        await issueOrderNfeByAdmin(order.id)
        await releaseOrderTrackingCodeByAdmin(
          order.id,
          generatedCode,
          order.carrier,
          order.estimatedDelivery,
          true
        )
        const refreshed = await listAllOrdersFromDb()
        setOrders(refreshed)
        setIsProcessing(false)
        setSweetAlertType("success")
        setSweetAlertTitle("NF-e Emitida & Etiqueta Liberada!")
        setSweetAlertDesc(
          `Pedido #${order.id} faturado e despachado com código ${generatedCode}.`
        )
        setSweetAlertConfirm(null)
      } catch {
        setIsProcessing(false)
      }
    })
    setSweetAlertOpen(true)
  }

  const simulatedQuotes = useMemo(() => {
    return calculateShippingQuotesByCep(
      simCep,
      simOrderValue,
      simOrderValue >= freeShippingRuleValue
    )
  }, [simCep, simOrderValue, freeShippingRuleValue])

  const nfeMetrics = useMemo(() => {
    const issued = orders.filter((o) => o.nfeStatus === "emitida")
    const pending = orders.filter((o) => o.nfeStatus !== "emitida")
    const totalInvoicedValue = issued.reduce((s, o) => s + o.total, 0)
    return {
      issuedCount: issued.length,
      pendingCount: pending.length,
      totalInvoicedValue,
    }
  }, [orders])

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-6 border border-pink-100 animate-pulse h-32"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo de Frete & Nota Fiscal */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-pink-600 bg-pink-50 border border-pink-200 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Hub Logístico (Correios / Jadlog / Melhor Envio) & Emissor Fiscal
            NF-e SEFAZ
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900 mt-2">
            {subTab === "integracoes"
              ? "Integrações de Frete, Transportadoras & Emissor Fiscal"
              : "Emissão de Nota Fiscal (NF-e / DANFE) & Etiquetas de Postagem"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500">
            Gerencie conexões com Correios, Jadlog e SEFAZ, simule tarifas por
            CEP e emita NF-e + Etiquetas em 1 clique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchOrders}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sincronizar</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeSubTab(
                subTab === "integracoes" ? "nfe_etiquetas" : "integracoes"
              )
            }
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-pink-600/20 cursor-pointer"
          >
            {subTab === "integracoes" ? (
              <>
                <FileText className="w-4 h-4" />
                <span>
                  Emitir NF-e & Etiquetas ({nfeMetrics.pendingCount} pendentes)
                </span>
              </>
            ) : (
              <span>← Voltar para Integrações & Simulador de Frete</span>
            )}
          </button>
        </div>
      </div>

      {/* VISÃO 1: INTEGRAÇÕES COM EMPRESAS DE FRETE, NOTA FISCAL E SIMULADOR */}
      {subTab === "integracoes" && (
        <div className="space-y-6">
          {/* Cards das Integrações Conectadas */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Card 1: Empresas de Frete */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ativo no Checkout
                </span>
                <Truck className="w-6 h-6 text-pink-600" />
              </div>
              <div>
                <h4 className="text-base font-black text-gray-900">
                  Correios (PAC / SEDEX) & Jadlog
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  Cálculo automático de frete por CEP no carrinho (`/carrinho`)
                  partindo do CD Blumenau/SC (`89031-490`).
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-pink-50/50 border border-pink-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    Contrato Correios / Melhor Envio:
                  </span>
                  <span className="font-black text-emerald-700">
                    Conectado (Tarifa Balcão -18%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    Regra de Frete Grátis:
                  </span>
                  <span className="font-black text-pink-700">
                    Acima de {formatBRL(freeShippingRuleValue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Emissão de Nota Fiscal Eletrônica (NF-e) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Certificado A1 Ativo
                </span>
                <FileText className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h4 className="text-base font-black text-gray-900">
                  Emissor Fiscal NF-e (SEFAZ SC / Bling)
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  Emissão de NF-e Modelo 55, geração de Chave de Acesso (44
                  dígitos) e impressão de DANFE Simplificado.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    NF-e Autorizadas:
                  </span>
                  <span className="font-black text-indigo-700">
                    {nfeMetrics.issuedCount} notas (
                    {formatBRL(nfeMetrics.totalInvoicedValue)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    Aguardando Emissão:
                  </span>
                  <span className="font-black text-amber-700">
                    {nfeMetrics.pendingCount} pedido(s)
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Gateway de Pagamento Transparente Mercado Pago */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-900 text-[11px] font-extrabold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                  Checkout Transparente Ativo
                </span>
                <QrCode className="w-6 h-6 text-sky-600" />
              </div>
              <div>
                <h4 className="text-base font-black text-gray-900">
                  Mercado Pago / Mercado Livre Checkout
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  Pagamento direto na própria plataforma (`/carrinho`): PIX com
                  QR Code instantâneo (5% OFF), Cartão em até 5x s/ juros e
                  Saldo Mercado Pago.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    Aprovação PIX / Cartão:
                  </span>
                  <span className="font-black text-sky-800">
                    Tempo Real (Webhook Automático)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 font-bold">
                    Antifraude & Compra Garantida:
                  </span>
                  <span className="font-black text-emerald-700">Habilitado</span>
                </div>
              </div>
            </div>
          </div>

          {/* Simulador de Cotação de Frete por CEP */}
          <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-pink-600" />
                  Simulador de Tarifas de Frete por CEP (Mesmo Motor do
                  Carrinho)
                </h4>
                <p className="text-xs text-gray-500">
                  Simule quanto sua cliente pagará de frete em cada região do
                  Brasil
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-extrabold text-gray-700 mb-1">
                  CEP de Destino para Simulação
                </label>
                <input
                  type="text"
                  value={simCep}
                  onChange={(e) => setSimCep(e.target.value)}
                  placeholder="Ex.: 05409-010"
                  className="w-full h-11 px-3.5 rounded-xl border border-pink-200 text-sm font-black text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-gray-700 mb-1">
                  Valor do Carrinho (R$)
                </label>
                <input
                  type="number"
                  step="10"
                  value={simOrderValue}
                  onChange={(e) => setSimOrderValue(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-pink-200 text-sm font-black text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-gray-700 mb-1">
                  Meta de Frete Grátis (R$)
                </label>
                <input
                  type="number"
                  step="10"
                  value={freeShippingRuleValue}
                  onChange={(e) =>
                    setFreeShippingRuleValue(Number(e.target.value))
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-pink-200 text-sm font-black text-pink-700"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {simulatedQuotes.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl bg-pink-50/40 border border-pink-200 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-gray-900">
                      {q.serviceName}
                    </span>
                    {q.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold">
                        {q.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">
                    Prazo: <strong>{q.deliveryDays} dias úteis</strong> (até{" "}
                    {q.estimatedDateLabel})
                  </p>
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-lg font-black text-emerald-700">
                      {q.price === 0 ? "GRÁTIS" : formatBRL(q.price)}
                    </span>
                    {q.price < q.originalPrice && (
                      <span className="text-xs line-through text-gray-400">
                        {formatBRL(q.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VISÃO 2: EMISSÃO DE NOTA FISCAL (NF-E) E ETIQUETAS DOS PEDIDOS */}
      {subTab === "nfe_etiquetas" && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-pink-100 bg-pink-50/30 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-extrabold text-gray-900">
                Central de Faturamento Fiscal (NF-e) & Impressão de Etiquetas
              </h4>
              <p className="text-xs text-gray-500">
                Emita a Nota Fiscal Eletrônica, gere a etiqueta de postagem e
                imprima o DANFE Simplificado
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-pink-50/70 border-b border-pink-100 text-[11px] font-extrabold uppercase tracking-wider text-pink-800 whitespace-nowrap">
                  <th className="py-3.5 px-4">Pedido & Cliente</th>
                  <th className="py-3.5 px-3">Valor Total</th>
                  <th className="py-3.5 px-3">Status NF-e (SEFAZ)</th>
                  <th className="py-3.5 px-3">Número / Chave de Acesso NF-e</th>
                  <th className="py-3.5 px-3">Etiqueta & Rastreio</th>
                  <th className="py-3.5 px-4 text-right">
                    Ações Fiscais & Logísticas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100 text-xs sm:text-sm">
                {orders.map((order) => {
                  const isIssued = order.nfeStatus === "emitida"
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-pink-50/40 transition-colors whitespace-nowrap"
                    >
                      <td className="py-4 px-4">
                        <p className="font-black text-gray-900">#{order.id}</p>
                        <p className="text-xs font-bold text-gray-600">
                          {order.customerName} ({order.customerCity}/
                          {order.customerState})
                        </p>
                      </td>

                      <td className="py-4 px-3 font-black text-gray-900 tabular-nums">
                        {formatBRL(order.total)}
                      </td>

                      <td className="py-4 px-3">
                        {isIssued ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            NF-e Autorizada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Pendente de Emissão
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-3">
                        {isIssued && order.nfeAccessKey ? (
                          <div className="space-y-0.5">
                            <p className="font-black text-indigo-800 text-xs">
                              NF-e Nº {order.nfeNumber} · Série{" "}
                              {order.nfeSeries || "001"}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-gray-500 font-mono">
                              <span>
                                {order.nfeAccessKey.slice(0, 16)}...
                                {order.nfeAccessKey.slice(-6)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(order.nfeAccessKey!, order.id)
                                }
                                className="p-1 rounded hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                                title="Copiar Chave de Acesso de 44 dígitos"
                              >
                                {copiedKey === order.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 font-semibold">
                            Aguardando faturamento
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-3">
                        <p className="font-bold text-gray-800 text-xs">
                          {order.carrier}
                        </p>
                        <p className="text-[11px] font-bold text-pink-600">
                          {order.trackingCode || "Etiqueta ainda não gerada"}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {!isIssued && (
                            <button
                              type="button"
                              onClick={() => handleRequestIssueNfe(order)}
                              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Emitir NF-e</span>
                            </button>
                          )}

                          {(!isIssued || !order.trackingCode) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleIssueNfeAndLabelTogether(order)
                              }
                              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Faturar + Liberar Etiqueta</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDanfeModalOrder(order)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Ver DANFE & Etiqueta</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE IMPRESSÃO DE DANFE SIMPLIFICADO + ETIQUETA LOGÍSTICA */}
      <AnimatePresence>
        {danfeModalOrder && (
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="bg-white w-full max-w-2xl rounded-3xl border border-pink-200 shadow-2xl overflow-hidden my-auto"
            >
              <div className="p-5 bg-gray-900 text-white flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest bg-pink-600 px-2.5 py-0.5 rounded-full">
                    DANFE Simplificado + Etiqueta de Postagem
                  </span>
                  <h3 className="text-lg font-black mt-1">
                    Pedido #{danfeModalOrder.id} · {danfeModalOrder.carrier}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDanfeModalOrder(null)}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-xs">
                {/* Bloco Fiscal DANFE */}
                <div className="p-4 rounded-2xl border-2 border-dashed border-gray-300 space-y-2">
                  <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                    <div>
                      <p className="font-black text-sm text-gray-900">
                        DONDOQUINHA ACESSÓRIOS INFANTIS LTDA
                      </p>
                      <p className="text-gray-500">
                        CNPJ: 14.892.301/0001-55 · Blumenau/SC
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-sm text-indigo-700">
                        DANFE SIMPLIFICADO — NF-e Nº{" "}
                        {danfeModalOrder.nfeNumber || "000.848"}
                      </p>
                      <p className="text-gray-500">Série 001 · Saída</p>
                    </div>
                  </div>
                  <p className="font-mono text-[11px] bg-gray-100 p-2 rounded-lg text-center tracking-wider font-bold text-gray-800">
                    CHAVE DE ACESSO:{" "}
                    {danfeModalOrder.nfeAccessKey ||
                      "4226 1114 8923 0100 0155 5500 1000 0008 4819 2837 4651"}
                  </p>
                </div>

                {/* Bloco Destinatário / Etiqueta */}
                <div className="p-4 rounded-2xl bg-pink-50/40 border border-pink-200 space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-pink-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    Destinatário (Etiqueta de Envio {danfeModalOrder.carrier})
                  </span>
                  <p className="text-base font-black text-gray-900">
                    {danfeModalOrder.customerName}
                  </p>
                  <p className="text-gray-700 font-semibold">
                    {danfeModalOrder.customerAddress}
                  </p>
                  <p className="text-gray-900 font-black">
                    CEP: {danfeModalOrder.customerZipCode} —{" "}
                    {danfeModalOrder.customerCity}/
                    {danfeModalOrder.customerState}
                  </p>
                  <div className="pt-2 flex items-center justify-between border-t border-pink-200">
                    <span className="font-bold text-gray-600">
                      Código de Rastreamento:
                    </span>
                    <span className="font-black text-sm text-pink-700">
                      {danfeModalOrder.trackingCode || "AGUARDANDO LIBERAÇÃO"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir DANFE + Etiqueta</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SWEETALERT */}
      <AnimatePresence>
        {sweetAlertOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 10 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-pink-100 text-center space-y-4"
            >
              <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center">
                {sweetAlertType === "success" ? (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center">
                    <HelpCircle className="w-9 h-9" />
                  </div>
                )}
              </div>
              <h4 className="text-lg font-black text-gray-900">
                {sweetAlertTitle}
              </h4>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {sweetAlertDesc}
              </p>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                {sweetAlertConfirm && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setSweetAlertOpen(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-gray-200 text-xs font-extrabold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={async () => {
                    if (sweetAlertConfirm) {
                      await sweetAlertConfirm()
                    } else {
                      setSweetAlertOpen(false)
                    }
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {sweetAlertConfirm ? "Confirmar Emissão" : "Excelente"}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
