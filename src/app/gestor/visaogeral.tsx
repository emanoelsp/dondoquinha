"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import Image from "next/image"
import {
  DollarSign,
  ShoppingBag,
  Box,
  Users,
  Tag,
  Truck,
  FileText,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  TrendingUp,
} from "lucide-react"
import {
  listAllOrdersFromDb,
  isOrderStale,
  getOrderDaysWithoutUpdate,
  ORDER_STAGE_META,
  type EcommerceOrder,
} from "../../services/orderService"
import {
  listAllProductsFromDb,
  getUnitNetProfit,
  type CatalogProduct,
} from "../../services/productService"
import {
  listAllCustomersFromDb,
  type CustomerProfileData,
} from "../../services/clienteService"
import {
  listAllCouponsFromDb,
  type DiscountCoupon,
} from "../../services/couponService"

interface VisaoGeralProps {
  onNavigateModule?: (tab: string, subTab?: string) => void
}

function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

export default function VisaoGeral({ onNavigateModule }: VisaoGeralProps) {
  const [orders, setOrders] = useState<EcommerceOrder[]>([])
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [customers, setCustomers] = useState<CustomerProfileData[]>([])
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  const loadCommandCenter = useCallback(async () => {
    setLoading(true)
    try {
      const [ordList, prodList, custList, coupList] = await Promise.all([
        listAllOrdersFromDb(),
        listAllProductsFromDb(),
        listAllCustomersFromDb(),
        listAllCouponsFromDb(),
      ])
      setOrders(ordList)
      setProducts(prodList)
      setCustomers(custList)
      setCoupons(coupList)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCommandCenter()
  }, [loadCommandCenter])

  const summary = useMemo(() => {
    // Receita consolidada (Catálogo histórico + Pedidos ativos)
    const catalogRealizedRevenue = products.reduce(
      (s, p) => s + p.soldCount * p.price,
      0
    )
    const catalogRealizedNetProfit = products.reduce(
      (s, p) => s + p.soldCount * getUnitNetProfit(p),
      0
    )
    const ordersRevenue = orders.reduce((s, o) => s + o.total, 0)
    const averageTicket =
      orders.length > 0 ? ordersRevenue / orders.length : 0

    // Filas operacionais de Pedidos
    const novosCount = orders.filter((o) => o.status === "novo").length
    const preparandoCount = orders.filter(
      (o) => o.status === "preparando"
    ).length
    const emTransitoCount = orders.filter(
      (o) => o.status === "em_transito"
    ).length
    const entreguesCount = orders.filter((o) => o.status === "entregue").length
    const staleOrders = orders.filter((o) => isOrderStale(o, 2))
    const pendingNfeCount = orders.filter(
      (o) => o.nfeStatus !== "emitida"
    ).length
    const pendingTrackingCount = orders.filter(
      (o) => o.status !== "entregue" && !o.trackingCode.trim()
    ).length

    // Saúde do Estoque e Destaques Home
    const lowStockProducts = products.filter((p) => p.stock <= p.minStock)
    const featuredProductsCount = products.filter((p) => p.featured).length
    const stockPotentialRevenue = products.reduce(
      (s, p) => s + p.stock * p.price,
      0
    )
    const totalStockUnits = products.reduce((s, p) => s + p.stock, 0)

    // Clientes e Cupons
    const activeCustomers = customers.filter(
      (c) => c.status !== "inativo"
    ).length
    const activeCoupons = coupons.filter((c) => c.status === "ativo").length
    const totalCouponUses = coupons.reduce((s, c) => s + c.usedCount, 0)

    const topProducts = [...products]
      .sort((a, b) => b.soldCount * b.price - a.soldCount * a.price)
      .slice(0, 4)

    return {
      catalogRealizedRevenue,
      catalogRealizedNetProfit,
      ordersRevenue,
      averageTicket,
      novosCount,
      preparandoCount,
      emTransitoCount,
      entreguesCount,
      staleOrders,
      pendingNfeCount,
      pendingTrackingCount,
      lowStockProducts,
      featuredProductsCount,
      stockPotentialRevenue,
      totalStockUnits,
      activeCustomers,
      activeCoupons,
      totalCouponUses,
      topProducts,
    }
  }, [orders, products, customers, coupons])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white rounded-3xl p-6 border border-pink-100 animate-pulse h-32"
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Banner Executivo */}
      <div className="bg-gradient-to-r from-[#280819] via-pink-700 to-pink-600 text-white p-6 sm:p-7 rounded-3xl shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black">
            Visão Geral
          </h2>
          <p className="text-xs sm:text-sm text-pink-100">
            Resumo de pedidos, faturamento, estoque e clientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadCommandCenter}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-extrabold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule?.("Pedidos", "lista")}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-white text-pink-700 hover:bg-pink-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Ver Pedidos ({orders.length})</span>
          </button>
        </div>
      </div>

      {/* RADAR DE PRIORIDADES OPERACIONAIS DO DIA (GARGALOS COM ATALHO DIRETO) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Prioridade 1: SLA de Pedidos Sem Atualização */}
        <button
          type="button"
          onClick={() => onNavigateModule?.("Pedidos", "dashboard")}
          className="text-left p-5 rounded-3xl bg-rose-50/90 hover:bg-rose-100/80 border border-rose-200 transition-all flex flex-col justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase">
              Alerta SLA Pedidos
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div>
            <p className="text-2xl font-black text-rose-950">
              {summary.staleOrders.length} pedido(s)
            </p>
            <p className="text-xs font-bold text-rose-800 mt-0.5">
              Sem atualização há +2 dias · Clique para resolver →
            </p>
          </div>
        </button>

        {/* Prioridade 2: Fila de Despacho & Código de Rastreio */}
        <button
          type="button"
          onClick={() => onNavigateModule?.("Pedidos", "lista")}
          className="text-left p-5 rounded-3xl bg-amber-50/90 hover:bg-amber-100/80 border border-amber-200 transition-all flex flex-col justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-extrabold uppercase">
              Expedição & Rastreio
            </span>
            <Truck className="w-4 h-4 text-amber-700" />
          </div>
          <div>
            <p className="text-2xl font-black text-amber-950">
              {summary.pendingTrackingCount} aguardando
            </p>
            <p className="text-xs font-bold text-amber-800 mt-0.5">
              {summary.novosCount} p/ preparar + {summary.preparandoCount} p/
              liberar código →
            </p>
          </div>
        </button>

        {/* Prioridade 3: Emissão de Nota Fiscal NF-e */}
        <button
          type="button"
          onClick={() => onNavigateModule?.("Frete & NF-e", "nfe_etiquetas")}
          className="text-left p-5 rounded-3xl bg-indigo-50/90 hover:bg-indigo-100/80 border border-indigo-200 transition-all flex flex-col justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold uppercase">
              Faturamento Fiscal NF-e
            </span>
            <FileText className="w-4 h-4 text-indigo-700" />
          </div>
          <div>
            <p className="text-2xl font-black text-indigo-950">
              {summary.pendingNfeCount} NF-e pendente(s)
            </p>
            <p className="text-xs font-bold text-indigo-800 mt-0.5">
              Emitir NF-e SEFAZ e imprimir DANFE + Etiqueta →
            </p>
          </div>
        </button>

        {/* Prioridade 4: Alerta de Reposição de Estoque */}
        <button
          type="button"
          onClick={() => onNavigateModule?.("Produtos", "lista")}
          className="text-left p-5 rounded-3xl bg-pink-50/90 hover:bg-pink-100/80 border border-pink-200 transition-all flex flex-col justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold uppercase">
              Estoque Crítico
            </span>
            <Box className="w-4 h-4 text-pink-700" />
          </div>
          <div>
            <p className="text-2xl font-black text-pink-950">
              {summary.lowStockProducts.length} SKU(s)
            </p>
            <p className="text-xs font-bold text-pink-800 mt-0.5">
              Abaixo do estoque mínimo · Dar entrada de lote →
            </p>
          </div>
        </button>
      </div>

      {/* 6 KPIs EXECUTIVOS DO NEGÓCIO */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Faturamento Bruto Consolidado
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
            {formatBRL(summary.catalogRealizedRevenue)}
          </div>
          <p className="text-xs font-bold text-emerald-600 mt-2">
            Lucro Líquido Real: {formatBRL(summary.catalogRealizedNetProfit)} ·
            Fila atual: {formatBRL(summary.ordersRevenue)}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Pedidos & Ticket Médio
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-black text-gray-900">
              {orders.length} pedidos
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-800 text-xs font-extrabold">
              Ticket {formatBRL(summary.averageTicket)}
            </span>
          </div>
          <p className="text-xs font-bold text-gray-500 mt-2">
            {summary.novosCount} novos · {summary.preparandoCount} preparando ·{" "}
            {summary.emTransitoCount} em trânsito · {summary.entreguesCount}{" "}
            entregues
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Potencial de Venda em Estoque
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums">
            {formatBRL(summary.stockPotentialRevenue)}
          </div>
          <p className="text-xs font-bold text-sky-700 mt-2">
            {products.length} SKUs no banco ({summary.totalStockUnits} peças ·{" "}
            {summary.featuredProductsCount}/8 em Destaque na Home)
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Clientes
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">
            {summary.activeCustomers} ativo(s)
          </div>
          <p className="text-xs font-bold text-indigo-600 mt-2">
            {customers.length} cliente(s) cadastrado(s)
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Cupons de Desconto
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Tag className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">
            {summary.activeCoupons} ativo(s)
          </div>
          <p className="text-xs font-bold text-amber-700 mt-2">
            {summary.totalCouponUses} uso(s) registrado(s)
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Destaques na Home
            </h4>
            <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">
            {summary.featuredProductsCount} / 8
          </div>
          <p className="text-xs font-bold text-gray-500 mt-2">
            Produtos exibidos na página inicial
          </p>
        </div>
      </div>

      {/* LINHA INFERIOR: ÚLTIMOS PEDIDOS + PRODUTOS MAIS VENDIDOS */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Últimos Pedidos (7 colunas) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-extrabold text-gray-900">
              Pedidos Recentes
            </h4>
            <button
              type="button"
              onClick={() => onNavigateModule?.("Pedidos", "lista")}
              className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
            >
              Ver todos →
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs text-gray-500 py-4">
              Nenhum pedido realizado ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((order) => {
                const daysStale = getOrderDaysWithoutUpdate(order)
                return (
                  <div
                    key={order.id}
                    onClick={() => onNavigateModule?.("Pedidos", "lista")}
                    className="p-3.5 rounded-2xl bg-pink-50/30 hover:bg-pink-50 border border-pink-100 transition-all flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-gray-900">
                          #{order.id}
                        </span>
                        <span className="text-xs font-bold text-pink-700">
                          {order.customerName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-extrabold text-gray-700">
                          {ORDER_STAGE_META[order.status].shortLabel}
                        </span>
                        {daysStale >= 2 && order.status !== "entregue" && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">
                            ⚠️ {daysStale}d s/ atualização
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        {order.carrier} ·{" "}
                        {order.trackingCode
                          ? `Rastreio: ${order.trackingCode}`
                          : "Aguardando código"}{" "}
                        ·{" "}
                        {order.nfeStatus === "emitida"
                          ? `NF-e ${order.nfeNumber}`
                          : "NF-e Pendente"}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-black text-gray-900 tabular-nums">
                        {formatBRL(order.total)}
                      </p>
                      <p className="text-[10px] font-bold text-pink-600">
                        Gerenciar →
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Top Produtos (5 colunas) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-extrabold text-gray-900">
              Produtos Mais Vendidos
            </h4>
            <button
              type="button"
              onClick={() => onNavigateModule?.("Produtos", "lista")}
              className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
            >
              Ver catálogo →
            </button>
          </div>

          {summary.topProducts.length === 0 ? (
            <p className="text-xs text-gray-500 py-4">
              Nenhum produto cadastrado ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.topProducts.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  onClick={() => onNavigateModule?.("Produtos", "lista")}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-pink-50/30 hover:bg-pink-50 border border-pink-100 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-pink-50 shrink-0">
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-extrabold text-gray-900 truncate">
                        {p.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {p.soldCount} vendas · Estoque: {p.stock} un.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-600 shrink-0">
                    {formatBRL(p.soldCount * p.price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
