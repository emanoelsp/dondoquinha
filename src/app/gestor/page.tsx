"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  LineChart,
  Search,
  ShoppingBag,
  Users,
  Tag,
  Truck,
  LayoutDashboard,
  ListFilter,
  ShieldCheck,
  Lock,
  LogOut,
  ExternalLink,
  Mail,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Menu,
  X,
} from "lucide-react"
import VisaoGeral from "./visaogeral"
import ClientesGestor, { type ClientesSubTab } from "./clientesgestor"
import ProdutosGestor, { type ProdutosSubTab } from "./produtosgestor"
import PedidosGestor, { type PedidosSubTab } from "./pedidosgestor"
import CuponsGestor, { type CuponsSubTab } from "./cuponsgestor"
import FreteNotaFiscalGestor, {
  type FreteNfeSubTab,
} from "./fretenotafiscalgestor"
import { LogoEmblem } from "../components/LogoEmblem"
import {
  subscribeToAuthState,
  loginCustomer,
  logoutCustomer,
  sendCustomerPasswordResetEmail,
} from "../../services/clienteService"

// E-mails autorizados como Administradores do Back Office
const AUTHORIZED_ADMIN_EMAILS = [
  "emanoelsp@gmail.com",
  "admin@dondoquinha.com.br",
  "contato@dondoquinha.com.br",
]

const ADMIN_SESSION_STORAGE_KEY = "dondoquinha:admin_session_email"

function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return AUTHORIZED_ADMIN_EMAILS.includes(email.trim().toLowerCase())
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<string>("Visão Geral")
  const [pedidosSubTab, setPedidosSubTab] =
    useState<PedidosSubTab>("dashboard")
  const [isPedidosSubmenuOpen, setIsPedidosSubmenuOpen] =
    useState<boolean>(true)
  const [clientesSubTab, setClientesSubTab] =
    useState<ClientesSubTab>("dashboard")
  const [isClientesSubmenuOpen, setIsClientesSubmenuOpen] =
    useState<boolean>(true)
  const [produtosSubTab, setProdutosSubTab] =
    useState<ProdutosSubTab>("dashboard")
  const [isProdutosSubmenuOpen, setIsProdutosSubmenuOpen] =
    useState<boolean>(true)
  const [cuponsSubTab, setCuponsSubTab] = useState<CuponsSubTab>("dashboard")
  const [isCuponsSubmenuOpen, setIsCuponsSubmenuOpen] =
    useState<boolean>(true)
  const [freteNfeSubTab, setFreteNfeSubTab] =
    useState<FreteNfeSubTab>("integracoes")
  const [isFreteNfeSubmenuOpen, setIsFreteNfeSubmenuOpen] =
    useState<boolean>(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false)
  const [globalSearch, setGlobalSearch] = useState<string>("")

  // Estados do Auth Guard Administrativo
  const [authChecking, setAuthChecking] = useState<boolean>(true)
  const [adminEmail, setAdminEmail] = useState<string | null>(null)
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null)

  // Formulário de Login do Back Office
  const [loginEmail, setLoginEmail] = useState<string>("emanoelsp@gmail.com")
  const [loginPassword, setLoginPassword] = useState<string>("")
  const [loginLoading, setLoginLoading] = useState<boolean>(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [resetMessage, setResetMessage] = useState<string | null>(null)

  useEffect(() => {
    const savedSession =
      typeof window !== "undefined"
        ? sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)
        : null

    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      const currentEmail = firebaseUser?.email?.trim().toLowerCase() || null

      if (currentEmail && isAuthorizedAdminEmail(currentEmail)) {
        setAdminEmail(currentEmail)
        setUnauthorizedEmail(null)
        if (typeof window !== "undefined") {
          sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, currentEmail)
        }
      } else if (currentEmail && !isAuthorizedAdminEmail(currentEmail)) {
        setAdminEmail(null)
        setUnauthorizedEmail(currentEmail)
      } else if (savedSession && isAuthorizedAdminEmail(savedSession)) {
        setAdminEmail(savedSession)
        setUnauthorizedEmail(null)
      } else {
        setAdminEmail(null)
        setUnauthorizedEmail(null)
      }
      setAuthChecking(false)
    })

    return () => unsubscribe()
  }, [])

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError(null)
    setResetMessage(null)

    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail || !loginPassword) {
      setLoginError("Preencha o e-mail administrativo e a senha.")
      return
    }

    if (!isAuthorizedAdminEmail(cleanEmail)) {
      setLoginError(
        "Acesso negado: este e-mail não possui permissão de Administrador no Back Office."
      )
      return
    }

    setLoginLoading(true)
    try {
      const result = await loginCustomer(cleanEmail, loginPassword)
      if (typeof window !== "undefined") {
        sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, result.email)
      }
      setAdminEmail(result.email)
      setUnauthorizedEmail(null)
      setLoginPassword("")
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : "Credenciais inválidas. Verifique seu e-mail e senha."
      )
    } finally {
      setLoginLoading(false)
    }
  }

  const handleAdminPasswordReset = async () => {
    setLoginError(null)
    setResetMessage(null)
    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail) {
      setLoginError("Informe seu e-mail de administrador para recuperar a senha.")
      return
    }
    try {
      await sendCustomerPasswordResetEmail(cleanEmail)
      setResetMessage(
        `Link de recuperação de senha enviado para ${cleanEmail}. Verifique sua caixa de entrada.`
      )
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o e-mail de recuperação."
      )
    }
  }

  const handleAdminLogout = async () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY)
    }
    await logoutCustomer()
    setAdminEmail(null)
    setUnauthorizedEmail(null)
  }

  const handleSelectMainTab = (tab: string, customSubTab?: string) => {
    setActiveTab(tab)
    setIsMobileSidebarOpen(false)
    if (tab === "Pedidos") {
      setIsPedidosSubmenuOpen(true)
      setPedidosSubTab((customSubTab as PedidosSubTab) || "dashboard")
    } else if (tab === "Clientes") {
      setIsClientesSubmenuOpen(true)
      setClientesSubTab((customSubTab as ClientesSubTab) || "dashboard")
    } else if (tab === "Produtos") {
      setIsProdutosSubmenuOpen(true)
      setProdutosSubTab((customSubTab as ProdutosSubTab) || "dashboard")
    } else if (tab === "Cupons") {
      setIsCuponsSubmenuOpen(true)
      setCuponsSubTab((customSubTab as CuponsSubTab) || "dashboard")
    } else if (tab === "Frete & NF-e") {
      setIsFreteNfeSubmenuOpen(true)
      setFreteNfeSubTab((customSubTab as FreteNfeSubTab) || "integracoes")
    }
  }

  // 1. Estado de Carregamento da Verificação de Segurança
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#180610] text-white flex flex-col items-center justify-center p-6">
        <div className="w-16 h-16 rounded-3xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center mb-4">
          <Loader2 className="w-8 h-8 text-pink-400 animate-spin" />
        </div>
        <p className="text-sm font-extrabold tracking-wide text-pink-100">
          Verificando credenciais de segurança do Back Office...
        </p>
      </div>
    )
  }

  // 2. Auth Guard: Bloqueia acesso se não estiver autenticado como Administrador
  if (!adminEmail) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1f0713] via-[#2b0b1b] to-[#14040b] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-pink-100 overflow-hidden">
          {/* Topo do Gate de Segurança */}
          <div className="bg-gradient-to-r from-pink-600 to-pink-500 p-6 text-white text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25">
              <Lock className="w-7 h-7 text-white" />
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-black/20 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              Ambiente Restrito Protegido
            </span>
            <h1 className="text-xl font-black">Back Office Dondoquinha</h1>
            <p className="text-xs text-pink-100">
              Acesso exclusivo para gestores autorizados da loja.
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            {unauthorizedEmail && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-extrabold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Conta sem privilégio administrativo
                </p>
                <p>
                  Você está conectado como <strong>{unauthorizedEmail}</strong>, mas esta
                  rota exige credencial de Gestor.
                </p>
              </div>
            )}

            {loginError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            {resetMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{resetMessage}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
                  E-mail do Gestor
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="emanoelsp@gmail.com"
                    className="w-full h-12 pl-10 pr-4 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-900 focus:outline-none focus:border-pink-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-gray-600">
                    Senha de Acesso
                  </label>
                  <button
                    type="button"
                    onClick={handleAdminPasswordReset}
                    className="text-xs font-bold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                  >
                    Recuperar senha
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    className="w-full h-12 pl-10 pr-4 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-900 focus:outline-none focus:border-pink-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[48px] rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-lg shadow-pink-600/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Autenticando no Back Office...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Entrar no Painel Gestor</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-center text-xs">
              <Link
                href="/"
                className="font-bold text-gray-500 hover:text-pink-600 inline-flex items-center gap-1"
              >
                ← Voltar para a Loja
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 3. Ambiente Administrativo Autenticado (Sem Header/Footer da Vitrine)
  return (
    <div className="min-h-screen bg-pink-50/30 flex flex-col">
      {/* CABEÇALHO GESTOR BACK OFFICE PADRÃO (TOPBAR FIXA) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-pink-100 py-4 sm:py-5 px-5 sm:px-8 flex items-center justify-between gap-4 shadow-2xs">
        {/* Esquerda: Marca do Back Office + Trilha de Navegação */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            className="lg:hidden w-10 h-10 rounded-xl border border-pink-200 text-pink-700 flex items-center justify-center cursor-pointer"
            aria-label="Abrir menu do gestor"
          >
            {isMobileSidebarOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <LogoEmblem size="sm" />
            <div className="hidden sm:block">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-gray-900 leading-none">
                  Dondoquinha
                </span>
                <span className="px-2 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  Back Office
                </span>
              </div>
              <p className="text-[11px] text-gray-500 font-semibold mt-0.5">
                Painel de Controle /{" "}
                <strong className="text-pink-600">
                  {activeTab}
                  {activeTab === "Pedidos"
                    ? pedidosSubTab === "dashboard"
                      ? " / Dashboard & Insights"
                      : " / Lista & Etapas"
                    : activeTab === "Clientes"
                    ? clientesSubTab === "dashboard"
                      ? " / Dashboard & Insights"
                      : " / Lista de Clientes"
                    : activeTab === "Produtos"
                    ? produtosSubTab === "dashboard"
                      ? " / Dashboard & Insights"
                      : " / Lista & Estoque"
                    : activeTab === "Cupons"
                    ? cuponsSubTab === "dashboard"
                      ? " / Dashboard & Insights"
                      : " / Lista & Cadastro"
                    : activeTab === "Frete & NF-e"
                    ? freteNfeSubTab === "integracoes"
                      ? " / Integrações & Frete"
                      : " / Emissão NF-e & Etiquetas"
                    : ""}
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* Centro: Busca Global Administrativa */}
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-pink-500" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Pesquisar clientes, CPF, cidade ou pedidos..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-pink-50/40 border border-pink-200 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-pink-500"
            />
          </div>
        </div>

        {/* Direita: Atalho para Loja, Status Firestore, Admin Logado e Botão Sair */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 transition-colors"
            title="Visualizar a vitrine da loja"
          >
            <span className="hidden sm:inline">Ver Loja Online</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            className="w-9 h-9 rounded-xl bg-pink-50 border border-pink-100 hover:bg-pink-100 flex items-center justify-center cursor-pointer"
            aria-label="Notificações"
          >
            <Bell className="h-4 w-4 text-pink-700" />
          </button>

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-pink-100">
            <div className="w-8 h-8 rounded-xl bg-pink-600 text-white font-black text-xs flex items-center justify-center">
              {adminEmail.charAt(0).toUpperCase()}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-extrabold text-gray-900">Administrador</p>
              <p className="text-[11px] text-gray-500 truncate max-w-[160px]">
                {adminEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer"
            title="Encerrar sessão administrativa"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* CORPO DO BACK OFFICE: SIDEBAR + ÁREA PRINCIPAL */}
      <div className="flex flex-1">
        {/* Sidebar Lateral */}
        <aside
          className={`${
            isMobileSidebarOpen
              ? "fixed inset-y-0 left-0 z-40 block pt-18"
              : "hidden lg:flex"
          } w-68 bg-white border-r border-pink-100 shadow-xs shrink-0 flex-col justify-between`}
        >
          <nav className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-widest text-gray-400">
              Módulos de Gestão
            </div>

            {[
              "Visão Geral",
              "Pedidos",
              "Produtos",
              "Clientes",
              "Cupons",
              "Frete & NF-e",
            ].map((tab) => {
              const isSelected = activeTab === tab
              const isPedidos = tab === "Pedidos"
              const isClientes = tab === "Clientes"
              const isProdutos = tab === "Produtos"
              const isCupons = tab === "Cupons"
              const isFreteNfe = tab === "Frete & NF-e"

              return (
                <div key={tab} className="space-y-1">
                  <button
                    type="button"
                    className={`w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-extrabold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-pink-500 text-white shadow-sm"
                        : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                    }`}
                    onClick={() => {
                      if (isPedidos && activeTab === "Pedidos") {
                        setIsPedidosSubmenuOpen((prev) => !prev)
                        setPedidosSubTab("dashboard")
                      } else if (isClientes && activeTab === "Clientes") {
                        setIsClientesSubmenuOpen((prev) => !prev)
                        setClientesSubTab("dashboard")
                      } else if (isProdutos && activeTab === "Produtos") {
                        setIsProdutosSubmenuOpen((prev) => !prev)
                        setProdutosSubTab("dashboard")
                      } else if (isCupons && activeTab === "Cupons") {
                        setIsCuponsSubmenuOpen((prev) => !prev)
                        setCuponsSubTab("dashboard")
                      } else if (isFreteNfe && activeTab === "Frete & NF-e") {
                        setIsFreteNfeSubmenuOpen((prev) => !prev)
                        setFreteNfeSubTab("integracoes")
                      } else {
                        handleSelectMainTab(tab)
                      }
                    }}
                  >
                    <span className="flex items-center gap-2.5">
                      {tab === "Visão Geral" && <LineChart className="h-4 w-4" />}
                      {tab === "Pedidos" && <ShoppingBag className="h-4 w-4" />}
                      {tab === "Produtos" && <Box className="h-4 w-4" />}
                      {tab === "Clientes" && <Users className="h-4 w-4" />}
                      {tab === "Cupons" && <Tag className="h-4 w-4" />}
                      {tab === "Frete & NF-e" && <Truck className="h-4 w-4" />}
                      <span>{tab}</span>
                    </span>

                    {isPedidos && (
                      <span>
                        {isPedidosSubmenuOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}

                    {isClientes && (
                      <span>
                        {isClientesSubmenuOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}

                    {isProdutos && (
                      <span>
                        {isProdutosSubmenuOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}

                    {isCupons && (
                      <span>
                        {isCuponsSubmenuOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}

                    {isFreteNfe && (
                      <span>
                        {isFreteNfeSubmenuOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}
                  </button>

                  {/* Sub-menu de Pedidos: Dashboard & Insights + Lista & Etapas */}
                  {isPedidos && isPedidosSubmenuOpen && (
                    <div className="pl-5 pr-1 py-1 space-y-1 border-l-2 border-pink-200 ml-5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Pedidos")
                          setPedidosSubTab("dashboard")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Pedidos" &&
                          pedidosSubTab === "dashboard"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Dashboard & Insights</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Pedidos")
                          setPedidosSubTab("lista")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Pedidos" && pedidosSubTab === "lista"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <ListFilter className="w-3.5 h-3.5" />
                        <span>Lista & Etapas</span>
                      </button>
                    </div>
                  )}

                  {/* Sub-menu de Produtos: Dashboard & Insights + Lista & Estoque */}
                  {isProdutos && isProdutosSubmenuOpen && (
                    <div className="pl-5 pr-1 py-1 space-y-1 border-l-2 border-pink-200 ml-5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Produtos")
                          setProdutosSubTab("dashboard")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Produtos" &&
                          produtosSubTab === "dashboard"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Dashboard & Insights</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Produtos")
                          setProdutosSubTab("lista")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Produtos" &&
                          produtosSubTab === "lista"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <ListFilter className="w-3.5 h-3.5" />
                        <span>Lista & Estoque</span>
                      </button>
                    </div>
                  )}

                  {/* Sub-menu de Clientes: Dashboard de Insights + Lista de Clientes */}
                  {isClientes && isClientesSubmenuOpen && (
                    <div className="pl-5 pr-1 py-1 space-y-1 border-l-2 border-pink-200 ml-5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Clientes")
                          setClientesSubTab("dashboard")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Clientes" &&
                          clientesSubTab === "dashboard"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Dashboard & Insights</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Clientes")
                          setClientesSubTab("lista")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Clientes" && clientesSubTab === "lista"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <ListFilter className="w-3.5 h-3.5" />
                        <span>Lista de Clientes</span>
                      </button>
                    </div>
                  )}

                  {/* Sub-menu de Cupons: Dashboard & Insights + Lista & Cadastro */}
                  {isCupons && isCuponsSubmenuOpen && (
                    <div className="pl-5 pr-1 py-1 space-y-1 border-l-2 border-pink-200 ml-5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Cupons")
                          setCuponsSubTab("dashboard")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Cupons" &&
                          cuponsSubTab === "dashboard"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Dashboard & Insights</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Cupons")
                          setCuponsSubTab("lista")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Cupons" && cuponsSubTab === "lista"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <ListFilter className="w-3.5 h-3.5" />
                        <span>Lista & Cadastro</span>
                      </button>
                    </div>
                  )}

                  {/* Sub-menu de Frete & NF-e */}
                  {isFreteNfe && isFreteNfeSubmenuOpen && (
                    <div className="pl-5 pr-1 py-1 space-y-1 border-l-2 border-pink-200 ml-5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Frete & NF-e")
                          setFreteNfeSubTab("integracoes")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Frete & NF-e" &&
                          freteNfeSubTab === "integracoes"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Integrações & Frete</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("Frete & NF-e")
                          setFreteNfeSubTab("nfe_etiquetas")
                          setIsMobileSidebarOpen(false)
                        }}
                        className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                          activeTab === "Frete & NF-e" &&
                          freteNfeSubTab === "nfe_etiquetas"
                            ? "bg-pink-100 text-pink-700"
                            : "text-gray-600 hover:bg-pink-50/70 hover:text-pink-600"
                        }`}
                      >
                        <ListFilter className="w-3.5 h-3.5" />
                        <span>Emissão NF-e & Etiquetas</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
        </aside>

        {/* Área Principal do Back Office */}
        <main className="flex-1 p-4 sm:p-8 overflow-auto">
          {activeTab === "Visão Geral" && (
            <VisaoGeral onNavigateModule={handleSelectMainTab} />
          )}

          {activeTab === "Pedidos" && (
            <PedidosGestor
              subTab={pedidosSubTab}
              onChangeSubTab={setPedidosSubTab}
              globalSearch={globalSearch}
            />
          )}

          {activeTab === "Produtos" && (
            <ProdutosGestor
              subTab={produtosSubTab}
              onChangeSubTab={setProdutosSubTab}
              globalSearch={globalSearch}
            />
          )}

          {activeTab === "Clientes" && (
            <ClientesGestor
              subTab={clientesSubTab}
              onChangeSubTab={setClientesSubTab}
              globalSearch={globalSearch}
            />
          )}

          {activeTab === "Cupons" && (
            <CuponsGestor
              subTab={cuponsSubTab}
              onChangeSubTab={setCuponsSubTab}
              globalSearch={globalSearch}
            />
          )}

          {activeTab === "Frete & NF-e" && (
            <FreteNotaFiscalGestor
              subTab={freteNfeSubTab}
              onChangeSubTab={setFreteNfeSubTab}
            />
          )}
        </main>
      </div>
    </div>
  )
}
